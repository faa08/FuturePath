import { GoogleGenAI } from "@google/genai";
import type { z } from "zod";
import { FUTUREPATH_SAFETY_SYSTEM_PROMPT } from "./safety";

if (typeof window !== "undefined") {
  throw new Error("src/lib/ai/gemini.ts must only be imported on the server.");
}

export class AiServiceError extends Error {
  public readonly status: number;
  public readonly code: "MISSING_KEY" | "RATE_LIMIT" | "INVALID_OUTPUT" | "UPSTREAM_ERROR";

  constructor(
    message: string,
    code: AiServiceError["code"],
    status = 502
  ) {
    super(message);
    this.name = "AiServiceError";
    this.code = code;
    this.status = status;
  }
}

export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 10);
}

export function isGroqConfigured(): boolean {
  return Boolean(process.env.GROQ_API_KEY && process.env.GROQ_API_KEY.trim().length > 10);
}

export function getPrimaryGeminiModel(): string {
  return process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
}

export function getPrimaryGroqModel(): string {
  return process.env.GROQ_MODEL?.trim() || "openai/gpt-oss-120b";
}

/**
 * Lightweight in-memory Circuit Breaker.
 * When a model hits 503/429/Timeout/404, subsequent requests skip it immediately
 * during cooldown (0ms wasted) while still returning the exact same Zod schema.
 */
const modelCooldowns = new Map<string, number>();
const TRANSIENT_COOLDOWN_MS = 60_000;
const NOT_FOUND_COOLDOWN_MS = 10 * 60_000;

function markModelUnhealthy(model: string, errMsg: string) {
  const duration = errMsg.includes("404") || errMsg.includes("not found")
    ? NOT_FOUND_COOLDOWN_MS
    : TRANSIENT_COOLDOWN_MS;
  modelCooldowns.set(model, Date.now() + duration);
}

function getFallbackModelChain(preferredSpeed: "fast" | "balanced"): string[] {
  const primary = getPrimaryGeminiModel();
  // Live-verified free-tier GA models: gemini-3.5-flash-lite is consistently fastest
  // while gemini-4-hydrogen is the strongest backup when demand spikes.
  const baseCandidates =
    preferredSpeed === "fast"
      ? ["gemini-3.5-flash-lite", "gemini-4-hydrogen", primary]
      : ["gemini-3.5-flash-lite", "gemini-4-hydrogen", primary];

  const unique = [...new Set(baseCandidates)];
  const now = Date.now();
  const healthy = unique.filter((m) => (modelCooldowns.get(m) ?? 0) <= now);

  if (healthy.length > 0) {
    return healthy;
  }

  // If every model is in cooldown, retry in order of earliest recovery time
  return unique.sort((a, b) => (modelCooldowns.get(a) ?? 0) - (modelCooldowns.get(b) ?? 0));
}

const BALANCED_TIMEOUT_MS = 10_000;
const FAST_TIMEOUT_MS = 8_000;

async function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () => reject(new Error(`Timeout after ${ms}ms waiting for ${label}`)),
          ms
        );
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function extractJsonObject(rawText: string): unknown {
  const cleaned = rawText
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    // Attempt to locate outermost JSON object if model prepended/appended prose
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }
    throw new Error("Model did not return valid JSON.");
  }
}

function isRetryableStatus(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes("429") ||
    msg.includes("503") ||
    msg.includes("500") ||
    msg.includes("404") ||
    msg.includes("Timeout") ||
    msg.includes("RESOURCE_EXHAUSTED") ||
    msg.includes("UNAVAILABLE") ||
    msg.includes("not found")
  );
}

async function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export interface StructuredAiOptions<T extends z.ZodType> {
  prompt: string;
  schema: T;
  schemaHint: string;
  temperature?: number;
  language?: "en" | "id";
  preferredSpeed?: "fast" | "balanced";
}

export interface StructuredAiResult<T> {
  data: T;
  modelUsed: string;
  usedFallbackModel: boolean;
}

function getGroqModelChain(): string[] {
  const primary = getPrimaryGroqModel();
  // Live-verified active Groq models (all < 1.1s with valid json_object mode)
  const baseCandidates = [
    primary,
    "openai/gpt-oss-120b",
    "qwen/qwen3.8-27b",
    "openai/gpt-oss-20b",
  ];
  const unique = [...new Set(baseCandidates)];
  const now = Date.now();
  const healthy = unique.filter((m) => (modelCooldowns.get(`groq:${m}`) ?? 0) <= now);
  return healthy.length > 0 ? healthy : unique;
}

async function generateWithGroq<T extends z.ZodType>(
  fullPrompt: string,
  schema: T,
  temperature: number,
  timeoutMs: number
): Promise<StructuredAiResult<z.infer<T>>> {
  const groqKey = process.env.GROQ_API_KEY?.trim();
  if (!groqKey) {
    throw new Error("GROQ_API_KEY not configured");
  }

  const groqModels = getGroqModelChain();
  let lastErr: unknown = null;

  for (const model of groqModels) {
    const cacheKey = `groq:${model}`;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);

    try {
      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${groqKey}`,
        },
        signal: ctrl.signal,
        body: JSON.stringify({
          model,
          temperature,
          response_format: { type: "json_object" },
          messages: [
            {
              role: "system",
              content: `${FUTUREPATH_SAFETY_SYSTEM_PROMPT}\nRespond strictly with a single valid JSON object.`,
            },
            {
              role: "user",
              content: fullPrompt,
            },
          ],
        }),
      });

      if (!res.ok) {
        const errBody = await res.text();
        throw new Error(`Groq HTTP ${res.status}: ${errBody.slice(0, 180)}`);
      }

      const json = (await res.json()) as {
        choices?: { message?: { content?: string } }[];
      };
      const text = json.choices?.[0]?.message?.content;
      if (!text) throw new Error("Empty response from Groq.");

      const parsed = extractJsonObject(text);
      const validated = schema.safeParse(parsed);
      if (!validated.success) {
        throw new AiServiceError(
          `Groq output failed schema validation: ${validated.error.issues
            .map((i) => `${i.path.join(".")}: ${i.message}`)
            .join("; ")}`,
          "INVALID_OUTPUT",
          502
        );
      }

      modelCooldowns.delete(cacheKey);
      console.log(`[AI] OK provider=groq model=${model}`);
      return {
        data: validated.data,
        modelUsed: model,
        usedFallbackModel: model !== getPrimaryGroqModel(),
      };
    } catch (err) {
      lastErr = err;
      const errMsg = String(err);
      console.warn(`[AI] FAIL provider=groq model=${model}: ${errMsg.slice(0, 140)}`);
      // Only trip circuit breaker on real availability/quota/404 failures, not minor schema drift
      if (isRetryableStatus(err) || errMsg.includes("AbortError")) {
        markModelUnhealthy(cacheKey, errMsg);
      }
    } finally {
      clearTimeout(timer);
    }
  }

  throw lastErr ?? new Error("All Groq models failed.");
}

/**
 * Multi-provider structured JSON gateway (Groq primary -> Google AI failover).
 * - Server-only (never leaks API keys)
 * - Identical system prompt, schema hint, and Zod validation across every provider
 * - Circuit breaker skips unhealthy models immediately for snappy live demos
 */
export async function generateStructuredJson<T extends z.ZodType>({
  prompt,
  schema,
  schemaHint,
  temperature = 0.55,
  language = "id",
  preferredSpeed = "balanced",
}: StructuredAiOptions<T>): Promise<StructuredAiResult<z.infer<T>>> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const groqKey = process.env.GROQ_API_KEY?.trim();

  if (!apiKey && !groqKey) {
    throw new AiServiceError(
      "Layanan AI belum dikonfigurasi. Isi GROQ_API_KEY atau GEMINI_API_KEY di .env.local.",
      "MISSING_KEY",
      503
    );
  }

  const timeoutMs = preferredSpeed === "fast" ? FAST_TIMEOUT_MS : BALANCED_TIMEOUT_MS;
  const langRule =
    language === "id"
      ? "Write all human-facing text values in natural, concise Bahasa Indonesia suitable for teenagers aged 15–19."
      : "Write all human-facing text values in natural, concise English suitable for teenagers aged 15–19.";

  const fullPrompt = `${prompt}\n\n${langRule}\n\nREQUIRED JSON SHAPE:\n${schemaHint}`;

  let lastError: unknown = null;

  // --- LAYER 1: Groq (ultra-fast ~1s, verified stable) ---
  if (groqKey) {
    try {
      return await generateWithGroq(fullPrompt, schema, temperature, Math.max(timeoutMs, 10_000));
    } catch (groqErr) {
      lastError = groqErr;
    }
  }

  // --- LAYER 2: Automatic Google AI Failover (same Zod schema & safety prompt!) ---
  if (apiKey) {
    const ai = new GoogleGenAI({ apiKey });
    const models = getFallbackModelChain(preferredSpeed);
    const primaryModel = models[0];

    for (let mIdx = 0; mIdx < models.length; mIdx++) {
      const model = models[mIdx];

      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const response = await withTimeout(
            ai.models.generateContent({
              model,
              contents: fullPrompt,
              config: {
                systemInstruction: FUTUREPATH_SAFETY_SYSTEM_PROMPT,
                responseMimeType: "application/json",
                temperature: attempt === 0 ? temperature : 0.25,
              },
            }),
            timeoutMs,
            model
          );

          const text = response.text;
          if (!text) {
            throw new Error("Empty response from Gemini model.");
          }

          const parsed = extractJsonObject(text);
          const validated = schema.safeParse(parsed);

          if (!validated.success) {
            lastError = new AiServiceError(
              `AI output failed schema validation: ${validated.error.issues
                .map((i) => `${i.path.join(".")}: ${i.message}`)
                .join("; ")}`,
              "INVALID_OUTPUT",
              502
            );
            if (attempt === 0) {
              await sleep(300);
              continue;
            }
            break;
          }

          modelCooldowns.delete(model);
          console.log(`[AI] OK provider=google model=${model}`);
          return {
            data: validated.data,
            modelUsed: model,
            usedFallbackModel: model !== primaryModel || Boolean(groqKey),
          };
        } catch (err) {
          lastError = err;
          const errMsg = String(err);
          console.warn(`[AI] FAIL provider=google model=${model}: ${errMsg.slice(0, 140)}`);
          if (isRetryableStatus(err)) {
            if (attempt === 0 && model === "gemini-3.5-flash-lite" && errMsg.includes("503")) {
              await sleep(450);
              continue;
            }
            markModelUnhealthy(model, errMsg);
            if (
              errMsg.includes("Timeout") ||
              errMsg.includes("404") ||
              errMsg.includes("503") ||
              errMsg.includes("429")
            ) {
              break;
            }
            if (attempt === 0) {
              await sleep(250);
              continue;
            }
            break;
          }
          if (attempt === 0) {
            await sleep(250);
            continue;
          }
          break;
        }
      }
    }
  }

  const msg = lastError instanceof Error ? lastError.message : "Unknown AI error";
  console.warn("[AI] All models failed:", msg.slice(0, 240));

  if (msg.includes("429") || msg.includes("RESOURCE_EXHAUSTED")) {
    throw new AiServiceError(
      "Layanan AI sedang mencapai batas permintaan sesaat. Coba lagi dalam beberapa detik.",
      "RATE_LIMIT",
      429
    );
  }
  if (msg.includes("503") || msg.includes("UNAVAILABLE") || msg.includes("Timeout")) {
    throw new AiServiceError(
      "Layanan AI sedang padat sesaat. Silakan coba lagi sebentar lagi.",
      "UPSTREAM_ERROR",
      503
    );
  }
  if (lastError instanceof AiServiceError) {
    throw new AiServiceError(
      "Hasil AI belum lengkap. Silakan coba kirim ulang.",
      lastError.code,
      lastError.status
    );
  }
  throw new AiServiceError(
    "Gagal memproses permintaan AI saat ini. Silakan coba lagi.",
    "UPSTREAM_ERROR",
    502
  );
}


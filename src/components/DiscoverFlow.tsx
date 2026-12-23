"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Loader2,
  RotateCcw,
} from "lucide-react";
import {
  CORE_SCENARIOS,
  FALLBACK_FOLLOWUPS,
  TOTAL_SCENARIO_STEPS,
  type ScenarioQuestion,
} from "@/lib/data/scenarios";
import type { PotentialAnalysis } from "@/lib/schemas/ai";

export interface SavedAnswerEntry {
  stepNumber: number;
  dimension: string;
  scenarioContext: string;
  questionPrompt: string;
  options: { id: string; label: string; signal_hint: string }[];
  selectedOptionId: string;
  selectedLabel: string;
  reflectionText: string;
  isAiFollowup: boolean;
}

interface DiscoverFlowProps {
  initialSessionId: string | null;
  initialAnswers: SavedAnswerEntry[];
  isDemo: boolean;
  alreadyCompleted: boolean;
}

const EVIDENCE_LABEL = {
  observed: { label: "Bukti observasi", className: "bg-fp-emerald text-fp-ivory" },
  self_assessed: {
    label: "Penilaian diri",
    className: "bg-fp-sky/30 text-fp-emerald-deep",
  },
  ai_hypothesis: {
    label: "Hipotesis AI",
    className: "bg-fp-gold/25 text-fp-emerald-deep",
  },
} as const;

export default function DiscoverFlow({
  initialSessionId,
  initialAnswers,
  isDemo,
  alreadyCompleted,
}: DiscoverFlowProps) {
  const [sessionId, setSessionId] = useState<string | null>(initialSessionId);
  const [history, setHistory] = useState<SavedAnswerEntry[]>(initialAnswers);
  const [currentQuestion, setCurrentQuestion] = useState<ScenarioQuestion>(() => {
    const nextStep = initialAnswers.length + 1;
    if (nextStep > TOTAL_SCENARIO_STEPS) {
      return CORE_SCENARIOS[0];
    }
    const nextCore = CORE_SCENARIOS.find((s) => s.stepNumber === nextStep);
    if (nextCore) return nextCore;
    const fallback = FALLBACK_FOLLOWUPS[nextStep] ?? FALLBACK_FOLLOWUPS[6];
    return { stepNumber: nextStep, isAiFollowup: false, ...fallback };
  });

  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [reflectionText, setReflectionText] = useState("");
  const [loadingNext, setLoadingNext] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showReadyToAnalyze, setShowReadyToAnalyze] = useState(
    alreadyCompleted || initialAnswers.length >= TOTAL_SCENARIO_STEPS
  );
  const [analysisResult, setAnalysisResult] = useState<PotentialAnalysis | null>(
    null
  );

  const completedCount = history.length;
  const progressPct = Math.min(
    100,
    Math.round(
      ((showReadyToAnalyze || analysisResult ? TOTAL_SCENARIO_STEPS : completedCount) /
        TOTAL_SCENARIO_STEPS) *
        100
    )
  );

  const handleReset = () => {
    setSessionId(null);
    setHistory([]);
    setCurrentQuestion(CORE_SCENARIOS[0]);
    setSelectedOptionId(null);
    setReflectionText("");
    setError(null);
    setShowReadyToAnalyze(false);
    setAnalysisResult(null);
  };

  const handleSubmitStep = async () => {
    if (!selectedOptionId) return;
    const chosen = currentQuestion.options.find((o) => o.id === selectedOptionId);
    if (!chosen) return;

    setError(null);
    setLoadingNext(true);

    const newEntry: SavedAnswerEntry = {
      stepNumber: currentQuestion.stepNumber,
      dimension: currentQuestion.dimension,
      scenarioContext: currentQuestion.scenario_context,
      questionPrompt: currentQuestion.question_prompt,
      options: currentQuestion.options,
      selectedOptionId: chosen.id,
      selectedLabel: chosen.label,
      reflectionText: reflectionText.trim(),
      isAiFollowup: currentQuestion.isAiFollowup,
    };

    const nextHistory = [
      ...history.filter((h) => h.stepNumber !== newEntry.stepNumber),
      newEntry,
    ].sort((a, b) => a.stepNumber - b.stepNumber);

    // Instant 0ms advance for core local scenarios (steps 1→2, 2→3) in demo mode
    const nextCoreLocal = CORE_SCENARIOS.find(
      (s) => s.stepNumber === newEntry.stepNumber + 1
    );
    if (isDemo && nextCoreLocal) {
      setHistory(nextHistory);
      setSelectedOptionId(null);
      setReflectionText("");
      setCurrentQuestion(nextCoreLocal);
      setLoadingNext(false);
      return;
    }

    try {
      const res = await fetch("/api/ai/discover/next", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          currentAnswer: newEntry,
          history: nextHistory,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal memproses jawaban. Coba ulangi lagi.");
        return;
      }

      if (data.sessionId) setSessionId(data.sessionId);
      setHistory(nextHistory);
      setSelectedOptionId(null);
      setReflectionText("");

      if (data.completed || !data.nextQuestion) {
        setShowReadyToAnalyze(true);
      } else {
        setCurrentQuestion(data.nextQuestion as ScenarioQuestion);
      }
    } catch {
      setError("Koneksi terputus saat memuat skenario berikutnya. Coba lagi.");
    } finally {
      setLoadingNext(false);
    }
  };

  const handleAnalyze = async () => {
    setError(null);
    setAnalyzing(true);
    try {
      const res = await fetch("/api/ai/discover/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          answers: history,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Analisis potensi gagal. Silakan coba lagi.");
        return;
      }
      setAnalysisResult(data.analysis as PotentialAnalysis);
    } catch {
      setError("Koneksi terputus saat menganalisis jawaban. Coba ulangi lagi.");
    } finally {
      setAnalyzing(false);
    }
  };

  // --- VIEW 1: Fresh AI Analysis Summary (Aha Moment!) ---
  if (analysisResult) {
    return (
      <div className="mx-auto max-w-3xl space-y-5">
        <div className="rounded-2xl bg-fp-emerald p-6 text-fp-ivory">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-fp-gold">
              Analisis AI Selesai · Bukti Transparan
            </span>
          </div>
          <h1 className="mt-2 font-display text-2xl font-medium leading-snug">
            Pola Awal dari 6 Skenariomu
          </h1>
          <p className="mt-2 text-sm font-light leading-relaxed text-fp-ivory/85">
            {analysisResult.overall_pattern}
          </p>
          <p className="mt-3 text-[11px] text-fp-ivory/65">
            {analysisResult.disclaimer}
          </p>
        </div>

        {/* Insights with transparent evidence tags */}
        <div className="space-y-3">
          {analysisResult.insights.map((ins, i) => {
            const badge = EVIDENCE_LABEL[ins.evidence_type];
            return (
              <article
                key={`${ins.title}-${i}`}
                className="rounded-2xl border border-fp-border bg-fp-surface p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${badge.className}`}
                  >
                    {badge.label}
                  </span>
                  <span className="text-[11px] text-fp-muted">
                    Merujuk Skenario #{ins.evidence_step_numbers.join(", #")}
                  </span>
                </div>
                <h2 className="mt-2.5 font-display text-lg font-medium text-fp-emerald">
                  {ins.title}
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-fp-emerald-deep/90">
                  {ins.summary}
                </p>
                <p className="mt-2.5 rounded-xl bg-fp-ivory/80 px-3.5 py-2.5 text-xs leading-relaxed text-fp-muted">
                  <span className="font-semibold text-fp-emerald">Bukti:</span>{" "}
                  {ins.evidence_explanation}
                </p>
              </article>
            );
          })}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-fp-border bg-fp-surface px-4 text-sm font-medium text-fp-emerald hover:border-fp-emerald/45 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Ulangi Skenario</span>
          </button>

          <Link
            href="/skills"
            className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-fp-emerald px-6 text-sm font-semibold text-fp-ivory hover:bg-fp-emerald-deep"
          >
            <span>Tinjau &amp; Tantang Insight di Skill</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    );
  }

  // --- VIEW 2: Ready to run AI Potential Analysis ---
  if (showReadyToAnalyze) {
    return (
      <div className="mx-auto max-w-2xl space-y-5">
        <div className="rounded-2xl border border-fp-border bg-fp-surface p-6 text-center sm:p-8">
          <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-fp-emerald text-fp-gold">
            <Check className="h-6 w-6" />
          </span>
          <h1 className="mt-4 font-display text-2xl font-medium text-fp-emerald">
            Semua {TOTAL_SCENARIO_STEPS} skenario selesai
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm font-light leading-relaxed text-fp-muted">
            {isDemo
              ? "Mode demo siap memproses dan menganalisis pola baru dari pilihan skenariomu."
              : "Jawabanmu sudah tersimpan aman. Sekarang AI siap merangkum pola beserta bukti dari tiap pilihanmu."}
          </p>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800"
            >
              {error}
            </div>
          )}

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={handleAnalyze}
              disabled={analyzing || history.length < 3}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-fp-emerald px-6 text-sm font-semibold text-fp-ivory transition-colors hover:bg-fp-emerald-deep disabled:opacity-60 cursor-pointer"
            >
              {analyzing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>AI sedang memproses...</span>
                </>
              ) : (
                <span>Analisis Potensi Sekarang</span>
              )}
            </button>
            <button
              type="button"
              onClick={handleReset}
              disabled={analyzing}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-fp-border bg-fp-ivory px-5 text-sm font-medium text-fp-emerald hover:border-fp-emerald/40 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Mulai Ulang</span>
            </button>
          </div>
        </div>

        {/* Review compact answer summary */}
        {history.length > 0 && (
          <div className="rounded-2xl border border-fp-border bg-fp-surface p-5">
            <h2 className="text-sm font-semibold text-fp-emerald">
              Ringkasan pilihanmu ({history.length})
            </h2>
            <ul className="mt-3 divide-y divide-fp-border/70">
              {history.map((item) => (
                <li key={item.stepNumber} className="py-2.5 text-xs">
                  <span className="font-semibold text-fp-emerald">
                    #{item.stepNumber} {item.dimension}:
                  </span>{" "}
                  <span className="text-fp-muted">{item.selectedLabel}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    );
  }

  // --- VIEW 3: Active Single-Focus Scenario Card ---
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      {/* Header & Progress */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/home"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-fp-muted hover:text-fp-emerald"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Beranda</span>
          </Link>
          <span className="text-xs font-semibold text-fp-emerald">
            Skenario {currentQuestion.stepNumber} dari {TOTAL_SCENARIO_STEPS}
          </span>
        </div>

        <div className="h-1.5 w-full overflow-hidden rounded-full bg-fp-border">
          <div
            className="h-full rounded-full bg-fp-emerald transition-all duration-300"
            style={{ width: `${Math.max(12, progressPct)}%` }}
          />
        </div>
      </div>

      {/* Scenario Card */}
      <section className="rounded-2xl border border-fp-border bg-fp-surface p-5 sm:p-7">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-fp-ivory px-3 py-1 text-[11px] font-medium text-fp-emerald">
            {currentQuestion.dimension}
          </span>
          {currentQuestion.isAiFollowup && (
            <span className="rounded-full bg-fp-gold/25 px-2.5 py-1 text-[11px] font-medium text-fp-emerald-deep">
              Adaptif AI
            </span>
          )}
        </div>

        <p className="mt-4 text-sm leading-relaxed text-fp-muted">
          {currentQuestion.scenario_context}
        </p>
        <h1 className="mt-2 font-display text-xl font-medium leading-snug text-fp-emerald sm:text-2xl">
          {currentQuestion.question_prompt}
        </h1>

        {/* Transparent reasoning pill */}
        <p className="mt-3 rounded-xl border border-fp-border/80 bg-fp-ivory/65 px-3.5 py-2 text-[11px] leading-relaxed text-fp-muted">
          <span className="font-semibold text-fp-emerald">Kenapa ditanya:</span>{" "}
          {currentQuestion.adaptation_reason}
        </p>

        {/* Thumb-friendly Interactive Choice Cards */}
        <div className="mt-5 space-y-2.5">
          {currentQuestion.options.map((opt) => {
            const active = selectedOptionId === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                disabled={loadingNext}
                onClick={() => setSelectedOptionId(opt.id)}
                className={`flex w-full items-start gap-3 rounded-xl border p-4 text-left transition-colors cursor-pointer ${
                  active
                    ? "border-fp-emerald bg-fp-emerald text-fp-ivory"
                    : "border-fp-border bg-fp-surface text-fp-emerald-deep hover:border-fp-emerald/45 hover:bg-fp-ivory/50"
                }`}
              >
                <span
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                    active
                      ? "border-fp-gold bg-fp-gold text-fp-emerald-deep"
                      : "border-fp-emerald/30"
                  }`}
                >
                  {active && <Check className="h-3 w-3 stroke-[2.5]" />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium leading-snug">{opt.label}</p>
                  <p
                    className={`mt-0.5 text-[11px] ${
                      active ? "text-fp-ivory/75" : "text-fp-muted"
                    }`}
                  >
                    {opt.signal_hint}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Optional brief reflection */}
        <div className="mt-4">
          <label
            htmlFor="reflection"
            className="mb-1.5 block text-xs font-medium text-fp-muted"
          >
            Alasan singkat (opsional — membantu AI memahami konteksmu)
          </label>
          <input
            id="reflection"
            type="text"
            maxLength={240}
            value={reflectionText}
            onChange={(e) => setReflectionText(e.target.value)}
            placeholder="Misalnya: karena aku lebih nyaman coba dulu daripada debat lama..."
            className="h-11 w-full rounded-xl border border-fp-border bg-fp-ivory/50 px-3.5 text-sm text-fp-emerald-deep placeholder:text-fp-muted/60 focus:border-fp-emerald focus:bg-fp-surface focus:outline-none"
          />
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800"
          >
            {error}
          </div>
        )}

        <div className="mt-6 flex items-center justify-between gap-3">
          <span className="text-[11px] text-fp-muted">
            {currentQuestion.stepNumber === 3
              ? "Langkah berikutnya disesuaikan langsung oleh AI."
              : "Tidak ada jawaban benar atau salah."}
          </span>

          <button
            type="button"
            disabled={!selectedOptionId || loadingNext}
            onClick={handleSubmitStep}
            className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-fp-emerald px-5 text-sm font-semibold text-fp-ivory transition-colors hover:bg-fp-emerald-deep disabled:opacity-50 cursor-pointer"
          >
            {loadingNext ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>AI memproses...</span>
              </>
            ) : (
              <>
                <span>
                  {currentQuestion.stepNumber === TOTAL_SCENARIO_STEPS
                    ? "Selesai"
                    : "Lanjut"}
                </span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </div>
      </section>
    </div>
  );
}

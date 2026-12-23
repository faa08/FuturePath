"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Loader2,
  Plus,
  RotateCcw,
  X,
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

type StageView = "intro" | "countdown" | "focus" | "ready" | "analysis";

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
  const [view, setView] = useState<StageView>(() =>
    alreadyCompleted || initialAnswers.length >= TOTAL_SCENARIO_STEPS
      ? "ready"
      : "intro"
  );
  const [countdown, setCountdown] = useState(3);
  const [showHowItWorks, setShowHowItWorks] = useState(false);

  const [sessionId, setSessionId] = useState<string | null>(initialSessionId);
  const [history, setHistory] = useState<SavedAnswerEntry[]>(initialAnswers);
  const [currentQuestion, setCurrentQuestion] = useState<ScenarioQuestion>(() => {
    const nextStep = initialAnswers.length + 1;
    if (nextStep > TOTAL_SCENARIO_STEPS) return CORE_SCENARIOS[0];
    const nextCore = CORE_SCENARIOS.find((s) => s.stepNumber === nextStep);
    if (nextCore) return nextCore;
    const fallback = FALLBACK_FOLLOWUPS[nextStep] ?? FALLBACK_FOLLOWUPS[6];
    return { stepNumber: nextStep, isAiFollowup: false, ...fallback };
  });

  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [reflectionText, setReflectionText] = useState("");
  const [showWhy, setShowWhy] = useState(false);
  const [showReason, setShowReason] = useState(false);
  const [showSummary, setShowSummary] = useState(false);
  const [expandedInsightIdx, setExpandedInsightIdx] = useState<number | null>(0);
  const [loadingNext, setLoadingNext] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] = useState<PotentialAnalysis | null>(
    null
  );

  // Smooth 3 -> 2 -> 1 countdown before entering distraction-free Focus Mode
  useEffect(() => {
    if (view !== "countdown") return;
    const timer = setTimeout(() => {
      if (countdown > 1) {
        setCountdown((c) => c - 1);
      } else {
        setView("focus");
      }
    }, 680);
    return () => clearTimeout(timer);
  }, [view, countdown]);

  const progressPct = Math.min(
    100,
    Math.round(
      (((view === "ready" || view === "analysis"
        ? TOTAL_SCENARIO_STEPS
        : history.length) /
        TOTAL_SCENARIO_STEPS) *
        100)
    )
  );

  const startCountdown = () => {
    setError(null);
    setShowHowItWorks(false);
    setCountdown(3);
    setView("countdown");
  };

  const handleRestartFromScratch = () => {
    setSessionId(null);
    setHistory([]);
    setCurrentQuestion(CORE_SCENARIOS[0]);
    setSelectedOptionId(null);
    setReflectionText("");
    setShowWhy(false);
    setShowReason(false);
    setError(null);
    setAnalysisResult(null);
    startCountdown();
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
      setShowWhy(false);
      setShowReason(false);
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
      setShowWhy(false);
      setShowReason(false);

      if (data.completed || !data.nextQuestion) {
        setView("ready");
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
      setView("analysis");
    } catch {
      setError("Koneksi terputus saat menganalisis jawaban. Coba ulangi lagi.");
    } finally {
      setAnalyzing(false);
    }
  };

  // --- VIEW: INTRO (Minimal floating directly on Ivory canvas, zero box!) ---
  if (view === "intro") {
    const hasProgress = history.length > 0 && history.length < TOTAL_SCENARIO_STEPS;
    return (
      <>
        <div className="flex min-h-[64svh] flex-col items-center justify-center px-4 text-center">
          <h1 className="max-w-md font-display text-[34px] font-medium leading-[1.12] tracking-[-0.025em] text-fp-emerald sm:text-[42px]">
            {hasProgress
              ? `Lanjutkan skenario (${history.length}/${TOTAL_SCENARIO_STEPS})`
              : "Siap kenali dirimu?"}
          </h1>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={startCountdown}
              className="inline-flex h-12 min-w-[140px] items-center justify-center gap-2 rounded-full bg-fp-emerald px-7 text-sm font-semibold text-fp-ivory shadow-[0_8px_24px_rgba(18,60,53,0.18)] transition-all hover:bg-fp-emerald-deep active:scale-[0.98] cursor-pointer"
            >
              <span>{hasProgress ? "Lanjutkan" : "Mulai"}</span>
              <ArrowRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setShowHowItWorks(true)}
              className="inline-flex h-12 items-center justify-center rounded-full bg-fp-surface px-6 text-sm font-medium text-fp-emerald shadow-[0_4px_16px_rgba(18,60,53,0.06)] transition-colors hover:bg-fp-emerald/10 active:scale-[0.98] cursor-pointer"
            >
              Cara Kerja
            </button>
          </div>

          {hasProgress && (
            <button
              type="button"
              onClick={handleRestartFromScratch}
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-fp-muted hover:text-fp-emerald cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Mulai ulang dari awal</span>
            </button>
          )}
        </div>

        {/* Clean Modal Pop-up for "Cara Kerja" */}
        {showHowItWorks && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-5">
            <div
              aria-hidden="true"
              onClick={() => setShowHowItWorks(false)}
              className="absolute inset-0 bg-fp-emerald-deep/40 backdrop-blur-[2px]"
            />
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="how-it-works-title"
              className="relative w-full max-w-sm rounded-[28px] bg-fp-surface p-6 text-left shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-brand text-[11px] font-semibold tracking-[0.18em] text-fp-gold">
                    FUTUREPATH
                  </p>
                  <h2
                    id="how-it-works-title"
                    className="mt-1 font-display text-xl font-medium text-fp-emerald"
                  >
                    Cara kerja eksplorasi
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setShowHowItWorks(false)}
                  aria-label="Tutup penjelasan"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-fp-ivory text-fp-emerald hover:bg-fp-border/60 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <ul className="mt-4 space-y-3 text-xs leading-relaxed text-fp-muted">
                <li>
                  <span className="font-semibold text-fp-emerald">
                    1. 6 skenario nyata (~2 menit)
                  </span>{" "}
                  — bukan kuesioner panjang atau tes psikologi kaku.
                </li>
                <li>
                  <span className="font-semibold text-fp-emerald">
                    2. Pertanyaan adaptif
                  </span>{" "}
                  — langkah 4–6 otomatis menyesuaikan jawaban yang kamu pilih sebelumnya.
                </li>
                <li>
                  <span className="font-semibold text-fp-emerald">
                    3. Transparan &amp; bisa dikoreksi
                  </span>{" "}
                  — setiap kesimpulan menyertakan bukti nyata dan bebas kamu tantang di halaman Skill.
                </li>
              </ul>

              <button
                type="button"
                onClick={startCountdown}
                className="mt-6 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-fp-emerald text-sm font-semibold text-fp-ivory hover:bg-fp-emerald-deep cursor-pointer"
              >
                <span>{hasProgress ? "Lanjutkan sekarang" : "Mulai sekarang"}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  // --- VIEW: FULLSCREEN 3-2-1 COUNTDOWN (Header & Bottom Dock hidden!) ---
  if (view === "countdown") {
    return (
      <div
        aria-live="polite"
        className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-fp-emerald text-fp-ivory"
      >
        <p className="font-brand text-xs font-semibold tracking-[0.22em] text-fp-gold">
          MODE FOKUS
        </p>
        <span
          key={countdown}
          className="animate-fp-pop mt-3 font-display text-[112px] font-semibold leading-none tabular-nums text-fp-ivory"
        >
          {countdown}
        </span>
        <p className="mt-4 text-sm font-light text-fp-ivory/75">
          Tidak ada jawaban benar atau salah. Jawab jujur sesuai dirimu.
        </p>
      </div>
    );
  }

  // --- VIEW: FULLSCREEN FOCUS SESSION (Header & Bottom Dock hidden!) ---
  if (view === "focus") {
    return (
      <div className="fixed inset-0 z-50 flex flex-col bg-fp-ivory text-fp-emerald-deep">
        {/* Minimal Focus Top Bar */}
        <div className="mx-auto w-full max-w-xl px-5 pt-5 pb-3 lg:max-w-2xl">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setView("intro")}
              aria-label="Keluar dari mode fokus"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-fp-surface text-fp-emerald shadow-[0_2px_10px_rgba(18,60,53,0.06)] hover:bg-fp-emerald hover:text-fp-ivory transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="h-2 flex-1 overflow-hidden rounded-full bg-fp-border/80">
              <div
                className="h-full rounded-full bg-fp-emerald transition-all duration-300"
                style={{ width: `${Math.max(12, progressPct)}%` }}
              />
            </div>

            <span className="min-w-[34px] text-right text-xs font-semibold tabular-nums text-fp-emerald">
              {currentQuestion.stepNumber}/{TOTAL_SCENARIO_STEPS}
            </span>

            <button
              type="button"
              onClick={() => setShowWhy((v) => !v)}
              aria-label="Kenapa pertanyaan ini muncul"
              aria-expanded={showWhy}
              className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors cursor-pointer ${
                showWhy
                  ? "bg-fp-emerald text-fp-ivory"
                  : "bg-fp-surface text-fp-muted shadow-[0_2px_10px_rgba(18,60,53,0.06)] hover:text-fp-emerald"
              }`}
            >
              <HelpCircle className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Centered Scenario Stage — fits effortlessly on 1 phone screen! */}
        <div className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center overflow-y-auto px-5 py-2 lg:max-w-2xl">
          {showWhy && (
            <p className="mb-3 rounded-2xl bg-fp-surface px-4 py-2.5 text-xs leading-relaxed text-fp-muted shadow-[0_2px_10px_rgba(18,60,53,0.05)]">
              <span className="font-semibold text-fp-emerald">Kenapa ditanya:</span>{" "}
              {currentQuestion.adaptation_reason}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-fp-surface px-3 py-1 text-[11px] font-medium text-fp-emerald shadow-[0_1px_6px_rgba(18,60,53,0.05)]">
              {currentQuestion.dimension}
            </span>
            {currentQuestion.isAiFollowup && (
              <span className="rounded-full bg-fp-gold/25 px-2.5 py-1 text-[11px] font-medium text-fp-emerald-deep">
                Adaptif AI
              </span>
            )}
          </div>

          <p className="mt-3 text-[13px] leading-relaxed text-fp-muted">
            {currentQuestion.scenario_context}
          </p>
          <h1 className="mt-1.5 font-display text-[22px] font-medium leading-[1.2] tracking-[-0.015em] text-fp-emerald sm:text-2xl">
            {currentQuestion.question_prompt}
          </h1>

          {/* Compact 2×2 Choice Grid */}
          <div className="mt-5 grid grid-cols-2 gap-2.5">
            {currentQuestion.options.map((opt) => {
              const active = selectedOptionId === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={loadingNext}
                  onClick={() => setSelectedOptionId(opt.id)}
                  className={`flex min-h-[112px] flex-col justify-between gap-2 rounded-2xl p-3.5 text-left transition-all cursor-pointer ${
                    active
                      ? "bg-fp-emerald text-fp-ivory shadow-[0_6px_18px_rgba(18,60,53,0.16)]"
                      : "bg-fp-surface text-fp-emerald-deep shadow-[0_2px_10px_rgba(18,60,53,0.04)] hover:bg-fp-surface/90"
                  }`}
                >
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                      active
                        ? "border-fp-gold bg-fp-gold text-fp-emerald-deep"
                        : "border-fp-emerald/30 bg-fp-ivory"
                    }`}
                  >
                    {active && <Check className="h-3 w-3 stroke-[2.8]" />}
                  </span>
                  <div>
                    <p className="text-[12.5px] font-medium leading-snug">
                      {opt.label}
                    </p>
                    {active && (
                      <p className="mt-1 text-[10.5px] leading-tight text-fp-gold-soft">
                        {opt.signal_hint}
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Progressive Optional Reason */}
          <div className="mt-3.5">
            {showReason ? (
              <input
                id="reflection"
                type="text"
                autoFocus
                maxLength={240}
                value={reflectionText}
                onChange={(e) => setReflectionText(e.target.value)}
                placeholder="Alasan singkat (opsional)..."
                className="h-10 w-full rounded-full bg-fp-surface px-4 text-xs text-fp-emerald-deep shadow-[0_2px_10px_rgba(18,60,53,0.05)] placeholder:text-fp-muted/65 focus:outline-none focus:ring-2 focus:ring-fp-emerald/20"
              />
            ) : (
              <button
                type="button"
                onClick={() => setShowReason(true)}
                className="inline-flex items-center gap-1.5 px-1 text-xs font-medium text-fp-muted hover:text-fp-emerald cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Tambah alasan (opsional)</span>
              </button>
            )}
          </div>

          {error && (
            <div
              role="alert"
              className="mt-3 rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800"
            >
              {error}
            </div>
          )}
        </div>

        {/* Sticky Bottom Focus CTA */}
        <div className="mx-auto w-full max-w-xl px-5 pt-2 pb-[max(1.25rem,env(safe-area-inset-bottom))] lg:max-w-2xl">
          <button
            type="button"
            disabled={!selectedOptionId || loadingNext}
            onClick={handleSubmitStep}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-fp-emerald px-5 text-sm font-semibold text-fp-ivory shadow-[0_6px_18px_rgba(18,60,53,0.16)] transition-colors hover:bg-fp-emerald-deep disabled:opacity-40 cursor-pointer"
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
      </div>
    );
  }

  // --- VIEW: READY TO ANALYZE (Symmetrical, zero cutoff above bottom dock!) ---
  if (view === "ready") {
    return (
      <div className="mx-auto max-w-md space-y-3.5 pt-2 sm:pt-6 lg:max-w-lg">
        <section className="rounded-[28px] bg-fp-surface px-6 py-7 text-center shadow-[0_6px_26px_rgba(18,60,53,0.06)]">
          <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-fp-emerald text-fp-gold shadow-[0_6px_18px_rgba(18,60,53,0.16)]">
            <Check className="h-5 w-5 stroke-[2.5]" />
          </span>

          <h1 className="mt-4 font-display text-[26px] font-medium leading-tight tracking-[-0.02em] text-fp-emerald">
            {TOTAL_SCENARIO_STEPS} Skenario Selesai
          </h1>
          <p className="mx-auto mt-1.5 max-w-[260px] text-xs font-light leading-relaxed text-fp-muted">
            {isDemo
              ? "Siap merangkum pola awal dari pilihan skenariomu."
              : "Jawabanmu tersimpan aman dan siap dirangkum."}
          </p>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800"
            >
              {error}
            </div>
          )}

          <button
            type="button"
            onClick={handleAnalyze}
            disabled={analyzing || history.length < 3}
            className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-fp-emerald px-6 text-sm font-semibold text-fp-ivory shadow-[0_6px_18px_rgba(18,60,53,0.16)] transition-colors hover:bg-fp-emerald-deep disabled:opacity-60 cursor-pointer"
          >
            {analyzing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>AI sedang memproses...</span>
              </>
            ) : (
              <>
                <span>Analisis Potensi</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleRestartFromScratch}
            disabled={analyzing}
            className="mt-3.5 inline-flex items-center justify-center gap-1.5 text-xs font-medium text-fp-muted transition-colors hover:text-fp-emerald disabled:opacity-50 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Mulai ulang</span>
          </button>
        </section>

        {history.length > 0 && (
          <section className="overflow-hidden rounded-[22px] bg-fp-surface shadow-[0_4px_18px_rgba(18,60,53,0.045)]">
            <button
              type="button"
              onClick={() => setShowSummary((v) => !v)}
              aria-expanded={showSummary}
              className="flex w-full items-center justify-between px-5 py-3.5 text-left transition-colors hover:bg-fp-ivory/40 cursor-pointer"
            >
              <span className="text-xs font-semibold text-fp-emerald">
                Ringkasan {history.length} pilihanmu
              </span>
              {showSummary ? (
                <ChevronUp className="h-4 w-4 text-fp-muted" />
              ) : (
                <ChevronDown className="h-4 w-4 text-fp-muted" />
              )}
            </button>

            {showSummary && (
              <ul className="space-y-2.5 border-t border-fp-border/60 px-4 py-4">
                {history.map((item) => (
                  <li
                    key={item.stepNumber}
                    className="flex items-start gap-3 text-left"
                  >
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-fp-ivory text-[10px] font-semibold tabular-nums text-fp-emerald">
                      {String(item.stepNumber).padStart(2, "0")}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-semibold text-fp-emerald">
                        {item.dimension}
                      </p>
                      <p className="mt-0.5 text-xs leading-relaxed text-fp-muted">
                        {item.selectedLabel}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </div>
    );
  }

  // --- VIEW: FRESH AI ANALYSIS SUMMARY (Compact, symmetrical & progressive disclosure!) ---
  if (analysisResult) {
    return (
      <div className="mx-auto max-w-xl space-y-4 pt-1 lg:max-w-3xl">
        {/* Compact Hero Summary Card */}
        <section className="rounded-[28px] bg-fp-emerald p-5 text-fp-ivory shadow-[0_12px_32px_rgba(18,60,53,0.16)] sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold tracking-[0.06em] text-fp-gold">
              Analisis selesai
            </span>
            <span className="text-[11px] tabular-nums text-fp-sky">
              {analysisResult.insights.length} insight ditemukan
            </span>
          </div>

          <h1 className="mt-1.5 font-display text-2xl font-medium leading-tight">
            Pola Awalmu
          </h1>
          <p className="mt-1.5 text-[13px] font-light leading-relaxed text-fp-ivory/85">
            {analysisResult.overall_pattern}
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <Link
              href="/skills"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-fp-gold px-5 text-xs font-semibold text-fp-emerald-deep transition-colors hover:bg-fp-gold-soft"
            >
              <span>Tinjau &amp; Tantang di Skill</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              onClick={handleRestartFromScratch}
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-fp-ivory/25 px-4 text-xs font-medium text-fp-ivory/85 hover:bg-fp-ivory/10 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Ulangi</span>
            </button>
          </div>

          <p className="mt-3 text-[10.5px] leading-relaxed text-fp-ivory/60">
            {analysisResult.disclaimer}
          </p>
        </section>

        {/* Clean Accordion Insight List (first item open by default, zero nested boxes!) */}
        <div className="space-y-2.5">
          {analysisResult.insights.map((ins, i) => {
            const badge = EVIDENCE_LABEL[ins.evidence_type];
            const isOpen = expandedInsightIdx === i;
            return (
              <article
                key={`${ins.title}-${i}`}
                className="overflow-hidden rounded-[22px] bg-fp-surface shadow-[0_3px_14px_rgba(18,60,53,0.045)]"
              >
                <button
                  type="button"
                  onClick={() => setExpandedInsightIdx(isOpen ? null : i)}
                  aria-expanded={isOpen}
                  className="flex w-full items-start justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-fp-ivory/35 cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                      <span className="text-[10.5px] text-fp-muted">
                        #{ins.evidence_step_numbers.join(", #")}
                      </span>
                    </div>
                    <h2 className="mt-1.5 font-display text-[16px] font-medium leading-snug text-fp-emerald">
                      {ins.title}
                    </h2>
                  </div>
                  <span className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-fp-ivory text-fp-muted">
                    {isOpen ? (
                      <ChevronUp className="h-4 w-4" />
                    ) : (
                      <ChevronDown className="h-4 w-4" />
                    )}
                  </span>
                </button>

                {isOpen && (
                  <div className="space-y-2.5 border-t border-fp-border/50 px-4 pt-3 pb-4">
                    <p className="text-[13px] leading-relaxed text-fp-emerald-deep/90">
                      {ins.summary}
                    </p>
                    <p className="border-l-2 border-fp-gold pl-3 text-xs leading-relaxed text-fp-muted">
                      <span className="font-semibold text-fp-emerald">Bukti:</span>{" "}
                      {ins.evidence_explanation}
                    </p>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </div>
    );
  }

  return null;
}

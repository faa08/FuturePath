"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import {
  ArrowRight,
  Bookmark,
  ChevronDown,
  ChevronUp,
  Compass,
  GitBranch,
  Loader2,
  FlaskConical,
  RefreshCw,
} from "lucide-react";
import type { CareerExplorationItem } from "@/lib/data/demo-profile";
import type { FutureSimulation } from "@/lib/schemas/ai";

export interface SavedSimulationRecord {
  id: string;
  created_at: string;
  simulation: FutureSimulation;
}

const PRESET_SCENARIOS = [
  {
    label: "Software vs Desain",
    pathA: "Software Engineering",
    pathB: "Product Design (UI/UX)",
  },
  {
    label: "Lokal vs Luar",
    pathA: "Kuliah di Indonesia",
    pathB: "Kuliah di Luar Negeri",
  },
  {
    label: "Usaha vs Kerja",
    pathA: "Bangun Usaha Sendiri",
    pathB: "Bekerja di Perusahaan",
  },
  {
    label: "Lead vs Spesialis",
    pathA: "Product / Project Manager",
    pathB: "Spesialis Teknis / Riset",
  },
];

const MATCH_BADGE: Record<
  "exploratory" | "promising" | "strong_signal",
  { label: string; className: string }
> = {
  strong_signal: { label: "Sinyal kuat", className: "bg-fp-emerald text-fp-ivory" },
  promising: {
    label: "Menarik dicoba",
    className: "bg-fp-gold/25 text-fp-emerald-deep",
  },
  exploratory: {
    label: "Eksploratif",
    className: "bg-fp-sky/30 text-fp-emerald-deep",
  },
};

interface ExploreWorkspaceProps {
  initialCareers: CareerExplorationItem[];
  initialSimulations: SavedSimulationRecord[];
  needsAssessment?: boolean;
}

export default function ExploreWorkspace({
  initialCareers,
  initialSimulations,
  needsAssessment = false,
}: ExploreWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<"simulator" | "careers">("simulator");

  // Simulator state
  const [pathA, setPathA] = useState("");
  const [pathB, setPathB] = useState("");
  const [activeSimPath, setActiveSimPath] = useState<"a" | "b">("a");
  const [simulating, setSimulating] = useState(false);
  const [simError, setSimError] = useState<string | null>(null);
  const [activeSim, setActiveSim] = useState<FutureSimulation | null>(
    initialSimulations[0]?.simulation ?? null
  );
  const [simHistory, setSimHistory] =
    useState<SavedSimulationRecord[]>(initialSimulations);

  // Careers state
  const [careers, setCareers] = useState<CareerExplorationItem[]>(initialCareers);
  const [expandedCareerId, setExpandedCareerId] = useState<string | null>(
    initialCareers[0]?.id ?? null
  );
  const [generatingCareers, setGeneratingCareers] = useState(false);
  const [careerError, setCareerError] = useState<string | null>(null);

  const runSimulation = async (e?: FormEvent, customA?: string, customB?: string) => {
    e?.preventDefault();
    const finalA = (customA ?? pathA).trim();
    const finalB = (customB ?? pathB).trim();
    if (finalA.length < 2 || finalB.length < 2) {
      setSimError("Isi kedua jalur yang ingin kamu bandingkan ya.");
      return;
    }

    setSimError(null);
    setSimulating(true);
    try {
      const res = await fetch("/api/ai/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pathA: finalA, pathB: finalB }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSimError(data.error || "Simulasi belum berhasil. Coba ulangi lagi.");
        return;
      }

      const sim = data.simulation as FutureSimulation;
      setActiveSim(sim);
      setActiveSimPath("a");
      setSimHistory((prev) => [
        { id: data.id, created_at: new Date().toISOString(), simulation: sim },
        ...prev,
      ]);
    } catch {
      setSimError("Koneksi terputus saat menjalankan simulasi. Coba lagi.");
    } finally {
      setSimulating(false);
    }
  };

  const handleGenerateCareers = async () => {
    setCareerError(null);
    setGeneratingCareers(true);
    try {
      const res = await fetch("/api/ai/careers/generate", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setCareerError(data.error || "Gagal memperbarui rekomendasi karier.");
        return;
      }
      const nextCareers = data.careers as CareerExplorationItem[];
      setCareers(nextCareers);
      setExpandedCareerId(nextCareers[0]?.id ?? null);
    } catch {
      setCareerError("Koneksi terputus saat AI menyusun rekomendasi.");
    } finally {
      setGeneratingCareers(false);
    }
  };

  const handleToggleSaveCareer = async (career: CareerExplorationItem) => {
    const nextSaved = !career.user_saved;
    setCareers((prev) =>
      prev.map((c) => (c.id === career.id ? { ...c, user_saved: nextSaved } : c))
    );
    try {
      const res = await fetch(`/api/careers/${career.id}/save`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_saved: nextSaved }),
      });
      if (!res.ok) throw new Error();
    } catch {
      setCareers((prev) =>
        prev.map((c) => (c.id === career.id ? { ...c, user_saved: career.user_saved } : c))
      );
    }
  };

  const maxLearningMonths = activeSim
    ? Math.max(
        activeSim.path_a.learning_time_months.max,
        activeSim.path_b.learning_time_months.max,
        1
      )
    : 1;

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-fp-muted">
            Tahap 3 dari 4 · Skenario &amp; pilihan, bukan vonis pasti
          </p>
          <h1 className="mt-1 font-display text-2xl font-medium tracking-[-0.02em] text-fp-emerald sm:text-3xl">
            Eksplorasi &amp; What-If Simulator
          </h1>
        </div>

        <div className="grid w-full grid-cols-2 rounded-full bg-fp-surface p-1 shadow-[0_4px_16px_rgba(18,60,53,0.05)] sm:w-auto">
          <button
            type="button"
            onClick={() => setActiveTab("simulator")}
            className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-full px-4 text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === "simulator"
                ? "bg-fp-emerald text-fp-ivory"
                : "text-fp-muted hover:text-fp-emerald"
            }`}
          >
            <GitBranch className="h-3.5 w-3.5" />
            <span>What-If</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("careers")}
            className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-full px-4 text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === "careers"
                ? "bg-fp-emerald text-fp-ivory"
                : "text-fp-muted hover:text-fp-emerald"
            }`}
          >
            <Compass className="h-3.5 w-3.5" />
            <span>Arah Karier ({careers.length})</span>
          </button>
        </div>
      </section>

      {/* ================================================================
          TAB 1: FUTURE SIMULATOR — "WHAT IF"
          ================================================================ */}
      {activeTab === "simulator" && (
        <div className="space-y-5">
          {/* Scenario Builder Card */}
          <form
            onSubmit={runSimulation}
            className="space-y-4 rounded-[28px] bg-fp-surface p-5 shadow-[0_8px_28px_rgba(18,60,53,0.06)]"
          >
            <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
              {PRESET_SCENARIOS.map((preset) => {
                const isSelected =
                  pathA.trim() === preset.pathA && pathB.trim() === preset.pathB;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setPathA(preset.pathA);
                      setPathB(preset.pathB);
                      setSimError(null);
                    }}
                    className={`h-9 truncate rounded-full px-3 text-[11.5px] font-medium transition-colors cursor-pointer sm:px-3.5 ${
                      isSelected
                        ? "bg-fp-emerald text-fp-ivory shadow-[0_4px_12px_rgba(18,60,53,0.14)]"
                        : "bg-fp-ivory/80 text-fp-emerald hover:bg-fp-ivory"
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-11 sm:items-end">
              <div className="sm:col-span-5">
                <label
                  htmlFor="path-a"
                  className="mb-1 block text-xs font-medium text-fp-emerald"
                >
                  Jalur A
                </label>
                <input
                  id="path-a"
                  type="text"
                  value={pathA}
                  onChange={(e) => setPathA(e.target.value)}
                  placeholder="Contoh: Software Engineering"
                  className="h-11 w-full rounded-xl border border-fp-border bg-fp-ivory/50 px-3.5 text-sm focus:border-fp-emerald focus:bg-fp-surface focus:outline-none"
                />
              </div>

              <div className="hidden justify-center pb-3 text-xs font-semibold text-fp-muted sm:flex sm:col-span-1">
                vs
              </div>

              <div className="sm:col-span-5">
                <label
                  htmlFor="path-b"
                  className="mb-1 block text-xs font-medium text-fp-emerald"
                >
                  Jalur B
                </label>
                <input
                  id="path-b"
                  type="text"
                  value={pathB}
                  onChange={(e) => setPathB(e.target.value)}
                  placeholder="Contoh: Product Design"
                  className="h-11 w-full rounded-xl border border-fp-border bg-fp-ivory/50 px-3.5 text-sm focus:border-fp-emerald focus:bg-fp-surface focus:outline-none"
                />
              </div>
            </div>

            {simError && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800"
              >
                {simError}
              </div>
            )}

            <button
              type="submit"
              disabled={simulating}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-fp-emerald px-6 text-sm font-semibold text-fp-ivory transition-colors hover:bg-fp-emerald-deep disabled:opacity-60 sm:w-auto cursor-pointer"
            >
              {simulating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>AI menyusun simulasi...</span>
                </>
              ) : (
                <>
                  <GitBranch className="h-4 w-4 text-fp-gold" />
                  <span>Bandingkan Kedua Jalur</span>
                </>
              )}
            </button>
          </form>

          {/* Active Simulation Output (Opsi A: Segmented Toggle on mobile, Side-by-Side on desktop) */}
          {activeSim ? (
            <div className="space-y-4">
              {/* Compact Emerald Summary Banner */}
              <section className="rounded-[28px] bg-fp-emerald p-5 text-fp-ivory shadow-[0_10px_28px_rgba(18,60,53,0.14)] sm:p-6">
                <p className="text-[11px] font-medium text-fp-gold">
                  Hasil Simulasi
                </p>
                <h2 className="mt-1 font-display text-lg font-medium leading-snug sm:text-xl">
                  {activeSim.scenario_question}
                </h2>
                <p className="mt-2 text-[13px] font-light leading-relaxed text-fp-ivory/85">
                  {activeSim.comparison_summary}
                </p>
                <p className="mt-3 border-l-2 border-fp-gold pl-3 text-xs leading-relaxed text-fp-ivory/95">
                  <span className="font-semibold text-fp-gold">Tanya dirimu:</span>{" "}
                  {activeSim.key_decision_question}
                </p>
                <p className="mt-3 text-[10.5px] leading-relaxed text-fp-ivory/60">
                  {activeSim.uncertainty_disclaimer}
                </p>
              </section>

              {/* Compact Pure-CSS Learning Time Bars (zero Recharts box/outline) */}
              <section className="rounded-[24px] bg-fp-surface px-5 py-4 shadow-[0_6px_22px_rgba(18,60,53,0.05)]">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold text-fp-emerald">
                    Perkiraan Waktu Belajar Awal
                  </h3>
                  <span className="text-[10.5px] text-fp-muted">dalam bulan</span>
                </div>

                <div className="mt-3 space-y-2.5">
                  {[
                    {
                      key: "a" as const,
                      label: activeSim.path_a.title,
                      min: activeSim.path_a.learning_time_months.min,
                      max: activeSim.path_a.learning_time_months.max,
                      trackClass: "bg-fp-emerald/35",
                      fillClass: "bg-fp-emerald",
                    },
                    {
                      key: "b" as const,
                      label: activeSim.path_b.title,
                      min: activeSim.path_b.learning_time_months.min,
                      max: activeSim.path_b.learning_time_months.max,
                      trackClass: "bg-fp-sky/40",
                      fillClass: "bg-fp-sky",
                    },
                  ].map((item) => {
                    const widthPct = Math.max(
                      12,
                      Math.round((item.max / maxLearningMonths) * 100)
                    );
                    const minPct = Math.min(
                      100,
                      Math.round((item.min / item.max) * 100)
                    );
                    return (
                      <div key={item.key} className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="truncate font-medium text-fp-emerald-deep">
                            {item.label}
                          </span>
                          <span className="shrink-0 font-semibold text-fp-emerald">
                            {item.min}–{item.max} bln
                          </span>
                        </div>
                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-fp-ivory">
                          <div
                            className={`relative h-full rounded-full ${item.trackClass}`}
                            style={{ width: `${widthPct}%` }}
                          >
                            <div
                              className={`h-full rounded-full ${item.fillClass}`}
                              style={{ width: `${minPct}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Mobile Segmented Toggle: Jalur A vs Jalur B */}
              <div className="grid grid-cols-2 gap-1 rounded-full bg-fp-surface p-1 shadow-[0_4px_16px_rgba(18,60,53,0.06)] lg:hidden">
                {[
                  { id: "a" as const, tag: "Jalur A", title: activeSim.path_a.title },
                  { id: "b" as const, tag: "Jalur B", title: activeSim.path_b.title },
                ].map((tab) => {
                  const active = activeSimPath === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveSimPath(tab.id)}
                      className={`flex h-10 flex-col items-center justify-center rounded-full px-3 transition-colors cursor-pointer ${
                        active
                          ? "bg-fp-emerald text-fp-ivory"
                          : "text-fp-muted hover:text-fp-emerald"
                      }`}
                    >
                      <span className="max-w-full truncate text-xs font-semibold">
                        {tab.title}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Clean Borderless Path Cards (toggle on mobile, side-by-side on desktop) */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {[
                  {
                    id: "a" as const,
                    path: activeSim.path_a,
                    label: "Jalur A",
                    dot: "bg-fp-emerald",
                  },
                  {
                    id: "b" as const,
                    path: activeSim.path_b,
                    label: "Jalur B",
                    dot: "bg-fp-sky",
                  },
                ].map(({ id, path, label, dot }) => (
                  <article
                    key={id}
                    className={`${
                      activeSimPath === id ? "flex" : "hidden lg:flex"
                    } flex-col space-y-4 rounded-[28px] bg-fp-surface p-5 shadow-[0_8px_28px_rgba(18,60,53,0.06)]`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className={`h-2 w-2 rounded-full ${dot}`} />
                        <span className="text-[11px] font-semibold text-fp-muted">
                          {label} · {path.learning_time_months.min}–{path.learning_time_months.max} bulan
                        </span>
                      </div>
                      <h3 className="mt-1 font-display text-xl font-medium text-fp-emerald">
                        {path.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-fp-muted">
                        {path.tagline}
                      </p>
                    </div>

                    <div>
                      <p className="text-[11px] font-semibold text-fp-emerald">
                        Skill yang dibutuhkan
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {path.required_skills.map((sk) => (
                          <span
                            key={sk}
                            className="rounded-full bg-fp-ivory px-2.5 py-0.5 text-[11px] text-fp-emerald-deep"
                          >
                            {sk}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3.5 border-t border-fp-ivory pt-3.5 text-xs sm:grid-cols-2">
                      <div>
                        <p className="font-semibold text-fp-emerald">Peluang</p>
                        <ul className="mt-1.5 space-y-1.5 text-fp-muted">
                          {path.opportunities.map((o) => (
                            <li key={o} className="flex gap-2">
                              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-fp-emerald" />
                              <span>{o}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <p className="font-semibold text-fp-emerald">Tantangan</p>
                        <ul className="mt-1.5 space-y-1.5 text-fp-muted">
                          {path.challenges.map((c) => (
                            <li key={c} className="flex gap-2">
                              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-fp-gold" />
                              <span>{c}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="space-y-1 border-t border-fp-ivory pt-3 text-xs text-fp-muted">
                      <p>
                        <span className="font-semibold text-fp-emerald">Pendidikan:</span>{" "}
                        {path.education_requirements.join(", ")}
                      </p>
                      <p>
                        <span className="font-semibold text-fp-emerald">Alternatif:</span>{" "}
                        {path.alternative_routes.join(", ")}
                      </p>
                    </div>

                    <div className="mt-auto rounded-2xl bg-fp-gold/15 p-3.5 text-xs">
                      <p className="inline-flex items-center gap-1.5 font-semibold text-fp-emerald-deep">
                        <FlaskConical className="h-3.5 w-3.5 text-fp-emerald" />
                        <span>Tes 7 hari pertama</span>
                      </p>
                      <p className="mt-1 leading-relaxed text-fp-emerald-deep/90">
                        {path.first_7_day_test}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          ) : (
            <div className="rounded-[24px] bg-fp-surface p-6 text-center text-sm text-fp-muted shadow-[0_6px_22px_rgba(18,60,53,0.05)]">
              Pilih skenario cepat di atas atau tulis dua jalurmu sendiri,
              lalu tekan <strong>Bandingkan Kedua Jalur</strong>.
            </div>
          )}

          {/* Previous Simulations — Single-Row Swipeable Strip */}
          {simHistory.length > 1 && (
            <section className="space-y-2">
              <h3 className="px-1 text-xs font-semibold text-fp-muted">
                Riwayat simulasi
              </h3>
              <div className="no-scrollbar flex items-center gap-2 overflow-x-auto py-0.5">
                {simHistory.slice(0, 6).map((rec) => {
                  const isCurrent =
                    activeSim?.scenario_question ===
                    rec.simulation.scenario_question;
                  return (
                    <button
                      key={rec.id}
                      type="button"
                      onClick={() => {
                        setActiveSim(rec.simulation);
                        setActiveSimPath("a");
                      }}
                      className={`h-9 shrink-0 whitespace-nowrap rounded-full px-3.5 text-xs font-medium transition-colors cursor-pointer ${
                        isCurrent
                          ? "bg-fp-emerald text-fp-ivory"
                          : "bg-fp-surface text-fp-emerald shadow-[0_2px_10px_rgba(18,60,53,0.05)] hover:bg-fp-ivory"
                      }`}
                    >
                      {rec.simulation.path_a.title} vs {rec.simulation.path_b.title}
                    </button>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}

      {/* ================================================================
          TAB 2: CAREER EXPLORATION (CLEAN BORDERLESS ACCORDION)
          ================================================================ */}
      {activeTab === "careers" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[24px] bg-fp-surface px-5 py-4 shadow-[0_6px_22px_rgba(18,60,53,0.05)]">
            <p className="max-w-lg text-xs leading-relaxed text-fp-muted">
              Bandingkan beberapa arah dari pola skill &amp; koreksi insightmu — bukan memaksa 1 profesi.
            </p>
            <button
              type="button"
              disabled={generatingCareers}
              onClick={handleGenerateCareers}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-fp-emerald px-4 text-xs font-semibold text-fp-ivory hover:bg-fp-emerald-deep disabled:opacity-60 cursor-pointer"
            >
              {generatingCareers ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Menyusun...</span>
                </>
              ) : (
                <>
                  <RefreshCw className="h-3.5 w-3.5 text-fp-gold" />
                  <span>Perbarui AI</span>
                </>
              )}
            </button>
          </div>

          {careerError && (
            <div
              role="alert"
              className="rounded-2xl bg-red-50 px-4 py-3 text-xs text-red-800"
            >
              {careerError}
            </div>
          )}

          {needsAssessment && (
            <div className="flex flex-col gap-3 rounded-[24px] bg-fp-emerald p-5 text-fp-ivory shadow-[0_8px_24px_rgba(18,60,53,0.14)] sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-[11px] font-medium text-fp-gold">
                  Langkah awal
                </p>
                <p className="mt-0.5 text-sm font-semibold">
                  Isi Kenali Diri dulu biar rekomendasi akurat
                </p>
                <p className="mt-0.5 text-xs font-light text-fp-ivory/80">
                  Cukup 6 skenario singkat sebelum AI memetakan arah karier yang cocok untukmu.
                </p>
              </div>
              <Link
                href="/discover"
                className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-full bg-fp-gold px-5 text-xs font-semibold text-fp-emerald-deep hover:bg-fp-gold-soft"
              >
                <span>Mulai Kenali Diri</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}

          {careers.length === 0 ? (
            !needsAssessment && (
              <div className="rounded-[24px] bg-fp-surface p-6 text-center text-sm text-fp-muted shadow-[0_6px_22px_rgba(18,60,53,0.05)]">
                Belum ada arah karier. Tekan <strong>Perbarui AI</strong> di atas
                untuk menyusun dari profilmu.
              </div>
            )
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
              {careers.map((career) => {
                const badge = MATCH_BADGE[career.match_signal];
                const expanded = expandedCareerId === career.id;

                return (
                  <article
                    key={career.id}
                    className="rounded-[24px] bg-fp-surface p-5 shadow-[0_8px_28px_rgba(18,60,53,0.06)]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedCareerId((prev) =>
                            prev === career.id ? null : career.id
                          )
                        }
                        className="min-w-0 flex-1 text-left cursor-pointer"
                      >
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                        <h2 className="mt-2 font-display text-lg font-medium leading-snug text-fp-emerald sm:text-xl">
                          {career.title}
                        </h2>
                        <p className="mt-1 text-xs leading-relaxed text-fp-muted">
                          {career.overview}
                        </p>
                      </button>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleToggleSaveCareer(career)}
                          aria-label={career.user_saved ? "Hapus simpanan" : "Simpan karier"}
                          className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors cursor-pointer ${
                            career.user_saved
                              ? "bg-fp-gold/25 text-fp-emerald-deep"
                              : "bg-fp-ivory/80 text-fp-muted hover:text-fp-emerald"
                          }`}
                        >
                          <Bookmark
                            className={`h-4 w-4 ${career.user_saved ? "fill-current" : ""}`}
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedCareerId((prev) =>
                              prev === career.id ? null : career.id
                            )
                          }
                          aria-label={expanded ? "Tutup detail" : "Buka detail"}
                          className="flex h-9 w-9 items-center justify-center rounded-full bg-fp-ivory/80 text-fp-muted hover:text-fp-emerald cursor-pointer"
                        >
                          {expanded ? (
                            <ChevronUp className="h-4 w-4" />
                          ) : (
                            <ChevronDown className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    {expanded && (
                      <div className="mt-4 space-y-3.5 border-t border-fp-ivory pt-4 text-xs">
                        <p className="leading-relaxed text-fp-emerald-deep">
                          <span className="font-semibold text-fp-emerald">
                            Mengapa cocok:
                          </span>{" "}
                          {career.why_match}
                        </p>

                        <div className="space-y-2.5">
                          <div>
                            <p className="text-[11px] font-semibold text-fp-emerald">
                              Skill relevan
                            </p>
                            <div className="mt-1 flex flex-wrap gap-1.5">
                              {career.relevant_skills.map((sk) => (
                                <span
                                  key={sk}
                                  className="rounded-full bg-fp-ivory px-2.5 py-0.5 text-[11px] text-fp-emerald-deep"
                                >
                                  {sk}
                                </span>
                              ))}
                            </div>
                          </div>
                          <div>
                            <p className="text-[11px] font-semibold text-fp-emerald">
                              Perlu dikembangkan
                            </p>
                            <div className="mt-1 flex flex-wrap gap-1.5">
                              {career.skills_to_develop.map((sk) => (
                                <span
                                  key={sk}
                                  className="rounded-full bg-fp-sky/25 px-2.5 py-0.5 text-[11px] text-fp-emerald-deep"
                                >
                                  {sk}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>

                        <div className="space-y-1 border-t border-fp-ivory pt-3 text-fp-muted">
                          <p>
                            <span className="font-semibold text-fp-emerald">
                              Pendidikan:
                            </span>{" "}
                            {career.education_paths.join(" · ")}
                          </p>
                          <p>
                            <span className="font-semibold text-fp-emerald">
                              Alternatif:
                            </span>{" "}
                            {career.alternative_paths.join(" · ")}
                          </p>
                        </div>

                        {career.tradeoffs.length > 0 && (
                          <div className="border-t border-fp-ivory pt-3">
                            <p className="text-[11px] font-semibold text-fp-emerald">
                              Kompromi
                            </p>
                            <ul className="mt-1.5 space-y-1 text-fp-muted">
                              {career.tradeoffs.map((t) => (
                                <li key={t.aspect} className="flex gap-2">
                                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-fp-gold" />
                                  <span>
                                    <span className="font-medium text-fp-emerald-deep">
                                      {t.aspect}:
                                    </span>{" "}
                                    {t.note}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        <div className="flex flex-col gap-2.5 rounded-2xl bg-fp-gold/15 p-3.5 sm:flex-row sm:items-center sm:justify-between">
                          <div>
                            <p className="font-semibold text-fp-emerald-deep">
                              Eksperimen 7 hari
                            </p>
                            <p className="mt-0.5 leading-relaxed text-fp-emerald-deep/90">
                              {career.real_world_experiment}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const other =
                                careers.find((c) => c.id !== career.id)?.title ??
                                "Alternatif lain";
                              setPathA(career.title);
                              setPathB(other);
                              setActiveTab("simulator");
                              setActiveSimPath("a");
                              runSimulation(undefined, career.title, other);
                            }}
                            className="inline-flex h-9 shrink-0 items-center justify-center rounded-full bg-fp-emerald px-4 text-[11px] font-semibold text-fp-ivory hover:bg-fp-emerald-deep cursor-pointer"
                          >
                            Simulasikan What-If
                          </button>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

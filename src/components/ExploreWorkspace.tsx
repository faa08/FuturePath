"use client";

import { useState, type FormEvent } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Tooltip,
  CartesianGrid,
} from "recharts";
import {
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
    label: "Kuliah Lokal vs Luar Negeri",
    pathA: "Kuliah di Indonesia",
    pathB: "Kuliah di Luar Negeri",
  },
  {
    label: "Wirausaha vs Karier Korporat",
    pathA: "Bangun Usaha Sendiri",
    pathB: "Bekerja di Perusahaan",
  },
  {
    label: "Fokus Kepemimpinan vs Spesialis",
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
}

export default function ExploreWorkspace({
  initialCareers,
  initialSimulations,
}: ExploreWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<"simulator" | "careers">("simulator");

  // Simulator state
  const [pathA, setPathA] = useState("Software Engineering");
  const [pathB, setPathB] = useState("Product Design (UI/UX)");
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

  const rampChartData = activeSim
    ? [
        {
          name: activeSim.path_a.title,
          min: activeSim.path_a.learning_time_months.min,
          max: activeSim.path_a.learning_time_months.max,
        },
        {
          name: activeSim.path_b.title,
          min: activeSim.path_b.learning_time_months.min,
          max: activeSim.path_b.learning_time_months.max,
        },
      ]
    : [];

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

        <div className="grid w-full grid-cols-2 rounded-xl border border-fp-border bg-fp-surface p-1 sm:w-auto">
          <button
            type="button"
            onClick={() => setActiveTab("simulator")}
            className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-lg px-4 text-xs font-semibold transition-colors cursor-pointer ${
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
            className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-lg px-4 text-xs font-semibold transition-colors cursor-pointer ${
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
            className="rounded-2xl border border-fp-border bg-fp-surface p-5 space-y-4"
          >
            <div className="flex flex-wrap gap-1.5">
              {PRESET_SCENARIOS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setPathA(preset.pathA);
                    setPathB(preset.pathB);
                    setSimError(null);
                  }}
                  className="rounded-full border border-fp-border bg-fp-ivory/70 px-3 py-1 text-[11px] font-medium text-fp-emerald transition-colors hover:border-fp-emerald/45 cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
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
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-fp-emerald px-5 text-sm font-semibold text-fp-ivory transition-colors hover:bg-fp-emerald-deep disabled:opacity-60 sm:w-auto cursor-pointer"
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

          {/* Active Side-by-Side Simulation Output */}
          {activeSim ? (
            <div className="space-y-4">
              {/* Summary & Disclaimer Banner */}
              <section className="rounded-2xl bg-fp-emerald p-5 text-fp-ivory">
                <p className="text-xs font-medium text-fp-gold">
                  Hasil Simulasi Skenario
                </p>
                <h2 className="mt-1 font-display text-xl font-medium">
                  {activeSim.scenario_question}
                </h2>
                <p className="mt-2 text-sm font-light leading-relaxed text-fp-ivory/85">
                  {activeSim.comparison_summary}
                </p>
                <p className="mt-3 rounded-xl bg-fp-ivory/10 px-3.5 py-2 text-xs text-fp-ivory">
                  <span className="font-semibold text-fp-gold">
                    Pertanyaan kunci:
                  </span>{" "}
                  {activeSim.key_decision_question}
                </p>
                <p className="mt-2.5 text-[11px] text-fp-ivory/65">
                  {activeSim.uncertainty_disclaimer}
                </p>
              </section>

              {/* Learning Time Visual Comparison (Recharts) */}
              <section className="rounded-2xl border border-fp-border bg-fp-surface p-5">
                <h3 className="text-sm font-semibold text-fp-emerald">
                  Perkiraan Waktu Belajar Awal (Bulan)
                </h3>
                <p className="mt-0.5 text-xs text-fp-muted">
                  Rentang realistis dari pemula sampai nyaman mengerjakan proyek nyata.
                </p>
                <div className="mt-3 h-40 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={rampChartData}
                      layout="vertical"
                      margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#DFD8C8" horizontal={false} />
                      <XAxis type="number" tick={{ fontSize: 11, fill: "#4A5D59" }} unit=" bln" />
                      <YAxis
                        type="category"
                        dataKey="name"
                        width={120}
                        tick={{ fontSize: 11, fill: "#123C35", fontWeight: 500 }}
                      />
                      <Tooltip
                        formatter={(val, name) => [
                          `${val} bulan`,
                          name === "min" ? "Paling cepat" : "Rata-rata nyaman",
                        ]}
                        contentStyle={{
                          backgroundColor: "#F5F1E8",
                          borderColor: "#DFD8C8",
                          borderRadius: "10px",
                          fontSize: "12px",
                        }}
                      />
                      <Bar dataKey="min" name="min" fill="#77C9E8" radius={[0, 6, 6, 0]} />
                      <Bar dataKey="max" name="max" fill="#123C35" radius={[0, 6, 6, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </section>

              {/* Side-by-Side Path Cards */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {[
                  { path: activeSim.path_a, label: "Jalur A", accent: "border-fp-emerald/45" },
                  { path: activeSim.path_b, label: "Jalur B", accent: "border-fp-gold" },
                ].map(({ path, label, accent }) => (
                  <article
                    key={label}
                    className={`flex flex-col rounded-2xl border ${accent} bg-fp-surface p-5 space-y-3.5`}
                  >
                    <div>
                      <span className="text-[11px] font-semibold text-fp-muted">
                        {label} · {path.learning_time_months.min}–{path.learning_time_months.max} bulan
                      </span>
                      <h3 className="mt-0.5 font-display text-xl font-medium text-fp-emerald">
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

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
                      <div className="rounded-xl bg-fp-ivory/75 p-3">
                        <p className="font-semibold text-fp-emerald">Peluang</p>
                        <ul className="mt-1.5 space-y-1 text-fp-muted list-disc pl-4">
                          {path.opportunities.map((o) => (
                            <li key={o}>{o}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="rounded-xl bg-fp-ivory/75 p-3">
                        <p className="font-semibold text-fp-emerald">Tantangan</p>
                        <ul className="mt-1.5 space-y-1 text-fp-muted list-disc pl-4">
                          {path.challenges.map((c) => (
                            <li key={c}>{c}</li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="text-xs text-fp-muted space-y-1">
                      <p>
                        <span className="font-semibold text-fp-emerald">Jalur pendidikan:</span>{" "}
                        {path.education_requirements.join(", ")}
                      </p>
                      <p>
                        <span className="font-semibold text-fp-emerald">Rute alternatif:</span>{" "}
                        {path.alternative_routes.join(", ")}
                      </p>
                    </div>

                    <div className="mt-auto rounded-xl border border-fp-gold/50 bg-fp-gold/10 p-3 text-xs">
                      <p className="inline-flex items-center gap-1.5 font-semibold text-fp-emerald-deep">
                        <FlaskConical className="h-3.5 w-3.5 text-fp-gold" />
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
            <div className="rounded-2xl border border-dashed border-fp-border bg-fp-surface p-6 text-center text-sm text-fp-muted">
              Pilih salah satu skenario cepat di atas atau tulis dua jalurmu sendiri,
              lalu tekan <strong>Bandingkan Kedua Jalur</strong>.
            </div>
          )}

          {/* Previous Simulations Strip */}
          {simHistory.length > 1 && (
            <section className="space-y-2">
              <h3 className="text-xs font-semibold text-fp-muted">
                Riwayat simulasi tersimpan
              </h3>
              <div className="flex flex-wrap gap-2">
                {simHistory.slice(0, 5).map((rec) => (
                  <button
                    key={rec.id}
                    type="button"
                    onClick={() => setActiveSim(rec.simulation)}
                    className="rounded-xl border border-fp-border bg-fp-surface px-3 py-1.5 text-xs font-medium text-fp-emerald hover:border-fp-emerald/45 cursor-pointer"
                  >
                    {rec.simulation.path_a.title} vs {rec.simulation.path_b.title}
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* ================================================================
          TAB 2: CAREER EXPLORATION (MULTI-OPTION + TRADE-OFFS)
          ================================================================ */}
      {activeTab === "careers" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-fp-border bg-fp-surface p-4">
            <p className="max-w-lg text-xs leading-relaxed text-fp-muted">
              Kami tidak memaksamu memilih 1 profesi. Bandingkan beberapa kemungkinan
              berdasarkan pola skill &amp; koreksi insight terbarumu.
            </p>
            <button
              type="button"
              disabled={generatingCareers}
              onClick={handleGenerateCareers}
              className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl bg-fp-emerald px-4 text-xs font-semibold text-fp-ivory hover:bg-fp-emerald-deep disabled:opacity-60 cursor-pointer"
            >
              {generatingCareers ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>AI menyusun opsi...</span>
                </>
              ) : (
                <>
                  <RefreshCw className="h-3.5 w-3.5 text-fp-gold" />
                  <span>Perbarui Rekomendasi AI</span>
                </>
              )}
            </button>
          </div>

          {careerError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800"
            >
              {careerError}
            </div>
          )}

          {careers.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-fp-border bg-fp-surface p-6 text-center text-sm text-fp-muted">
              Belum ada arah karier. Tekan <strong>Perbarui Rekomendasi AI</strong> di
              atas untuk membuatnya dari profilmu.
            </div>
          ) : (
            <div className="space-y-3">
              {careers.map((career) => {
                const badge = MATCH_BADGE[career.match_signal];
                const expanded = expandedCareerId === career.id;

                return (
                  <article
                    key={career.id}
                    className="rounded-2xl border border-fp-border bg-fp-surface p-5"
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
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-medium ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                        <h2 className="mt-2 font-display text-xl font-medium text-fp-emerald">
                          {career.title}
                        </h2>
                        <p className="mt-1 text-sm font-light leading-relaxed text-fp-muted">
                          {career.overview}
                        </p>
                      </button>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleToggleSaveCareer(career)}
                          aria-label={career.user_saved ? "Hapus simpanan" : "Simpan karier"}
                          className={`flex h-9 w-9 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                            career.user_saved
                              ? "border-fp-gold bg-fp-gold/20 text-fp-emerald-deep"
                              : "border-fp-border text-fp-muted hover:text-fp-emerald"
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
                          className="flex h-9 w-9 items-center justify-center rounded-lg border border-fp-border text-fp-muted hover:text-fp-emerald cursor-pointer"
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
                      <div className="mt-4 space-y-3 border-t border-fp-border pt-4 text-xs">
                        <p className="leading-relaxed text-fp-emerald-deep">
                          <span className="font-semibold text-fp-emerald">
                            Mengapa mungkin cocok:
                          </span>{" "}
                          {career.why_match}
                        </p>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <div className="rounded-xl bg-fp-ivory/75 p-3">
                            <p className="font-semibold text-fp-emerald">
                              Skill relevan
                            </p>
                            <p className="mt-1 text-fp-muted">
                              {career.relevant_skills.join(", ")}
                            </p>
                          </div>
                          <div className="rounded-xl bg-fp-ivory/75 p-3">
                            <p className="font-semibold text-fp-emerald">
                              Perlu dikembangkan
                            </p>
                            <p className="mt-1 text-fp-muted">
                              {career.skills_to_develop.join(", ")}
                            </p>
                          </div>
                        </div>

                        <div className="space-y-1 text-fp-muted">
                          <p>
                            <span className="font-semibold text-fp-emerald">
                              Jalur pendidikan:
                            </span>{" "}
                            {career.education_paths.join(" · ")}
                          </p>
                          <p>
                            <span className="font-semibold text-fp-emerald">
                              Alternatif lain:
                            </span>{" "}
                            {career.alternative_paths.join(" · ")}
                          </p>
                        </div>

                        {career.tradeoffs.length > 0 && (
                          <div className="rounded-xl bg-fp-ivory/75 p-3">
                            <p className="font-semibold text-fp-emerald">
                              Kompromi (Trade-offs)
                            </p>
                            <ul className="mt-1.5 space-y-1 text-fp-muted">
                              {career.tradeoffs.map((t) => (
                                <li key={t.aspect}>
                                  <span className="font-medium text-fp-emerald-deep">
                                    {t.aspect}:
                                  </span>{" "}
                                  {t.note}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        <div className="flex flex-col gap-2 rounded-xl border border-fp-gold/55 bg-fp-gold/10 p-3 sm:flex-row sm:items-center sm:justify-between">
                          <div>
                            <p className="font-semibold text-fp-emerald-deep">
                              Eksperimen 7 hari
                            </p>
                            <p className="mt-0.5 text-fp-emerald-deep/90">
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
                              runSimulation(undefined, career.title, other);
                            }}
                            className="inline-flex h-9 shrink-0 items-center justify-center rounded-lg bg-fp-emerald px-3.5 text-[11px] font-semibold text-fp-ivory hover:bg-fp-emerald-deep cursor-pointer"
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

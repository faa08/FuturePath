"use client";

import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import {
  Check,
  MessageSquareWarning,
  Plus,
  Trash2,
  Loader2,
  ArrowRight,
  Layers,
  Compass,
} from "lucide-react";
import type { PotentialInsightItem, SkillItem } from "@/lib/data/demo-profile";
import type { EvidenceType, SkillCategory, SkillStatus } from "@/lib/schemas/ai";

const CATEGORY_LABELS: Record<SkillCategory, string> = {
  technical: "Teknis",
  creative: "Kreatif",
  communication: "Komunikasi",
  leadership: "Kepemimpinan",
  analytical: "Analitis",
  problem_solving: "Pemecahan Masalah",
  practical: "Praktis",
};

const ALL_CATEGORIES: SkillCategory[] = [
  "technical",
  "creative",
  "communication",
  "leadership",
  "analytical",
  "problem_solving",
  "practical",
];

const STATUS_META: Record<
  SkillStatus,
  { label: string; badgeClass: string; score: number }
> = {
  have: {
    label: "Sudah bisa",
    badgeClass: "bg-fp-emerald text-fp-ivory border-fp-emerald",
    score: 90,
  },
  developing: {
    label: "Sedang dibangun",
    badgeClass: "bg-fp-gold/25 text-fp-emerald-deep border-fp-gold",
    score: 60,
  },
  want_to_learn: {
    label: "Ingin dipelajari",
    badgeClass: "bg-fp-sky/30 text-fp-emerald-deep border-fp-sky/70",
    score: 32,
  },
  unexplored: {
    label: "Belum dicoba",
    badgeClass: "bg-fp-surface text-fp-muted border-fp-border border-dashed",
    score: 18,
  },
};

const STATUS_CYCLE: SkillStatus[] = [
  "have",
  "developing",
  "want_to_learn",
  "unexplored",
];

const EVIDENCE_BADGE: Record<EvidenceType, { label: string; className: string }> = {
  observed: { label: "Bukti observasi", className: "bg-fp-emerald text-fp-ivory" },
  self_assessed: {
    label: "Penilaian diri",
    className: "bg-fp-sky/30 text-fp-emerald-deep",
  },
  ai_hypothesis: {
    label: "Hipotesis AI",
    className: "bg-fp-gold/25 text-fp-emerald-deep",
  },
};

interface SkillsWorkspaceProps {
  initialSkills: SkillItem[];
  initialInsights: PotentialInsightItem[];
}

export default function SkillsWorkspace({
  initialSkills,
  initialInsights,
}: SkillsWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<"insights" | "map">("insights");

  // Skills state
  const [skills, setSkills] = useState<SkillItem[]>(initialSkills);
  const [statusFilter, setStatusFilter] = useState<"all" | SkillStatus>("all");
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState<SkillCategory>("technical");
  const [newStatus, setNewStatus] = useState<SkillStatus>("want_to_learn");
  const [newNote, setNewNote] = useState("");
  const [addingSkill, setAddingSkill] = useState(false);
  const [skillError, setSkillError] = useState<string | null>(null);

  // Insights (HITL) state
  const [insights, setInsights] = useState<PotentialInsightItem[]>(initialInsights);
  const [challengingId, setChallengingId] = useState<string | null>(null);
  const [challengeText, setChallengeText] = useState("");
  const [respondingId, setRespondingId] = useState<string | null>(null);
  const [insightError, setInsightError] = useState<string | null>(null);
  const [justRevisedId, setJustRevisedId] = useState<string | null>(null);

  // Recharts Radar Data across all 7 categories
  const radarData = useMemo(() => {
    return ALL_CATEGORIES.map((cat) => {
      const catSkills = skills.filter((s) => s.category === cat);
      const score =
        catSkills.length === 0
          ? 12
          : Math.round(
              catSkills.reduce((sum, s) => sum + STATUS_META[s.status].score, 0) /
                catSkills.length
            );
      return {
        category:
          cat === "problem_solving"
            ? "Solusi"
            : cat === "communication"
              ? "Komunikasi"
              : cat === "leadership"
                ? "Memimpin"
                : CATEGORY_LABELS[cat],
        score,
        count: catSkills.length,
      };
    });
  }, [skills]);

  const filteredSkills =
    statusFilter === "all"
      ? skills
      : skills.filter((s) => s.status === statusFilter);

  const reviewedCount = insights.filter(
    (i) => i.hitl_status === "accepted" || i.hitl_status === "revised"
  ).length;

  const handleCycleStatus = async (skill: SkillItem) => {
    setSkillError(null);
    const nextStatus =
      STATUS_CYCLE[(STATUS_CYCLE.indexOf(skill.status) + 1) % STATUS_CYCLE.length];

    setSkills((prev) =>
      prev.map((s) => (s.id === skill.id ? { ...s, status: nextStatus } : s))
    );

    try {
      const res = await fetch(`/api/skills/${skill.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) throw new Error();
    } catch {
      setSkills((prev) =>
        prev.map((s) => (s.id === skill.id ? { ...s, status: skill.status } : s))
      );
      setSkillError("Gagal memperbarui status skill. Coba lagi.");
    }
  };

  const handleDeleteSkill = async (id: string) => {
    setSkillError(null);
    const previous = skills;
    setSkills((prev) => prev.filter((s) => s.id !== id));
    try {
      const res = await fetch(`/api/skills/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
    } catch {
      setSkills(previous);
      setSkillError("Gagal menghapus skill. Coba lagi.");
    }
  };

  const handleAddSkill = async (e: FormEvent) => {
    e.preventDefault();
    if (newName.trim().length < 2) {
      setSkillError("Nama skill minimal 2 huruf.");
      return;
    }
    setSkillError(null);
    setAddingSkill(true);
    try {
      const res = await fetch("/api/skills", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          skill_name: newName.trim(),
          category: newCategory,
          status: newStatus,
          user_note: newNote.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSkillError(data.error || "Gagal menambah skill.");
        return;
      }
      setSkills((prev) => {
        const withoutDup = prev.filter(
          (s) => s.skill_name.toLowerCase() !== data.skill.skill_name.toLowerCase()
        );
        return [data.skill as SkillItem, ...withoutDup];
      });
      setNewName("");
      setNewNote("");
      setShowAddForm(false);
    } catch {
      setSkillError("Koneksi bermasalah saat menyimpan skill.");
    } finally {
      setAddingSkill(false);
    }
  };

  const handleAcceptInsight = async (insight: PotentialInsightItem) => {
    setInsightError(null);
    setRespondingId(insight.id);
    try {
      const res = await fetch("/api/ai/insights/respond", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "accept", insightId: insight.id }),
      });
      if (!res.ok) {
        setInsightError("Gagal menyimpan persetujuan.");
        return;
      }
      setInsights((prev) =>
        prev.map((i) =>
          i.id === insight.id ? { ...i, hitl_status: "accepted" } : i
        )
      );
    } catch {
      setInsightError("Koneksi terputus. Coba ulangi.");
    } finally {
      setRespondingId(null);
    }
  };

  const handleSubmitChallenge = async (insight: PotentialInsightItem) => {
    if (challengeText.trim().length < 3) {
      setInsightError("Tuliskan alasan koreksimu minimal 3 huruf.");
      return;
    }
    setInsightError(null);
    setJustRevisedId(null);
    setRespondingId(insight.id);
    try {
      const res = await fetch("/api/ai/insights/respond", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "challenge",
          insightId: insight.id,
          currentTitle: insight.title,
          currentSummary: insight.summary,
          currentEvidence: insight.evidence_explanation,
          challengeNote: challengeText.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setInsightError(data.error || "Gagal memproses koreksimu.");
        return;
      }

      setInsights((prev) =>
        prev.map((i) =>
          i.id === insight.id
            ? {
                ...i,
                title: data.revision.revised_title,
                summary: data.revision.revised_summary,
                evidence_explanation: data.revision.revised_evidence_explanation,
                evidence_type: data.revision.evidence_type,
                hitl_status: "revised",
                user_challenge_note: data.user_challenge_note,
                ai_revision_note: `${data.revision.ai_revision_note} — Refleksi: ${data.revision.follow_up_question}`,
              }
            : i
        )
      );
      setJustRevisedId(insight.id);
      setChallengingId(null);
      setChallengeText("");
    } catch {
      setInsightError("Koneksi terputus saat AI merevisi insight. Coba lagi.");
    } finally {
      setRespondingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-fp-muted">
            Tahap 2 dari 4 · Kamu punya kendali penuh atas profilmu
          </p>
          <h1 className="mt-1 font-display text-2xl font-medium tracking-[-0.02em] text-fp-emerald sm:text-3xl">
            Peta Skill &amp; Potensi
          </h1>
        </div>

        {/* Clean 2-tab switcher */}
        <div className="grid w-full grid-cols-2 rounded-xl border border-fp-border bg-fp-surface p-1 sm:w-auto">
          <button
            type="button"
            onClick={() => setActiveTab("insights")}
            className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-lg px-4 text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === "insights"
                ? "bg-fp-emerald text-fp-ivory"
                : "text-fp-muted hover:text-fp-emerald"
            }`}
          >
            <Compass className="h-3.5 w-3.5" />
            <span>Insight ({insights.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("map")}
            className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-lg px-4 text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === "map"
                ? "bg-fp-emerald text-fp-ivory"
                : "text-fp-muted hover:text-fp-emerald"
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            <span>Peta Skill ({skills.length})</span>
          </button>
        </div>
      </section>

      {/* ================================================================
          TAB 1: POTENTIAL DISCOVERY + HUMAN-IN-THE-LOOP CHALLENGE AI
          ================================================================ */}
      {activeTab === "insights" && (
        <div className="space-y-4">
          {/* Evidence Transparency Legend */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-fp-border bg-fp-surface px-4 py-3">
            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <span className="font-semibold text-fp-emerald">Sumber bukti:</span>
              <span className="rounded-full bg-fp-emerald px-2.5 py-0.5 text-fp-ivory">
                Bukti observasi
              </span>
              <span className="rounded-full bg-fp-sky/30 px-2.5 py-0.5 text-fp-emerald-deep">
                Penilaian diri
              </span>
              <span className="rounded-full bg-fp-gold/25 px-2.5 py-0.5 text-fp-emerald-deep">
                Hipotesis AI
              </span>
            </div>
            <span className="text-xs font-medium text-fp-muted">
              {reviewedCount}/{insights.length} ditinjau
            </span>
          </div>

          {insightError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800"
            >
              {insightError}
            </div>
          )}

          {insights.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-fp-border bg-fp-surface p-6 text-center">
              <h2 className="font-display text-lg font-medium text-fp-emerald">
                Belum ada insight potensi
              </h2>
              <p className="mx-auto mt-1.5 max-w-md text-sm font-light text-fp-muted">
                Selesaikan 6 skenario di halaman Kenali Diri agar AI bisa merangkum
                pola kekuatan dan peluangmu lengkap dengan buktinya.
              </p>
              <Link
                href="/discover"
                className="mt-4 inline-flex h-11 items-center gap-2 rounded-xl bg-fp-emerald px-5 text-sm font-semibold text-fp-ivory"
              >
                <span>Mulai Kenali Diri</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {insights.map((ins) => {
                const badge = EVIDENCE_BADGE[ins.evidence_type];
                const isChallenging = challengingId === ins.id;
                const isBusy = respondingId === ins.id;

                return (
                  <article
                    key={ins.id}
                    className={`rounded-2xl border bg-fp-surface p-5 transition-colors ${
                      ins.hitl_status === "revised"
                        ? "border-fp-gold"
                        : ins.hitl_status === "accepted"
                          ? "border-fp-emerald/45"
                          : "border-fp-border"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${badge.className}`}
                      >
                        {badge.label}
                      </span>

                      <span className="text-[11px] font-medium text-fp-muted">
                        {ins.hitl_status === "accepted" && "✓ Kamu setujui"}
                        {ins.hitl_status === "revised" && "↻ Direvisi dari koreksimu"}
                        {ins.hitl_status === "pending" && "Menunggu tinjauanmu"}
                        {ins.hitl_status === "challenged" && "Sedang dikoreksi"}
                      </span>
                    </div>

                    <h2 className="mt-3 font-display text-lg font-medium text-fp-emerald sm:text-xl">
                      {ins.title}
                    </h2>
                    <p className="mt-1.5 text-sm leading-relaxed text-fp-emerald-deep/90">
                      {ins.summary}
                    </p>

                    {/* Evidence Explanation */}
                    <div className="mt-3 rounded-xl bg-fp-ivory/80 px-3.5 py-2.5 text-xs leading-relaxed text-fp-muted">
                      <span className="font-semibold text-fp-emerald">Bukti:</span>{" "}
                      {ins.evidence_explanation}
                    </div>

                    {/* Uncertainty Note */}
                    <p className="mt-2 text-[11px] italic text-fp-muted/85">
                      {ins.uncertainty_note}
                    </p>

                    {/* HITL Revision Trail */}
                    {ins.user_challenge_note && ins.ai_revision_note && (
                      <div className="mt-3 space-y-2 rounded-xl border border-fp-gold/50 bg-fp-gold/10 p-3.5 text-xs">
                        <p className="text-fp-emerald-deep">
                          <span className="font-semibold">Koreksimu:</span>{" "}
                          &ldquo;{ins.user_challenge_note}&rdquo;
                        </p>
                        <p className="text-fp-emerald">
                          <span className="font-semibold">Penyesuaian AI:</span>{" "}
                          {ins.ai_revision_note}
                        </p>
                      </div>
                    )}

                    {/* Instant visual confirmation banner right after revision */}
                    {justRevisedId === ins.id && (
                      <div className="mt-3 rounded-xl border border-fp-emerald/35 bg-fp-emerald/10 px-3.5 py-2 text-xs font-medium text-fp-emerald">
                        ✓ Insight berhasil diperbarui berdasarkan koreksimu.
                      </div>
                    )}

                    {/* Inline Challenge Form (Human-in-the-Loop) */}
                    {isChallenging ? (
                      <div className="mt-4 space-y-2.5 rounded-xl border border-fp-emerald/25 bg-fp-ivory/60 p-3.5">
                        <label
                          htmlFor={`challenge-${ins.id}`}
                          className="block text-xs font-semibold text-fp-emerald"
                        >
                          Bagian mana yang kurang sesuai menurutmu?
                        </label>
                        <textarea
                          id={`challenge-${ins.id}`}
                          rows={2}
                          maxLength={400}
                          value={challengeText}
                          onChange={(e) => setChallengeText(e.target.value)}
                          placeholder="Contoh: Sebenarnya aku lebih suka kerja sendiri di balik layar daripada memimpin diskusi..."
                          className="w-full rounded-lg border border-fp-border bg-fp-surface p-2.5 text-xs text-fp-emerald-deep focus:border-fp-emerald focus:outline-none"
                        />
                        {insightError && (
                          <div
                            role="alert"
                            className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[11px] text-red-800"
                          >
                            {insightError}
                          </div>
                        )}
                        <div className="flex flex-wrap items-center justify-end gap-2">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => {
                              setChallengingId(null);
                              setChallengeText("");
                              setInsightError(null);
                            }}
                            className="h-9 rounded-lg border border-fp-border bg-fp-surface px-3.5 text-xs font-medium text-fp-muted hover:text-fp-emerald cursor-pointer"
                          >
                            Batal
                          </button>
                          <button
                            type="button"
                            disabled={isBusy || challengeText.trim().length < 3}
                            onClick={() => handleSubmitChallenge(ins)}
                            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-fp-emerald px-4 text-xs font-semibold text-fp-ivory disabled:opacity-50 cursor-pointer"
                          >
                            {isBusy ? (
                              <>
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                <span>AI memproses koreksi...</span>
                              </>
                            ) : (
                              <span>Kirim &amp; Revisi Insight</span>
                            )}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-4 flex flex-wrap items-center gap-2.5">
                        <button
                          type="button"
                          disabled={isBusy || ins.hitl_status === "accepted"}
                          onClick={() => handleAcceptInsight(ins)}
                          className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-colors cursor-pointer disabled:cursor-default ${
                            ins.hitl_status === "accepted"
                              ? "bg-fp-emerald/15 text-fp-emerald"
                              : "bg-fp-emerald text-fp-ivory hover:bg-fp-emerald-deep"
                          }`}
                        >
                          <Check className="h-3.5 w-3.5" />
                          <span>
                            {ins.hitl_status === "accepted"
                              ? "Disetujui"
                              : "Setuju"}
                          </span>
                        </button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => {
                            setChallengingId(ins.id);
                            setChallengeText("");
                            setInsightError(null);
                          }}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-fp-gold/70 bg-fp-gold/10 px-3.5 text-xs font-semibold text-fp-emerald-deep transition-colors hover:bg-fp-gold/25 cursor-pointer"
                        >
                          <MessageSquareWarning className="h-3.5 w-3.5 text-fp-gold" />
                          <span>
                            {ins.hitl_status === "revised"
                              ? "Koreksi Lagi"
                              : "Tantang & Koreksi AI"}
                          </span>
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}

              {/* Guide forward to Stage 3 */}
              <div className="flex items-center justify-between rounded-2xl bg-fp-emerald p-5 text-fp-ivory">
                <div>
                  <p className="text-xs font-medium text-fp-gold">
                    Langkah selanjutnya
                  </p>
                  <p className="mt-0.5 text-sm font-medium">
                    Uji arah karier &amp; jalankan What-If Simulator
                  </p>
                </div>
                <Link
                  href="/explore"
                  className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-fp-gold px-4 text-xs font-semibold text-fp-emerald-deep hover:bg-fp-gold-soft"
                >
                  <span>Eksplorasi</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================================================================
          TAB 2: INTERACTIVE SKILL MAP (RECHARTS RADAR + 4 HONEST STATES)
          ================================================================ */}
      {activeTab === "map" && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Radar Visualization Card */}
          <section className="rounded-2xl border border-fp-border bg-fp-surface p-5 lg:col-span-5">
            <h2 className="font-display text-lg font-medium text-fp-emerald">
              Profil Eksplorasi Skill
            </h2>
            <p className="mt-1 text-xs font-light text-fp-muted">
              Menampilkan tingkat eksplorasi di 7 kategori saat ini. Area kecil
              bukan berarti lemah—bisa jadi belum kamu coba.
            </p>

            <div className="mt-3 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart cx="50%" cy="50%" outerRadius="72%" data={radarData}>
                  <PolarGrid stroke="#DFD8C8" />
                  <PolarAngleAxis
                    dataKey="category"
                    tick={{ fill: "#123C35", fontSize: 11, fontWeight: 500 }}
                  />
                  <PolarRadiusAxis
                    angle={30}
                    domain={[0, 100]}
                    tick={false}
                    axisLine={false}
                  />
                  <Radar
                    name="Eksplorasi"
                    dataKey="score"
                    stroke="#123C35"
                    strokeWidth={2}
                    fill="#77C9E8"
                    fillOpacity={0.35}
                  />
                  <Tooltip
                    formatter={(val) => [`${val ?? 0}/100`, "Indikator eksplorasi"]}
                    contentStyle={{
                      backgroundColor: "#F5F1E8",
                      borderColor: "#DFD8C8",
                      borderRadius: "12px",
                      fontSize: "12px",
                      color: "#123C35",
                    }}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </div>

            <p className="mt-1 rounded-xl bg-fp-ivory/80 px-3 py-2 text-[11px] leading-relaxed text-fp-muted">
              Ketuk badge status di sebelah kanan untuk memindahkan skill antara{" "}
              <span className="font-semibold text-fp-emerald">
                Sudah bisa → Sedang dibangun → Ingin dipelajari → Belum dicoba
              </span>
              .
            </p>
          </section>

          {/* Skill List + Filters + Add Form */}
          <section className="space-y-4 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {(["all", ...STATUS_CYCLE] as const).map((st) => {
                  const active = statusFilter === st;
                  const label = st === "all" ? `Semua (${skills.length})` : STATUS_META[st].label;
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={`rounded-full border px-3 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                        active
                          ? "border-fp-emerald bg-fp-emerald text-fp-ivory"
                          : "border-fp-border bg-fp-surface text-fp-muted hover:text-fp-emerald"
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setShowAddForm((v) => !v)}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-fp-emerald px-3 text-xs font-semibold text-fp-ivory hover:bg-fp-emerald-deep cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Tambah Skill</span>
              </button>
            </div>

            {skillError && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800"
              >
                {skillError}
              </div>
            )}

            {/* Add Skill Form */}
            {showAddForm && (
              <form
                onSubmit={handleAddSkill}
                className="space-y-3 rounded-2xl border border-fp-emerald/25 bg-fp-surface p-4"
              >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="skill-name"
                      className="mb-1 block text-xs font-medium text-fp-emerald"
                    >
                      Nama skill
                    </label>
                    <input
                      id="skill-name"
                      type="text"
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      placeholder="Contoh: Editing video pendek"
                      required
                      className="h-10 w-full rounded-lg border border-fp-border bg-fp-ivory/50 px-3 text-sm focus:border-fp-emerald focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="skill-category"
                      className="mb-1 block text-xs font-medium text-fp-emerald"
                    >
                      Kategori
                    </label>
                    <select
                      id="skill-category"
                      value={newCategory}
                      onChange={(e) =>
                        setNewCategory(e.target.value as SkillCategory)
                      }
                      className="h-10 w-full rounded-lg border border-fp-border bg-fp-ivory/50 px-3 text-sm focus:border-fp-emerald focus:outline-none"
                    >
                      {ALL_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {CATEGORY_LABELS[cat]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="skill-status"
                      className="mb-1 block text-xs font-medium text-fp-emerald"
                    >
                      Status saat ini
                    </label>
                    <select
                      id="skill-status"
                      value={newStatus}
                      onChange={(e) =>
                        setNewStatus(e.target.value as SkillStatus)
                      }
                      className="h-10 w-full rounded-lg border border-fp-border bg-fp-ivory/50 px-3 text-sm focus:border-fp-emerald focus:outline-none"
                    >
                      {STATUS_CYCLE.map((st) => (
                        <option key={st} value={st}>
                          {STATUS_META[st].label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="skill-note"
                      className="mb-1 block text-xs font-medium text-fp-emerald"
                    >
                      Catatan singkat (opsional)
                    </label>
                    <input
                      id="skill-note"
                      type="text"
                      value={newNote}
                      onChange={(e) => setNewNote(e.target.value)}
                      placeholder="Pengalaman atau alasan ingin belajar"
                      className="h-10 w-full rounded-lg border border-fp-border bg-fp-ivory/50 px-3 text-sm focus:border-fp-emerald focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddForm(false)}
                    className="h-9 rounded-lg border border-fp-border px-3 text-xs font-medium text-fp-muted cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={addingSkill}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-fp-emerald px-4 text-xs font-semibold text-fp-ivory disabled:opacity-60 cursor-pointer"
                  >
                    {addingSkill && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    <span>Simpan Skill</span>
                  </button>
                </div>
              </form>
            )}

            {/* Skill Cards */}
            {filteredSkills.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-fp-border bg-fp-surface p-6 text-center text-sm text-fp-muted">
                Tidak ada skill di filter ini.
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredSkills.map((skill) => {
                  const meta = STATUS_META[skill.status];
                  return (
                    <div
                      key={skill.id}
                      className="flex items-start justify-between gap-3 rounded-xl border border-fp-border bg-fp-surface p-4"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-semibold text-fp-emerald-deep">
                            {skill.skill_name}
                          </h3>
                          <span className="text-[10px] font-medium text-fp-muted">
                            {CATEGORY_LABELS[skill.category]}
                          </span>
                        </div>
                        {skill.user_note && (
                          <p className="mt-1 text-xs leading-relaxed text-fp-muted">
                            {skill.user_note}
                          </p>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleCycleStatus(skill)}
                          title="Ketuk untuk mengubah status"
                          className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteSkill(skill.id)}
                          aria-label={`Hapus ${skill.skill_name}`}
                          className="flex h-7 w-7 items-center justify-center rounded-lg text-fp-muted/70 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

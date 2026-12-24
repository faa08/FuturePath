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
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  MessageSquareWarning,
  Plus,
  Trash2,
  Loader2,
  ArrowRight,
  Layers,
  Compass,
  X,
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
  { label: string; shortLabel: string; badgeClass: string; score: number }
> = {
  have: {
    label: "Sudah bisa",
    shortLabel: "Bisa",
    badgeClass: "bg-fp-emerald text-fp-ivory",
    score: 90,
  },
  developing: {
    label: "Sedang dibangun",
    shortLabel: "Proses",
    badgeClass: "bg-fp-gold/25 text-fp-emerald-deep",
    score: 60,
  },
  want_to_learn: {
    label: "Ingin dipelajari",
    shortLabel: "Ingin",
    badgeClass: "bg-fp-sky/30 text-fp-emerald-deep",
    score: 32,
  },
  unexplored: {
    label: "Belum dicoba",
    shortLabel: "Belum",
    badgeClass: "bg-fp-ivory text-fp-muted",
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
  const [expandedSkillId, setExpandedSkillId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState<SkillCategory>("technical");
  const [newStatus, setNewStatus] = useState<SkillStatus>("want_to_learn");
  const [newNote, setNewNote] = useState("");
  const [addingSkill, setAddingSkill] = useState(false);
  const [skillError, setSkillError] = useState<string | null>(null);

  // Insights (HITL) + Swipeable Card Deck state
  const [insights, setInsights] = useState<PotentialInsightItem[]>(initialInsights);
  const [activeIndex, setActiveIndex] = useState(0);
  const [dragX, setDragX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStartX, setDragStartX] = useState<number | null>(null);
  const [challengingId, setChallengingId] = useState<string | null>(null);
  const [challengeText, setChallengeText] = useState("");
  const [respondingId, setRespondingId] = useState<string | null>(null);
  const [insightError, setInsightError] = useState<string | null>(null);
  const [justRevisedId, setJustRevisedId] = useState<string | null>(null);

  const safeActiveIndex =
    insights.length === 0 ? 0 : activeIndex % insights.length;

  const goNextCard = () => {
    if (insights.length <= 1) return;
    setChallengingId(null);
    setInsightError(null);
    setActiveIndex((prev) => (prev + 1) % insights.length);
  };

  const goPrevCard = () => {
    if (insights.length <= 1) return;
    setChallengingId(null);
    setInsightError(null);
    setActiveIndex((prev) => (prev - 1 + insights.length) % insights.length);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLElement>, locked: boolean) => {
    if (locked || insights.length <= 1) return;
    // Ignore drags starting on interactive controls
    if ((e.target as HTMLElement).closest("button, textarea, input, a")) return;
    setDragStartX(e.clientX);
    setIsDragging(true);
    setDragX(0);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!isDragging || dragStartX === null) return;
    setDragX(e.clientX - dragStartX);
  };

  const handlePointerEnd = () => {
    if (!isDragging) return;
    if (dragX < -68) {
      goNextCard();
    } else if (dragX > 68) {
      goPrevCard();
    }
    setIsDragging(false);
    setDragStartX(null);
    setDragX(0);
  };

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

  const handleSetStatus = async (skill: SkillItem, nextStatus: SkillStatus) => {
    if (skill.status === nextStatus) return;
    setSkillError(null);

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

  const handleCycleStatus = async (skill: SkillItem) => {
    const nextStatus =
      STATUS_CYCLE[(STATUS_CYCLE.indexOf(skill.status) + 1) % STATUS_CYCLE.length];
    await handleSetStatus(skill, nextStatus);
  };

  const handleDeleteSkill = async (id: string) => {
    setSkillError(null);
    const previous = skills;
    setSkills((prev) => prev.filter((s) => s.id !== id));
    setExpandedSkillId((prev) => (prev === id ? null : prev));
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
          TAB 1: SWIPEABLE STACKED INSIGHT DECK (HITL CHALLENGE AI)
          ================================================================ */}
      {activeTab === "insights" && (
        <div className="mx-auto max-w-lg space-y-5 lg:mx-0 lg:grid lg:max-w-none lg:grid-cols-12 lg:items-start lg:gap-8 lg:space-y-0">
          {insights.length === 0 ? (
            <div className="rounded-[28px] bg-fp-surface p-6 text-center shadow-[0_6px_24px_rgba(18,60,53,0.05)] lg:col-span-12">
              <h2 className="font-display text-lg font-medium text-fp-emerald">
                Belum ada insight potensi
              </h2>
              <p className="mx-auto mt-1.5 max-w-md text-sm font-light text-fp-muted">
                Selesaikan 6 skenario di halaman Kenali Diri agar AI bisa merangkum
                pola kekuatan dan peluangmu lengkap dengan buktinya.
              </p>
              <Link
                href="/discover"
                className="mt-4 inline-flex h-11 items-center gap-2 rounded-full bg-fp-emerald px-5 text-sm font-semibold text-fp-ivory"
              >
                <span>Mulai Kenali Diri</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            <>
              <div className="space-y-5 lg:col-span-7">
              {/* Stacked Swipeable Card Deck */}
              <div className="relative isolate pt-1 pb-8">
                {insights.map((_, offset) => {
                  // Only render active card (0) + up to 2 peeking cards behind (1, 2)
                  if (offset > Math.min(2, insights.length - 1)) return null;
                  const cardIdx = (safeActiveIndex + offset) % insights.length;
                  const ins = insights[cardIdx];
                  const badge = EVIDENCE_BADGE[ins.evidence_type];
                  const isFront = offset === 0;
                  const isChallenging = isFront && challengingId === ins.id;
                  const isBusy = respondingId === ins.id;

                  const stackTransform = isFront
                    ? `translate3d(${dragX}px, 0, 0) rotate(${dragX * 0.035}deg)`
                    : offset === 1
                      ? "translate3d(0, 11px, 0) scale(0.94)"
                      : "translate3d(0, 21px, 0) scale(0.88)";

                  return (
                    <article
                      key={ins.id}
                      onPointerDown={(e) => handlePointerDown(e, isChallenging || !isFront)}
                      onPointerMove={isFront ? handlePointerMove : undefined}
                      onPointerUp={isFront ? handlePointerEnd : undefined}
                      onPointerCancel={isFront ? handlePointerEnd : undefined}
                      style={{
                        transform: stackTransform,
                        zIndex: 10 - offset,
                      }}
                      className={`${
                        isFront
                          ? "relative touch-pan-y select-none"
                          : "pointer-events-none absolute inset-x-0 top-1 bottom-8 origin-bottom overflow-hidden [&>*]:invisible"
                      } rounded-[28px] bg-fp-surface p-5 shadow-[0_10px_30px_rgba(18,60,53,0.09)] sm:p-6 ${
                        isDragging && isFront
                          ? "cursor-grabbing"
                          : isFront && !isChallenging
                            ? "cursor-grab transition-transform duration-300 ease-out"
                            : "transition-all duration-300 ease-out"
                      } ${
                        offset === 1
                          ? "opacity-90"
                          : offset === 2
                            ? "opacity-65"
                            : "opacity-100"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${badge.className}`}
                        >
                          {badge.label}
                        </span>

                        <span className="text-[11px] font-medium text-fp-muted">
                          {ins.hitl_status === "accepted" && "Disetujui"}
                          {ins.hitl_status === "revised" && "Direvisi"}
                          {ins.hitl_status === "pending" && "Menunggu"}
                          {ins.hitl_status === "challenged" && "Dikoreksi"}
                        </span>
                      </div>

                      <h2 className="mt-3.5 font-display text-xl font-medium leading-snug text-fp-emerald">
                        {ins.title}
                      </h2>
                      <p className="mt-1.5 text-[13.5px] leading-relaxed text-fp-emerald-deep/90">
                        {ins.summary}
                      </p>

                      {/* Clean Left-Line Evidence (no nested beige card!) */}
                      <p className="mt-3.5 border-l-2 border-fp-gold pl-3 text-xs leading-relaxed text-fp-muted">
                        <span className="font-semibold text-fp-emerald">Bukti:</span>{" "}
                        {ins.evidence_explanation}
                      </p>

                      <p className="mt-2.5 text-[11px] italic text-fp-muted/80">
                        {ins.uncertainty_note}
                      </p>

                      {/* HITL Revision Trail */}
                      {ins.user_challenge_note && ins.ai_revision_note && (
                        <div className="mt-3 space-y-1.5 rounded-2xl bg-fp-gold/12 p-3 text-xs">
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

                      {justRevisedId === ins.id && (
                        <div className="mt-3 rounded-xl bg-fp-emerald/10 px-3 py-2 text-xs font-medium text-fp-emerald">
                          Insight berhasil diperbarui dari koreksimu.
                        </div>
                      )}

                      {/* Inline Challenge Form (swipe disabled while typing) */}
                      {isChallenging ? (
                        <div className="mt-4 space-y-2.5 rounded-2xl bg-fp-ivory p-3.5">
                          <label
                            htmlFor={`challenge-${ins.id}`}
                            className="block text-xs font-semibold text-fp-emerald"
                          >
                            Bagian mana yang kurang sesuai?
                          </label>
                          <textarea
                            id={`challenge-${ins.id}`}
                            rows={2}
                            maxLength={400}
                            autoFocus
                            value={challengeText}
                            onChange={(e) => setChallengeText(e.target.value)}
                            placeholder="Contoh: Sebenarnya aku lebih nyaman eksekusi di balik layar..."
                            className="w-full rounded-xl bg-fp-surface p-2.5 text-xs text-fp-emerald-deep focus:outline-none focus:ring-2 focus:ring-fp-emerald/20"
                          />
                          {insightError && (
                            <div
                              role="alert"
                              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[11px] text-red-800"
                            >
                              {insightError}
                            </div>
                          )}
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => {
                                setChallengingId(null);
                                setChallengeText("");
                                setInsightError(null);
                              }}
                              className="h-9 rounded-full bg-fp-surface px-4 text-xs font-medium text-fp-muted hover:text-fp-emerald cursor-pointer"
                            >
                              Batal
                            </button>
                            <button
                              type="button"
                              disabled={isBusy || challengeText.trim().length < 3}
                              onClick={() => handleSubmitChallenge(ins)}
                              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-fp-emerald px-4 text-xs font-semibold text-fp-ivory disabled:opacity-50 cursor-pointer"
                            >
                              {isBusy ? (
                                <>
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  <span>Memproses...</span>
                                </>
                              ) : (
                                <span>Kirim Koreksi</span>
                              )}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="mt-5 grid grid-cols-2 gap-2.5">
                          <button
                            type="button"
                            disabled={isBusy || ins.hitl_status === "accepted"}
                            onClick={() => handleAcceptInsight(ins)}
                            className={`inline-flex h-11 items-center justify-center gap-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer disabled:cursor-default ${
                              ins.hitl_status === "accepted"
                                ? "bg-fp-emerald/12 text-fp-emerald"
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
                            className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full bg-fp-gold/20 px-3 text-xs font-semibold text-fp-emerald-deep transition-colors hover:bg-fp-gold/35 cursor-pointer"
                          >
                            <MessageSquareWarning className="h-3.5 w-3.5 text-fp-emerald" />
                            <span>
                              {ins.hitl_status === "revised"
                                ? "Koreksi Lagi"
                                : "Tantang AI"}
                            </span>
                          </button>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>

              {/* Clean Deck Navigation Dots + Prev/Next Controls */}
              {insights.length > 1 && (
                <div className="flex items-center justify-center gap-4">
                  <button
                    type="button"
                    onClick={goPrevCard}
                    aria-label="Kartu sebelumnya"
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-fp-surface text-fp-emerald shadow-[0_3px_12px_rgba(18,60,53,0.07)] transition-colors hover:bg-fp-emerald hover:text-fp-ivory cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>

                  <div className="flex items-center gap-2">
                    {insights.map((it, idx) => (
                      <button
                        key={it.id}
                        type="button"
                        onClick={() => {
                          setChallengingId(null);
                          setActiveIndex(idx);
                        }}
                        aria-label={`Lihat insight ${idx + 1}`}
                        className={`h-2 rounded-full transition-all cursor-pointer ${
                          idx === safeActiveIndex
                            ? "w-6 bg-fp-emerald"
                            : "w-2 bg-fp-border hover:bg-fp-emerald/40"
                        }`}
                      />
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={goNextCard}
                    aria-label="Kartu berikutnya"
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-fp-surface text-fp-emerald shadow-[0_3px_12px_rgba(18,60,53,0.07)] transition-colors hover:bg-fp-emerald hover:text-fp-ivory cursor-pointer"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}

              {/* Subtle quiet prompt toward Explore once user starts reviewing */}
              {reviewedCount > 0 && (
                <div className="flex items-center justify-between rounded-[22px] bg-fp-emerald px-5 py-4 text-fp-ivory shadow-[0_8px_24px_rgba(18,60,53,0.14)]">
                  <div>
                    <p className="text-[11px] font-medium text-fp-gold">
                      Langkah selanjutnya
                    </p>
                    <p className="text-xs font-medium">
                      Uji jalur di What-If Simulator
                    </p>
                  </div>
                  <Link
                    href="/explore"
                    className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-fp-gold px-4 text-xs font-semibold text-fp-emerald-deep hover:bg-fp-gold-soft"
                  >
                    <span>Eksplorasi</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              )}
              </div>

              {/* Desktop Right Companion Panel: HITL Review Progress & Quick Index */}
              <aside className="hidden rounded-[28px] bg-fp-surface p-6 shadow-[0_8px_28px_rgba(18,60,53,0.06)] lg:col-span-5 lg:block">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-display text-lg font-medium text-fp-emerald">
                    Daftar Insight
                  </h3>
                  <span className="text-xs font-semibold text-fp-muted">
                    {reviewedCount}/{insights.length} ditinjau
                  </span>
                </div>
                <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-fp-ivory">
                  <div
                    className="h-full rounded-full bg-fp-emerald transition-all duration-300"
                    style={{
                      width: `${Math.round((reviewedCount / insights.length) * 100)}%`,
                    }}
                  />
                </div>
                <ul className="mt-5 divide-y divide-fp-ivory">
                  {insights.map((it, idx) => {
                    const isCurrent = idx === safeActiveIndex;
                    return (
                      <li key={it.id}>
                        <button
                          type="button"
                          onClick={() => {
                            setChallengingId(null);
                            setInsightError(null);
                            setActiveIndex(idx);
                          }}
                          className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-3 text-left transition-colors cursor-pointer ${
                            isCurrent
                              ? "bg-fp-ivory/80 text-fp-emerald"
                              : "hover:bg-fp-ivory/40"
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-fp-emerald-deep">
                              {it.title}
                            </p>
                            <p className="mt-0.5 text-[11px] text-fp-muted">
                              {EVIDENCE_BADGE[it.evidence_type].label}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold ${
                              it.hitl_status === "accepted"
                                ? "bg-fp-emerald text-fp-ivory"
                                : it.hitl_status === "revised"
                                  ? "bg-fp-gold/30 text-fp-emerald-deep"
                                  : "bg-fp-ivory text-fp-muted"
                            }`}
                          >
                            {it.hitl_status === "accepted"
                              ? "Disetujui"
                              : it.hitl_status === "revised"
                                ? "Direvisi"
                                : "Menunggu"}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </aside>
            </>
          )}
        </div>
      )}

      {/* ================================================================
          TAB 2: INTERACTIVE SKILL MAP (COMPACT RADAR + GROUPED LIST)
          ================================================================ */}
      {activeTab === "map" && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Radar Visualization Card — compact & focus-outline-free */}
          <section className="rounded-[28px] bg-fp-surface px-5 pt-5 pb-4 shadow-[0_8px_28px_rgba(18,60,53,0.06)] lg:col-span-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-semibold text-fp-emerald sm:text-lg">
                  Profil Eksplorasi Skill
                </h2>
                <p className="mt-0.5 text-[11.5px] font-light text-fp-muted">
                  Area kecil bukan berarti lemah—mungkin belum dicoba.
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-fp-ivory px-2.5 py-1 text-[11px] font-semibold text-fp-emerald">
                {skills.length}
              </span>
            </div>

            <div className="mt-2 h-52 w-full select-none sm:h-64 [&_*]:outline-none [&_svg]:outline-none">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart
                  cx="50%"
                  cy="50%"
                  outerRadius="70%"
                  data={radarData}
                  style={{ outline: "none" }}
                >
                  <PolarGrid stroke="#DFD8C8" />
                  <PolarAngleAxis
                    dataKey="category"
                    tick={{ fill: "#123C35", fontSize: 10.5, fontWeight: 500 }}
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
                    fillOpacity={0.34}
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

            <p className="text-center text-[11px] text-fp-muted/85">
              Ketuk status skill di bawah untuk ubah level
            </p>
          </section>

          {/* Skill List + Single-Row Scrollable Filter + Add Form */}
          <section className="space-y-3 lg:col-span-7">
            <div className="flex items-center gap-2">
              <div className="no-scrollbar flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto py-0.5">
                {(["all", ...STATUS_CYCLE] as const).map((st) => {
                  const active = statusFilter === st;
                  const count =
                    st === "all"
                      ? skills.length
                      : skills.filter((s) => s.status === st).length;
                  const label = st === "all" ? "Semua" : STATUS_META[st].shortLabel;
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={`inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-xs font-medium transition-colors cursor-pointer ${
                        active
                          ? "bg-fp-emerald text-fp-ivory shadow-[0_4px_12px_rgba(18,60,53,0.16)]"
                          : "bg-fp-surface text-fp-muted shadow-[0_2px_8px_rgba(18,60,53,0.04)] hover:text-fp-emerald"
                      }`}
                    >
                      <span>{label}</span>
                      <span
                        className={`text-[10px] font-semibold ${
                          active ? "text-fp-gold-soft" : "text-fp-muted/70"
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => {
                  setSkillError(null);
                  setShowAddForm(true);
                }}
                aria-label="Tambah skill baru"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-fp-emerald text-fp-ivory shadow-[0_4px_12px_rgba(18,60,53,0.16)] transition-colors hover:bg-fp-emerald-deep cursor-pointer"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            {skillError && !showAddForm && (
              <div
                role="alert"
                className="rounded-2xl bg-red-50 px-4 py-2.5 text-xs text-red-800"
              >
                {skillError}
              </div>
            )}

            {/* Opsi A: Single Compact Grouped List Card */}
            {filteredSkills.length === 0 ? (
              <div className="rounded-[24px] bg-fp-surface p-6 text-center text-sm text-fp-muted shadow-[0_8px_28px_rgba(18,60,53,0.06)]">
                Tidak ada skill di filter ini.
              </div>
            ) : (
              <div className="overflow-hidden rounded-[24px] bg-fp-surface shadow-[0_8px_28px_rgba(18,60,53,0.06)]">
                <ul className="divide-y divide-fp-ivory">
                  {filteredSkills.map((skill) => {
                    const meta = STATUS_META[skill.status];
                    const isExpanded = expandedSkillId === skill.id;
                    return (
                      <li key={skill.id} className="transition-colors hover:bg-fp-ivory/30">
                        <div className="flex items-center gap-2.5 px-4 py-3">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedSkillId((prev) =>
                                prev === skill.id ? null : skill.id
                              )
                            }
                            aria-expanded={isExpanded}
                            className="flex min-w-0 flex-1 items-center gap-2 text-left cursor-pointer"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-[13.5px] font-semibold text-fp-emerald-deep">
                                {skill.skill_name}
                              </p>
                              <p className="text-[11px] text-fp-muted">
                                {CATEGORY_LABELS[skill.category]}
                              </p>
                            </div>
                            <ChevronDown
                              className={`h-3.5 w-3.5 shrink-0 text-fp-muted/60 transition-transform ${
                                isExpanded ? "rotate-180 text-fp-emerald" : ""
                              }`}
                            />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleCycleStatus(skill)}
                            title={`Status: ${meta.label}. Ketuk untuk mengubah.`}
                            className={`h-7 shrink-0 whitespace-nowrap rounded-full px-3 text-[11px] font-semibold transition-colors cursor-pointer ${meta.badgeClass}`}
                          >
                            {meta.shortLabel}
                          </button>
                        </div>

                        {isExpanded && (
                          <div className="flex items-start justify-between gap-3 bg-fp-ivory/45 px-4 py-2.5">
                            <div className="min-w-0 flex-1 text-xs leading-relaxed text-fp-muted">
                              <p className="font-medium text-fp-emerald">
                                {meta.label}
                              </p>
                              {skill.user_note ? (
                                <p className="mt-0.5">{skill.user_note}</p>
                              ) : (
                                <p className="mt-0.5 italic text-fp-muted/75">
                                  Belum ada catatan.
                                </p>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => handleDeleteSkill(skill.id)}
                              aria-label={`Hapus ${skill.skill_name}`}
                              className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full bg-red-50 px-3 text-[11px] font-medium text-red-700 hover:bg-red-100 cursor-pointer"
                            >
                              <Trash2 className="h-3 w-3" />
                              <span>Hapus</span>
                            </button>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </section>
        </div>
      )}

      {/* Add Skill Pop-up Modal */}
      {showAddForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-fp-emerald-deep/45 p-5 backdrop-blur-[2px]"
          onClick={() => {
            if (!addingSkill) setShowAddForm(false);
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-skill-title"
        >
          <form
            onSubmit={handleAddSkill}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm space-y-3.5 rounded-[28px] bg-fp-surface p-5 shadow-[0_20px_60px_rgba(11,38,34,0.22)]"
          >
            <div className="flex items-center justify-between gap-2">
              <h3
                id="add-skill-title"
                className="font-display text-lg font-semibold text-fp-emerald"
              >
                Tambah Skill
              </h3>
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                disabled={addingSkill}
                aria-label="Tutup form tambah skill"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-fp-ivory text-fp-emerald disabled:opacity-50 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {skillError && (
              <div
                role="alert"
                className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-800"
              >
                {skillError}
              </div>
            )}

            <div className="space-y-3">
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
                  autoFocus
                  className="h-10 w-full rounded-xl bg-fp-ivory/75 px-3 text-sm text-fp-emerald-deep focus:bg-fp-ivory focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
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
                    className="h-10 w-full rounded-xl bg-fp-ivory/75 px-2.5 text-xs text-fp-emerald-deep focus:bg-fp-ivory focus:outline-none"
                  >
                    {ALL_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {CATEGORY_LABELS[cat]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="skill-status"
                    className="mb-1 block text-xs font-medium text-fp-emerald"
                  >
                    Status
                  </label>
                  <select
                    id="skill-status"
                    value={newStatus}
                    onChange={(e) =>
                      setNewStatus(e.target.value as SkillStatus)
                    }
                    className="h-10 w-full rounded-xl bg-fp-ivory/75 px-2.5 text-xs text-fp-emerald-deep focus:bg-fp-ivory focus:outline-none"
                  >
                    {STATUS_CYCLE.map((st) => (
                      <option key={st} value={st}>
                        {STATUS_META[st].label}
                      </option>
                    ))}
                  </select>
                </div>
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
                  className="h-10 w-full rounded-xl bg-fp-ivory/75 px-3 text-sm text-fp-emerald-deep focus:bg-fp-ivory focus:outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                disabled={addingSkill}
                className="h-10 rounded-full bg-fp-ivory px-4 text-xs font-medium text-fp-muted hover:text-fp-emerald cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={addingSkill}
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-fp-emerald px-5 text-xs font-semibold text-fp-ivory hover:bg-fp-emerald-deep disabled:opacity-60 cursor-pointer"
              >
                {addingSkill && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Simpan</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

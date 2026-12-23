"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import type { HomeDashboardData, RoadmapItemRecord } from "@/lib/data/demo-profile";

const STAGE_LABELS: Record<number, string> = {
  1: "Kenali Diri",
  2: "Peta Skill & Potensi",
  3: "Eksplorasi & Simulasi",
  4: "Rencana Aksi",
};

const TYPE_LABEL: Record<RoadmapItemRecord["item_type"], string> = {
  goal: "Target",
  skill: "Skill",
  project: "Proyek",
  challenge: "Tantangan",
  resource: "Referensi",
};

const MATCH_BADGE: Record<
  "exploratory" | "promising" | "strong_signal",
  { label: string; className: string }
> = {
  strong_signal: {
    label: "Sinyal kuat",
    className: "bg-fp-emerald text-fp-ivory",
  },
  promising: {
    label: "Menarik",
    className: "bg-fp-gold/30 text-fp-emerald-deep",
  },
  exploratory: {
    label: "Eksploratif",
    className: "bg-fp-sky/35 text-fp-emerald-deep",
  },
};

type HomeFilter = "skills" | "roadmap" | "careers";

export default function HomeHub({ initialData }: { initialData: HomeDashboardData }) {
  const { profile, completedAnswersCount, totalScenarioSteps, skills, insights, careers } =
    initialData;
  const [filter, setFilter] = useState<HomeFilter>("skills");
  const [roadmap, setRoadmap] = useState<RoadmapItemRecord[]>(initialData.roadmap);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [toastError, setToastError] = useState<string | null>(null);

  const skillCounts = {
    have: skills.filter((s) => s.status === "have").length,
    developing: skills.filter((s) => s.status === "developing").length,
    want_to_learn: skills.filter((s) => s.status === "want_to_learn").length,
    unexplored: skills.filter((s) => s.status === "unexplored").length,
  };
  const totalSkills = skills.length;

  const pendingInsights = insights.filter((i) => i.hitl_status === "pending").length;
  const reviewedInsights = insights.length - pendingInsights;
  const shortTermItems = roadmap.filter((r) => r.horizon === "short");
  const completedRoadmapCount = roadmap.filter((r) => r.is_completed).length;

  const journeyPct = Math.round((profile.discovery_stage / 4) * 100);

  const nextStep = (() => {
    if (completedAnswersCount < totalScenarioSteps) {
      return {
        label: `Skenario ${completedAnswersCount}/${totalScenarioSteps}`,
        title:
          completedAnswersCount === 0
            ? "Mulai kenali pola dirimu"
            : "Lanjutkan skenario adaptifmu",
        description: "Jawab 6 skenario singkat berbasis situasi nyata.",
        href: "/discover",
        cta: completedAnswersCount === 0 ? "Mulai Skenario" : "Lanjutkan",
      };
    }
    if (pendingInsights > 0) {
      return {
        label: `${pendingInsights} hipotesis baru`,
        title: "Tinjau atau tantang insight AI",
        description: "Setujui yang cocok atau koreksi bagian yang kurang pas.",
        href: "/skills",
        cta: "Tinjau Insight",
      };
    }
    return {
      label: "Tahap simulasi aktif",
      title: "Uji dua jalur di What-If",
      description: "Bandingkan waktu belajar, tantangan, dan tes 7 hari.",
      href: "/explore",
      cta: "Buka What-If",
    };
  })();

  const handleToggleRoadmap = async (item: RoadmapItemRecord) => {
    setToastError(null);
    const nextValue = !item.is_completed;
    setRoadmap((prev) =>
      prev.map((r) => (r.id === item.id ? { ...r, is_completed: nextValue } : r))
    );
    setSavingId(item.id);
    try {
      const res = await fetch(`/api/roadmap/${item.id}/toggle`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_completed: nextValue }),
      });
      if (!res.ok) throw new Error();
    } catch {
      setRoadmap((prev) =>
        prev.map((r) => (r.id === item.id ? { ...r, is_completed: !nextValue } : r))
      );
      setToastError("Gagal menyimpan perubahan roadmap. Coba ulangi lagi.");
    } finally {
      setSavingId(null);
    }
  };

  const showSkills = filter === "skills";
  const showRoadmap = filter === "roadmap";
  const showCareers = filter === "careers";

  return (
    <div className="space-y-6">
      {/* Big Clean Page Title */}
      <section>
        <h1 className="font-display text-[32px] font-medium leading-[1.08] tracking-[-0.025em] text-fp-emerald sm:text-4xl">
          Halo, {profile.display_name}
        </h1>
        <p className="mt-1 text-xs font-normal text-fp-muted">
          {profile.education_stage} · Usia {profile.age_band} tahun
        </p>
      </section>

      {/* Main Desktop Split Layout: FuturePass left (7 cols), Switcher + Details right (5 cols) */}
      <div className="space-y-6 lg:grid lg:grid-cols-12 lg:items-start lg:gap-7 lg:space-y-0">
      {/* FuturePass — Signature Expedition Ticket (Konsep A) */}
      <section
        aria-label="FuturePass perjalananmu"
        className="relative overflow-hidden rounded-[28px] bg-fp-emerald text-fp-ivory shadow-[0_14px_36px_rgba(18,60,53,0.18)] lg:col-span-7"
      >
        {/* Subtle decorative orbital arc echoing the hero artwork */}
        <svg
          aria-hidden="true"
          viewBox="0 0 220 220"
          className="pointer-events-none absolute -top-16 -right-14 h-52 w-52 opacity-[0.09]"
          fill="none"
        >
          <circle cx="110" cy="110" r="88" stroke="#C6A15B" strokeWidth="1.5" />
          <circle cx="110" cy="110" r="62" stroke="#F5F1E8" strokeWidth="1" strokeDasharray="4 6" />
        </svg>

        {/* Top Ticket Stub — Header + Interactive 4-Station Route Line */}
        <div className="relative px-6 pt-5 pb-6 sm:px-7 sm:pt-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-brand text-[12px] font-semibold tracking-[0.2em] text-fp-gold">
                FUTUREPASS
              </p>
              <p className="mt-1 text-xs font-light text-fp-ivory/75">
                Tahap {profile.discovery_stage} dari 4 ·{" "}
                {STAGE_LABELS[profile.discovery_stage] ?? "Eksplorasi"}
              </p>
            </div>
            <div className="text-right">
              <p className="font-display text-3xl font-semibold leading-none tabular-nums text-fp-ivory sm:text-4xl">
                {journeyPct}%
              </p>
              <p className="mt-1 text-[11px] tabular-nums text-fp-sky">
                {completedRoadmapCount}/{roadmap.length} target
              </p>
            </div>
          </div>

          {/* 4-Station Metro Route (every station is clickable!) */}
          <div className="relative mt-6">
            {/* Base track line */}
            <div
              aria-hidden="true"
              className="absolute top-[9px] left-3 right-3 h-[2px] rounded-full bg-fp-ivory/18"
            />
            {/* Active Gold progress line */}
            <div
              aria-hidden="true"
              className="absolute top-[9px] left-3 h-[2px] rounded-full bg-fp-gold transition-all duration-500"
              style={{
                width: `calc(${((Math.max(1, Math.min(4, profile.discovery_stage)) - 1) / 3) * 100}% - 12px)`,
              }}
            />

            <div className="relative grid grid-cols-4 gap-1">
              {[
                { step: 1, label: "Kenali", href: "/discover" },
                { step: 2, label: "Skill", href: "/skills" },
                { step: 3, label: "What-If", href: "/explore" },
                { step: 4, label: "Aksi", href: "/roadmap" },
              ].map((station) => {
                const done = station.step < profile.discovery_stage;
                const current = station.step === profile.discovery_stage;
                return (
                  <Link
                    key={station.step}
                    href={station.href}
                    className={`group flex flex-col gap-2 focus:outline-none ${
                      station.step === 1
                        ? "items-start text-left"
                        : station.step === 4
                          ? "items-end text-right"
                          : "items-center text-center"
                    }`}
                  >
                    <span
                      className={`relative flex h-5 w-5 items-center justify-center rounded-full transition-transform group-hover:scale-110 ${
                        current
                          ? "bg-fp-gold ring-4 ring-fp-gold/25"
                          : done
                            ? "bg-fp-gold"
                            : "border-2 border-fp-ivory/35 bg-fp-emerald"
                      }`}
                    >
                      {done && (
                        <Check className="h-3 w-3 text-fp-emerald-deep stroke-[3]" />
                      )}
                      {current && (
                        <span className="h-2 w-2 rounded-full bg-fp-emerald-deep" />
                      )}
                    </span>
                    <span
                      className={`text-[11px] font-medium transition-colors ${
                        current
                          ? "text-fp-gold"
                          : done
                            ? "text-fp-ivory"
                            : "text-fp-ivory/50 group-hover:text-fp-ivory/80"
                      }`}
                    >
                      {station.label}
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>

        {/* Tactile Perforation Divider with Semicircular Ticket Notches */}
        <div className="relative flex items-center" aria-hidden="true">
          <span className="-ml-3 h-6 w-6 shrink-0 rounded-full bg-fp-ivory" />
          <span className="h-px flex-1 border-t border-dashed border-fp-ivory/25" />
          <span className="-mr-3 h-6 w-6 shrink-0 rounded-full bg-fp-ivory" />
        </div>

        {/* Bottom Ticket Stub — Single Clear Focus Action */}
        <div className="flex flex-col gap-4 px-6 pt-4 pb-6 sm:flex-row sm:items-center sm:justify-between sm:px-7">
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-fp-gold">
              {nextStep.label}
            </p>
            <h2 className="mt-0.5 font-display text-lg font-medium leading-snug text-fp-ivory sm:text-xl">
              {nextStep.title}
            </h2>
            <p className="mt-0.5 text-xs font-light text-fp-ivory/75">
              {nextStep.description}
            </p>
          </div>

          <Link
            href={nextStep.href}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-fp-gold px-6 text-sm font-semibold text-fp-emerald-deep transition-colors hover:bg-fp-gold-soft active:scale-[0.98]"
          >
            <span>{nextStep.cta}</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* Right Desktop Column (stacks naturally beneath FuturePass on mobile) */}
      <div className="space-y-5 lg:col-span-5">
      {/* Clean 3-tab Pill Switcher positioned below the main Progress Card (zero edge clipping) */}
      <div className="grid grid-cols-3 gap-2">
        {(
          [
            { id: "skills", label: "Skill & Insight" },
            { id: "roadmap", label: "Roadmap" },
            { id: "careers", label: "Arah Karier" },
          ] as { id: HomeFilter; label: string }[]
        ).map((chip) => {
          const active = filter === chip.id;
          return (
            <button
              key={chip.id}
              type="button"
              onClick={() => setFilter(chip.id)}
              className={`h-10 rounded-full px-2 text-xs font-semibold transition-colors cursor-pointer truncate ${
                active
                  ? "bg-fp-emerald text-fp-ivory"
                  : "bg-fp-surface text-fp-muted shadow-[0_2px_10px_rgba(18,60,53,0.04)] hover:text-fp-emerald"
              }`}
            >
              {chip.label}
            </button>
          );
        })}
      </div>

      {/* Big Metric Pair: Skill + Insight (reference-inspired clean cards!) */}
      {showSkills && (
        <section className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="font-display text-xl font-medium text-fp-emerald">
              Ringkasan Profil
            </h2>
            <Link
              href="/skills"
              className="text-xs font-semibold text-fp-emerald hover:underline underline-offset-4"
            >
              Lihat semua
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            {/* Skill Card */}
            <Link
              href="/skills"
              className="rounded-[24px] bg-fp-surface p-5 shadow-[0_4px_20px_rgba(18,60,53,0.05)] transition-transform hover:-translate-y-0.5"
            >
              <p className="text-xs font-medium text-fp-muted">
                Skill Terpetakan
              </p>
              <div className="mt-2 flex items-baseline gap-2.5">
                <span className="font-display text-4xl font-semibold tabular-nums text-fp-emerald">
                  {totalSkills}
                </span>
                <span className="rounded-full bg-fp-gold/25 px-2.5 py-0.5 text-[11px] font-semibold text-fp-emerald-deep">
                  {skillCounts.developing} dibangun
                </span>
              </div>

              {totalSkills > 0 ? (
                <>
                  <div className="mt-4 flex h-2 w-full overflow-hidden rounded-full bg-fp-ivory">
                    <span
                      style={{ width: `${(skillCounts.have / totalSkills) * 100}%` }}
                      className="bg-fp-emerald"
                    />
                    <span
                      style={{
                        width: `${(skillCounts.developing / totalSkills) * 100}%`,
                      }}
                      className="bg-fp-gold"
                    />
                    <span
                      style={{
                        width: `${(skillCounts.want_to_learn / totalSkills) * 100}%`,
                      }}
                      className="bg-fp-sky"
                    />
                    <span
                      style={{
                        width: `${(skillCounts.unexplored / totalSkills) * 100}%`,
                      }}
                      className="bg-fp-border"
                    />
                  </div>
                  <p className="mt-2.5 text-[11px] text-fp-muted">
                    {skillCounts.have} bisa · {skillCounts.want_to_learn} ingin belajar ·{" "}
                    {skillCounts.unexplored} belum dicoba
                  </p>
                </>
              ) : (
                <p className="mt-3 text-xs text-fp-muted">
                  Ketuk untuk mulai memetakan skillmu.
                </p>
              )}
            </Link>

            {/* Insight Card */}
            <Link
              href="/skills"
              className="rounded-[24px] bg-fp-surface p-5 shadow-[0_4px_20px_rgba(18,60,53,0.05)] transition-transform hover:-translate-y-0.5"
            >
              <p className="text-xs font-medium text-fp-muted">
                Insight Potensi
              </p>
              <div className="mt-2 flex items-baseline gap-2.5">
                <span className="font-display text-4xl font-semibold tabular-nums text-fp-emerald">
                  {insights.length}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    insights.length === 0
                      ? "bg-fp-ivory text-fp-muted"
                      : pendingInsights > 0
                        ? "bg-fp-gold/30 text-fp-emerald-deep"
                        : "bg-fp-emerald text-fp-ivory"
                  }`}
                >
                  {insights.length === 0
                    ? "Belum ada"
                    : pendingInsights > 0
                      ? `${pendingInsights} menunggu`
                      : "Sudah ditinjau"}
                </span>
              </div>

              <div className="mt-4 flex h-2 w-full overflow-hidden rounded-full bg-fp-ivory">
                <span
                  style={{
                    width: `${
                      insights.length === 0
                        ? 0
                        : (reviewedInsights / insights.length) * 100
                    }%`,
                  }}
                  className="bg-fp-emerald transition-all"
                />
              </div>
              <p className="mt-2.5 text-[11px] text-fp-muted">
                {insights.length === 0
                  ? "Selesaikan Kenali Diri untuk melihat insight pertamamu."
                  : `${reviewedInsights} dari ${insights.length} sudah kamu setujui atau koreksi.`}
              </p>
            </Link>
          </div>
        </section>
      )}

      {/* Roadmap Minggu Ini — Pill Row Style ("Today" list aesthetic!) */}
      {showRoadmap && (
        <section className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="font-display text-xl font-medium text-fp-emerald">
              Minggu Ini
            </h2>
            <Link
              href="/roadmap"
              className="text-xs font-semibold text-fp-muted hover:text-fp-emerald"
            >
              {shortTermItems.length} Target →
            </Link>
          </div>

          {toastError && (
            <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-800">
              {toastError}
            </div>
          )}

          {shortTermItems.length === 0 ? (
            <div className="rounded-[22px] bg-fp-surface p-5 text-sm text-fp-muted shadow-[0_2px_14px_rgba(18,60,53,0.04)]">
              Belum ada target minggu ini. Buka halaman Roadmap untuk menyusunnya.
            </div>
          ) : (
            <ul className="space-y-2.5">
              {shortTermItems.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    disabled={savingId === item.id}
                    onClick={() => handleToggleRoadmap(item)}
                    className={`flex w-full items-center justify-between gap-3 rounded-[22px] bg-fp-surface p-4 text-left shadow-[0_3px_16px_rgba(18,60,53,0.045)] transition-all cursor-pointer ${
                      item.is_completed ? "opacity-70" : "hover:-translate-y-0.5"
                    }`}
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3.5">
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                          item.is_completed
                            ? "border-fp-emerald bg-fp-emerald text-fp-ivory"
                            : "border-fp-emerald/30 bg-fp-ivory"
                        }`}
                      >
                        {item.is_completed && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                      </span>
                      <div className="min-w-0">
                        <p
                          className={`truncate text-sm font-semibold ${
                            item.is_completed
                              ? "text-fp-muted line-through"
                              : "text-fp-emerald-deep"
                          }`}
                        >
                          {item.title}
                        </p>
                        <p className="truncate text-xs text-fp-muted">
                          {item.description}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-semibold ${
                        item.is_completed
                          ? "bg-fp-ivory text-fp-muted"
                          : "bg-fp-emerald text-fp-ivory"
                      }`}
                    >
                      {item.is_completed ? "Selesai" : TYPE_LABEL[item.item_type]}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {/* Career Directions */}
      {showCareers && (
        <section className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="font-display text-xl font-medium text-fp-emerald">
              Arah Karier
            </h2>
            <Link
              href="/explore"
              className="text-xs font-semibold text-fp-emerald hover:underline underline-offset-4"
            >
              Buka What-If
            </Link>
          </div>

          {careers.length === 0 ? (
            <div className="rounded-[24px] bg-fp-surface p-5 text-sm text-fp-muted shadow-[0_2px_14px_rgba(18,60,53,0.04)]">
              Setelah menyelesaikan skenario Kenali Diri, rekomendasi arah karier
              akan tampil di sini.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
              {careers.slice(0, 3).map((career) => {
                const badge = MATCH_BADGE[career.match_signal];
                return (
                  <Link
                    key={career.id}
                    href="/explore"
                    className="group flex flex-col justify-between rounded-[24px] bg-fp-surface p-5 shadow-[0_4px_18px_rgba(18,60,53,0.045)] transition-transform hover:-translate-y-0.5"
                  >
                    <div>
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                      <h3 className="mt-3 font-display text-lg font-medium text-fp-emerald group-hover:underline underline-offset-4">
                        {career.title}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-fp-muted">
                        {career.overview}
                      </p>
                    </div>
                    <p className="mt-4 text-xs font-semibold text-fp-emerald">
                      Lihat trade-off →
                    </p>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      )}
      </div>
      </div>
    </div>
  );
}

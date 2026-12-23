"use client";

import Link from "next/link";
import { ArrowLeft, Printer, Bookmark } from "lucide-react";
import type { HomeDashboardData, SkillItem } from "@/lib/data/demo-profile";
import type { EvidenceType, SkillStatus } from "@/lib/schemas/ai";

export interface LatestSimulationSummary {
  scenario_question: string;
  path_a_title: string;
  path_b_title: string;
  comparison_summary: string;
  key_decision_question: string;
}

interface SelfReportViewProps {
  data: HomeDashboardData;
  latestSimulation: LatestSimulationSummary | null;
  generatedDateLabel: string;
}

const STATUS_ROWS: {
  key: SkillStatus;
  label: string;
  barClass: string;
}[] = [
  { key: "have", label: "Sudah bisa", barClass: "bg-fp-emerald" },
  { key: "developing", label: "Sedang dibangun", barClass: "bg-fp-gold" },
  { key: "want_to_learn", label: "Ingin dipelajari", barClass: "bg-fp-sky" },
  { key: "unexplored", label: "Belum dicoba", barClass: "bg-fp-border" },
];

const EVIDENCE_LABEL: Record<EvidenceType, { label: string; className: string }> = {
  observed: { label: "Observasi", className: "bg-fp-emerald text-fp-ivory" },
  self_assessed: {
    label: "Penilaian diri",
    className: "bg-fp-sky/35 text-fp-emerald-deep",
  },
  ai_hypothesis: {
    label: "Hipotesis AI",
    className: "bg-fp-gold/25 text-fp-emerald-deep",
  },
};

const HITL_LABEL: Record<string, string> = {
  accepted: "Disetujui",
  revised: "Direvisi",
  challenged: "Dikoreksi",
  pending: "Menunggu",
};

const HORIZON_LABEL: Record<string, string> = {
  short: "Pendek",
  medium: "Menengah",
  long: "Panjang",
};

export default function SelfReportView({
  data,
  latestSimulation,
  generatedDateLabel,
}: SelfReportViewProps) {
  const {
    profile,
    completedAnswersCount,
    totalScenarioSteps,
    skills,
    insights,
    careers,
    roadmap,
  } = data;

  const reviewedCount = insights.filter(
    (i) => i.hitl_status === "accepted" || i.hitl_status === "revised"
  ).length;
  const completedRoadmapCount = roadmap.filter((r) => r.is_completed).length;

  const skillCounts: Record<SkillStatus, number> = {
    have: skills.filter((s) => s.status === "have").length,
    developing: skills.filter((s) => s.status === "developing").length,
    want_to_learn: skills.filter((s) => s.status === "want_to_learn").length,
    unexplored: skills.filter((s) => s.status === "unexplored").length,
  };
  const maxSkillCount = Math.max(...Object.values(skillCounts), 1);

  const highlightSkills: SkillItem[] = skills
    .filter((s) => s.status === "have" || s.status === "developing")
    .slice(0, 4);

  const savedCareers = careers.filter((c) => c.user_saved);
  const displayCareers =
    savedCareers.length > 0 ? savedCareers.slice(0, 2) : careers.slice(0, 2);

  const displayInsights = insights.slice(0, 3);

  const nextSteps = roadmap
    .filter((r) => !r.is_completed)
    .sort((a, b) => {
      const rank = { short: 0, medium: 1, long: 2 };
      return rank[a.horizon] - rank[b.horizon];
    })
    .slice(0, 3);

  return (
    <div className="mx-auto max-w-3xl space-y-3">
      {/* Top Action Strip (hidden on print) */}
      <div className="flex items-center justify-between gap-3 print:hidden">
        <Link
          href="/home"
          className="inline-flex h-9 items-center gap-1.5 rounded-full bg-fp-surface px-3.5 text-xs font-semibold text-fp-emerald shadow-[0_2px_10px_rgba(18,60,53,0.06)] transition-colors hover:bg-fp-ivory"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Beranda</span>
        </Link>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex h-9 items-center gap-1.5 rounded-full bg-fp-emerald px-4 text-xs font-semibold text-fp-ivory shadow-[0_6px_16px_rgba(18,60,53,0.16)] transition-colors hover:bg-fp-emerald-deep cursor-pointer"
        >
          <Printer className="h-3.5 w-3.5 text-fp-gold" />
          <span>Simpan PDF</span>
        </button>
      </div>

      {/* Compact 1-Page A4 e-Rapor Diri Sheet */}
      <article className="space-y-4 rounded-[28px] bg-fp-surface p-5 text-fp-emerald-deep shadow-[0_12px_36px_rgba(18,60,53,0.07)] sm:p-7 print:space-y-3.5 print:rounded-none print:p-0 print:shadow-none">
        {/* Compact Header / Kop */}
        <header className="flex flex-wrap items-end justify-between gap-3 border-b border-fp-border pb-3.5">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-brand text-[11px] font-semibold tracking-[0.2em] text-fp-emerald">
                FUTUREPATH
              </span>
              <span className="text-[10px] font-semibold tracking-[0.12em] text-fp-gold uppercase">
                · e-Rapor Diri
              </span>
            </div>
            <h1 className="mt-1 font-display text-2xl font-medium tracking-[-0.025em] text-fp-emerald sm:text-[28px]">
              {profile.display_name}
            </h1>
            <p className="text-[11px] text-fp-muted">
              {profile.education_stage} · Usia {profile.age_band} tahun · Tahap{" "}
              {profile.discovery_stage}/4
            </p>
          </div>
          <p className="rounded-full bg-fp-ivory px-3 py-1 text-[10.5px] font-medium text-fp-muted">
            {generatedDateLabel}
          </p>
        </header>

        {/* Sleek 4-Metric Strip */}
        <section className="grid grid-cols-4 gap-2">
          {[
            {
              label: "Skenario",
              value: `${completedAnswersCount}/${totalScenarioSteps}`,
            },
            { label: "Skill", value: `${skills.length}` },
            {
              label: "Insight",
              value: `${reviewedCount}/${insights.length}`,
            },
            {
              label: "Target",
              value: `${completedRoadmapCount}/${roadmap.length}`,
            },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl bg-fp-ivory/70 px-2 py-2 text-center"
            >
              <p className="font-display text-base font-semibold text-fp-emerald sm:text-lg">
                {stat.value}
              </p>
              <p className="text-[10px] text-fp-muted">{stat.label}</p>
            </div>
          ))}
        </section>

        {/* 2-Column Balanced Body (fits cleanly on 1 A4 page!) */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 print:grid-cols-2 print:gap-4">
          {/* LEFT COLUMN: Skills + Insights */}
          <div className="space-y-4">
            {/* Peta Skill */}
            <section className="space-y-2">
              <h2 className="text-xs font-semibold tracking-wide text-fp-emerald uppercase">
                Peta Skill
              </h2>
              <div className="space-y-1.5">
                {STATUS_ROWS.map((row) => {
                  const count = skillCounts[row.key];
                  const pct =
                    count === 0 ? 4 : Math.round((count / maxSkillCount) * 100);
                  return (
                    <div key={row.key} className="space-y-0.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-fp-emerald-deep">{row.label}</span>
                        <span className="font-semibold text-fp-emerald">
                          {count}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-fp-ivory">
                        <div
                          className={`h-full rounded-full ${row.barClass}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {highlightSkills.length > 0 && (
                <div className="flex flex-wrap gap-1 pt-1">
                  {highlightSkills.map((sk) => (
                    <span
                      key={sk.id}
                      className="rounded-full bg-fp-ivory px-2.5 py-0.5 text-[10px] font-medium text-fp-emerald-deep"
                    >
                      {sk.skill_name}
                    </span>
                  ))}
                </div>
              )}
            </section>

            {/* Insight Potensi (HITL) */}
            <section className="space-y-2">
              <h2 className="text-xs font-semibold tracking-wide text-fp-emerald uppercase">
                Insight &amp; Verifikasi
              </h2>
              {displayInsights.length === 0 ? (
                <p className="text-[11px] italic text-fp-muted">
                  Belum ada insight dari Kenali Diri.
                </p>
              ) : (
                <div className="space-y-2">
                  {displayInsights.map((ins) => {
                    const badge = EVIDENCE_LABEL[ins.evidence_type];
                    return (
                      <div
                        key={ins.id}
                        className="break-inside-avoid rounded-xl bg-fp-ivory/55 p-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[9.5px] font-semibold ${badge.className}`}
                          >
                            {badge.label}
                          </span>
                          <span className="text-[10px] font-medium text-fp-muted">
                            {HITL_LABEL[ins.hitl_status] ?? ins.hitl_status}
                          </span>
                        </div>
                        <p className="mt-1.5 text-[12px] font-semibold leading-snug text-fp-emerald-deep">
                          {ins.title}
                        </p>
                        <p className="mt-0.5 line-clamp-2 text-[10.5px] leading-snug text-fp-muted">
                          {ins.summary}
                        </p>
                        {ins.user_challenge_note && (
                          <p className="mt-1 border-l-2 border-fp-gold pl-2 text-[10px] leading-snug text-fp-emerald-deep">
                            <strong>Koreksi:</strong> {ins.user_challenge_note}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>

          {/* RIGHT COLUMN: Careers + What-If + Next Steps */}
          <div className="space-y-4">
            {/* Arah Karier */}
            <section className="space-y-2">
              <h2 className="text-xs font-semibold tracking-wide text-fp-emerald uppercase">
                Arah Karier
              </h2>
              {displayCareers.length === 0 ? (
                <p className="text-[11px] italic text-fp-muted">
                  Belum ada arah karier yang disimpan.
                </p>
              ) : (
                <div className="space-y-2">
                  {displayCareers.map((car) => (
                    <div
                      key={car.id}
                      className="break-inside-avoid rounded-xl bg-fp-ivory/55 p-2.5"
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <p className="text-[12px] font-semibold text-fp-emerald">
                          {car.title}
                        </p>
                        {car.user_saved && (
                          <Bookmark className="h-3 w-3 shrink-0 fill-fp-gold text-fp-gold" />
                        )}
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-[10.5px] leading-snug text-fp-muted">
                        {car.why_match}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Simulasi What-If Terakhir */}
            {latestSimulation && (
              <section className="break-inside-avoid rounded-xl bg-fp-emerald p-3 text-fp-ivory">
                <p className="text-[9.5px] font-medium text-fp-gold uppercase tracking-wide">
                  Simulasi Terakhir
                </p>
                <p className="mt-0.5 text-[12px] font-semibold">
                  {latestSimulation.path_a_title} vs{" "}
                  {latestSimulation.path_b_title}
                </p>
                <p className="mt-1 line-clamp-3 text-[10.5px] font-light leading-snug text-fp-ivory/85">
                  {latestSimulation.comparison_summary}
                </p>
              </section>
            )}

            {/* Fokus Langkah Berikutnya */}
            <section className="space-y-2">
              <h2 className="text-xs font-semibold tracking-wide text-fp-emerald uppercase">
                Fokus Terdekat
              </h2>
              {nextSteps.length === 0 ? (
                <p className="text-[11px] italic text-fp-muted">
                  Belum ada target aktif.
                </p>
              ) : (
                <ul className="space-y-1.5">
                  {nextSteps.map((item) => (
                    <li
                      key={item.id}
                      className="break-inside-avoid flex items-start gap-2 rounded-xl bg-fp-ivory/55 px-2.5 py-2"
                    >
                      <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-fp-gold" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[11.5px] font-semibold text-fp-emerald-deep">
                          {item.title}
                        </p>
                        <p className="truncate text-[10px] text-fp-muted">
                          {HORIZON_LABEL[item.horizon] ?? item.horizon} ·{" "}
                          {item.description}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>

        {/* Single-line Ethics Footer */}
        <footer className="border-t border-fp-border pt-2.5 text-center text-[10px] text-fp-muted">
          Dokumen eksplorasi mandiri <strong>FuturePath</strong> — bukan tes
          psikologi atau penentu akhir. Kamu bebas mengubah profil kapan saja.
        </footer>
      </article>
    </div>
  );
}

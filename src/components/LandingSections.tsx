"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Check } from "lucide-react";

const STEPS = [
  {
    num: "01",
    title: "Kenali Diri",
    desc: "6 skenario nyata yang menyesuaikan pilihanmu.",
  },
  {
    num: "02",
    title: "Peta Skill & Insight",
    desc: "Catat level jujur dan koreksi hipotesis AI.",
  },
  {
    num: "03",
    title: "What-If & Karier",
    desc: "Bandingkan dua jalur lengkap dengan tes 7 hari.",
  },
  {
    num: "04",
    title: "Roadmap & Playground",
    desc: "Langkah realistis mingguan dan ruang diskusi AI.",
  },
] as const;

const PRINCIPLES = [
  {
    title: "Tanpa label permanen",
    desc: "Bukan diagnosis psikologi atau angka mati.",
  },
  {
    title: "Bukti transparan",
    desc: "Observasi, penilaian diri, dan hipotesis dibedakan.",
  },
  {
    title: "Bebas koreksi AI",
    desc: "Setujui yang pas, tantang yang kurang sesuai.",
  },
] as const;

type PreviewTab = "scenario" | "skill" | "whatif";
type MiniSkillStatus = "Bisa" | "Proses" | "Ingin" | "Belum";

const STATUS_ORDER: MiniSkillStatus[] = ["Bisa", "Proses", "Ingin", "Belum"];

const STATUS_STYLE: Record<MiniSkillStatus, string> = {
  Bisa: "bg-fp-emerald text-fp-ivory",
  Proses: "bg-fp-gold/25 text-fp-emerald-deep",
  Ingin: "bg-fp-sky/35 text-fp-emerald-deep",
  Belum: "bg-fp-ivory text-fp-muted",
};

const INITIAL_MINI_SKILLS: { name: string; status: MiniSkillStatus }[] = [
  { name: "Visual thinking", status: "Bisa" },
  { name: "Dasar web", status: "Proses" },
  { name: "Public speaking", status: "Ingin" },
  { name: "Riset data", status: "Belum" },
];

export default function LandingSections() {
  const [tab, setTab] = useState<PreviewTab>("scenario");
  const [choice, setChoice] = useState<"ask" | "build">("ask");
  const [miniSkills, setMiniSkills] = useState(INITIAL_MINI_SKILLS);
  const [path, setPath] = useState<"software" | "design">("software");

  const cycleMiniSkill = (idx: number) => {
    setMiniSkills((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        const next =
          STATUS_ORDER[(STATUS_ORDER.indexOf(item.status) + 1) % STATUS_ORDER.length];
        return { ...item, status: next };
      })
    );
  };

  return (
    <div className="bg-fp-ivory text-fp-emerald-deep">
      <div className="mx-auto max-w-7xl space-y-12 px-4 py-14 sm:px-6 sm:space-y-16 sm:py-20 lg:px-12 xl:px-16">
        {/* 01: Alur 4 Tahap — 1 clean divided card */}
        <section className="space-y-5">
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold tracking-[0.14em] text-fp-gold uppercase">
              Cara Kerja
            </p>
            <h2 className="font-display text-2xl font-medium tracking-[-0.025em] text-fp-emerald sm:text-3xl">
              Peta yang ikut tumbuh bersamamu.
            </h2>
          </div>

          <div className="overflow-hidden rounded-[28px] bg-fp-surface shadow-[0_8px_28px_rgba(18,60,53,0.06)]">
            <div className="grid grid-cols-1 divide-y divide-fp-ivory sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
              {STEPS.map((step, i) => (
                <div
                  key={step.num}
                  className={`p-5 sm:p-6 ${
                    i === 1 || i === 3 ? "sm:border-l sm:border-fp-ivory lg:border-l-0" : ""
                  } ${i >= 2 ? "sm:border-t sm:border-fp-ivory lg:border-t-0" : ""}`}
                >
                  <span className="font-display text-xs font-semibold tabular-nums text-fp-gold">
                    {step.num}
                  </span>
                  <h3 className="mt-2 font-display text-base font-medium text-fp-emerald">
                    {step.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-fp-muted">
                    {step.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 02: Prinsip & Kendali (Signature Deep Emerald Card) */}
        <section className="relative overflow-hidden rounded-[28px] bg-fp-emerald px-6 py-7 text-fp-ivory shadow-[0_14px_36px_rgba(18,60,53,0.16)] sm:px-8 sm:py-9">
          <svg
            aria-hidden="true"
            viewBox="0 0 220 220"
            className="pointer-events-none absolute -top-20 -right-16 h-56 w-56 opacity-[0.08]"
            fill="none"
          >
            <circle cx="110" cy="110" r="88" stroke="#C6A15B" strokeWidth="1.5" />
            <circle
              cx="110"
              cy="110"
              r="62"
              stroke="#F5F1E8"
              strokeWidth="1"
              strokeDasharray="4 6"
            />
          </svg>

          <div className="relative grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5">
              <p className="text-[11px] font-semibold tracking-[0.14em] text-fp-gold uppercase">
                Kendali Penuh
              </p>
              <h2 className="mt-1.5 font-display text-2xl font-medium leading-snug tracking-[-0.02em] sm:text-[28px]">
                AI memberi saran. Kamu yang memutuskan.
              </h2>
            </div>

            <ul className="divide-y divide-fp-ivory/12 lg:col-span-7">
              {PRINCIPLES.map((item) => (
                <li
                  key={item.title}
                  className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0 sm:py-3.5"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-fp-ivory">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-xs font-light text-fp-ivory/75">
                      {item.desc}
                    </p>
                  </div>
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-fp-gold" />
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 03: Interactive Mini Preview (zero login) */}
        <section className="space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.14em] text-fp-gold uppercase">
                Pratinjau Cepat
              </p>
              <h2 className="mt-1 font-display text-2xl font-medium tracking-[-0.025em] text-fp-emerald sm:text-3xl">
                Coba tanpa daftar dulu.
              </h2>
            </div>

            <div className="grid grid-cols-3 rounded-full bg-fp-surface p-1 shadow-[0_4px_16px_rgba(18,60,53,0.05)] sm:w-auto">
              {(
                [
                  { id: "scenario", label: "Skenario" },
                  { id: "skill", label: "Skill" },
                  { id: "whatif", label: "What-If" },
                ] as { id: PreviewTab; label: string }[]
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`h-9 rounded-full px-4 text-xs font-semibold transition-colors cursor-pointer ${
                    tab === item.id
                      ? "bg-fp-emerald text-fp-ivory"
                      : "text-fp-muted hover:text-fp-emerald"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-[28px] bg-fp-surface p-5 shadow-[0_8px_28px_rgba(18,60,53,0.06)] sm:p-7">
            {tab === "scenario" && (
              <div className="space-y-4">
                <p className="font-display text-base font-medium text-fp-emerald sm:text-lg">
                  Pendaftar acara sekolah masih sepi. Langkah pertamamu?
                </p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setChoice("ask")}
                    className={`rounded-2xl px-4 py-3 text-left text-xs font-medium transition-colors cursor-pointer ${
                      choice === "ask"
                        ? "bg-fp-emerald text-fp-ivory"
                        : "bg-fp-ivory/80 text-fp-emerald hover:bg-fp-ivory"
                    }`}
                  >
                    Tanya 5 teman alasan mereka belum daftar
                  </button>
                  <button
                    type="button"
                    onClick={() => setChoice("build")}
                    className={`rounded-2xl px-4 py-3 text-left text-xs font-medium transition-colors cursor-pointer ${
                      choice === "build"
                        ? "bg-fp-emerald text-fp-ivory"
                        : "bg-fp-ivory/80 text-fp-emerald hover:bg-fp-ivory"
                    }`}
                  >
                    Rapikan poster &amp; alur pendaftaran
                  </button>
                </div>
                <p className="border-l-2 border-fp-gold pl-3 text-xs leading-relaxed text-fp-muted">
                  {choice === "ask"
                    ? "Sinyal awal: menggali akar masalah sebelum bertindak — hipotesis ini bisa kamu koreksi."
                    : "Sinyal awal: cepat memperbaiki pengalaman & visual — hipotesis ini bisa kamu koreksi."}
                </p>
              </div>
            )}

            {tab === "skill" && (
              <div className="space-y-3.5">
                <p className="text-xs text-fp-muted">
                  Ketuk salah satu skill untuk memindahkan tahapnya:
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {miniSkills.map((sk, i) => (
                    <button
                      key={sk.name}
                      type="button"
                      onClick={() => cycleMiniSkill(i)}
                      className="flex items-center justify-between gap-3 rounded-2xl bg-fp-ivory/55 px-4 py-3 text-left transition-colors hover:bg-fp-ivory cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2 text-xs font-semibold text-fp-emerald-deep">
                        {sk.status === "Bisa" && (
                          <Check className="h-3.5 w-3.5 text-fp-emerald" />
                        )}
                        {sk.name}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold ${STATUS_STYLE[sk.status]}`}
                      >
                        {sk.status}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {tab === "whatif" && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-2 sm:w-fit">
                  <button
                    type="button"
                    onClick={() => setPath("software")}
                    className={`h-9 rounded-full px-4 text-xs font-semibold transition-colors cursor-pointer ${
                      path === "software"
                        ? "bg-fp-emerald text-fp-ivory"
                        : "bg-fp-ivory/80 text-fp-emerald"
                    }`}
                  >
                    Software
                  </button>
                  <button
                    type="button"
                    onClick={() => setPath("design")}
                    className={`h-9 rounded-full px-4 text-xs font-semibold transition-colors cursor-pointer ${
                      path === "design"
                        ? "bg-fp-emerald text-fp-ivory"
                        : "bg-fp-ivory/80 text-fp-emerald"
                    }`}
                  >
                    Desain UI/UX
                  </button>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-fp-emerald-deep">
                      Estimasi belajar awal
                    </span>
                    <span className="font-semibold text-fp-emerald">
                      {path === "software" ? "9–18 bln" : "6–12 bln"}
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-fp-ivory">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        path === "software" ? "w-full bg-fp-emerald" : "w-2/3 bg-fp-sky"
                      }`}
                    />
                  </div>
                  <p className="pt-1 text-xs leading-relaxed text-fp-muted">
                    {path === "software"
                      ? "Tantangan: sabar saat debugging. Tes 7 hari: buat 1 halaman web sederhana untuk keperluan sekolah."
                      : "Tantangan: siap menerima kritik revisi. Tes 7 hari: redesain 1 layar aplikasi yang membingungkan."}
                  </p>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* 04: Quiet Closing CTA */}
        <section className="space-y-4 pt-2 text-center">
          <h2 className="font-display text-2xl font-medium tracking-[-0.025em] text-fp-emerald sm:text-3xl">
            Mulai dari satu langkah kecil.
          </h2>
          <div className="flex flex-col items-center justify-center gap-2.5 sm:flex-row">
            <Link
              href="/auth"
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-fp-emerald px-7 text-sm font-semibold text-fp-ivory shadow-[0_8px_20px_rgba(18,60,53,0.16)] transition-colors hover:bg-fp-emerald-deep sm:w-auto"
            >
              <span>Mulai Sekarang</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/demo"
              className="inline-flex h-12 w-full items-center justify-center rounded-full bg-fp-surface px-7 text-sm font-semibold text-fp-emerald shadow-[0_4px_14px_rgba(18,60,53,0.06)] transition-colors hover:bg-fp-gold/20 sm:w-auto"
            >
              Coba Mode Demo
            </Link>
          </div>
        </section>
      </div>

      {/* Minimal Footer */}
      <footer className="border-t border-fp-border/70">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-6 text-center sm:flex-row sm:px-6 sm:text-left lg:px-12 xl:px-16">
          <span className="font-brand text-[12px] font-semibold tracking-[0.18em] text-fp-emerald">
            FUTUREPATH
          </span>
          <p className="text-[11px] text-fp-muted">
            Eksplorasi potensi &amp; arah masa depan untuk remaja 15–19 tahun.
          </p>
        </div>
      </footer>
    </div>
  );
}

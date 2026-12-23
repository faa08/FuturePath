"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { X, Check } from "lucide-react";

type LandmarkId = "discover" | "skills" | "simulate";

interface Landmark {
  id: LandmarkId;
  step: string;
  label: string;
  title: string;
  summary: string;
  ctaLabel: string;
}

const LANDMARKS: Landmark[] = [
  {
    id: "discover",
    step: "01",
    label: "Kenali Diri",
    title: "Kenali polamu lewat pilihan nyata",
    summary:
      "Enam skenario adaptif yang menyesuaikan jawabanmu—lengkap dengan bukti yang bisa kamu koreksi.",
    ctaLabel: "Coba skenario",
  },
  {
    id: "skills",
    step: "02",
    label: "Skill",
    title: "Petakan skill dengan jujur",
    summary:
      "Pisahkan skill yang sudah dikuasai, sedang dibangun, ingin dipelajari, dan yang belum sempat dicoba.",
    ctaLabel: "Lihat peta skill",
  },
  {
    id: "simulate",
    step: "03",
    label: "What-If",
    title: "Simulasikan jalur sebelum memilih",
    summary:
      "Bandingkan dua arah karier berdampingan—waktu belajar, tantangan, dan eksperimen 7 hari.",
    ctaLabel: "Jalankan simulasi",
  },
];

type SkillStatus = "Sudah bisa" | "Dibangun" | "Ingin belajar" | "Belum dicoba";
const SKILL_ORDER: SkillStatus[] = [
  "Sudah bisa",
  "Dibangun",
  "Ingin belajar",
  "Belum dicoba",
];

const INITIAL_SKILLS: { name: string; status: SkillStatus }[] = [
  { name: "Visual thinking", status: "Sudah bisa" },
  { name: "Python & logika", status: "Dibangun" },
  { name: "Public speaking", status: "Ingin belajar" },
  { name: "Riset pengguna", status: "Belum dicoba" },
];

function InteractiveSnippet({
  activeId,
  scenarioChoice,
  setScenarioChoice,
  skills,
  onCycleSkill,
  simPath,
  setSimPath,
}: {
  activeId: LandmarkId;
  scenarioChoice: "interview" | "prototype";
  setScenarioChoice: (v: "interview" | "prototype") => void;
  skills: { name: string; status: SkillStatus }[];
  onCycleSkill: (i: number) => void;
  simPath: "software" | "design";
  setSimPath: (v: "software" | "design") => void;
}) {
  if (activeId === "discover") {
    return (
      <div className="mt-3 space-y-2">
        <p className="text-[11px] text-fp-ivory/75">
          Pendaftar acara sekolah sepi. Langkah pertamamu?
        </p>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => setScenarioChoice("interview")}
            className={`border px-2.5 py-1.5 text-left text-[11px] transition-colors cursor-pointer ${
              scenarioChoice === "interview"
                ? "border-fp-gold bg-fp-gold/15 text-fp-ivory"
                : "border-fp-ivory/15 bg-fp-emerald-deep/60 text-fp-ivory/70 hover:border-fp-ivory/35"
            }`}
          >
            Tanya 5 teman alasannya
          </button>
          <button
            type="button"
            onClick={() => setScenarioChoice("prototype")}
            className={`border px-2.5 py-1.5 text-left text-[11px] transition-colors cursor-pointer ${
              scenarioChoice === "prototype"
                ? "border-fp-gold bg-fp-gold/15 text-fp-ivory"
                : "border-fp-ivory/15 bg-fp-emerald-deep/60 text-fp-ivory/70 hover:border-fp-ivory/35"
            }`}
          >
            Rancang ulang alur daftar
          </button>
        </div>
        <p className="text-[11px] leading-relaxed text-fp-ivory/80">
          <span className="font-medium text-fp-gold">● </span>
          <span>
            {scenarioChoice === "interview"
              ? "Sinyal: mencari akar masalah (riset & strategi). Bisa dikoreksi."
              : "Sinyal: iterasi visual & cepat (desain & produk). Bisa dikoreksi."}
          </span>
        </p>
      </div>
    );
  }

  if (activeId === "skills") {
    return (
      <div className="mt-3">
        <p className="text-[11px] text-fp-ivory/70">Ketuk skill untuk ubah tahap:</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {skills.map((skill, idx) => (
            <button
              key={skill.name}
              type="button"
              onClick={() => onCycleSkill(idx)}
              className={`inline-flex items-center gap-1 border px-2 py-1 text-[11px] transition-colors cursor-pointer ${
                skill.status === "Sudah bisa"
                  ? "border-fp-gold bg-fp-gold/20 text-fp-ivory"
                  : skill.status === "Dibangun"
                    ? "border-fp-sky/60 bg-fp-sky/10 text-fp-ivory"
                    : "border-fp-ivory/20 bg-fp-emerald-deep/60 text-fp-ivory/75"
              }`}
            >
              {skill.status === "Sudah bisa" && <Check className="h-2.5 w-2.5 text-fp-gold" />}
              <span>{skill.name}</span>
              <span className="text-[10px] text-fp-ivory/55">({skill.status})</span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mt-3 space-y-2">
      <div className="flex gap-1.5">
        <button
          type="button"
          onClick={() => setSimPath("software")}
          className={`border px-2.5 py-1 text-[11px] transition-colors cursor-pointer ${
            simPath === "software"
              ? "border-fp-gold bg-fp-gold/15 text-fp-ivory"
              : "border-fp-ivory/15 text-fp-ivory/65"
          }`}
        >
          What if: Software
        </button>
        <button
          type="button"
          onClick={() => setSimPath("design")}
          className={`border px-2.5 py-1 text-[11px] transition-colors cursor-pointer ${
            simPath === "design"
              ? "border-fp-gold bg-fp-gold/15 text-fp-ivory"
              : "border-fp-ivory/15 text-fp-ivory/65"
          }`}
        >
          What if: Desain
        </button>
      </div>
      <p className="text-[11px] leading-relaxed text-fp-ivory/80">
        {simPath === "software"
          ? "12–18 bln belajar · Permintaan tinggi, butuh sabar saat debugging · Coba: buat alat mini 1 halaman untuk sekolah."
          : "6–12 bln portofolio · Gabungan empati & visual, butuh tahan kritik · Coba: redesain 1 layar aplikasi yang membingungkan."}
      </p>
    </div>
  );
}

export default function HeroBanner() {
  const [activeId, setActiveId] = useState<LandmarkId | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scenarioChoice, setScenarioChoice] = useState<"interview" | "prototype">(
    "interview"
  );
  const [skills, setSkills] = useState(INITIAL_SKILLS);
  const [simPath, setSimPath] = useState<"software" | "design">("software");

  const activeLandmark = activeId
    ? LANDMARKS.find((l) => l.id === activeId) ?? null
    : null;

  const cycleSkill = (index: number) => {
    setSkills((prev) =>
      prev.map((item, i) => {
        if (i !== index) return item;
        const next =
          (SKILL_ORDER.indexOf(item.status) + 1) % SKILL_ORDER.length;
        return { ...item, status: SKILL_ORDER[next] };
      })
    );
  };

  return (
    <header className="relative w-full">
      {/* ================================================================
          MOBILE HERO (< lg): Full-bleed art, sky copy (right), bottom CTAs
          ================================================================ */}
      <section
        aria-label="FuturePath Hero"
        className="relative flex min-h-[100svh] w-full flex-col overflow-hidden bg-fp-emerald lg:hidden"
      >
        {/* Full-bleed Artwork Background (absolute inset-0 so it NEVER collapses) */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute inset-0 animate-fp-breathe">
            <Image
              src="/hero-futurepath-mobile.jpg"
              alt="Teenager looking toward golden stairs and a future skyline"
              fill
              priority
              sizes="100vw"
              className="object-cover object-bottom"
            />
          </div>

          {/* Soft ambient warmth gently pulsing behind the rising sun */}
          <div
            aria-hidden="true"
            className="animate-fp-sun-glow absolute left-[58%] top-[59%] h-44 w-44 -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{
              background:
                "radial-gradient(circle, rgba(198,161,91,0.4) 0%, rgba(198,161,91,0.08) 50%, transparent 72%)",
            }}
          />

          {/* Whisper-light top sky scrim strictly for crisp Ivory text */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-[44%]"
            style={{
              background:
                "linear-gradient(180deg, rgba(18,60,53,0.42) 0%, rgba(18,60,53,0.16) 62%, rgba(18,60,53,0) 100%)",
            }}
          />

          {/* Tight bottom scrim only behind the buttons (keeps stairs bright) */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-[20%]"
            style={{
              background:
                "linear-gradient(0deg, rgba(11,38,34,0.72) 0%, rgba(11,38,34,0.28) 58%, rgba(11,38,34,0) 100%)",
            }}
          />
        </div>

        {/* Minimal Top Bar */}
        <nav
          aria-label="Primary navigation"
          className="relative z-30 flex items-center justify-between px-6 pt-5"
        >
          <Link
            href="/"
            className="font-brand text-[15px] font-semibold tracking-[0.16em] text-fp-ivory"
          >
            FUTUREPATH
          </Link>

          <button
            type="button"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
            className="flex h-9 w-9 flex-col items-end justify-center gap-1.5 text-fp-ivory cursor-pointer"
          >
            {menuOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <>
                <span className="h-[1.5px] w-6 bg-fp-ivory" />
                <span className="h-[1.5px] w-4 bg-fp-ivory/85" />
                <span className="h-[1.5px] w-5 bg-fp-ivory/70" />
              </>
            )}
          </button>
        </nav>

        {/* Minimal Slide-down Navigation Drawer */}
        {menuOpen && (
          <div className="absolute inset-x-0 top-16 z-40 border-y border-fp-ivory/15 bg-fp-emerald/95 px-6 py-5 backdrop-blur-md">
            <div className="flex flex-col gap-3.5 text-sm text-fp-ivory/90">
              <Link href="/auth" onClick={() => setMenuOpen(false)}>
                Masuk / Daftar
              </Link>
              <Link href="/demo" onClick={() => setMenuOpen(false)}>
                Coba Mode Demo
              </Link>
            </div>
          </div>
        )}

        {/* Headline & Subtitle in the right-offset sky pocket, resting right above the skyline */}
        <div className="relative z-20 mt-[15svh] ml-auto w-full max-w-[295px] px-6 text-left">
          <h1 className="font-display text-[36px] font-medium leading-[1.06] tracking-[-0.02em] text-fp-ivory [text-shadow:0_2px_14px_rgba(11,38,34,0.32)]">
            Kenali Arah
            <br />
            Masa Depanmu
          </h1>

          <p className="mt-2.5 text-[14px] font-light leading-[1.5] text-fp-ivory/90 text-justify [text-shadow:0_1px_10px_rgba(11,38,34,0.35)]">
            Petakan skill, uji pilihan nyata, dan jelajahi jalur masa depan
            yang realistis untukmu.
          </p>
        </div>

        {/* Open Center Stage — teenager, sun, skyline & stairs 100% unobstructed */}
        <div className="flex-1" aria-hidden="true" />

        {/* Balanced 50/50 Buttons anchored cleanly at the bottom dark edge */}
        <div className="relative z-20 grid grid-cols-2 gap-3 px-6 pb-[max(1.75rem,env(safe-area-inset-bottom))]">
          <Link
            href="/auth"
            className="inline-flex h-12 items-center justify-center rounded-xl bg-fp-gold px-4 text-[14px] font-semibold text-fp-emerald-deep transition-colors hover:bg-fp-gold-soft active:scale-[0.98]"
          >
            Mulai Sekarang
          </Link>
          <Link
            href="/demo"
            className="inline-flex h-12 items-center justify-center rounded-xl border border-fp-ivory/50 bg-fp-emerald/60 px-4 text-[14px] font-medium text-fp-ivory transition-colors hover:border-fp-ivory/80 hover:bg-fp-emerald/80 active:scale-[0.98]"
          >
            Coba Demo
          </Link>
        </div>
      </section>

      {/* ================================================================
          DESKTOP HERO (>= lg): Full-bleed 16:9 cinematic editorial canvas
          ================================================================ */}
      <section
        aria-label="FuturePath Hero Desktop"
        className="relative hidden min-h-[100svh] w-full flex-col overflow-hidden bg-fp-emerald-deep lg:flex"
      >
        {/* Full-bleed 16:9 Breathing Artwork */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="relative h-full w-full animate-fp-breathe">
            <Image
              src="/hero-futurepath-desktop.jpg"
              alt="Teenager looking toward golden stairs and a future city skyline"
              fill
              priority
              sizes="100vw"
              className="object-cover object-bottom"
            />
          </div>

          {/* Subtle warm pulse behind the rising golden sun */}
          <div
            aria-hidden="true"
            className="animate-fp-sun-glow absolute left-[55%] top-[61%] h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{
              background:
                "radial-gradient(circle, rgba(198,161,91,0.42) 0%, rgba(198,161,91,0.08) 48%, transparent 72%)",
            }}
          />

          {/* Whisper-light top sky gradient for crisp Ivory text legibility */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-[48%]"
            style={{
              background:
                "linear-gradient(180deg, rgba(11,38,34,0.62) 0%, rgba(11,38,34,0.28) 56%, rgba(11,38,34,0) 100%)",
            }}
          />
        </div>

        {/* Minimal Top Navigation */}
        <nav
          aria-label="Desktop primary navigation"
          className="relative z-20 mx-auto flex w-full max-w-7xl items-center justify-between px-10 pt-7"
        >
          <Link
            href="/"
            className="font-brand text-[15px] font-semibold tracking-[0.18em] text-fp-ivory"
          >
            FUTUREPATH
          </Link>

          <div className="flex items-center gap-8 text-xs font-medium text-fp-ivory/80">
            <Link
              href="/demo"
              className="transition-colors hover:text-fp-ivory"
            >
              Mode Demo
            </Link>
            <Link
              href="/auth"
              className="inline-flex items-center gap-2 rounded-lg border border-fp-ivory/35 bg-fp-emerald/55 px-4 py-2 text-xs font-medium text-fp-ivory transition-colors hover:border-fp-gold"
            >
              Masuk
            </Link>
          </div>
        </nav>

        {/* Unified Editorial Centerpiece nestled inside the open upper-center sky */}
        <div className="relative z-20 mx-auto mt-6 xl:mt-10 flex w-full max-w-xl flex-col items-center px-6 text-center">
          <h1 className="font-display text-5xl xl:text-[56px] font-medium leading-[1.08] tracking-[-0.02em] text-fp-ivory">
            Kenali Arah Masa Depanmu
          </h1>

          <p className="mt-3 max-w-md text-sm xl:text-[15px] font-light leading-relaxed text-fp-ivory/85">
            Petakan skill, uji pilihan nyata, dan jelajahi jalur masa depan yang
            realistis untukmu.
          </p>

          {/* Unified Sleek Editorial Buttons */}
          <div className="mt-6 flex items-center justify-center gap-3">
            <Link
              href="/auth"
              className="inline-flex h-11 items-center justify-center rounded-xl bg-fp-gold px-6 text-sm font-semibold text-fp-emerald-deep transition-colors hover:bg-fp-gold-soft"
            >
              Mulai Sekarang
            </Link>
            <Link
              href="/demo"
              className="inline-flex h-11 items-center justify-center rounded-xl border border-fp-ivory/40 bg-fp-emerald/55 px-6 text-sm font-medium text-fp-ivory transition-colors hover:border-fp-ivory/75 hover:bg-fp-emerald/80"
            >
              Coba Mode Demo
            </Link>
          </div>

          {/* Quiet Integrated Stage Preview Row */}
          <div className="mt-5 flex items-center justify-center gap-6 text-xs text-fp-ivory/75">
            {LANDMARKS.map((item) => {
              const isSelected = activeId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() =>
                    setActiveId((prev) => (prev === item.id ? null : item.id))
                  }
                  className={`inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                    isSelected
                      ? "text-fp-ivory font-medium"
                      : "hover:text-fp-ivory"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full transition-colors ${
                      isSelected ? "bg-fp-gold scale-125" : "bg-fp-gold/60"
                    }`}
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Compact Expandable Preview Card (only appears when user clicks a stage) */}
        {activeLandmark && (
          <div className="relative z-30 mx-auto mt-auto mb-8 w-full max-w-md px-6">
            <div className="border border-fp-ivory/20 bg-fp-emerald-deep/92 p-4 text-left text-fp-ivory shadow-2xl backdrop-blur-md">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[10px] tracking-[0.14em] text-fp-gold uppercase">
                    {activeLandmark.step} / {activeLandmark.label}
                  </p>
                  <h2 className="mt-0.5 font-display text-lg font-normal text-fp-ivory">
                    {activeLandmark.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveId(null)}
                  aria-label="Close preview"
                  className="p-1 text-fp-ivory/60 hover:text-fp-ivory cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <InteractiveSnippet
                activeId={activeLandmark.id}
                scenarioChoice={scenarioChoice}
                setScenarioChoice={setScenarioChoice}
                skills={skills}
                onCycleSkill={cycleSkill}
                simPath={simPath}
                setSimPath={setSimPath}
              />
            </div>
          </div>
        )}
      </section>
    </header>
  );
}

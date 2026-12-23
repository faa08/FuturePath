"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { X, Check, Sparkles } from "lucide-react";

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
    label: "Discover",
    title: "Discover yourself through real choices",
    summary:
      "Five adaptive scenarios surface your patterns—with transparent evidence you can question or revise.",
    ctaLabel: "Try a scenario",
  },
  {
    id: "skills",
    step: "02",
    label: "Skills",
    title: "Map skills honestly",
    summary:
      "Separate what you have, what you are building, and what you have not tried yet.",
    ctaLabel: "Open skill map",
  },
  {
    id: "simulate",
    step: "03",
    label: "What-If",
    title: "Simulate paths before deciding",
    summary:
      "Compare realistic routes side by side—ramp-up time, trade-offs, and a 7-day experiment.",
    ctaLabel: "Run simulation",
  },
];

type SkillStatus = "Have" | "Building" | "Want to learn" | "Unexplored";
const SKILL_ORDER: SkillStatus[] = [
  "Have",
  "Building",
  "Want to learn",
  "Unexplored",
];

const INITIAL_SKILLS: { name: string; status: SkillStatus }[] = [
  { name: "Visual thinking", status: "Have" },
  { name: "Python & logic", status: "Building" },
  { name: "Public speaking", status: "Want to learn" },
  { name: "User research", status: "Unexplored" },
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
          Event sign-ups are low. Your first move?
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
            Ask 5 friends why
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
            Redesign the flow
          </button>
        </div>
        <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-fp-ivory/80">
          <Sparkles className="mt-0.5 h-3 w-3 shrink-0 text-fp-gold" />
          <span>
            {scenarioChoice === "interview"
              ? "Signal: root-cause framing (research & strategy). Editable."
              : "Signal: visual iteration (design & product). Editable."}
          </span>
        </p>
      </div>
    );
  }

  if (activeId === "skills") {
    return (
      <div className="mt-3">
        <p className="text-[11px] text-fp-ivory/70">Tap any skill to update stage:</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {skills.map((skill, idx) => (
            <button
              key={skill.name}
              type="button"
              onClick={() => onCycleSkill(idx)}
              className={`inline-flex items-center gap-1 border px-2 py-1 text-[11px] transition-colors cursor-pointer ${
                skill.status === "Have"
                  ? "border-fp-gold bg-fp-gold/20 text-fp-ivory"
                  : skill.status === "Building"
                    ? "border-fp-sky/60 bg-fp-sky/10 text-fp-ivory"
                    : "border-fp-ivory/20 bg-fp-emerald-deep/60 text-fp-ivory/75"
              }`}
            >
              {skill.status === "Have" && <Check className="h-2.5 w-2.5 text-fp-gold" />}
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
          What if: Design
        </button>
      </div>
      <p className="text-[11px] leading-relaxed text-fp-ivory/80">
        {simPath === "software"
          ? "12–18 mo ramp-up · High leverage, requires debugging patience · Try: build a 1-page school tool."
          : "6–12 mo portfolio · Blends empathy & craft, heavy critique · Try: redesign 1 confusing app screen."}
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
          MOBILE HERO (< lg): One seamless canvas, unified bottom copy block
          ================================================================ */}
      <section
        aria-label="FuturePath Hero"
        className="relative flex min-h-[100svh] w-full flex-col justify-between overflow-hidden bg-fp-emerald-deep lg:hidden"
      >
        {/* Continuous Artwork Layer — melts seamlessly into #0B2622 (zero hard border) */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[68svh] min-h-[420px] overflow-hidden">
          <div className="relative h-full w-full animate-fp-breathe">
            <Image
              src="/hero-futurepath.jpg"
              alt="Teenager looking toward golden stairs and a future skyline"
              fill
              priority
              sizes="100vw"
              className="object-cover object-[center_74%]"
            />
          </div>

          {/* Subtle rising-sun ambient warmth */}
          <div
            aria-hidden="true"
            className="animate-fp-sun-glow absolute left-[58%] top-[52%] h-40 w-40 -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{
              background:
                "radial-gradient(circle, rgba(198,161,91,0.42) 0%, rgba(198,161,91,0.08) 50%, transparent 72%)",
            }}
          />

          {/* Whisper-light top fade for wordmark legibility */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-20"
            style={{
              background:
                "linear-gradient(180deg, rgba(11,38,34,0.42) 0%, rgba(11,38,34,0) 100%)",
            }}
          />

          {/* Silky seamless melt into #0B2622 — connects artwork and text as one piece */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-[44%]"
            style={{
              background:
                "linear-gradient(0deg, #0B2622 0%, rgba(11,38,34,0.88) 32%, rgba(11,38,34,0.38) 68%, rgba(11,38,34,0) 100%)",
            }}
          />
        </div>

        {/* Ultra-minimal Top Bar (Brand wordmark + clean menu icon only) */}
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
          <div className="absolute inset-x-0 top-16 z-40 border-y border-fp-ivory/15 bg-fp-emerald-deep/95 px-6 py-5 backdrop-blur-md">
            <div className="flex flex-col gap-3.5 text-sm text-fp-ivory/90">
              <Link href="/discover" onClick={() => setMenuOpen(false)}>
                Discover Yourself
              </Link>
              <Link href="/demo" onClick={() => setMenuOpen(false)}>
                Try Live Demo
              </Link>
              <Link
                href="/auth"
                onClick={() => setMenuOpen(false)}
                className="text-fp-gold"
              >
                Sign in
              </Link>
            </div>
          </div>
        )}

        {/* Breathing spacer over the unobstructed upper artwork */}
        <div className="min-h-[46svh] flex-1" aria-hidden="true" />

        {/* ONE Unified Editorial Block (Headline + Copy + Buttons + Quiet Stage Links) */}
        <div className="relative z-20 px-6 pb-8 pt-2">
          <h1 className="font-display text-[32px] font-normal leading-[1.12] tracking-[-0.015em] text-fp-ivory">
            Enter Your
            <br />
            FuturePath
          </h1>

          <p className="mt-2.5 max-w-[310px] text-[13px] font-light leading-[1.55] text-fp-ivory/75">
            Discover what you are good at, map your skills honestly, and
            simulate realistic paths for your future.
          </p>

          {/* Sleek Editorial Buttons */}
          <div className="mt-5 flex items-center gap-2.5">
            <Link
              href="/discover"
              className="inline-flex items-center gap-2 border border-fp-gold/55 bg-fp-emerald/90 px-4 py-2.5 text-xs font-medium text-fp-ivory transition-colors hover:border-fp-gold hover:bg-fp-emerald"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-fp-gold" />
              <span>Start Discovery</span>
            </Link>
            <Link
              href="/demo"
              className="inline-flex items-center gap-2 border border-fp-ivory/22 bg-fp-emerald-deep/70 px-4 py-2.5 text-xs font-medium text-fp-ivory/90 transition-colors hover:border-fp-ivory/50 hover:text-fp-ivory"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-fp-ivory/70" />
              <span>Try Demo</span>
            </Link>
          </div>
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
              href="/discover"
              className="transition-colors hover:text-fp-ivory"
            >
              Discover
            </Link>
            <Link
              href="/demo"
              className="transition-colors hover:text-fp-ivory"
            >
              Demo
            </Link>
            <Link
              href="/auth"
              className="inline-flex items-center gap-2 border border-fp-ivory/30 bg-fp-emerald-deep/45 px-4 py-2 text-xs font-medium text-fp-ivory transition-colors hover:border-fp-gold"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-fp-gold" />
              <span>Sign in</span>
            </Link>
          </div>
        </nav>

        {/* Unified Editorial Centerpiece nestled inside the open upper-center sky */}
        <div className="relative z-20 mx-auto mt-6 xl:mt-10 flex w-full max-w-xl flex-col items-center px-6 text-center">
          <h1 className="font-display text-5xl xl:text-[56px] font-normal leading-[1.08] tracking-[-0.02em] text-fp-ivory">
            Enter Your FuturePath
          </h1>

          <p className="mt-3 max-w-md text-sm xl:text-[15px] font-light leading-relaxed text-fp-ivory/82">
            Discover what you are good at, map your skills honestly, and
            simulate realistic paths for your future.
          </p>

          {/* Unified Sleek Editorial Buttons */}
          <div className="mt-6 flex items-center justify-center gap-3">
            <Link
              href="/discover"
              className="inline-flex items-center gap-2.5 border border-fp-gold/65 bg-fp-emerald/90 px-6 py-2.5 text-xs font-medium text-fp-ivory transition-colors hover:border-fp-gold hover:bg-fp-emerald-deep"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-fp-gold" />
              <span>Start Discovery</span>
            </Link>
            <Link
              href="/demo"
              className="inline-flex items-center gap-2.5 border border-fp-ivory/30 bg-fp-emerald-deep/55 px-6 py-2.5 text-xs font-medium text-fp-ivory transition-colors hover:border-fp-ivory/60 hover:bg-fp-emerald-deep/80"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-fp-ivory/75" />
              <span>Try Live Demo</span>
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

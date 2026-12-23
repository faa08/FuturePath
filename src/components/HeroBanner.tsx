"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { X } from "lucide-react";

export default function HeroBanner() {
  const [menuOpen, setMenuOpen] = useState(false);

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

          {/* Soft top sky gradient for crisp Ivory nav & centerpiece legibility */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-[46%]"
            style={{
              background:
                "linear-gradient(180deg, rgba(11,38,34,0.68) 0%, rgba(11,38,34,0.34) 52%, rgba(11,38,34,0) 100%)",
            }}
          />
        </div>

        {/* Ultra-Clean Minimal Desktop Wordmark Only */}
        <nav
          aria-label="Desktop primary navigation"
          className="relative z-20 flex w-full items-center px-10 pt-8 xl:px-16"
        >
          <Link
            href="/"
            className="font-brand text-[18px] font-semibold tracking-[0.2em] text-fp-ivory [text-shadow:0_2px_10px_rgba(11,38,34,0.35)]"
          >
            FUTUREPATH
          </Link>
        </nav>

        {/* Centered Editorial Hero positioned in the optical center of the viewport */}
        <div className="relative z-20 mx-auto my-auto flex w-full max-w-4xl flex-col items-center px-8 pb-12 text-center xl:pb-16">
          <h1 className="font-display text-5xl font-medium leading-[1.06] tracking-[-0.025em] text-fp-ivory [text-shadow:0_4px_20px_rgba(11,38,34,0.35)] xl:whitespace-nowrap xl:text-[62px]">
            Kenali Arah Masa Depanmu
          </h1>

          <p className="mt-4 max-w-2xl text-[15px] font-light leading-relaxed text-fp-ivory/92 [text-shadow:0_2px_12px_rgba(11,38,34,0.38)] xl:text-[17px]">
            Petakan skill, uji pilihan nyata, dan jelajahi jalur masa depan yang
            realistis untukmu.
          </p>

          {/* Unified Pill CTAs matching entire app */}
          <div className="mt-7 flex items-center justify-center gap-3.5">
            <Link
              href="/auth"
              className="inline-flex h-12 items-center justify-center rounded-full bg-fp-gold px-8 text-[15px] font-semibold text-fp-emerald-deep shadow-[0_8px_24px_rgba(11,38,34,0.22)] transition-colors hover:bg-fp-gold-soft"
            >
              Mulai Sekarang
            </Link>
            <Link
              href="/demo"
              className="inline-flex h-12 items-center justify-center rounded-full border border-fp-ivory/55 bg-fp-emerald/60 px-8 text-[15px] font-medium text-fp-ivory backdrop-blur-sm transition-colors hover:border-fp-ivory hover:bg-fp-emerald/85"
            >
              Coba Mode Demo
            </Link>
          </div>
        </div>
      </section>
    </header>
  );
}

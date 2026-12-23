"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  Home,
  Compass,
  Layers,
  GitBranch,
  Map,
  LogOut,
  Loader2,
  MessageSquare,
} from "lucide-react";
import AiGuideDrawer from "./AiGuideDrawer";

interface AppShellProps {
  displayName: string;
  isDemo: boolean;
  children: ReactNode;
}

const NAV_ITEMS = [
  { href: "/home", label: "Beranda", icon: Home },
  { href: "/discover", label: "Kenali", icon: Compass },
  { href: "/skills", label: "Skill", icon: Layers },
  { href: "/explore", label: "What-If", icon: GitBranch },
  { href: "/roadmap", label: "Roadmap", icon: Map },
] as const;

export default function AppShell({
  displayName,
  isDemo,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);
  const [playgroundOpen, setPlaygroundOpen] = useState(false);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await fetch("/api/auth/signout", { method: "POST" });
      router.push("/");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <div className="flex min-h-[100svh] flex-col bg-fp-ivory text-fp-emerald-deep">
      {/* Clean Airy Top Bar — circular icon buttons on mobile, full pills on desktop */}
      <header className="sticky top-0 z-40 bg-fp-ivory/95 backdrop-blur-sm print:hidden">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:h-[72px]">
          <div className="flex items-center gap-2.5">
            <Link
              href="/home"
              className="font-brand text-[15px] font-semibold tracking-[0.16em] text-fp-emerald"
            >
              FUTUREPATH
            </Link>
            {isDemo && (
              <span className="rounded-full bg-fp-gold/25 px-2.5 py-0.5 text-[10px] font-semibold text-fp-emerald-deep">
                Demo
              </span>
            )}
          </div>

          {/* Desktop Navigation Pills */}
          <nav
            aria-label="Navigasi utama"
            className="hidden items-center gap-1 rounded-full bg-fp-surface p-1 shadow-[0_2px_14px_rgba(18,60,53,0.05)] lg:flex"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-fp-emerald text-fp-ivory"
                      : "text-fp-muted hover:text-fp-emerald"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Circular Quick Action Buttons (reference-inspired!) */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPlaygroundOpen(true)}
              aria-label="Buka Playground"
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-fp-surface px-3.5 text-xs font-semibold text-fp-emerald shadow-[0_2px_12px_rgba(18,60,53,0.07)] transition-colors hover:bg-fp-emerald hover:text-fp-ivory cursor-pointer"
            >
              <MessageSquare className="h-4 w-4" />
              <span className="hidden sm:inline">Playground</span>
            </button>

            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              aria-label={isDemo ? "Tutup Demo" : "Keluar"}
              title={isDemo ? "Tutup Demo" : "Keluar"}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-fp-surface text-fp-emerald shadow-[0_2px_12px_rgba(18,60,53,0.07)] transition-colors hover:bg-fp-emerald hover:text-fp-ivory disabled:opacity-60 cursor-pointer"
            >
              {signingOut ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <LogOut className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area (generous bottom clearance for curved mobile dock) */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-2 pb-28 sm:px-6 lg:pt-6 lg:pb-12 print:max-w-none print:p-0">
        {children}
      </main>

      {/* Playground Slide-Over Drawer (opened cleanly from circular header button) */}
      <AiGuideDrawer
        displayName={displayName}
        open={playgroundOpen}
        onClose={() => setPlaygroundOpen(false)}
      />

      {/* Mobile Curved Deep Emerald Bottom Dock (active item expands into Ivory pill!) */}
      <nav
        aria-label="Navigasi bawah"
        className="fixed inset-x-0 bottom-0 z-40 rounded-t-[28px] bg-fp-emerald px-3 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-10px_30px_rgba(18,60,53,0.18)] lg:hidden print:hidden"
      >
        <div className="mx-auto flex max-w-md items-center justify-between gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-label={item.label}
                className={`inline-flex h-11 items-center justify-center gap-1.5 rounded-full transition-all ${
                  active
                    ? "bg-fp-ivory px-4 text-xs font-semibold text-fp-emerald shadow-sm"
                    : "w-11 text-fp-ivory/65 hover:text-fp-ivory"
                }`}
              >
                <Icon className={`h-[19px] w-[19px] shrink-0 ${active ? "stroke-[2.2]" : ""}`} />
                {active && <span className="whitespace-nowrap">{item.label}</span>}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

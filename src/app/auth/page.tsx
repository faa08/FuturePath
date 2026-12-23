"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ArrowLeft, Loader2, Play } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

type AuthMode = "login" | "register";

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("login");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (mode === "register" && displayName.trim().length < 2) {
      setError("Isi nama panggilan minimal 2 huruf ya.");
      return;
    }
    if (password.length < 6) {
      setError("Password minimal 6 karakter.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();

      if (mode === "register") {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              display_name: displayName.trim(),
            },
          },
        });

        if (signUpError) {
          setError(
            signUpError.message.toLowerCase().includes("already")
              ? "Email ini sudah terdaftar. Silakan pindah ke tab Masuk."
              : "Gagal membuat akun. Periksa kembali email dan password kamu."
          );
          return;
        }

        if (!data.session) {
          setNotice(
            "Akun berhasil dibuat. Jika verifikasi email aktif di Supabase, cek email kamu atau matikan 'Confirm email' di pengaturan Supabase."
          );
          return;
        }

        router.push("/home");
        router.refresh();
        return;
      }

      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInError) {
        setError("Email atau password belum sesuai. Coba periksa lagi.");
        return;
      }

      router.push("/home");
      router.refresh();
    } catch {
      setError("Koneksi bermasalah. Pastikan pengaturan Supabase sudah benar.");
    } finally {
      setLoading(false);
    }
  };

  const handleEnterDemo = async () => {
    setError(null);
    setDemoLoading(true);
    try {
      const res = await fetch("/api/demo", { method: "POST" });
      if (!res.ok) {
        setError("Mode demo tidak tersedia saat ini.");
        return;
      }
      router.push("/home");
      router.refresh();
    } catch {
      setError("Gagal masuk mode demo. Coba ulangi sebentar lagi.");
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <main className="flex min-h-[100svh] flex-col bg-fp-ivory px-5 py-6">
      <header className="mx-auto flex w-full max-w-md items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-fp-muted transition-colors hover:text-fp-emerald"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Kembali</span>
        </Link>
        <Link
          href="/"
          className="font-brand text-[15px] font-semibold tracking-[0.16em] text-fp-emerald"
        >
          FUTUREPATH
        </Link>
      </header>

      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-8">
        <div className="rounded-2xl border border-fp-border bg-fp-surface p-6 shadow-[0_8px_30px_rgba(18,60,53,0.05)]">
          <h1 className="font-display text-2xl font-medium tracking-[-0.02em] text-fp-emerald">
            {mode === "login" ? "Masuk ke FuturePath" : "Mulai perjalananmu"}
          </h1>
          <p className="mt-1.5 text-sm font-light text-fp-muted">
            {mode === "login"
              ? "Lanjutkan pemetaan potensi, skill, dan rencanamu."
              : "Cukup nama panggilan, email, dan password. Data pribadimu tetap minimal."}
          </p>

          {/* Toggle Masuk / Daftar */}
          <div className="mt-5 grid grid-cols-2 rounded-xl border border-fp-border bg-fp-ivory p-1">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError(null);
                setNotice(null);
              }}
              className={`h-9 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                mode === "login"
                  ? "bg-fp-emerald text-fp-ivory"
                  : "text-fp-muted hover:text-fp-emerald"
              }`}
            >
              Masuk
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError(null);
                setNotice(null);
              }}
              className={`h-9 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                mode === "register"
                  ? "bg-fp-emerald text-fp-ivory"
                  : "text-fp-muted hover:text-fp-emerald"
              }`}
            >
              Daftar
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {mode === "register" && (
              <div>
                <label
                  htmlFor="display-name"
                  className="mb-1.5 block text-xs font-medium text-fp-emerald"
                >
                  Nama panggilan
                </label>
                <input
                  id="display-name"
                  type="text"
                  autoComplete="nickname"
                  placeholder="Contoh: Nadia"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  required
                  className="h-11 w-full rounded-xl border border-fp-border bg-fp-ivory/50 px-3.5 text-sm text-fp-emerald-deep placeholder:text-fp-muted/60 focus:border-fp-emerald focus:bg-fp-surface focus:outline-none"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="email"
                className="mb-1.5 block text-xs font-medium text-fp-emerald"
              >
                Email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="nama@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="h-11 w-full rounded-xl border border-fp-border bg-fp-ivory/50 px-3.5 text-sm text-fp-emerald-deep placeholder:text-fp-muted/60 focus:border-fp-emerald focus:bg-fp-surface focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-1.5 block text-xs font-medium text-fp-emerald"
              >
                Password
              </label>
              <input
                id="password"
                type="password"
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                placeholder="Minimal 6 karakter"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                className="h-11 w-full rounded-xl border border-fp-border bg-fp-ivory/50 px-3.5 text-sm text-fp-emerald-deep placeholder:text-fp-muted/60 focus:border-fp-emerald focus:bg-fp-surface focus:outline-none"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs leading-relaxed text-red-800"
              >
                {error}
              </div>
            )}

            {notice && (
              <div className="rounded-xl border border-fp-gold/60 bg-fp-gold/15 px-3.5 py-2.5 text-xs leading-relaxed text-fp-emerald-deep">
                {notice}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || demoLoading}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-fp-emerald text-sm font-semibold text-fp-ivory transition-colors hover:bg-fp-emerald-deep disabled:opacity-60 cursor-pointer"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{mode === "login" ? "Masuk" : "Buat Akun"}</span>
            </button>
          </form>

          {/* Divider */}
          <div className="my-5 flex items-center gap-3">
            <span className="h-px flex-1 bg-fp-border" />
            <span className="text-[11px] font-medium text-fp-muted">atau</span>
            <span className="h-px flex-1 bg-fp-border" />
          </div>

          {/* 1-Click Demo Mode for judges & quick preview */}
          <button
            type="button"
            onClick={handleEnterDemo}
            disabled={loading || demoLoading}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-fp-gold/70 bg-fp-gold/15 text-sm font-semibold text-fp-emerald-deep transition-colors hover:bg-fp-gold/25 disabled:opacity-60 cursor-pointer"
          >
            {demoLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Play className="h-3.5 w-3.5 fill-current text-fp-emerald" />
            )}
            <span>Coba Mode Demo (1 Klik)</span>
          </button>
          <p className="mt-2.5 text-center text-[11px] font-light text-fp-muted">
            Langsung lihat contoh profil Nadia yang sudah terisi tanpa perlu mendaftar.
          </p>
        </div>

        <p className="mt-5 text-center text-[11px] leading-relaxed text-fp-muted">
          FuturePath tidak melabeli kepribadian permanen atau mendiagnosis kondisi psikologis.
        </p>
      </div>
    </main>
  );
}

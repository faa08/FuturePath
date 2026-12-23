"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ArrowLeft, Eye, EyeOff, Loader2, Play } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

type AuthMode = "login" | "register";

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("login");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError(null);
    setNotice(null);
    setShowPassword(false);
  };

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
          const msg = signUpError.message.toLowerCase();
          if (msg.includes("already") || msg.includes("registered")) {
            setError("Email ini sudah terdaftar. Silakan masuk dengan akunmu.");
          } else if (msg.includes("disabled") || msg.includes("not allowed")) {
            setError(
              "Pendaftaran email sedang dimatikan di Supabase. Aktifkan 'Enable Email provider' & 'Allow new users to sign up', lalu matikan hanya 'Confirm email'."
            );
          } else if (msg.includes("rate limit")) {
            setError("Terlalu banyak percobaan daftar. Tunggu sebentar lalu coba lagi.");
          } else if (msg.includes("invalid") && msg.includes("email")) {
            setError("Format email ditolak. Coba gunakan alamat email lain yang valid.");
          } else if (msg.includes("password") || msg.includes("weak")) {
            setError("Password terlalu lemah. Gunakan minimal 6–8 karakter kombinasi huruf dan angka.");
          } else {
            setError(`Gagal membuat akun: ${signUpError.message}`);
          }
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
    <main className="min-h-[100svh] bg-fp-ivory lg:grid lg:grid-cols-12">
      {/* Desktop Left Editorial Artwork Panel (hidden on mobile) */}
      <aside className="relative hidden overflow-hidden bg-fp-emerald lg:col-span-6 lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16">
        <Image
          src="/hero-futurepath-mobile.jpg"
          alt="Teenager looking toward golden stairs and a future skyline"
          fill
          priority
          sizes="50vw"
          className="object-cover object-bottom"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(11,38,34,0.72) 0%, rgba(11,38,34,0.22) 45%, rgba(11,38,34,0.78) 100%)",
          }}
        />
        <Link
          href="/"
          className="relative z-10 w-fit font-brand text-[18px] font-semibold tracking-[0.2em] text-fp-ivory"
        >
          FUTUREPATH
        </Link>
        <div className="relative z-10 max-w-md space-y-2 text-fp-ivory">
          <p className="font-display text-3xl font-medium leading-tight tracking-[-0.02em] xl:text-4xl">
            Kenali potensimu. Rancang masa depanmu.
          </p>
          <p className="text-sm font-light leading-relaxed text-fp-ivory/80">
            Peta eksplorasi diri yang jujur, adaptif, dan tetap dalam kendalimu.
          </p>
        </div>
      </aside>

      {/* Right Column: Clean Form Card (full-screen zero-scroll on mobile) */}
      <div className="flex min-h-[100svh] flex-col px-4 py-4 sm:px-6 lg:col-span-6 lg:justify-center lg:px-12 xl:px-16">
        {/* Subtle top back button only */}
        <header className="mx-auto flex w-full max-w-md items-center lg:absolute lg:top-8 lg:right-10 lg:w-auto">
          <Link
            href="/"
            aria-label="Kembali ke beranda"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-fp-surface text-fp-emerald shadow-[0_2px_10px_rgba(18,60,53,0.06)] transition-colors hover:bg-fp-emerald hover:text-fp-ivory lg:h-10 lg:w-10"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </header>

        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-3 lg:flex-none">
        <div className="rounded-[30px] bg-fp-surface px-6 py-6 shadow-[0_14px_40px_rgba(18,60,53,0.07)] sm:px-8 sm:py-7">
          {/* Clean FUTUREPATH wordmark replacing the SVG emblem */}
          <div className="flex flex-col items-center text-center">
            <p className="font-brand text-[14px] font-semibold tracking-[0.2em] text-fp-emerald">
              FUTUREPATH
            </p>

            <h1 className="mt-3 font-display text-[24px] font-semibold leading-tight tracking-[-0.025em] text-fp-emerald">
              {mode === "login" ? "Selamat datang kembali" : "Buat akun baru"}
            </h1>
            <p className="mt-1 text-xs font-light text-fp-muted">
              {mode === "login"
                ? "Masuk untuk melanjutkan peta potensimu."
                : "Daftar singkat dengan data pribadi minimal."}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-3">
            {mode === "register" && (
              <>
                <div className="flex items-center gap-2">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-fp-emerald/10 text-[10px] font-semibold text-fp-emerald">
                    1
                  </span>
                  <span className="text-[10.5px] font-semibold tracking-[0.12em] text-fp-emerald uppercase">
                    Data Akun
                  </span>
                </div>

                {/* Floating-label style input: Nama panggilan */}
                <div className="relative">
                  <input
                    id="display-name"
                    type="text"
                    autoComplete="nickname"
                    placeholder=" "
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    required
                    className="peer h-12 w-full rounded-2xl border border-fp-border bg-fp-surface px-4 pt-3.5 text-sm text-fp-emerald-deep transition-all focus:border-fp-emerald focus:outline-none focus:ring-4 focus:ring-fp-emerald/10"
                  />
                  <label
                    htmlFor="display-name"
                    className="pointer-events-none absolute top-1.5 left-4 text-[10px] font-medium text-fp-emerald transition-all peer-placeholder-shown:top-1/2 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:text-sm peer-placeholder-shown:font-normal peer-placeholder-shown:text-fp-muted/75 peer-focus:top-1.5 peer-focus:translate-y-0 peer-focus:text-[10px] peer-focus:font-medium peer-focus:text-fp-emerald"
                  >
                    Nama panggilan
                  </label>
                </div>
              </>
            )}

            {/* Floating-label style input: Email */}
            <div className="relative">
              <input
                id="email"
                type="email"
                autoComplete="email"
                placeholder=" "
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="peer h-12 w-full rounded-2xl border border-fp-border bg-fp-surface px-4 pt-3.5 text-sm text-fp-emerald-deep transition-all focus:border-fp-emerald focus:outline-none focus:ring-4 focus:ring-fp-emerald/10"
              />
              <label
                htmlFor="email"
                className="pointer-events-none absolute top-1.5 left-4 text-[10px] font-medium text-fp-emerald transition-all peer-placeholder-shown:top-1/2 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:text-sm peer-placeholder-shown:font-normal peer-placeholder-shown:text-fp-muted/75 peer-focus:top-1.5 peer-focus:translate-y-0 peer-focus:text-[10px] peer-focus:font-medium peer-focus:text-fp-emerald"
              >
                Email
              </label>
            </div>

            {/* Floating-label style input: Password + Eye toggle */}
            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                placeholder=" "
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                className="peer h-12 w-full rounded-2xl border border-fp-border bg-fp-surface pr-12 pl-4 pt-3.5 text-sm text-fp-emerald-deep transition-all focus:border-fp-emerald focus:outline-none focus:ring-4 focus:ring-fp-emerald/10"
              />
              <label
                htmlFor="password"
                className="pointer-events-none absolute top-1.5 left-4 text-[10px] font-medium text-fp-emerald transition-all peer-placeholder-shown:top-1/2 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:text-sm peer-placeholder-shown:font-normal peer-placeholder-shown:text-fp-muted/75 peer-focus:top-1.5 peer-focus:translate-y-0 peer-focus:text-[10px] peer-focus:font-medium peer-focus:text-fp-emerald"
              >
                Password
              </label>
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Sembunyikan password" : "Lihat password"}
                className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full p-1.5 text-fp-muted transition-colors hover:bg-fp-ivory hover:text-fp-emerald cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>

            {mode === "register" && (
              <p className="px-1 text-[10.5px] text-fp-muted">
                Minimal 6 karakter · tanpa nomor HP atau data sekolah.
              </p>
            )}

            {error && (
              <div
                role="alert"
                className="rounded-2xl bg-red-50 px-3.5 py-2.5 text-xs leading-relaxed text-red-800"
              >
                {error}
              </div>
            )}

            {notice && (
              <div className="rounded-2xl bg-fp-gold/15 px-3.5 py-2.5 text-xs leading-relaxed text-fp-emerald-deep">
                {notice}
              </div>
            )}

            {/* Primary CTA */}
            <button
              type="submit"
              disabled={loading || demoLoading}
              className="mt-1 inline-flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-fp-emerald text-sm font-semibold text-fp-ivory shadow-[0_8px_20px_rgba(18,60,53,0.16)] transition-colors hover:bg-fp-emerald-deep disabled:opacity-60 cursor-pointer"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{mode === "login" ? "Masuk" : "Buat akun"}</span>
            </button>
          </form>

          {/* Subtle Divider */}
          <div className="my-3.5 flex items-center gap-3">
            <span className="h-px flex-1 bg-fp-ivory" />
            <span className="text-[11px] font-medium text-fp-muted">atau</span>
            <span className="h-px flex-1 bg-fp-ivory" />
          </div>

          {/* Secondary Mode Switch Button */}
          <button
            type="button"
            disabled={loading || demoLoading}
            onClick={() => switchMode(mode === "login" ? "register" : "login")}
            className="inline-flex h-11 w-full items-center justify-center rounded-2xl bg-fp-ivory/80 text-sm font-semibold text-fp-emerald transition-colors hover:bg-fp-ivory disabled:opacity-60 cursor-pointer"
          >
            {mode === "login" ? "Buat akun baru" : "Sudah punya akun? Masuk"}
          </button>

          {/* Quiet 1-Click Demo Entry */}
          <button
            type="button"
            onClick={handleEnterDemo}
            disabled={loading || demoLoading}
            className="mt-2 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-full text-xs font-semibold text-fp-emerald-deep transition-colors hover:bg-fp-gold/15 disabled:opacity-60 cursor-pointer"
          >
            {demoLoading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Play className="h-3 w-3 fill-current text-fp-gold" />
            )}
            <span>Coba Mode Demo (Desia)</span>
          </button>

          <p className="mt-3 text-center text-[10.5px] text-fp-muted/80">
            Bukan diagnosis psikologi atau label permanen.
          </p>
        </div>
      </div>
      </div>
    </main>
  );
}

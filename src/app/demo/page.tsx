"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";

export default function DemoEntryPage() {
  const router = useRouter();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/demo", { method: "POST" });
        if (!active) return;
        if (!res.ok) {
          setFailed(true);
          return;
        }
        router.replace("/home");
        router.refresh();
      } catch {
        if (active) setFailed(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [router]);

  return (
    <main className="flex min-h-[100svh] flex-col items-center justify-center bg-fp-ivory px-6 text-center">
      {failed ? (
        <div className="max-w-sm rounded-2xl border border-fp-border bg-fp-surface p-6">
          <h1 className="font-display text-xl font-medium text-fp-emerald">
            Gagal membuka mode demo
          </h1>
          <p className="mt-2 text-sm text-fp-muted">
            Coba ulangi atau masuk menggunakan akun biasa.
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-xl bg-fp-emerald px-4 py-2.5 text-sm font-semibold text-fp-ivory cursor-pointer"
            >
              Coba lagi
            </button>
            <Link
              href="/auth"
              className="rounded-xl border border-fp-border px-4 py-2.5 text-sm font-medium text-fp-emerald"
            >
              Ke halaman masuk
            </Link>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-6 w-6 animate-spin text-fp-emerald" />
          <p className="font-display text-lg font-medium text-fp-emerald">
            Menyiapkan profil demo Desia...
          </p>
          <p className="text-xs text-fp-muted">
            Kamu bisa langsung menjelajahi semua fitur tanpa mendaftar.
          </p>
        </div>
      )}
    </main>
  );
}

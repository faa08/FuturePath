"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from "lucide-react";
import type { RoadmapItemRecord } from "@/lib/data/demo-profile";
import type { RoadmapHorizon } from "@/lib/schemas/ai";

const HORIZON_META: Record<
  RoadmapHorizon,
  { label: string; range: string }
> = {
  short: { label: "Pendek", range: "1–4 mgg" },
  medium: { label: "Menengah", range: "2–6 bln" },
  long: { label: "Panjang", range: "6–18 bln" },
};

const TYPE_LABEL: Record<RoadmapItemRecord["item_type"], string> = {
  goal: "Target",
  skill: "Skill",
  project: "Proyek",
  challenge: "Tantangan",
  resource: "Referensi",
};

export default function RoadmapWorkspace({
  initialItems,
  needsAssessment = false,
}: {
  initialItems: RoadmapItemRecord[];
  needsAssessment?: boolean;
}) {
  const [items, setItems] = useState<RoadmapItemRecord[]>(initialItems);
  const [activeHorizon, setActiveHorizon] = useState<RoadmapHorizon>("short");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [aiNote, setAiNote] = useState<{ theme: string; note: string } | null>(null);

  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newType, setNewType] = useState<RoadmapItemRecord["item_type"]>("challenge");
  const [adding, setAdding] = useState(false);

  const completedTotal = items.filter((i) => i.is_completed).length;
  const progressPct =
    items.length === 0 ? 0 : Math.round((completedTotal / items.length) * 100);
  const visibleItems = items.filter((i) => i.horizon === activeHorizon);

  const handleGenerateRoadmap = async () => {
    setError(null);
    setGenerating(true);
    try {
      const res = await fetch("/api/ai/roadmap/generate", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal menyusun roadmap. Coba ulangi lagi.");
        return;
      }
      setItems(data.items as RoadmapItemRecord[]);
      setAiNote({
        theme: data.focus_theme,
        note: data.encouragement_note,
      });
    } catch {
      setError("Koneksi terputus saat AI menyusun roadmap.");
    } finally {
      setGenerating(false);
    }
  };

  const handleToggle = async (item: RoadmapItemRecord) => {
    setError(null);
    const nextVal = !item.is_completed;
    setItems((prev) =>
      prev.map((r) => (r.id === item.id ? { ...r, is_completed: nextVal } : r))
    );
    setSavingId(item.id);
    try {
      const res = await fetch(`/api/roadmap/${item.id}/toggle`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_completed: nextVal }),
      });
      if (!res.ok) throw new Error();
    } catch {
      setItems((prev) =>
        prev.map((r) => (r.id === item.id ? { ...r, is_completed: item.is_completed } : r))
      );
      setError("Gagal menyimpan status target. Coba lagi.");
    } finally {
      setSavingId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setError(null);
    const prevItems = items;
    setItems((prev) => prev.filter((r) => r.id !== id));
    setExpandedId((prev) => (prev === id ? null : prev));
    try {
      const res = await fetch(`/api/roadmap/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
    } catch {
      setItems(prevItems);
      setError("Gagal menghapus target roadmap.");
    }
  };

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    if (newTitle.trim().length < 3 || newDesc.trim().length < 4) {
      setError("Isi judul dan deskripsi singkat targetmu ya.");
      return;
    }
    setError(null);
    setAdding(true);
    try {
      const res = await fetch("/api/roadmap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          horizon: activeHorizon,
          item_type: newType,
          title: newTitle.trim(),
          description: newDesc.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal menambah target.");
        return;
      }
      setItems((prev) => [data.item as RoadmapItemRecord, ...prev]);
      setNewTitle("");
      setNewDesc("");
      setShowAddForm(false);
    } catch {
      setError("Koneksi bermasalah saat menyimpan target.");
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <section className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-fp-muted">
            Tahap 4 dari 4 · Rencana adaptif
          </p>
          <h1 className="mt-1 font-display text-2xl font-medium tracking-[-0.02em] text-fp-emerald sm:text-3xl">
            Roadmap
          </h1>
        </div>

        <button
          type="button"
          disabled={generating}
          onClick={handleGenerateRoadmap}
          className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-fp-emerald px-4 text-xs font-semibold text-fp-ivory shadow-[0_6px_16px_rgba(18,60,53,0.14)] transition-colors hover:bg-fp-emerald-deep disabled:opacity-60 cursor-pointer"
        >
          {generating ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>Menyusun...</span>
            </>
          ) : (
            <>
              <RefreshCw className="h-3.5 w-3.5 text-fp-gold" />
              <span>Perbarui AI</span>
            </>
          )}
        </button>
      </section>

      <div className="space-y-4 lg:grid lg:grid-cols-12 lg:items-start lg:gap-7 lg:space-y-0">
      {/* Left Column on Desktop: Progress + Vertical Horizon Switcher + Add */}
      <div className="space-y-4 lg:col-span-4">
      {/* Compact Borderless Progress Card */}
      <section className="rounded-[24px] bg-fp-surface p-4 shadow-[0_8px_28px_rgba(18,60,53,0.06)] sm:p-5">
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <p className="text-xs font-medium text-fp-muted">
              {completedTotal} dari {items.length} target selesai
            </p>
          </div>
          <p className="font-display text-2xl font-semibold text-fp-emerald">
            {progressPct}%
          </p>
        </div>

        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-fp-ivory">
          <div
            className="h-full rounded-full bg-fp-emerald transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {aiNote && (
          <p className="mt-3 border-l-2 border-fp-gold pl-3 text-xs leading-relaxed text-fp-muted">
            <span className="font-semibold text-fp-emerald">{aiNote.theme}:</span>{" "}
            {aiNote.note}
          </p>
        )}
      </section>

      {/* Horizon Switcher + Circular Add Button */}
      <div className="flex items-center gap-2 lg:flex-col lg:items-stretch lg:gap-3">
        <div className="grid min-w-0 flex-1 grid-cols-3 gap-1 rounded-full bg-fp-surface p-1 shadow-[0_4px_16px_rgba(18,60,53,0.05)] lg:grid-cols-1 lg:rounded-[24px] lg:p-2">
          {(["short", "medium", "long"] as RoadmapHorizon[]).map((h) => {
            const count = items.filter((i) => i.horizon === h).length;
            const active = activeHorizon === h;
            return (
              <button
                key={h}
                type="button"
                onClick={() => {
                  setActiveHorizon(h);
                  setExpandedId(null);
                }}
                className={`rounded-full px-2 py-2 text-center transition-colors cursor-pointer lg:flex lg:items-center lg:justify-between lg:rounded-2xl lg:px-4 lg:py-3 lg:text-left ${
                  active
                    ? "bg-fp-emerald text-fp-ivory"
                    : "text-fp-muted hover:text-fp-emerald lg:hover:bg-fp-ivory/50"
                }`}
              >
                <span className="block truncate text-xs font-semibold lg:text-sm">
                  {HORIZON_META[h].label}
                </span>
                <span
                  className={`block text-[10px] lg:text-xs ${
                    active ? "text-fp-ivory/75" : "text-fp-muted/75"
                  }`}
                >
                  {HORIZON_META[h].range} · {count}
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => {
            setError(null);
            setShowAddForm(true);
          }}
          aria-label="Tambah target baru"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-fp-emerald text-fp-ivory shadow-[0_6px_16px_rgba(18,60,53,0.16)] transition-colors hover:bg-fp-emerald-deep cursor-pointer lg:w-full lg:gap-2 lg:text-xs lg:font-semibold"
        >
          <Plus className="h-4 w-4" />
          <span className="hidden lg:inline">Tambah Target</span>
        </button>
      </div>
      </div>

      {/* Right Column on Desktop: Checklist & Alerts */}
      <div className="space-y-4 lg:col-span-8">

      {error && !showAddForm && (
        <div
          role="alert"
          className="rounded-2xl bg-red-50 px-4 py-2.5 text-xs text-red-800"
        >
          {error}
        </div>
      )}

      {needsAssessment && (
        <div className="flex flex-col gap-3 rounded-[24px] bg-fp-emerald p-5 text-fp-ivory shadow-[0_8px_24px_rgba(18,60,53,0.14)] sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[11px] font-medium text-fp-gold">
              Langkah awal
            </p>
            <p className="mt-0.5 text-sm font-semibold">
              Isi Kenali Diri dulu biar roadmap personal
            </p>
            <p className="mt-0.5 text-xs font-light text-fp-ivory/80">
              Selesaikan 6 skenario singkat dulu, atau tambah target manual lewat tombol +.
            </p>
          </div>
          <Link
            href="/discover"
            className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-full bg-fp-gold px-5 text-xs font-semibold text-fp-emerald-deep hover:bg-fp-gold-soft"
          >
            <span>Mulai Kenali Diri</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {/* Single Grouped Borderless Checklist Card */}
      {visibleItems.length === 0 ? (
        !needsAssessment && (
          <div className="rounded-[24px] bg-fp-surface p-6 text-center text-sm text-fp-muted shadow-[0_8px_28px_rgba(18,60,53,0.06)]">
            Belum ada target di periode ini. Tekan <strong>Perbarui AI</strong> atau{" "}
            <strong>+</strong> untuk menambah target.
          </div>
        )
      ) : (
        <div className="overflow-hidden rounded-[24px] bg-fp-surface shadow-[0_8px_28px_rgba(18,60,53,0.06)]">
          <ul className="divide-y divide-fp-ivory">
            {visibleItems.map((item) => {
              const isExpanded = expandedId === item.id;
              return (
                <li
                  key={item.id}
                  className={`transition-colors ${
                    item.is_completed ? "bg-fp-ivory/35" : "hover:bg-fp-ivory/25"
                  }`}
                >
                  <div className="flex items-center gap-3 px-4 py-3">
                    <button
                      type="button"
                      disabled={savingId === item.id}
                      onClick={() => handleToggle(item)}
                      aria-label={`Tandai ${item.title} ${item.is_completed ? "belum selesai" : "selesai"}`}
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full transition-colors cursor-pointer ${
                        item.is_completed
                          ? "bg-fp-emerald text-fp-ivory"
                          : "bg-fp-ivory text-transparent hover:ring-2 hover:ring-fp-emerald/25"
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setExpandedId((prev) => (prev === item.id ? null : item.id))
                      }
                      aria-expanded={isExpanded}
                      className="flex min-w-0 flex-1 items-center gap-2 text-left cursor-pointer"
                    >
                      <div className="min-w-0 flex-1">
                        <p
                          className={`truncate text-[13.5px] font-semibold leading-snug ${
                            item.is_completed
                              ? "text-fp-muted line-through"
                              : "text-fp-emerald-deep"
                          }`}
                        >
                          {item.title}
                        </p>
                        <p className="text-[11px] text-fp-muted">
                          {TYPE_LABEL[item.item_type]}
                          {item.linked_skill ? ` · ${item.linked_skill}` : ""}
                          {item.proposed_by === "ai_guide" ? " · Usulan Guide" : ""}
                        </p>
                      </div>
                      <ChevronDown
                        className={`h-3.5 w-3.5 shrink-0 text-fp-muted/60 transition-transform ${
                          isExpanded ? "rotate-180 text-fp-emerald" : ""
                        }`}
                      />
                    </button>
                  </div>

                  {isExpanded && (
                    <div className="space-y-2.5 bg-fp-ivory/45 px-4 py-3 text-xs">
                      <p className="leading-relaxed text-fp-emerald-deep/90">
                        {item.description}
                      </p>

                      {item.resource_hint && (
                        <p className="border-l-2 border-fp-gold pl-2.5 leading-relaxed text-fp-emerald">
                          <span className="font-semibold">Mulai dari:</span>{" "}
                          {item.resource_hint}
                        </p>
                      )}

                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          aria-label={`Hapus ${item.title}`}
                          className="inline-flex h-8 items-center gap-1 rounded-full bg-red-50 px-3 text-[11px] font-medium text-red-700 hover:bg-red-100 cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                          <span>Hapus</span>
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
      </div>
      </div>

      {/* Add Target Pop-up Modal */}
      {showAddForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-fp-emerald-deep/45 p-5 backdrop-blur-[2px]"
          onClick={() => {
            if (!adding) setShowAddForm(false);
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-roadmap-title"
        >
          <form
            onSubmit={handleAdd}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm space-y-3.5 rounded-[28px] bg-fp-surface p-5 shadow-[0_20px_60px_rgba(11,38,34,0.22)]"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3
                  id="add-roadmap-title"
                  className="font-display text-lg font-semibold text-fp-emerald"
                >
                  Tambah Target
                </h3>
                <p className="text-[11px] text-fp-muted">
                  Periode {HORIZON_META[activeHorizon].label} ({HORIZON_META[activeHorizon].range})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                disabled={adding}
                aria-label="Tutup form tambah target"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-fp-ivory text-fp-emerald disabled:opacity-50 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-800"
              >
                {error}
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label
                  htmlFor="rm-title"
                  className="mb-1 block text-xs font-medium text-fp-emerald"
                >
                  Judul target
                </label>
                <input
                  id="rm-title"
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Contoh: Bikin prototipe 1 halaman"
                  required
                  autoFocus
                  className="h-10 w-full rounded-xl bg-fp-ivory/75 px-3 text-sm text-fp-emerald-deep focus:bg-fp-ivory focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="rm-type"
                  className="mb-1 block text-xs font-medium text-fp-emerald"
                >
                  Jenis
                </label>
                <select
                  id="rm-type"
                  value={newType}
                  onChange={(e) =>
                    setNewType(e.target.value as RoadmapItemRecord["item_type"])
                  }
                  className="h-10 w-full rounded-xl bg-fp-ivory/75 px-3 text-sm text-fp-emerald-deep focus:bg-fp-ivory focus:outline-none"
                >
                  {(Object.keys(TYPE_LABEL) as RoadmapItemRecord["item_type"][]).map((t) => (
                    <option key={t} value={t}>
                      {TYPE_LABEL[t]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="rm-desc"
                  className="mb-1 block text-xs font-medium text-fp-emerald"
                >
                  Aksi nyata singkat
                </label>
                <input
                  id="rm-desc"
                  type="text"
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Langkah kecil yang bisa diselesaikan"
                  required
                  className="h-10 w-full rounded-xl bg-fp-ivory/75 px-3 text-sm text-fp-emerald-deep focus:bg-fp-ivory focus:outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                disabled={adding}
                className="h-10 rounded-full bg-fp-ivory px-4 text-xs font-medium text-fp-muted hover:text-fp-emerald cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={adding}
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-fp-emerald px-5 text-xs font-semibold text-fp-ivory hover:bg-fp-emerald-deep disabled:opacity-60 cursor-pointer"
              >
                {adding && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Simpan</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

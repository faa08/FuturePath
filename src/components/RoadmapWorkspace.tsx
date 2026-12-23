"use client";

import { useState, type FormEvent } from "react";
import {
  Check,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import type { RoadmapItemRecord } from "@/lib/data/demo-profile";
import type { RoadmapHorizon } from "@/lib/schemas/ai";

const HORIZON_META: Record<
  RoadmapHorizon,
  { label: string; range: string }
> = {
  short: { label: "Jangka Pendek", range: "1–4 minggu" },
  medium: { label: "Menengah", range: "2–6 bulan" },
  long: { label: "Jangka Panjang", range: "6–18 bulan" },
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
}: {
  initialItems: RoadmapItemRecord[];
}) {
  const [items, setItems] = useState<RoadmapItemRecord[]>(initialItems);
  const [activeHorizon, setActiveHorizon] = useState<RoadmapHorizon>("short");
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
    <div className="space-y-6">
      {/* Header & Progress */}
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-fp-muted">
            Tahap 4 dari 4 · Rencana adaptif sesuai progresmu
          </p>
          <h1 className="mt-1 font-display text-2xl font-medium tracking-[-0.02em] text-fp-emerald sm:text-3xl">
            Roadmap Pengembangan
          </h1>
        </div>

        <button
          type="button"
          disabled={generating}
          onClick={handleGenerateRoadmap}
          className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-fp-emerald px-5 text-xs font-semibold text-fp-ivory transition-colors hover:bg-fp-emerald-deep disabled:opacity-60 cursor-pointer"
        >
          {generating ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>AI menyusun roadmap...</span>
            </>
          ) : (
            <>
              <RefreshCw className="h-4 w-4 text-fp-gold" />
              <span>Perbarui Roadmap AI</span>
            </>
          )}
        </button>
      </section>

      {/* Progress Banner */}
      <section className="rounded-2xl border border-fp-border bg-fp-surface p-5">
        <div className="flex items-center justify-between text-xs font-medium">
          <span className="text-fp-emerald">
            Progres keseluruhan: {completedTotal} dari {items.length} selesai
          </span>
          <span className="font-semibold text-fp-emerald">{progressPct}%</span>
        </div>
        <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-fp-ivory">
          <div
            className="h-full rounded-full bg-fp-emerald transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        {aiNote && (
          <div className="mt-3 rounded-xl bg-fp-ivory/80 px-3.5 py-2.5 text-xs leading-relaxed text-fp-emerald-deep">
            <p className="font-semibold text-fp-emerald">
              Fokus: {aiNote.theme}
            </p>
            <p className="mt-0.5 text-fp-muted">{aiNote.note}</p>
          </div>
        )}
      </section>

      {/* Horizon Switcher + Add Button */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="grid w-full grid-cols-3 rounded-xl border border-fp-border bg-fp-surface p-1 sm:w-auto">
          {(["short", "medium", "long"] as RoadmapHorizon[]).map((h) => {
            const count = items.filter((i) => i.horizon === h).length;
            const active = activeHorizon === h;
            return (
              <button
                key={h}
                type="button"
                onClick={() => setActiveHorizon(h)}
                className={`rounded-lg px-3 py-2 text-center transition-colors cursor-pointer ${
                  active
                    ? "bg-fp-emerald text-fp-ivory"
                    : "text-fp-muted hover:text-fp-emerald"
                }`}
              >
                <span className="block text-xs font-semibold">
                  {HORIZON_META[h].label}
                </span>
                <span
                  className={`block text-[10px] ${
                    active ? "text-fp-ivory/75" : "text-fp-muted/80"
                  }`}
                >
                  {HORIZON_META[h].range} ({count})
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setShowAddForm((v) => !v)}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-fp-emerald/30 bg-fp-surface px-3.5 text-xs font-semibold text-fp-emerald hover:border-fp-emerald cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Tambah Target</span>
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800"
        >
          {error}
        </div>
      )}

      {/* Add Custom Target Form */}
      {showAddForm && (
        <form
          onSubmit={handleAdd}
          className="space-y-3 rounded-2xl border border-fp-emerald/25 bg-fp-surface p-4"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label
                htmlFor="rm-title"
                className="mb-1 block text-xs font-medium text-fp-emerald"
              >
                Judul target ({HORIZON_META[activeHorizon].label})
              </label>
              <input
                id="rm-title"
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Contoh: Bikin prototipe 1 halaman"
                required
                className="h-10 w-full rounded-lg border border-fp-border bg-fp-ivory/50 px-3 text-sm focus:border-fp-emerald focus:outline-none"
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
                className="h-10 w-full rounded-lg border border-fp-border bg-fp-ivory/50 px-3 text-sm focus:border-fp-emerald focus:outline-none"
              >
                {(Object.keys(TYPE_LABEL) as RoadmapItemRecord["item_type"][]).map((t) => (
                  <option key={t} value={t}>
                    {TYPE_LABEL[t]}
                  </option>
                ))}
              </select>
            </div>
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
              placeholder="Apa langkah kecil yang bisa kamu selesaikan?"
              required
              className="h-10 w-full rounded-lg border border-fp-border bg-fp-ivory/50 px-3 text-sm focus:border-fp-emerald focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="h-9 rounded-lg border border-fp-border px-3 text-xs font-medium text-fp-muted cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={adding}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-fp-emerald px-4 text-xs font-semibold text-fp-ivory disabled:opacity-60 cursor-pointer"
            >
              {adding && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>Simpan Target</span>
            </button>
          </div>
        </form>
      )}

      {/* Checklist Items */}
      {visibleItems.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-fp-border bg-fp-surface p-6 text-center text-sm text-fp-muted">
          Belum ada target di periode ini. Tekan <strong>Perbarui Roadmap AI</strong> atau{" "}
          <strong>Tambah Target</strong>.
        </div>
      ) : (
        <ul className="space-y-3">
          {visibleItems.map((item) => (
            <li
              key={item.id}
              className={`rounded-2xl border p-4 transition-colors ${
                item.is_completed
                  ? "border-fp-emerald/20 bg-fp-ivory/75"
                  : "border-fp-border bg-fp-surface"
              }`}
            >
              <div className="flex items-start gap-3">
                <button
                  type="button"
                  disabled={savingId === item.id}
                  onClick={() => handleToggle(item)}
                  aria-label={`Tandai ${item.title} ${item.is_completed ? "belum selesai" : "selesai"}`}
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors cursor-pointer ${
                    item.is_completed
                      ? "border-fp-emerald bg-fp-emerald text-fp-ivory"
                      : "border-fp-emerald/40 bg-fp-surface hover:border-fp-emerald"
                  }`}
                >
                  {item.is_completed && <Check className="h-3.5 w-3.5" />}
                </button>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-fp-ivory px-2 py-0.5 text-[10px] font-semibold text-fp-emerald">
                      {TYPE_LABEL[item.item_type]}
                    </span>
                    {item.proposed_by === "ai_guide" && (
                      <span className="rounded-full bg-fp-gold/20 px-2 py-0.5 text-[10px] font-medium text-fp-emerald-deep">
                        Usulan Guide (disetujui)
                      </span>
                    )}
                    {item.linked_skill && (
                      <span className="text-[10px] text-fp-muted">
                        · {item.linked_skill}
                      </span>
                    )}
                  </div>

                  <h3
                    className={`mt-1.5 text-sm font-semibold leading-snug ${
                      item.is_completed
                        ? "text-fp-muted line-through"
                        : "text-fp-emerald-deep"
                    }`}
                  >
                    {item.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-fp-muted">
                    {item.description}
                  </p>
                  {item.resource_hint && (
                    <p className="mt-2 rounded-lg bg-fp-ivory/80 px-2.5 py-1.5 text-[11px] text-fp-emerald">
                      <span className="font-semibold">Mulai dari:</span>{" "}
                      {item.resource_hint}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => handleDelete(item.id)}
                  aria-label={`Hapus ${item.title}`}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-fp-muted/70 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

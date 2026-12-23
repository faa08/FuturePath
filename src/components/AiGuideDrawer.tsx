"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  Check,
  Compass,
  Copy,
  GitBranch,
  Layers,
  Loader2,
  Map,
  Plus,
  Send,
  SquarePen,
  X,
} from "lucide-react";
import type { ProposedAction } from "@/lib/schemas/ai";

interface GuideMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  evidence_referenced?: string[];
  self_perception_note?: string | null;
  proposed_action?: ProposedAction | null;
  action_status: "none" | "pending" | "approved" | "dismissed";
}

const QUICK_PROMPTS = [
  "Apa pola kekuatan & kelemahan dari profilku?",
  "Tambahkan 1 tantangan 7 hari ke roadmapku",
  "Skill mana yang paling menarik untuk aku coba dulu?",
  "Apakah ada kontradiksi dari profil dan minatku?",
];

interface AiGuideDrawerProps {
  displayName: string;
  open: boolean;
  onClose: () => void;
}

export default function AiGuideDrawer({
  displayName,
  open,
  onClose,
}: AiGuideDrawerProps) {
  const router = useRouter();
  const [loadedHistory, setLoadedHistory] = useState(false);
  const [messages, setMessages] = useState<GuideMessage[]>([]);
  const [showQuickMenu, setShowQuickMenu] = useState(false);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [decidingId, setDecidingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open || loadedHistory) return;
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/ai/guide");
        if (!res.ok) return;
        const data = await res.json();
        if (active && Array.isArray(data.messages)) {
          setMessages(data.messages as GuideMessage[]);
        }
      } finally {
        if (active) setLoadedHistory(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [open, loadedHistory]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open, sending]);

  const sendMessage = async (textOverride?: string) => {
    const raw = (textOverride ?? input).trim();
    if (raw.length < 2 || sending) return;

    setError(null);
    setShowQuickMenu(false);
    setInput("");

    const tempUserId = `u-${Date.now()}`;
    setMessages((prev) => [
      ...prev,
      { id: tempUserId, role: "user", content: raw, action_status: "none" },
    ]);
    setSending(true);

    try {
      const res = await fetch("/api/ai/guide", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: raw }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Playground sedang padat sesaat. Coba lagi sebentar.");
        return;
      }
      setMessages((prev) => [...prev, data.message as GuideMessage]);
    } catch {
      setError("Koneksi terputus saat menghubungi Playground.");
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    sendMessage();
  };

  const handleCopy = async (msg: GuideMessage) => {
    try {
      await navigator.clipboard.writeText(msg.content);
      setCopiedId(msg.id);
      setTimeout(() => setCopiedId((prev) => (prev === msg.id ? null : prev)), 1500);
    } catch {
      // Ignore clipboard failure on restricted contexts
    }
  };

  const handleDecision = async (
    msg: GuideMessage,
    decision: "approved" | "dismissed"
  ) => {
    setError(null);
    setDecidingId(msg.id);
    try {
      const res = await fetch("/api/ai/guide/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messageId: msg.id,
          decision,
          proposedAction: msg.proposed_action ?? undefined,
        }),
      });
      if (!res.ok) {
        setError("Gagal menerapkan keputusan. Coba ulangi.");
        return;
      }
      setMessages((prev) =>
        prev.map((m) =>
          m.id === msg.id ? { ...m, action_status: decision } : m
        )
      );
      if (decision === "approved") {
        router.refresh();
      }
    } catch {
      setError("Koneksi bermasalah saat menyimpan keputusan.");
    } finally {
      setDecidingId(null);
    }
  };

  const handleResetView = () => {
    setMessages([]);
    setError(null);
    setShowQuickMenu(false);
    setInput("");
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Subtle scrim */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className="absolute inset-0 bg-fp-emerald-deep/35 backdrop-blur-[2px]"
      />

      <aside
        aria-label="Playground"
        className="relative flex h-full w-full max-w-md flex-col bg-fp-ivory text-fp-emerald-deep shadow-2xl"
      >
        {/* Airy Floating Header (zero heavy colored bar) */}
        <header className="relative z-20 flex items-center justify-between px-5 pt-4 pb-2">
          <h2 className="font-brand text-[15px] font-semibold tracking-[0.16em] text-fp-emerald">
            PLAYGROUND
          </h2>

          {/* Capsule action group matching reference */}
          <div className="inline-flex items-center gap-0.5 rounded-full bg-fp-surface p-1 shadow-[0_2px_12px_rgba(18,60,53,0.08)]">
            <button
              type="button"
              onClick={handleResetView}
              aria-label="Obrolan baru"
              title="Obrolan baru"
              className="flex h-8 w-8 items-center justify-center rounded-full text-fp-emerald transition-colors hover:bg-fp-ivory cursor-pointer"
            >
              <SquarePen className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup Playground"
              title="Tutup"
              className="flex h-8 w-8 items-center justify-center rounded-full text-fp-emerald transition-colors hover:bg-fp-ivory cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Scrollable Conversation Area */}
        <div className="flex-1 overflow-y-auto px-5 pt-3 pb-6">
          {messages.length === 0 ? (
            /* Centered Open Empty State (reference #2 inspired, FUTUREPATH palette) */
            <div className="flex h-full flex-col items-center justify-center text-center pb-8">
              {/* Opsi 1: Interactive Fanned Deck (tilted overlapping chips in brand palette) */}
              <div
                aria-label="Terhubung ke seluruh profil FuturePath"
                className="flex items-center justify-center"
              >
                {[
                  {
                    label: "Kenali Diri",
                    prompt: "Bantu jelaskan pola dari hasil Kenali Diriku.",
                    icon: Compass,
                    className:
                      "-rotate-6 bg-fp-emerald text-fp-ivory -mr-1.5 z-10",
                  },
                  {
                    label: "Peta Skill",
                    prompt: "Skill mana yang paling menarik untuk aku coba dulu?",
                    icon: Layers,
                    className:
                      "rotate-3 -translate-y-1 bg-fp-gold text-fp-emerald-deep -mr-1.5 z-20",
                  },
                  {
                    label: "What-If",
                    prompt: "Bantu aku membandingkan dua jalur karier yang cocok.",
                    icon: GitBranch,
                    className:
                      "-rotate-3 translate-y-0.5 bg-fp-sky text-fp-emerald-deep -mr-1.5 z-30",
                  },
                  {
                    label: "Roadmap",
                    prompt: "Tambahkan 1 tantangan 7 hari ke roadmapku.",
                    icon: Map,
                    className:
                      "rotate-6 bg-fp-surface text-fp-emerald border border-fp-border z-20",
                  },
                ].map((chip) => {
                  const Icon = chip.icon;
                  return (
                    <button
                      key={chip.label}
                      type="button"
                      title={`Tanya tentang ${chip.label}`}
                      aria-label={`Tanya tentang ${chip.label}`}
                      onClick={() => sendMessage(chip.prompt)}
                      className={`flex h-11 w-11 items-center justify-center rounded-2xl shadow-[0_6px_18px_rgba(18,60,53,0.12)] transition-transform duration-200 hover:z-40 hover:-translate-y-1.5 hover:rotate-0 hover:scale-110 active:scale-95 cursor-pointer ${chip.className}`}
                    >
                      <Icon className="h-[18px] w-[18px]" />
                    </button>
                  );
                })}
              </div>

              <h3 className="mt-5 font-display text-[26px] font-medium leading-[1.16] tracking-[-0.02em] text-fp-emerald">
                Halo, {displayName}
                <br />
                Mau bahas apa?
              </h3>

              <button
                type="button"
                onClick={() => sendMessage(QUICK_PROMPTS[0])}
                className="mt-5 inline-flex h-10 items-center justify-center rounded-full bg-fp-surface px-5 text-xs font-semibold text-fp-emerald shadow-[0_3px_14px_rgba(18,60,53,0.07)] transition-colors hover:bg-fp-emerald hover:text-fp-ivory cursor-pointer"
              >
                Mulai
              </button>

              <p className="mt-4 max-w-[260px] text-[11px] font-light leading-relaxed text-fp-muted">
                Terhubung ke hasil Kenali Diri, peta skill, What-If, dan roadmapmu.
              </p>
            </div>
          ) : (
            /* Clean Editorial Thread (no bulky boxes around AI replies!) */
            <div className="space-y-6">
              {messages.map((msg) =>
                msg.role === "user" ? (
                  <div key={msg.id} className="flex justify-end">
                    <div className="max-w-[82%] rounded-[22px] bg-fp-emerald px-4 py-2.5 text-[14px] leading-relaxed text-fp-ivory">
                      {msg.content}
                    </div>
                  </div>
                ) : (
                  <div key={msg.id} className="space-y-2.5">
                    <p className="whitespace-pre-wrap text-[14px] leading-[1.65] text-fp-emerald-deep">
                      {msg.content}
                    </p>

                    {msg.self_perception_note && (
                      <p className="border-l-2 border-fp-gold pl-3 text-xs leading-relaxed text-fp-muted">
                        <span className="font-semibold text-fp-emerald">
                          Catatan refleksi:
                        </span>{" "}
                        {msg.self_perception_note}
                      </p>
                    )}

                    {/* HITL Proposed Action Card — framed clearly so approval stands out */}
                    {msg.proposed_action && (
                      <div className="rounded-2xl border border-fp-gold/65 bg-fp-surface p-3.5 shadow-[0_3px_14px_rgba(18,60,53,0.05)]">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-fp-gold">
                          Usulan perubahan · Butuh persetujuanmu
                        </p>
                        <p className="mt-1 text-xs font-medium leading-relaxed text-fp-emerald-deep">
                          {msg.proposed_action.summary}
                        </p>

                        {msg.action_status === "pending" ? (
                          <div className="mt-3 flex items-center gap-2">
                            <button
                              type="button"
                              disabled={decidingId === msg.id}
                              onClick={() => handleDecision(msg, "approved")}
                              className="inline-flex h-8 items-center gap-1.5 rounded-full bg-fp-emerald px-3.5 text-[11px] font-semibold text-fp-ivory transition-colors hover:bg-fp-emerald-deep disabled:opacity-60 cursor-pointer"
                            >
                              {decidingId === msg.id ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                <Check className="h-3 w-3" />
                              )}
                              <span>Setujui &amp; Terapkan</span>
                            </button>
                            <button
                              type="button"
                              disabled={decidingId === msg.id}
                              onClick={() => handleDecision(msg, "dismissed")}
                              className="h-8 rounded-full bg-fp-ivory px-3.5 text-[11px] font-medium text-fp-muted hover:text-fp-emerald cursor-pointer"
                            >
                              Abaikan
                            </button>
                          </div>
                        ) : (
                          <p className="mt-2 text-[11px] font-medium text-fp-emerald">
                            {msg.action_status === "approved"
                              ? "Disetujui dan diterapkan ke profilmu."
                              : "Dilewati — profilmu tidak diubah."}
                          </p>
                        )}
                      </div>
                    )}

                    {/* Minimal action row beneath AI text (matching reference #1) */}
                    <div className="flex items-center gap-2 pt-0.5 text-fp-muted">
                      <button
                        type="button"
                        onClick={() => handleCopy(msg)}
                        aria-label="Salin jawaban"
                        className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] transition-colors hover:bg-fp-surface hover:text-fp-emerald cursor-pointer"
                      >
                        {copiedId === msg.id ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-fp-emerald" />
                            <span>Disalin</span>
                          </>
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                )
              )}

              {sending && (
                <div className="flex items-center gap-2 text-xs text-fp-muted">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-fp-emerald" />
                  <span>Menulis...</span>
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800"
                >
                  {error}
                </div>
              )}

              <div ref={endRef} />
            </div>
          )}
        </div>

        {/* Floating Bottom Controls (Mode Pills + Capsule Composer) */}
        <div className="relative px-4 pt-1 pb-[max(1rem,env(safe-area-inset-bottom))]">
          {/* Quick Prompts Popover when "+" is tapped */}
          {showQuickMenu && (
            <div className="mb-2.5 space-y-1.5 rounded-2xl bg-fp-surface p-2.5 shadow-[0_8px_28px_rgba(18,60,53,0.12)]">
              <p className="px-2 pt-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-fp-muted">
                Pertanyaan Cepat
              </p>
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => sendMessage(prompt)}
                  className="block w-full rounded-xl px-3 py-2 text-left text-xs font-medium text-fp-emerald transition-colors hover:bg-fp-ivory cursor-pointer"
                >
                  {prompt}
                </button>
              ))}
            </div>
          )}

          {/* Floating White Pill Input Composer */}
          <form
            onSubmit={handleSubmit}
            className="flex h-14 items-center gap-2 rounded-full bg-fp-surface px-2.5 shadow-[0_8px_28px_rgba(18,60,53,0.1)]"
          >
            <button
              type="button"
              onClick={() => setShowQuickMenu((v) => !v)}
              aria-label="Pertanyaan cepat"
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-fp-emerald transition-transform hover:bg-fp-ivory cursor-pointer ${
                showQuickMenu ? "rotate-45 bg-fp-ivory" : ""
              }`}
            >
              <Plus className="h-5 w-5" />
            </button>

            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Tanya Playground..."
              className="h-full min-w-0 flex-1 bg-transparent text-sm text-fp-emerald-deep placeholder:text-fp-muted/70 focus:outline-none"
            />

            <button
              type="submit"
              disabled={sending || input.trim().length < 2}
              aria-label="Kirim pesan"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-fp-emerald text-fp-ivory transition-colors hover:bg-fp-emerald-deep disabled:opacity-45 cursor-pointer"
            >
              {sending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </button>
          </form>
        </div>
      </aside>
    </div>
  );
}

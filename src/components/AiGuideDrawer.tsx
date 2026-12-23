"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Check, Loader2, MessageSquare, Send, X } from "lucide-react";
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

const STARTER_PROMPTS = [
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
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [decidingId, setDecidingId] = useState<string | null>(null);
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
  }, [messages, open]);

  const sendMessage = async (textOverride?: string) => {
    const content = (textOverride ?? input).trim();
    if (content.length < 2 || sending) return;

    setError(null);
    setInput("");
    const tempUserId = `u-${Date.now()}`;
    setMessages((prev) => [
      ...prev,
      { id: tempUserId, role: "user", content, action_status: "none" },
    ]);
    setSending(true);

    try {
      const res = await fetch("/api/ai/guide", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: content }),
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

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        aria-hidden="true"
        onClick={onClose}
        className="absolute inset-0 bg-fp-emerald-deep/45 backdrop-blur-[2px]"
      />

      <aside
        aria-label="Playground"
        className="relative flex h-full w-full max-w-md flex-col bg-fp-ivory shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between bg-fp-emerald px-5 py-4 text-fp-ivory">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-fp-ivory/15 text-fp-ivory">
              <MessageSquare className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-semibold">Playground</h2>
              <p className="text-[11px] text-fp-ivory/75">
                Ruang diskusi &amp; refleksi untuk {displayName}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Playground"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-fp-ivory/10 text-fp-ivory hover:bg-fp-ivory/20 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Messages Feed */}
        <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
          {messages.length === 0 && (
            <div className="space-y-3 rounded-[24px] bg-fp-surface p-5 shadow-[0_4px_18px_rgba(18,60,53,0.05)]">
              <p className="text-sm font-semibold text-fp-emerald">
                Halo {displayName}, mau ngobrolin apa hari ini?
              </p>
              <p className="text-xs font-light leading-relaxed text-fp-muted">
                Aku paham profil eksplorasimu. Aku bisa bantu menjelaskan hasil,
                menguji asumsimu, atau mengusulkan target baru — perubahan tetap
                butuh persetujuanmu.
              </p>
              <div className="flex flex-col gap-2 pt-1">
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => sendMessage(prompt)}
                    className="rounded-2xl bg-fp-ivory px-3.5 py-2.5 text-left text-xs font-medium text-fp-emerald transition-colors hover:bg-fp-emerald hover:text-fp-ivory cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${
                msg.role === "user" ? "items-end" : "items-start"
              }`}
            >
              <div
                className={`max-w-[88%] rounded-[20px] px-4 py-3 text-xs leading-relaxed ${
                  msg.role === "user"
                    ? "bg-fp-emerald text-fp-ivory"
                    : "bg-fp-surface text-fp-emerald-deep shadow-[0_2px_12px_rgba(18,60,53,0.05)]"
                }`}
              >
                <p className="whitespace-pre-wrap">{msg.content}</p>

                {msg.self_perception_note && (
                  <p className="mt-2 rounded-xl bg-fp-ivory px-3 py-2 text-[11px] text-fp-muted">
                    <span className="font-semibold text-fp-emerald">
                      Catatan refleksi:
                    </span>{" "}
                    {msg.self_perception_note}
                  </p>
                )}

                {/* HITL Proposed Action Card */}
                {msg.proposed_action && (
                  <div className="mt-2.5 rounded-2xl border border-fp-gold/60 bg-fp-gold/10 p-3">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-fp-emerald">
                      Usulan Perubahan (butuh persetujuanmu)
                    </p>
                    <p className="mt-1 text-xs font-medium text-fp-emerald-deep">
                      {msg.proposed_action.summary}
                    </p>

                    {msg.action_status === "pending" ? (
                      <div className="mt-2.5 flex items-center gap-2">
                        <button
                          type="button"
                          disabled={decidingId === msg.id}
                          onClick={() => handleDecision(msg, "approved")}
                          className="inline-flex h-8 items-center gap-1 rounded-full bg-fp-emerald px-3.5 text-[11px] font-semibold text-fp-ivory hover:bg-fp-emerald-deep disabled:opacity-60 cursor-pointer"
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
                          className="h-8 rounded-full bg-fp-surface px-3.5 text-[11px] font-medium text-fp-muted hover:text-fp-emerald cursor-pointer"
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
              </div>
            </div>
          ))}

          {sending && (
            <div className="flex items-center gap-2 px-1 text-xs text-fp-muted">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-fp-emerald" />
              <span>AI sedang memproses...</span>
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

        {/* Composer */}
        <form
          onSubmit={handleSubmit}
          className="border-t border-fp-border/70 bg-fp-surface p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
        >
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Tulis pertanyaan atau refleksimu..."
              className="h-11 flex-1 rounded-full bg-fp-ivory px-4 text-sm text-fp-emerald-deep placeholder:text-fp-muted/70 focus:outline-none focus:ring-2 focus:ring-fp-emerald/25"
            />
            <button
              type="submit"
              disabled={sending || input.trim().length < 2}
              aria-label="Kirim pesan"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-fp-emerald text-fp-ivory transition-colors hover:bg-fp-emerald-deep disabled:opacity-50 cursor-pointer"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
          <p className="mt-1.5 text-center text-[10px] text-fp-muted">
            Jangan bagikan nomor HP, email, atau data pribadi sensitif di sini.
          </p>
        </form>
      </aside>
    </div>
  );
}

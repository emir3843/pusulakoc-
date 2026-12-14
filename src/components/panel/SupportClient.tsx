"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Headphones, Plus, Send, CheckCircle2, Paperclip } from "lucide-react";
import { SpotlightCard } from "@/components/reactbits/SpotlightCard";

interface TicketMessage {
  id: string;
  content: string;
  attachmentUrl: string | null;
  isStaff: boolean;
  createdAt: string;
  sender: { username: string; profile?: { displayName: string } | null };
}

interface Ticket {
  id: string;
  ticketNo: string;
  category: string;
  subject: string;
  status: string;
  priority: string;
  messages: TicketMessage[];
}

const STATUS_BADGE: Record<string, { label: string; cls: string }> = {
  OPEN: { label: "Açık", cls: "bg-white/[0.08] text-[#D4D4D4]" },
  PENDING: { label: "Beklemede", cls: "bg-amber-500/20 text-amber-300" },
  ANSWERED: { label: "Yanıtlandı", cls: "bg-emerald-500/20 text-emerald-300" },
  RESOLVED: { label: "Çözüldü", cls: "bg-slate-500/20 text-slate-300" },
};

export function SupportClient() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showNew, setShowNew] = useState(false);

  const [category, setCategory] = useState("TEKNIK");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [attachmentUrl, setAttachmentUrl] = useState("");
  const [replyText, setReplyText] = useState("");
  const [replyAttachment, setReplyAttachment] = useState("");
  const [err, setErr] = useState("");

  const fetchTickets = useCallback(async () => {
    const res = await fetch("/api/support/tickets");
    if (res.ok) {
      const data = await res.json();
      setTickets(data.tickets ?? []);
      setSelectedId((prev) => prev ?? data.tickets?.[0]?.id ?? null);
    }
  }, []);

  useEffect(() => {
    fetchTickets();
    const timer = setInterval(fetchTickets, 6000);
    return () => clearInterval(timer);
  }, [fetchTickets]);

  const handleFileAttach = (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (v: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file || file.size > 150 * 1024) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setter(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const createTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    const res = await fetch("/api/support/tickets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ category, subject, message, attachmentUrl }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error ?? "Talep oluşturulamadı.");
      return;
    }
    setSubject("");
    setMessage("");
    setAttachmentUrl("");
    setShowNew(false);
    await fetchTickets();
    setSelectedId(data.ticket.id);
  };

  const sendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId || !replyText.trim()) return;
    const res = await fetch(`/api/support/tickets/${selectedId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: replyText, attachmentUrl: replyAttachment }),
    });
    if (res.ok) {
      setReplyText("");
      setReplyAttachment("");
      await fetchTickets();
    }
  };

  const markResolved = async () => {
    if (!selectedId) return;
    await fetch(`/api/support/tickets/${selectedId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "RESOLVED" }),
    });
    await fetchTickets();
  };

  const active = tickets.find((t) => t.id === selectedId) ?? null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Headphones className="h-5 w-5 text-[#F2F2F2]" />
          <h2 className="text-lg font-semibold text-[#F2F2F2]">Canlı Destek Taleplerim</h2>
        </div>
        <button
          type="button"
          onClick={() => setShowNew((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#F2F2F2] text-[#080808] px-4 py-2 text-xs font-semibold  hover:bg-white"
        >
          <Plus className="h-4 w-4" /> Yeni Destek Talebi
        </button>
      </div>

      {showNew && (
        <SpotlightCard className="p-5">
          {err && <p className="mb-3 text-xs text-rose-400">{err}</p>}
          <form onSubmit={createTicket} className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#080808] px-3 py-2 text-sm text-[#F2F2F2]"
              >
                <option value="TEKNIK">Teknik Destek</option>
                <option value="ODEME">Ödeme &amp; Fatura</option>
                <option value="UYELIK">Üyelik &amp; Paketler</option>
                <option value="KOCLUK">Koçluk &amp; YKS</option>
                <option value="DIGER">Diğer</option>
              </select>
              <input
                type="text"
                required
                placeholder="Talep Konusu..."
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#080808] px-3 py-2 text-sm text-[#F2F2F2]"
              />
            </div>
            <textarea
              rows={3}
              required
              placeholder="Sorununuzu veya talebinizi detaylı yazın..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#080808] p-3 text-sm text-[#F2F2F2]"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-[#929292] hover:text-[#F2F2F2]">
                <Paperclip className="h-4 w-4" />
                <span>{attachmentUrl ? "Görsel eklendi ✓" : "Görsel / Dosya Ekle (Max 150 KB)"}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileAttach(e, setAttachmentUrl)}
                  className="hidden"
                />
              </label>
              <button
                type="submit"
                className="rounded-xl bg-[#F2F2F2] text-[#080808] px-5 py-2 text-xs font-semibold "
              >
                Talebi Gönder
              </button>
            </div>
          </form>
        </SpotlightCard>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Talep Listesi */}
        <SpotlightCard className="p-4 lg:col-span-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#929292]">
            Talepler ({tickets.length})
          </h3>
          {tickets.length === 0 ? (
            <p className="mt-3 text-xs text-[#929292]">Henüz destek talebiniz yok.</p>
          ) : (
            <div className="mt-3 space-y-2">
              {tickets.map((t) => {
                const st = STATUS_BADGE[t.status] ?? STATUS_BADGE.OPEN;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedId(t.id)}
                    className={`w-full rounded-xl border p-3 text-left transition-colors ${
                      selectedId === t.id
                        ? "border-[#F2F2F2] bg-[#101010]"
                        : "border-[rgba(255,255,255,0.07)] bg-[#080808] hover:border-[#F2F2F2]/40"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-mono text-[#F2F2F2]">{t.ticketNo}</span>
                      <span className={`rounded px-2 py-0.5 font-semibold ${st.cls}`}>
                        {st.label}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-xs font-semibold text-[#F2F2F2]">{t.subject}</p>
                    <p className="mt-0.5 text-[11px] text-[#929292]">{t.category}</p>
                  </button>
                );
              })}
            </div>
          )}
        </SpotlightCard>

        {/* Sohbet Geçmişi */}
        <SpotlightCard className="flex flex-col justify-between p-5 lg:col-span-8 min-h-[380px]">
          {active ? (
            <>
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[rgba(255,255,255,0.08)] pb-3">
                  <div>
                    <h3 className="text-sm font-semibold text-[#F2F2F2]">{active.subject}</h3>
                    <p className="text-xs text-[#929292]">
                      {active.ticketNo} · {active.category}
                    </p>
                  </div>
                  {active.status !== "RESOLVED" && (
                    <button
                      type="button"
                      onClick={markResolved}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Çözüldü İşaretle
                    </button>
                  )}
                </div>

                <div className="my-4 max-h-72 space-y-3 overflow-y-auto pr-1">
                  {active.messages.map((m) => (
                    <div
                      key={m.id}
                      className={`rounded-xl p-3 text-xs ${
                        m.isStaff
                          ? "border border-[#F2F2F2]/30 bg-white/[0.06]"
                          : "bg-[#101010]"
                      }`}
                    >
                      <div className="flex justify-between text-[11px] text-[#929292]">
                        <span className="font-semibold text-[#F2F2F2]">
                          {m.sender.profile?.displayName ?? m.sender.username}
                          {m.isStaff && " (Destek Ekibi)"}
                        </span>
                      </div>
                      <p className="mt-1 whitespace-pre-line text-[#F2F2F2]/90">{m.content}</p>
                      {m.attachmentUrl && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={m.attachmentUrl}
                          alt="Ek"
                          className="mt-2 max-h-40 rounded-lg border border-[rgba(255,255,255,0.1)]"
                        />
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {active.status !== "RESOLVED" && (
                <form onSubmit={sendReply} className="flex flex-wrap gap-2 border-t border-[rgba(255,255,255,0.08)] pt-3">
                  <input
                    type="text"
                    required
                    placeholder="Yanıt yaz..."
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    className="flex-1 rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#080808] px-3 py-2 text-xs text-[#F2F2F2]"
                  />
                  <label className="inline-flex cursor-pointer items-center rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#101010] px-2.5 text-xs text-[#929292]">
                    <Paperclip className="h-4 w-4" />
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleFileAttach(e, setReplyAttachment)}
                      className="hidden"
                    />
                  </label>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 rounded-lg bg-[#F2F2F2] text-[#080808] px-4 py-2 text-xs font-semibold "
                  >
                    <Send className="h-3.5 w-3.5" /> Gönder
                  </button>
                </form>
              )}
            </>
          ) : (
            <p className="m-auto text-xs text-[#929292]">
              Görüntülemek için soldan bir destek talebi seçin veya yeni talep oluşturun.
            </p>
          )}
        </SpotlightCard>
      </div>
    </div>
  );
}

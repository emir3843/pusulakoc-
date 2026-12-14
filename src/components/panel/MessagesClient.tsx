"use client";

import React, { useState, useEffect, useCallback } from "react";
import { MessageSquare, Send, Trash2, CheckCheck, Plus } from "lucide-react";
import { SpotlightCard } from "@/components/reactbits/SpotlightCard";

interface Conversation {
  id: string;
  participants: Array<{
    userId: string;
    user: { id: string; username: string; profile?: { displayName: string } | null };
  }>;
  messages: Array<{
    id: string;
    senderId: string;
    content: string;
    isRead: boolean;
    createdAt: string;
  }>;
}

export function MessagesClient({ currentUserId }: { currentUserId: string }) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [newTarget, setNewTarget] = useState("");
  const [newFirstMsg, setNewFirstMsg] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [text, setText] = useState("");
  const [err, setErr] = useState("");

  const fetchConversations = useCallback(async () => {
    const res = await fetch("/api/messages/conversations");
    if (res.ok) {
      const data = await res.json();
      setConversations(data.conversations ?? []);
      setSelectedId((prev) => prev ?? data.conversations?.[0]?.id ?? null);
    }
  }, []);

  useEffect(() => {
    fetchConversations();
    const timer = setInterval(fetchConversations, 6000);
    return () => clearInterval(timer);
  }, [fetchConversations]);

  useEffect(() => {
    if (!selectedId) return;
    fetch(`/api/messages/conversations/${selectedId}`, { method: "PATCH" }).catch(() => {});
  }, [selectedId]);

  const startConversation = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    const res = await fetch("/api/messages/conversations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ targetUsername: newTarget, content: newFirstMsg }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error ?? "Konuşma başlatılamadı.");
      return;
    }
    setNewTarget("");
    setNewFirstMsg("");
    setShowNew(false);
    await fetchConversations();
    setSelectedId(data.conversationId);
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId || !text.trim()) return;
    const res = await fetch(`/api/messages/conversations/${selectedId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: text }),
    });
    if (res.ok) {
      setText("");
      await fetchConversations();
    }
  };

  const deleteConv = async (id: string) => {
    await fetch(`/api/messages/conversations/${id}`, { method: "DELETE" });
    setSelectedId(null);
    await fetchConversations();
  };

  const active = conversations.find((c) => c.id === selectedId) ?? null;

  const getOtherUser = (c: Conversation) => {
    const other = c.participants.find((p) => p.userId !== currentUserId)?.user;
    return other ? other.profile?.displayName ?? `@${other.username}` : "Üye";
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-5 w-5 text-[#F2F2F2]" />
          <h2 className="text-lg font-semibold text-[#F2F2F2]">Özel Mesaj Kutusu</h2>
        </div>
        <button
          type="button"
          onClick={() => setShowNew((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#F2F2F2] text-[#080808] px-4 py-2 text-xs font-semibold "
        >
          <Plus className="h-4 w-4" /> Yeni Konuşma
        </button>
      </div>

      {showNew && (
        <SpotlightCard className="p-5">
          {err && <p className="mb-2 text-xs text-rose-400">{err}</p>}
          <form onSubmit={startConversation} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              type="text"
              required
              placeholder="Alıcı kullanıcı adı (Örn: pusula_admin)"
              value={newTarget}
              onChange={(e) => setNewTarget(e.target.value)}
              className="rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#080808] px-3 py-2 text-xs text-[#F2F2F2]"
            />
            <input
              type="text"
              required
              placeholder="İlk mesajın..."
              value={newFirstMsg}
              onChange={(e) => setNewFirstMsg(e.target.value)}
              className="rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#080808] px-3 py-2 text-xs text-[#F2F2F2]"
            />
            <button type="submit" className="rounded-lg bg-[#F2F2F2] text-[#080808] px-4 py-2 text-xs font-semibold ">
              Gönder
            </button>
          </form>
        </SpotlightCard>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <SpotlightCard className="p-4 lg:col-span-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#929292]">
            Konuşmalar ({conversations.length})
          </h3>
          {conversations.length === 0 ? (
            <p className="mt-3 text-xs text-[#929292]">Henüz mesaj kutunuz boş.</p>
          ) : (
            <div className="mt-3 space-y-2">
              {conversations.map((c) => (
                <div
                  key={c.id}
                  onClick={() => setSelectedId(c.id)}
                  className={`flex cursor-pointer items-center justify-between rounded-xl border p-3 ${
                    selectedId === c.id
                      ? "border-[#F2F2F2] bg-[#101010]"
                      : "border-[rgba(255,255,255,0.07)] bg-[#080808]"
                  }`}
                >
                  <span className="truncate text-xs font-semibold text-[#F2F2F2]">
                    {getOtherUser(c)}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteConv(c.id);
                    }}
                    aria-label="Konuşmayı sil"
                    className="text-[#929292] hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </SpotlightCard>

        <SpotlightCard className="flex min-h-[360px] flex-col justify-between p-5 lg:col-span-8">
          {active ? (
            <>
              <div className="my-2 max-h-72 space-y-2.5 overflow-y-auto pr-1">
                {active.messages.map((m) => {
                  const mine = m.senderId === currentUserId;
                  return (
                    <div
                      key={m.id}
                      className={`max-w-[80%] rounded-xl px-3.5 py-2.5 text-xs ${
                        mine
                          ? "ml-auto bg-[#F2F2F2] text-[#080808]"
                          : "bg-[#101010] text-[#F2F2F2]"
                      }`}
                    >
                      <p>{m.content}</p>
                      {mine && (
                        <div className="mt-1 flex justify-end">
                          <CheckCheck
                            className={`h-3.5 w-3.5 ${
                              m.isRead ? "text-[#F2F2F2]" : "text-white/50"
                            }`}
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              <form onSubmit={sendMessage} className="flex gap-2 border-t border-[rgba(255,255,255,0.08)] pt-3">
                <input
                  type="text"
                  required
                  placeholder="Mesaj yaz..."
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  className="flex-1 rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#080808] px-3 py-2 text-xs text-[#F2F2F2]"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-lg bg-[#F2F2F2] text-[#080808] px-4 py-2 text-xs font-semibold "
                >
                  <Send className="h-3.5 w-3.5" /> Gönder
                </button>
              </form>
            </>
          ) : (
            <p className="m-auto text-xs text-[#929292]">
              Soldan bir konuşma seçin veya yeni konuşma başlatın.
            </p>
          )}
        </SpotlightCard>
      </div>
    </div>
  );
}

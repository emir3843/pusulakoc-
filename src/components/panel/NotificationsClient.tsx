"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck, Trash2 } from "lucide-react";
import { SpotlightCard } from "@/components/reactbits/SpotlightCard";

interface NotifItem {
  id: string;
  type: string;
  title: string;
  body: string;
  link: string | null;
  isRead: boolean;
  createdAt: string;
}

export function NotificationsClient() {
  const [items, setItems] = useState<NotifItem[]>([]);
  const [prefs, setPrefs] = useState({
    notifyOnComment: true,
    notifyOnMessage: true,
    notifyOnSupport: true,
  });

  const load = async () => {
    const res = await fetch("/api/notifications");
    if (res.ok) {
      const d = await res.json();
      setItems(d.notifications ?? []);
      if (d.preferences) setPrefs(d.preferences);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const markAllRead = async () => {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAllRead: true }),
    });
    load();
  };

  const removeItem = async (id: string) => {
    await fetch(`/api/notifications?id=${id}`, { method: "DELETE" });
    setItems((prev) => prev.filter((x) => x.id !== id));
  };

  const savePrefs = async (next: typeof prefs) => {
    setPrefs(next);
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ preferences: next }),
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Bell className="h-5 w-5 text-[#F2F2F2]" />
          <h2 className="text-lg font-semibold text-[#F2F2F2]">Bildirim Merkezim</h2>
        </div>
        <button
          type="button"
          onClick={markAllRead}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#141414] px-4 py-2 text-xs font-semibold text-[#F2F2F2]"
        >
          <CheckCheck className="h-4 w-4 text-[#F2F2F2]" /> Tümünü Okundu İşaretle
        </button>
      </div>

      <SpotlightCard className="p-5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#929292]">
          Bildirim Tercihleri
        </h3>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
          <label className="flex items-center gap-2 rounded-lg bg-[#101010] p-3">
            <input
              type="checkbox"
              checked={prefs.notifyOnComment}
              onChange={(e) => savePrefs({ ...prefs, notifyOnComment: e.target.checked })}
            />
            <span>Yorum &amp; Cevap Bildirimleri</span>
          </label>
          <label className="flex items-center gap-2 rounded-lg bg-[#101010] p-3">
            <input
              type="checkbox"
              checked={prefs.notifyOnMessage}
              onChange={(e) => savePrefs({ ...prefs, notifyOnMessage: e.target.checked })}
            />
            <span>Özel Mesaj Bildirimleri</span>
          </label>
          <label className="flex items-center gap-2 rounded-lg bg-[#101010] p-3">
            <input
              type="checkbox"
              checked={prefs.notifyOnSupport}
              onChange={(e) => savePrefs({ ...prefs, notifyOnSupport: e.target.checked })}
            />
            <span>Destek Talebi Bildirimleri</span>
          </label>
        </div>
      </SpotlightCard>

      <SpotlightCard className="p-5">
        {items.length === 0 ? (
          <p className="text-xs text-[#929292]">Henüz bildiriminiz bulunmuyor.</p>
        ) : (
          <div className="space-y-2.5">
            {items.map((n) => (
              <div
                key={n.id}
                className={`flex items-start justify-between gap-3 rounded-xl border p-4 text-xs ${
                  n.isRead
                    ? "border-[rgba(255,255,255,0.06)] bg-[#101010]"
                    : "border-[#F2F2F2]/35 bg-white/[0.04]"
                }`}
              >
                <div>
                  <p className="font-semibold text-[#F2F2F2]">{n.title}</p>
                  <p className="mt-1 text-[#929292]">{n.body}</p>
                  {n.link && (
                    <Link href={n.link} className="mt-1.5 inline-block text-[#F2F2F2] hover:underline">
                      İlgili sayfaya git →
                    </Link>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => removeItem(n.id)}
                  aria-label="Bildirimi sil"
                  className="text-[#929292] hover:text-rose-400"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </SpotlightCard>
    </div>
  );
}

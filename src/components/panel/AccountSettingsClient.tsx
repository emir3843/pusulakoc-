"use client";

import React, { useState } from "react";
import Link from "next/link";
import { User, Shield, KeyRound, Trash2, CheckCircle2, AlertCircle, MailCheck } from "lucide-react";
import { SpotlightCard } from "@/components/reactbits/SpotlightCard";

interface AccountSettingsProps {
  initialUser: {
    id: string;
    email: string;
    username: string;
    emailVerifiedAt: string | null;
    roleName: string;
    membershipName: string;
    displayName: string;
    bio: string;
    avatarUrl: string;
    isProfilePublic: boolean;
    showBadges: boolean;
    allowDirectMessages: boolean;
  };
}

export function AccountSettingsClient({ initialUser }: AccountSettingsProps) {
  const [displayName, setDisplayName] = useState(initialUser.displayName);
  const [username, setUsername] = useState(initialUser.username);
  const [bio, setBio] = useState(initialUser.bio);
  const [avatarUrl, setAvatarUrl] = useState(initialUser.avatarUrl);
  const [isProfilePublic, setIsProfilePublic] = useState(initialUser.isProfilePublic);
  const [showBadges, setShowBadges] = useState(initialUser.showBadges);
  const [allowDirectMessages, setAllowDirectMessages] = useState(initialUser.allowDirectMessages);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [deletePassword, setDeletePassword] = useState("");

  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [verifyLink, setVerifyLink] = useState("");
  const [busy, setBusy] = useState(false);

  const handleAvatarFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 150 * 1024) {
      setMsg({ type: "err", text: "Profil fotoğrafı en fazla 150 KB olabilir." });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setAvatarUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    setBusy(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName,
          username,
          bio,
          avatarUrl,
          isProfilePublic,
          showBadges,
          allowDirectMessages,
        }),
      });
      const data = await res.json();
      setMsg(res.ok ? { type: "ok", text: data.message } : { type: "err", text: data.error });
    } finally {
      setBusy(false);
    }
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    setBusy(true);
    try {
      const res = await fetch("/api/profile/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (res.ok) {
        setCurrentPassword("");
        setNewPassword("");
        setMsg({ type: "ok", text: data.message });
      } else {
        setMsg({ type: "err", text: data.error });
      }
    } finally {
      setBusy(false);
    }
  };

  const resendVerify = async () => {
    setMsg(null);
    const res = await fetch("/api/auth/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resend: true }),
    });
    const data = await res.json();
    if (res.ok && data.verifyUrl) {
      setVerifyLink(data.verifyUrl);
      setMsg({ type: "ok", text: "Yeni doğrulama bağlantısı hazırlandı." });
    }
  };

  const deleteAccount = async () => {
    if (!deletePassword) {
      setMsg({ type: "err", text: "Hesabı silmek için şifrenizi yazın." });
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/profile", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: deletePassword }),
      });
      const data = await res.json();
      if (res.ok) {
        window.location.href = "/";
      } else {
        setMsg({ type: "err", text: data.error });
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {msg && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm ${
            msg.type === "ok"
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
              : "border-rose-500/30 bg-rose-500/10 text-rose-300"
          }`}
        >
          {msg.type === "ok" ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
          <span>{msg.text}</span>
        </div>
      )}

      {/* E-posta Doğrulama Durumu */}
      {!initialUser.emailVerifiedAt && (
        <SpotlightCard className="p-5 border-amber-500/30">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <MailCheck className="h-5 w-5 text-amber-400" />
              <div>
                <p className="text-sm font-semibold text-[#F2F2F2]">E-posta Doğrulaması Bekliyor</p>
                <p className="text-xs text-[#929292]">{initialUser.email} henüz doğrulanmadı.</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={resendVerify}
                className="rounded-lg bg-[#F2F2F2] text-[#080808] px-3.5 py-2 text-xs font-semibold "
              >
                Doğrulama Bağlantısı Oluştur
              </button>
              {verifyLink && (
                <Link href={verifyLink} className="text-xs font-semibold text-[#F2F2F2] underline">
                  Doğrula →
                </Link>
              )}
            </div>
          </div>
        </SpotlightCard>
      )}

      {/* Profil ve Gizlilik Formu */}
      <SpotlightCard className="p-6">
        <div className="flex items-center justify-between border-b border-[rgba(255,255,255,0.08)] pb-4">
          <div className="flex items-center gap-2">
            <User className="h-4 w-4 text-[#F2F2F2]" />
            <h2 className="text-base font-semibold text-[#F2F2F2]">Profil &amp; Gizlilik Ayarları</h2>
          </div>
          <Link
            href={`/profil/${username}`}
            className="text-xs font-semibold text-[#F2F2F2] hover:underline"
          >
            Herkese Açık Profilimi Gör →
          </Link>
        </div>

        <form onSubmit={saveProfile} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#F2F2F2]">Ad Soyad</label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#080808] px-3.5 py-2.5 text-sm text-[#F2F2F2]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#F2F2F2]">Kullanıcı Adı</label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#080808] px-3.5 py-2.5 text-sm text-[#F2F2F2]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#F2F2F2]">Biyografi</label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Hedef bölümün, çalışma alanın veya kendin hakkında kısa bir not..."
              className="mt-1.5 w-full rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#080808] px-3.5 py-2.5 text-sm text-[#F2F2F2]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#F2F2F2]">Profil Fotoğrafı Yükle (Max 150 KB)</label>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleAvatarFile}
              className="mt-1.5 block w-full text-xs text-[#929292] file:mr-3 file:rounded-lg file:border-0 file:bg-[#141414] file:px-3 file:py-2 file:text-xs file:font-semibold file:text-[#F2F2F2]"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-3">
            <label className="flex items-center gap-2 rounded-lg border border-[rgba(255,255,255,0.08)] bg-[#080808] p-3 text-xs">
              <input
                type="checkbox"
                checked={isProfilePublic}
                onChange={(e) => setIsProfilePublic(e.target.checked)}
              />
              <span>Profilim herkese açık</span>
            </label>
            <label className="flex items-center gap-2 rounded-lg border border-[rgba(255,255,255,0.08)] bg-[#080808] p-3 text-xs">
              <input
                type="checkbox"
                checked={showBadges}
                onChange={(e) => setShowBadges(e.target.checked)}
              />
              <span>Rozetlerimi göster</span>
            </label>
            <label className="flex items-center gap-2 rounded-lg border border-[rgba(255,255,255,0.08)] bg-[#080808] p-3 text-xs">
              <input
                type="checkbox"
                checked={allowDirectMessages}
                onChange={(e) => setAllowDirectMessages(e.target.checked)}
              />
              <span>Özel mesajlara izin ver</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="rounded-xl bg-[#F2F2F2] text-[#080808] px-5 py-2.5 text-sm font-semibold  hover:bg-white"
          >
            Değişiklikleri Kaydet
          </button>
        </form>
      </SpotlightCard>

      {/* Şifre Değiştirme & Hesap Silme */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <SpotlightCard className="p-6">
          <div className="flex items-center gap-2 border-b border-[rgba(255,255,255,0.08)] pb-3">
            <KeyRound className="h-4 w-4 text-[#F2F2F2]" />
            <h3 className="text-sm font-semibold text-[#F2F2F2]">Şifre Değiştir</h3>
          </div>
          <form onSubmit={changePassword} className="mt-4 space-y-3">
            <input
              type="password"
              required
              placeholder="Mevcut Şifre"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#080808] px-3.5 py-2.5 text-sm text-[#F2F2F2]"
            />
            <input
              type="password"
              required
              minLength={8}
              placeholder="Yeni Şifre (En az 8 karakter)"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#080808] px-3.5 py-2.5 text-sm text-[#F2F2F2]"
            />
            <button
              type="submit"
              disabled={busy}
              className="rounded-xl border border-[rgba(255,255,255,0.16)] bg-[#101010] px-4 py-2 text-xs font-semibold text-[#F2F2F2] hover:bg-[#F2F2F2] text-[#080808]"
            >
              Şifreyi Güncelle
            </button>
          </form>
        </SpotlightCard>

        <SpotlightCard className="p-6 border-rose-500/20">
          <div className="flex items-center gap-2 border-b border-[rgba(255,255,255,0.08)] pb-3">
            <Trash2 className="h-4 w-4 text-rose-400" />
            <h3 className="text-sm font-semibold text-rose-300">Hesabı Kalıcı Olarak Sil</h3>
          </div>
          <p className="mt-3 text-xs text-[#929292]">
            Bu işlem geri alınamaz. Tüm profil, çalışma kayıtları ve abonelik verileriniz silinir.
          </p>
          <div className="mt-4 space-y-3">
            <input
              type="password"
              placeholder="Onay için şifrenizi girin"
              value={deletePassword}
              onChange={(e) => setDeletePassword(e.target.value)}
              className="w-full rounded-lg border border-rose-500/30 bg-[#080808] px-3.5 py-2.5 text-sm text-[#F2F2F2]"
            />
            <button
              type="button"
              onClick={deleteAccount}
              disabled={busy}
              className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
            >
              Hesabımı Sil
            </button>
          </div>
        </SpotlightCard>
      </div>

      <div className="flex items-center gap-2 text-xs text-[#929292]">
        <Shield className="h-4 w-4 text-[#F2F2F2]" />
        <span>
          Yetki Rolü: <strong className="text-[#F2F2F2]">{initialUser.roleName}</strong> · Üyelik:{" "}
          <strong className="text-[#F2F2F2]">{initialUser.membershipName}</strong>
        </span>
      </div>
    </div>
  );
}

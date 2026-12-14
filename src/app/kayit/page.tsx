"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { BrandLogo } from "@/components/layout/BrandLogo";
import { useUi } from "@/components/providers/UiProvider";
import { EXTRA_DICT } from "@/lib/i18n-extra";

export default function KayitPage() {
  const { lang } = useUi();
  const tx = EXTRA_DICT[lang].auth;
  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [yksRole, setYksRole] = useState<"STUDENT" | "COACH" | "PARENT">("STUDENT");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [verifyUrl, setVerifyUrl] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName, username, email, password, yksRole }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Kayıt oluşturulamadı.");
        return;
      }
      setVerifyUrl(data.verifyUrl ?? "");
    } catch {
      setError("Sunucu bağlantı hatası.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#080808] px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="flex justify-center">
            <BrandLogo />
          </div>
          <h1 className="mt-5 text-xl font-medium text-[#F2F2F2]">{tx.registerTitle}</h1>
          <p className="mt-1 text-xs text-[#929292]">
            {tx.registerSub}
          </p>
        </div>

        <div className="rounded-lg border border-white/[0.08] bg-[#101010] p-6">
          {verifyUrl ? (
            <div className="space-y-4 text-center">
              <CheckCircle2 className="mx-auto h-8 w-8 text-[#F2F2F2]" />
              <h2 className="text-base font-medium text-[#F2F2F2]">Kaydın Tamamlandı</h2>
              <p className="text-xs leading-relaxed text-[#929292]">
                Oturumun açıldı ve Free üyeliğin tanımlandı. E-posta doğrulamasını tamamlamak için bağlantıyı kullanabilirsin:
              </p>
              <div className="flex flex-col gap-2 pt-1">
                <Link
                  href={verifyUrl}
                  className="rounded-md bg-[#F2F2F2] py-2.5 text-[13px] font-medium text-[#080808] hover:bg-white"
                >
                  E-postamı Doğrula
                </Link>
                <Link
                  href="/panel"
                  className="rounded-md border border-white/[0.1] bg-[#080808] py-2.5 text-[13px] text-[#F2F2F2]"
                >
                  Kontrol Paneline Geç
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="flex items-start gap-2 rounded-md border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div>
                <span className="block text-xs font-medium text-[#F2F2F2]">{tx.roleLabel}</span>
                <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: "STUDENT", label: tx.roleStudent },
                      { id: "COACH", label: tx.roleCoach },
                      { id: "PARENT", label: tx.roleParent },
                    ] as const
                  ).map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setYksRole(r.id)}
                      className={`rounded-md border py-1.5 text-xs transition-colors ${
                        yksRole === r.id
                          ? "border-white/30 bg-[#F2F2F2] font-medium text-[#080808]"
                          : "border-white/[0.08] bg-[#080808] text-[#929292]"
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="displayName" className="block text-xs font-medium text-[#F2F2F2]">
                  {tx.displayName}
                </label>
                <input
                  id="displayName"
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder={tx.displayName}
                  className="mt-1.5 w-full rounded-md border border-white/[0.1] bg-[#080808] px-3 py-2 text-[13px] text-[#F2F2F2] placeholder-[#555555] outline-none focus:border-white/30"
                />
              </div>

              <div>
                <label htmlFor="username" className="block text-xs font-medium text-[#F2F2F2]">
                  {tx.username}
                </label>
                <input
                  id="username"
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="username"
                  className="mt-1.5 w-full rounded-md border border-white/[0.1] bg-[#080808] px-3 py-2 text-[13px] text-[#F2F2F2] placeholder-[#555555] outline-none focus:border-white/30"
                />
              </div>

              <div>
                <label htmlFor="email" className="block text-xs font-medium text-[#F2F2F2]">
                  {tx.email}
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="mt-1.5 w-full rounded-md border border-white/[0.1] bg-[#080808] px-3 py-2 text-[13px] text-[#F2F2F2] placeholder-[#555555] outline-none focus:border-white/30"
                />
              </div>

              <div>
                <label htmlFor="password" className="block text-xs font-medium text-[#F2F2F2]">
                  {tx.password} (min 8)
                </label>
                <input
                  id="password"
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="mt-1.5 w-full rounded-md border border-white/[0.1] bg-[#080808] px-3 py-2 text-[13px] text-[#F2F2F2] placeholder-[#555555] outline-none focus:border-white/30"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-md bg-[#F2F2F2] py-2.5 text-[13px] font-medium text-[#080808] transition-colors hover:bg-white disabled:opacity-60"
              >
                {loading ? tx.registering : tx.registerBtn}
              </button>
            </form>
          )}

          {!verifyUrl && (
            <p className="mt-5 text-center text-xs text-[#929292]">
              {tx.hasAccount}{" "}
              <Link href="/giris" className="font-medium text-[#F2F2F2] hover:underline">
                {tx.loginBtn}
              </Link>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

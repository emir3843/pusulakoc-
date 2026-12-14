"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, AlertCircle } from "lucide-react";
import { BrandLogo } from "@/components/layout/BrandLogo";
import { useUi } from "@/components/providers/UiProvider";
import { EXTRA_DICT } from "@/lib/i18n-extra";

export default function GirisPage() {
  const { lang } = useUi();
  const tx = EXTRA_DICT[lang].auth;
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Giriş yapılamadı.");
        return;
      }
      window.location.href = "/panel";
    } catch {
      setError("Sunucuya bağlanırken bir hata oluştu.");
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
          <h1 className="mt-5 text-xl font-medium text-[#F2F2F2]">{tx.loginTitle}</h1>
          <p className="mt-1 text-xs text-[#929292]">
            {tx.loginSub}
          </p>
        </div>

        <div className="rounded-lg border border-white/[0.08] bg-[#101010] p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="flex items-start gap-2 rounded-md border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label htmlFor="identifier" className="block text-xs font-medium text-[#F2F2F2]">
                {tx.emailOrUser}
              </label>
              <input
                id="identifier"
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="ornek@eposta.com"
                className="mt-1.5 w-full rounded-md border border-white/[0.1] bg-[#080808] px-3 py-2 text-[13px] text-[#F2F2F2] placeholder-[#555555] outline-none focus:border-white/30"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="password" className="block text-xs font-medium text-[#F2F2F2]">
                  {tx.password}
                </label>
                <Link href="/sifre-sifirla" className="text-[11px] text-[#929292] hover:text-[#F2F2F2]">
                  {tx.forgotLink}
                </Link>
              </div>
              <div className="relative mt-1.5">
                <input
                  id="password"
                  type={showPass ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-md border border-white/[0.1] bg-[#080808] px-3 py-2 pr-9 text-[13px] text-[#F2F2F2] placeholder-[#555555] outline-none focus:border-white/30"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label="Şifreyi göster/gizle"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#929292] hover:text-[#F2F2F2]"
                >
                  {showPass ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-md bg-[#F2F2F2] py-2.5 text-[13px] font-medium text-[#080808] transition-colors hover:bg-white disabled:opacity-60"
            >
              {loading ? tx.loggingIn : tx.loginBtn}
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-[#929292]">
            {tx.noAccount}{" "}
            <Link href="/kayit" className="font-medium text-[#F2F2F2] hover:underline">
              {tx.registerLink}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

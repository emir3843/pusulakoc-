"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, AlertCircle } from "lucide-react";
import { BrandLogo } from "@/components/layout/BrandLogo";

function ResetContent() {
  const params = useSearchParams();
  const token = params.get("token") ?? "";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [devUrl, setDevUrl] = useState("");

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "İşlem başarısız.");
        return;
      }
      setSuccess(data.message);
      if (data.devResetUrl) setDevUrl(data.devResetUrl);
    } catch {
      setError("Sunucu hatası.");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Şifre güncellenemedi.");
        return;
      }
      setSuccess(data.message);
    } catch {
      setError("Sunucu hatası.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-sm rounded-lg border border-white/[0.08] bg-[#101010] p-6">
      <div className="mb-6 text-center">
        <div className="flex justify-center">
          <BrandLogo />
        </div>
        <h1 className="mt-4 text-lg font-medium text-[#F2F2F2]">
          {token ? "Yeni Şifre Belirle" : "Şifre Sıfırlama"}
        </h1>
      </div>

      {error && (
        <div className="mb-4 flex items-start gap-2 rounded-md border border-rose-500/30 bg-rose-500/10 p-2.5 text-xs text-rose-300">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="mb-4 space-y-1.5 rounded-md border border-white/[0.14] bg-[#080808] p-3 text-xs text-[#F2F2F2]">
          <div className="flex items-start gap-2">
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{success}</span>
          </div>
          {devUrl && (
            <Link href={devUrl} className="block font-medium underline">
              Sıfırlama bağlantısını aç →
            </Link>
          )}
        </div>
      )}

      {token ? (
        <form onSubmit={handleReset} className="space-y-4">
          <div>
            <label htmlFor="newPass" className="block text-xs font-medium text-[#F2F2F2]">
              Yeni Şifre (En az 8 karakter)
            </label>
            <input
              id="newPass"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 w-full rounded-md border border-white/[0.1] bg-[#080808] px-3 py-2 text-[13px] text-[#F2F2F2] outline-none focus:border-white/30"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-md bg-[#F2F2F2] py-2.5 text-[13px] font-medium text-[#080808]"
          >
            {loading ? "Güncelleniyor..." : "Şifremi Güncelle"}
          </button>
        </form>
      ) : (
        <form onSubmit={handleRequest} className="space-y-4">
          <div>
            <label htmlFor="resetEmail" className="block text-xs font-medium text-[#F2F2F2]">
              Kayıtlı E-posta
            </label>
            <input
              id="resetEmail"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ornek@eposta.com"
              className="mt-1.5 w-full rounded-md border border-white/[0.1] bg-[#080808] px-3 py-2 text-[13px] text-[#F2F2F2] outline-none focus:border-white/30"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-md bg-[#F2F2F2] py-2.5 text-[13px] font-medium text-[#080808]"
          >
            {loading ? "Gönderiliyor..." : "Sıfırlama Bağlantısı Gönder"}
          </button>
        </form>
      )}

      <p className="mt-5 text-center text-xs text-[#929292]">
        <Link href="/giris" className="hover:text-[#F2F2F2]">
          ← Giriş sayfasına dön
        </Link>
      </p>
    </div>
  );
}

export default function SifreSifirlaPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#080808] px-4">
      <Suspense fallback={<p className="text-xs text-[#929292]">Yükleniyor...</p>}>
        <ResetContent />
      </Suspense>
    </div>
  );
}

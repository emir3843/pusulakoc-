"use client";

import React, { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, AlertCircle } from "lucide-react";
import { BrandLogo } from "@/components/layout/BrandLogo";

function VerifyEmailContent() {
  const params = useSearchParams();
  const token = params.get("token") ?? "";
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">(
    token ? "loading" : "idle"
  );
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!token) return;
    fetch("/api/auth/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then(async (res) => {
        const data = await res.json();
        if (res.ok) {
          setStatus("success");
          setMessage(data.message ?? "E-posta doğrulandı.");
        } else {
          setStatus("error");
          setMessage(data.error ?? "Doğrulama başarısız.");
        }
      })
      .catch(() => {
        setStatus("error");
        setMessage("Sunucu hatası oluştu.");
      });
  }, [token]);

  return (
    <div className="w-full max-w-sm rounded-lg border border-white/[0.08] bg-[#101010] p-6 text-center">
      <div className="mb-5 flex justify-center">
        <BrandLogo />
      </div>

      {status === "loading" && (
        <p className="text-xs text-[#929292]">E-posta doğrulaması yapılıyor...</p>
      )}
      {status === "success" && (
        <div className="space-y-3">
          <CheckCircle2 className="mx-auto h-7 w-7 text-[#F2F2F2]" />
          <h1 className="text-base font-medium text-[#F2F2F2]">Doğrulama Başarılı</h1>
          <p className="text-xs text-[#929292]">{message}</p>
          <Link
            href="/panel"
            className="inline-block rounded-md bg-[#F2F2F2] px-4 py-2 text-xs font-medium text-[#080808]"
          >
            Kontrol Paneline Git
          </Link>
        </div>
      )}
      {(status === "error" || status === "idle") && (
        <div className="space-y-3">
          <AlertCircle className="mx-auto h-7 w-7 text-[#929292]" />
          <h1 className="text-base font-medium text-[#F2F2F2]">E-posta Doğrulama</h1>
          <p className="text-xs text-[#929292]">
            {message || "Geçerli bir doğrulama bağlantısı ile bu sayfayı açın."}
          </p>
          <Link
            href="/panel"
            className="inline-block rounded-md border border-white/[0.1] px-4 py-2 text-xs text-[#F2F2F2]"
          >
            Panele Dön
          </Link>
        </div>
      )}
    </div>
  );
}

export default function EpostaDogrulaPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#080808] px-4">
      <Suspense fallback={<p className="text-xs text-[#929292]">Yükleniyor...</p>}>
        <VerifyEmailContent />
      </Suspense>
    </div>
  );
}

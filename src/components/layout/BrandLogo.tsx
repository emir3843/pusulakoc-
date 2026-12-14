import React from "react";
import Link from "next/link";

/**
 * Kullanıcının kendi logosunu yerleştirebileceği temiz, sade ve orantılı logo alanı.
 * Sahte ikon veya uydurma marka sembolü içermez.
 */
export function BrandLogo({ href = "/" }: { href?: string }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-2.5 text-[#F2F2F2] focus:outline-none"
      aria-label="PusulaKoç Ana Sayfa"
    >
      <span
        aria-label="Logo Alanı"
        className="flex h-7 w-7 items-center justify-center rounded border border-white/[0.14] bg-[#101010] text-[10px] font-medium text-[#929292]"
      >
        LOGO
      </span>
      <span className="text-[15px] font-medium tracking-tight text-[#F2F2F2]">
        PusulaKoç
      </span>
    </Link>
  );
}

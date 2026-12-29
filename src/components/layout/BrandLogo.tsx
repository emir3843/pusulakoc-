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
      className="inline-flex items-center text-[#F2F2F2] focus:outline-none"
      aria-label="PusulaKoç Ana Sayfa"
    >
      <span className="text-[15px] font-medium tracking-tight text-[#F2F2F2]">
        PusulaKoç
      </span>
    </Link>
  );
}

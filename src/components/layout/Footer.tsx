"use client";

import React from "react";
import Link from "next/link";
import { BrandLogo } from "./BrandLogo";
import { useUi } from "@/components/providers/UiProvider";

export function Footer() {
  const { t } = useUi();
  return (
    <footer className="border-t border-white/[0.08] bg-[#080808] text-[#929292]">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <BrandLogo />
            <p className="mt-3 text-xs leading-relaxed text-[#929292]">
              {t.footer.description}
            </p>
            <div className="mt-4 flex items-center gap-3 text-xs">
              <a
                href="https://github.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#929292] hover:text-[#F2F2F2]"
              >
                GitHub
              </a>
              <a
                href="https://x.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#929292] hover:text-[#F2F2F2]"
              >
                X
              </a>
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#929292] hover:text-[#F2F2F2]"
              >
                Instagram
              </a>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-medium text-[#F2F2F2]">{t.footer.platformTitle}</h3>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <Link href="/hakkimizda" className="hover:text-[#F2F2F2]">
                  {t.footer.about}
                </Link>
              </li>
              <li>
                <Link href="/#ai-araclari" className="hover:text-[#F2F2F2]">
                  {t.footer.aiTools}
                </Link>
              </li>
              <li>
                <Link href="/topluluk" className="hover:text-[#F2F2F2]">
                  {t.footer.community}
                </Link>
              </li>
              <li>
                <Link href="/#premium" className="hover:text-[#F2F2F2]">
                  {t.footer.membership}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-medium text-[#F2F2F2]">{t.footer.supportTitle}</h3>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <Link href="/yardim" className="hover:text-[#F2F2F2]">
                  {t.footer.helpCenter}
                </Link>
              </li>
              <li>
                <Link href="/yardim#sss" className="hover:text-[#F2F2F2]">
                  {t.footer.faq}
                </Link>
              </li>
              <li>
                <Link href="/iletisim" className="hover:text-[#F2F2F2]">
                  {t.footer.contact}
                </Link>
              </li>
              <li>
                <Link href="/panel?tab=destek" className="hover:text-[#F2F2F2]">
                  {t.footer.liveSupport}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-medium text-[#F2F2F2]">{t.footer.legalTitle}</h3>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <Link href="/kullanim" className="hover:text-[#F2F2F2]">
                  {t.footer.terms}
                </Link>
              </li>
              <li>
                <Link href="/gizlilik" className="hover:text-[#F2F2F2]">
                  {t.footer.privacy}
                </Link>
              </li>
              <li>
                <Link href="/kvkk" className="hover:text-[#F2F2F2]">
                  {t.footer.kvkk}
                </Link>
              </li>
              <li>
                <Link href="/odeme-iade" className="hover:text-[#F2F2F2]">
                  {t.footer.refund}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-white/[0.08] pt-6 pb-4 text-[11px] text-[#929292] sm:flex-row sm:items-center sm:pr-14">
          <p>© {new Date().getFullYear()} {t.footer.copyright}</p>
          <p>{t.footer.status}</p>
        </div>
      </div>
    </footer>
  );
}

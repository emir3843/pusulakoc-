"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { MessageCircle, X } from "lucide-react";
import { useUi } from "@/components/providers/UiProvider";

interface SupportWidgetProps {
  isAuthenticated: boolean;
}

export function SupportWidget({ isAuthenticated }: SupportWidgetProps) {
  const { t } = useUi();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="fixed bottom-5 right-5 z-40">
      {open && (
        <div className="mb-2.5 w-72 rounded-lg border border-white/[0.1] bg-[#101010] p-4 sm:w-80">
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-2.5">
            <div>
              <h4 className="text-[13px] font-medium text-[#F2F2F2]">{t.footer.liveSupport}</h4>
              <p className="text-[11px] text-[#929292]">{t.footer.helpCenter}</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close"
              className="rounded p-1 text-[#929292] hover:text-[#F2F2F2]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="pt-3 text-xs text-[#929292]">
            {isAuthenticated ? (
              <div className="space-y-3">
                <p>{t.info.help.a3}</p>
                <Link
                  href="/panel?tab=destek"
                  onClick={() => setOpen(false)}
                  className="block w-full rounded-md bg-[#F2F2F2] py-2 text-center text-xs font-medium text-[#080808] hover:bg-white"
                >
                  {t.panel.tabs.destek}
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                <p>{t.checkout.loginHint}</p>
                <div className="flex gap-2">
                  <Link
                    href="/giris"
                    onClick={() => setOpen(false)}
                    className="flex-1 rounded-md bg-[#F2F2F2] py-2 text-center text-xs font-medium text-[#080808]"
                  >
                    {t.nav.login}
                  </Link>
                  <Link
                    href="/yardim"
                    onClick={() => setOpen(false)}
                    className="flex-1 rounded-md border border-white/[0.1] bg-[#080808] py-2 text-center text-xs text-[#F2F2F2]"
                  >
                    {t.nav.help}
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={t.footer.liveSupport}
        className="flex h-10 w-10 items-center justify-center rounded-full border border-white/[0.14] bg-[#101010] text-[#F2F2F2] transition-colors hover:border-white/30"
      >
        {open ? <X className="h-4 w-4" /> : <MessageCircle className="h-4 w-4" />}
      </button>
    </div>
  );
}

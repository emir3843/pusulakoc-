"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Menu, X, ChevronDown, LayoutDashboard, Shield, LogOut, User, Search } from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { useUi } from "@/components/providers/UiProvider";

export interface NavbarUser {
  id: string;
  username: string;
  email: string;
  roleCode: string;
  displayName: string;
  membershipName: string;
}

interface NavbarProps {
  user: NavbarUser | null;
}

export function Navbar({ user }: NavbarProps) {
  const {
    lang,
    cycleLang,
    t,
    largeText,
    setLargeText,
    highContrast,
    setHighContrast,
    reducedMotion,
    setReducedMotion,
    focusMode,
    setFocusMode,
    readingRuler,
    setReadingRuler,
    openCommandPalette,
    openTour,
  } = useUi();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [a11yOpen, setA11yOpen] = useState(false);

  const navLinks = [
    { href: "/", label: t.nav.home },
    { href: "/#ai-araclari", label: t.nav.ai },
    { href: "/topluluk", label: t.nav.community },
    { href: "/#premium", label: t.nav.membership },
    { href: "/hakkimizda", label: t.nav.about },
    { href: "/yardim", label: t.nav.help },
  ];

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileOpen(false);
        setProfileOpen(false);
        setA11yOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/";
  };

  const isAdmin = user && ["SUPER_ADMIN", "ADMIN", "MODERATOR", "SUPPORT"].includes(user.roleCode);

  return (
    <header className="sticky top-0 z-50 border-b border-white/[0.08] bg-[#080808]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        <BrandLogo />

        <nav aria-label="Ana Menü" className="hidden items-center gap-5 lg:flex">
          {navLinks.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-[13px] font-normal text-[#929292] transition-colors hover:text-[#F2F2F2]"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          {/* Komut Paleti (Ctrl+K) */}
          <button
            type="button"
            onClick={openCommandPalette}
            title={t.a11y.commandHint}
            className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.08] bg-[#101010] px-2.5 py-1.5 text-[11px] text-[#929292] hover:border-white/20 hover:text-[#F2F2F2]"
          >
            <Search className="h-3 w-3" />
            <span>⌘K</span>
          </button>

          {/* Tek Tuşla TR / EN / DE Dil Geçişi */}
          <button
            type="button"
            onClick={cycleLang}
            aria-label="Dil Değiştir (TR/EN/DE)"
            className="rounded-md border border-white/[0.08] bg-[#101010] px-2.5 py-1.5 text-[11px] font-medium uppercase text-[#F2F2F2] hover:border-white/20"
          >
            {lang.toUpperCase()}
          </button>

          {/* Sistem Rehberi (?) */}
          <button
            type="button"
            onClick={openTour}
            title="Nasıl Çalışır? (Sistem Turu)"
            className="rounded-md border border-white/[0.08] bg-[#101010] px-2.5 py-1.5 text-[11px] font-medium text-[#929292] hover:border-white/20 hover:text-[#F2F2F2]"
          >
            ?
          </button>

          {/* Erişilebilirlik & Odak Menüsü */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setA11yOpen((v) => !v)}
              aria-label={t.a11y.title}
              className="rounded-md border border-white/[0.08] bg-[#101010] px-2.5 py-1.5 text-[11px] font-medium text-[#929292] hover:border-white/20 hover:text-[#F2F2F2]"
            >
              Aa
            </button>

            {a11yOpen && (
              <div className="absolute right-0 mt-1.5 w-60 rounded-md border border-white/[0.1] bg-[#101010] p-3 text-xs">
                <p className="border-b border-white/[0.08] pb-2 font-medium text-[#F2F2F2]">
                  {t.a11y.title}
                </p>
                <div className="mt-2.5 space-y-2">
                  <label className="flex cursor-pointer items-center justify-between text-[#929292] hover:text-[#F2F2F2]">
                    <span>{t.a11y.largeText}</span>
                    <input
                      type="checkbox"
                      checked={largeText}
                      onChange={(e) => setLargeText(e.target.checked)}
                    />
                  </label>
                  <label className="flex cursor-pointer items-center justify-between text-[#929292] hover:text-[#F2F2F2]">
                    <span>{t.a11y.highContrast}</span>
                    <input
                      type="checkbox"
                      checked={highContrast}
                      onChange={(e) => setHighContrast(e.target.checked)}
                    />
                  </label>
                  <label className="flex cursor-pointer items-center justify-between text-[#929292] hover:text-[#F2F2F2]">
                    <span>{t.a11y.reducedMotion}</span>
                    <input
                      type="checkbox"
                      checked={reducedMotion}
                      onChange={(e) => setReducedMotion(e.target.checked)}
                    />
                  </label>
                  <label className="flex cursor-pointer items-center justify-between text-[#929292] hover:text-[#F2F2F2]">
                    <span>{t.a11y.focusMode}</span>
                    <input
                      type="checkbox"
                      checked={focusMode}
                      onChange={(e) => setFocusMode(e.target.checked)}
                    />
                  </label>
                  <label className="flex cursor-pointer items-center justify-between text-[#929292] hover:text-[#F2F2F2]">
                    <span>{t.a11y.readingRuler}</span>
                    <input
                      type="checkbox"
                      checked={readingRuler}
                      onChange={(e) => setReadingRuler(e.target.checked)}
                    />
                  </label>
                </div>
              </div>
            )}
          </div>

          {user ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((v) => !v)}
                aria-expanded={profileOpen}
                className="flex items-center gap-2 rounded-md border border-white/[0.1] bg-[#101010] px-3 py-1.5 text-[13px] text-[#F2F2F2] transition-colors hover:border-white/20"
              >
                <span>{user.displayName}</span>
                <span className="text-[11px] text-[#929292]">{user.membershipName}</span>
                <ChevronDown className="h-3.5 w-3.5 text-[#929292]" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-1.5 w-52 rounded-md border border-white/[0.1] bg-[#101010] p-1">
                  <div className="border-b border-white/[0.08] px-3 py-2">
                    <p className="truncate text-xs font-medium text-[#F2F2F2]">@{user.username}</p>
                    <p className="truncate text-[11px] text-[#929292]">{user.email}</p>
                  </div>
                  <Link
                    href="/panel"
                    onClick={() => setProfileOpen(false)}
                    className="mt-1 flex items-center gap-2 rounded px-3 py-1.5 text-[13px] text-[#F2F2F2] hover:bg-white/[0.05]"
                  >
                    <LayoutDashboard className="h-3.5 w-3.5 text-[#929292]" />
                    {t.nav.panel}
                  </Link>
                  <Link
                    href="/panel?tab=profil"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2 rounded px-3 py-1.5 text-[13px] text-[#929292] hover:bg-white/[0.05] hover:text-[#F2F2F2]"
                  >
                    <User className="h-3.5 w-3.5" />
                    {t.nav.profile}
                  </Link>
                  {isAdmin && (
                    <Link
                      href="/admin"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2 rounded px-3 py-1.5 text-[13px] text-[#F2F2F2] hover:bg-white/[0.05]"
                    >
                      <Shield className="h-3.5 w-3.5 text-[#929292]" />
                      {t.nav.admin}
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="mt-1 flex w-full items-center gap-2 border-t border-white/[0.08] px-3 py-1.5 text-left text-[13px] text-[#929292] hover:text-[#F2F2F2]"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    {t.nav.logout}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link
                href="/giris"
                className="px-2.5 py-1.5 text-[13px] text-[#929292] transition-colors hover:text-[#F2F2F2]"
              >
                {t.nav.login}
              </Link>
              <Link
                href="/kayit"
                className="rounded-md bg-[#F2F2F2] px-3.5 py-1.5 text-[13px] font-medium text-[#080808] transition-colors hover:bg-white"
              >
                {t.nav.register}
              </Link>
            </>
          )}
        </div>

        {/* Mobil Sağ Kontroller: Dil + Hamburger */}
        <div className="flex items-center gap-2 lg:hidden">
          <button
            type="button"
            onClick={cycleLang}
            aria-label="Dil Değiştir"
            className="rounded-md border border-white/[0.1] bg-[#101010] px-2.5 py-1.5 text-[11px] font-medium text-[#F2F2F2]"
          >
            {lang.toUpperCase()}
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Menüyü Aç veya Kapat"
            aria-expanded={mobileOpen}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/[0.1] bg-[#101010] text-[#F2F2F2]"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-white/[0.08] bg-[#080808] px-4 py-4 lg:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobil Menü">
            {navLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded px-2 py-2 text-[13px] text-[#929292] hover:bg-[#101010] hover:text-[#F2F2F2]"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="mt-3 flex flex-col gap-2 border-t border-white/[0.08] pt-3">
            {user ? (
              <>
                <Link
                  href="/panel"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-md bg-[#F2F2F2] px-3 py-2 text-center text-[13px] font-medium text-[#080808]"
                >
                  {t.nav.panel} ({user.displayName})
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-md border border-white/[0.1] px-3 py-2 text-[13px] text-[#929292]"
                >
                  {t.nav.logout}
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/giris"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-md border border-white/[0.1] bg-[#101010] px-3 py-2 text-center text-[13px] text-[#F2F2F2]"
                >
                  {t.nav.login}
                </Link>
                <Link
                  href="/kayit"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-md bg-[#F2F2F2] px-3 py-2 text-center text-[13px] font-medium text-[#080808]"
                >
                  {t.nav.register}
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

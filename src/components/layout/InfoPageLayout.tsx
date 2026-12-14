import React from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { LocalizedInfoHeader } from "@/components/layout/LocalizedInfoHeader";
import { getCurrentUser } from "@/lib/auth";

interface InfoPageLayoutProps {
  i18nKey?: "about" | "help";
  badge: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

export async function InfoPageLayout({
  i18nKey,
  badge,
  title,
  subtitle,
  children,
}: InfoPageLayoutProps) {
  const currentUser = await getCurrentUser();
  const navbarUser = currentUser
    ? {
        id: currentUser.id,
        username: currentUser.username,
        email: currentUser.email,
        roleCode: currentUser.role.code,
        displayName: currentUser.profile?.displayName ?? currentUser.username,
        membershipName: currentUser.subscriptions[0]?.membership.name ?? "Free",
      }
    : null;

  return (
    <div className="flex min-h-screen flex-col bg-[#080808] text-[#F2F2F2]">
      <Navbar user={navbarUser} />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12 sm:px-6">
        <LocalizedInfoHeader
          i18nKey={i18nKey}
          fallbackBadge={badge}
          fallbackTitle={title}
          fallbackSubtitle={subtitle}
        />
        <div className="mt-8 rounded-lg border border-white/[0.08] bg-[#101010] p-6 sm:p-8">
          <div className="space-y-4 text-[13px] leading-relaxed text-[#929292]">
            {children}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

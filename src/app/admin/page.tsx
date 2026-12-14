import React from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const currentUser = await getCurrentUser();
  if (!currentUser) redirect("/giris");

  const allowed = ["SUPER_ADMIN", "ADMIN", "MODERATOR", "SUPPORT"];
  if (!allowed.includes(currentUser.role.code)) {
    redirect("/panel");
  }

  const navbarUser = {
    id: currentUser.id,
    username: currentUser.username,
    email: currentUser.email,
    roleCode: currentUser.role.code,
    displayName: currentUser.profile?.displayName ?? currentUser.username,
    membershipName: currentUser.subscriptions[0]?.membership.name ?? "Free",
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#080808] text-[#F2F2F2]">
      <Navbar user={navbarUser} />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <AdminDashboardClient roleCode={currentUser.role.code} />
      </main>
      <Footer />
    </div>
  );
}

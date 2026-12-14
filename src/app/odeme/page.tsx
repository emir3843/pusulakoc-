import React from "react";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { CheckoutClient } from "@/components/payments/CheckoutClient";

export const dynamic = "force-dynamic";

export default async function OdemePage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string }>;
}) {
  const { plan } = await searchParams;
  const [currentUser, products] = await Promise.all([
    getCurrentUser(),
    db.product.findMany({ where: { isActive: true }, orderBy: { price: "asc" } }),
  ]);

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
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-12 sm:px-6">
        <CheckoutClient
          products={products}
          initialPlan={plan}
          isAuthenticated={Boolean(currentUser)}
        />
      </main>
      <Footer />
    </div>
  );
}

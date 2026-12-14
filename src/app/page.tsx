import React from "react";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { Navbar, type NavbarUser } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { SupportWidget } from "@/components/layout/SupportWidget";
import { HeroSection } from "@/components/home/HeroSection";
import { FeaturesSection } from "@/components/home/FeaturesSection";
import { CommunityPreview } from "@/components/home/CommunityPreview";
import { PremiumSection } from "@/components/home/PremiumSection";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const currentUser = await getCurrentUser();

  const navbarUser: NavbarUser | null = currentUser
    ? {
        id: currentUser.id,
        username: currentUser.username,
        email: currentUser.email,
        roleCode: currentUser.role.code,
        displayName: currentUser.profile?.displayName ?? currentUser.username,
        membershipName: currentUser.subscriptions[0]?.membership.name ?? "Free",
      }
    : null;

  const [rawPosts, rawUsers, rawMemberships] = await Promise.all([
    db.communityPost.findMany({
      where: { isHidden: false },
      orderBy: [{ isPinned: "desc" }, { createdAt: "desc" }],
      take: 4,
      select: {
        id: true,
        title: true,
        category: true,
        postType: true,
        isSolved: true,
        createdAt: true,
        author: {
          select: {
            username: true,
            profile: { select: { displayName: true } },
          },
        },
        _count: {
          select: { comments: true, likes: true },
        },
      },
    }),
    db.user.findMany({
      where: { isSuspended: false },
      orderBy: { posts: { _count: "desc" } },
      take: 5,
      select: {
        id: true,
        username: true,
        profile: { select: { displayName: true } },
        _count: { select: { posts: true } },
      },
    }),
    db.membership.findMany({
      orderBy: { monthlyPrice: "asc" },
    }),
  ]);

  const posts = rawPosts.map((p) => ({
    id: p.id,
    title: p.title,
    category: p.category,
    postType: p.postType,
    isSolved: p.isSolved,
    createdAt: new Intl.DateTimeFormat("tr-TR", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(p.createdAt),
    authorName: p.author.profile?.displayName ?? p.author.username,
    authorUsername: p.author.username,
    commentCount: p._count.comments,
    likeCount: p._count.likes,
  }));

  const activeUsers = rawUsers.map((u) => ({
    id: u.id,
    displayName: u.profile?.displayName ?? u.username,
    username: u.username,
    postCount: u._count.posts,
  }));

  const plans = rawMemberships.map((m) => {
    let features: string[] = [];
    try {
      features = JSON.parse(m.featuresJson);
    } catch {
      features = [];
    }
    return {
      code: m.code,
      name: m.name,
      tagline: m.tagline,
      monthlyPrice: m.monthlyPrice,
      aiDailyLimit: m.aiDailyLimit,
      features,
      isHighlighted: m.isHighlighted,
    };
  });

  return (
    <div className="flex min-h-screen flex-col bg-[#080808] text-[#F2F2F2]">
      <Navbar user={navbarUser} />
      <main className="flex-1">
        <HeroSection />
        <FeaturesSection />
        <CommunityPreview posts={posts} activeUsers={activeUsers} />
        <PremiumSection plans={plans} />
      </main>
      <Footer />
      <SupportWidget isAuthenticated={Boolean(navbarUser)} />
    </div>
  );
}

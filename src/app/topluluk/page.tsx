import React from "react";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { CommunityClient } from "@/components/community/CommunityClient";

export const dynamic = "force-dynamic";

export default async function ToplulukPage() {
  const currentUser = await getCurrentUser();

  const [rawPosts, rawUsers, badges] = await Promise.all([
    db.communityPost.findMany({
      where: { isHidden: false },
      orderBy: [{ isPinned: "desc" }, { createdAt: "desc" }],
      take: 40,
      include: {
        author: {
          select: {
            id: true,
            username: true,
            profile: { select: { displayName: true } },
          },
        },
        comments: {
          where: { isHidden: false },
          orderBy: { createdAt: "asc" },
          include: {
            author: {
              select: {
                id: true,
                username: true,
                profile: { select: { displayName: true } },
              },
            },
          },
        },
        _count: { select: { likes: true, bookmarks: true } },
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
    db.badge.findMany(),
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
      <CommunityClient
        currentUserId={currentUser?.id ?? null}
        initialPosts={rawPosts.map((p) => ({
          id: p.id,
          authorId: p.authorId,
          title: p.title,
          content: p.content,
          category: p.category,
          postType: p.postType,
          imageUrl: p.imageUrl,
          isSolved: p.isSolved,
          bestAnswerId: p.bestAnswerId,
          createdAt: new Intl.DateTimeFormat("tr-TR", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          }).format(p.createdAt),
          authorName: p.author.profile?.displayName ?? p.author.username,
          authorUsername: p.author.username,
          likeCount: p._count.likes,
          bookmarkCount: p._count.bookmarks,
          comments: p.comments.map((c) => ({
            id: c.id,
            authorId: c.authorId,
            content: c.content,
            createdAt: new Intl.DateTimeFormat("tr-TR", {
              day: "2-digit",
              month: "short",
            }).format(c.createdAt),
            authorName: c.author.profile?.displayName ?? c.author.username,
            authorUsername: c.author.username,
          })),
        }))}
        activeUsers={rawUsers.map((u) => ({
          id: u.id,
          displayName: u.profile?.displayName ?? u.username,
          username: u.username,
          postCount: u._count.posts,
        }))}
        badges={badges.map((b) => ({
          code: b.code,
          name: b.name,
          description: b.description,
        }))}
      />
      <Footer />
    </div>
  );
}

import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Calendar, Award, MessageSquare, FileText, Lock } from "lucide-react";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";

export const dynamic = "force-dynamic";

export default async function PublicProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const currentUser = await getCurrentUser();

  const target = await db.user.findUnique({
    where: { username: username.toLowerCase() },
    select: {
      id: true,
      username: true,
      createdAt: true,
      profile: true,
      subscriptions: {
        where: { status: "ACTIVE" },
        orderBy: { createdAt: "desc" },
        take: 1,
        include: { membership: true },
      },
      userBadges: { include: { badge: true } },
      posts: {
        where: { isHidden: false },
        orderBy: { createdAt: "desc" },
        take: 10,
        select: { id: true, title: true, category: true, createdAt: true },
      },
      comments: {
        where: { isHidden: false },
        orderBy: { createdAt: "desc" },
        take: 10,
        select: {
          id: true,
          content: true,
          createdAt: true,
          post: { select: { id: true, title: true } },
        },
      },
    },
  });

  if (!target) notFound();

  const isOwner = currentUser?.id === target.id;
  const isPublic = target.profile?.isProfilePublic ?? true;
  const membershipName = target.subscriptions[0]?.membership.name ?? "Free";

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
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6">
        {!isPublic && !isOwner ? (
          <div className="rounded-lg border border-white/[0.08] bg-[#101010] p-10 text-center">
            <Lock className="mx-auto h-7 w-7 text-[#929292]" />
            <h1 className="mt-4 text-lg font-medium">Bu Profil Gizlidir</h1>
            <p className="mt-2 text-xs text-[#929292]">
              @{target.username} profilini yalnızca kendisine görünür olarak ayarlamış.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="rounded-lg border border-white/[0.08] bg-[#101010] p-6">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4">
                  {target.profile?.avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={target.profile.avatarUrl}
                      alt={target.profile.displayName}
                      className="h-14 w-14 rounded-lg border border-white/[0.1] object-cover"
                    />
                  ) : (
                    <div className="flex h-14 w-14 items-center justify-center rounded-lg border border-white/[0.1] bg-[#080808] text-lg font-medium text-[#F2F2F2]">
                      {(target.profile?.displayName ?? target.username).slice(0, 1).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h1 className="text-xl font-medium text-[#F2F2F2]">
                        {target.profile?.displayName ?? target.username}
                      </h1>
                      <span className="rounded border border-white/[0.1] bg-[#080808] px-2 py-0.5 text-[11px] text-[#929292]">
                        {membershipName}
                      </span>
                    </div>
                    <p className="text-xs text-[#929292]">@{target.username}</p>
                    <p className="mt-1 inline-flex items-center gap-1.5 text-[11px] text-[#929292]">
                      <Calendar className="h-3 w-3" />
                      Katılım:{" "}
                      {new Intl.DateTimeFormat("tr-TR", {
                        month: "long",
                        year: "numeric",
                      }).format(target.createdAt)}
                    </p>
                  </div>
                </div>
                {isOwner && (
                  <Link
                    href="/panel?tab=profil"
                    className="rounded-md border border-white/[0.12] bg-[#080808] px-3.5 py-2 text-xs font-medium text-[#F2F2F2] hover:border-white/25"
                  >
                    Profili Düzenle
                  </Link>
                )}
              </div>

              {target.profile?.bio && (
                <p className="mt-4 border-t border-white/[0.08] pt-4 text-[13px] text-[#929292]">
                  {target.profile.bio}
                </p>
              )}
            </div>

            {(target.profile?.showBadges ?? true) && (
              <div className="rounded-lg border border-white/[0.08] bg-[#101010] p-5">
                <div className="flex items-center gap-2 text-xs font-medium text-[#F2F2F2]">
                  <Award className="h-4 w-4 text-[#929292]" />
                  Kazanılan Rozetler ({target.userBadges.length})
                </div>
                {target.userBadges.length === 0 ? (
                  <p className="mt-2.5 text-xs text-[#929292]">Henüz kazanılmış rozet yok.</p>
                ) : (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {target.userBadges.map((ub) => (
                      <span
                        key={ub.badgeId}
                        className="rounded border border-white/[0.1] bg-[#080808] px-2.5 py-1 text-xs text-[#F2F2F2]"
                      >
                        {ub.badge.name}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="rounded-lg border border-white/[0.08] bg-[#101010] p-5">
                <div className="flex items-center gap-2 text-xs font-medium text-[#F2F2F2]">
                  <FileText className="h-4 w-4 text-[#929292]" />
                  Topluluk Gönderileri ({target.posts.length})
                </div>
                {target.posts.length === 0 ? (
                  <p className="mt-3 text-xs text-[#929292]">Henüz gönderi paylaşılmamış.</p>
                ) : (
                  <ul className="mt-3 space-y-2">
                    {target.posts.map((p) => (
                      <li key={p.id} className="rounded bg-[#080808] p-2.5 text-xs">
                        <Link href={`/topluluk?post=${p.id}`} className="text-[#F2F2F2] hover:underline">
                          {p.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="rounded-lg border border-white/[0.08] bg-[#101010] p-5">
                <div className="flex items-center gap-2 text-xs font-medium text-[#F2F2F2]">
                  <MessageSquare className="h-4 w-4 text-[#929292]" />
                  Son Yorumlar ({target.comments.length})
                </div>
                {target.comments.length === 0 ? (
                  <p className="mt-3 text-xs text-[#929292]">Henüz yorum yapılmamış.</p>
                ) : (
                  <ul className="mt-3 space-y-2">
                    {target.comments.map((c) => (
                      <li key={c.id} className="rounded bg-[#080808] p-2.5 text-xs text-[#929292]">
                        <p className="line-clamp-2 text-[#F2F2F2]">{c.content}</p>
                        <Link
                          href={`/topluluk?post=${c.post.id}`}
                          className="mt-1 block text-[11px] text-[#929292] hover:text-[#F2F2F2]"
                        >
                          {c.post.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}

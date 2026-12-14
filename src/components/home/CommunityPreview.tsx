"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useUi } from "@/components/providers/UiProvider";

export interface CommunityPreviewPost {
  id: string;
  title: string;
  category: string;
  postType: string;
  isSolved: boolean;
  createdAt: string;
  authorName: string;
  authorUsername: string;
  commentCount: number;
  likeCount: number;
}

export interface CommunityPreviewUser {
  id: string;
  displayName: string;
  username: string;
  postCount: number;
}

interface CommunityPreviewProps {
  posts: CommunityPreviewPost[];
  activeUsers: CommunityPreviewUser[];
}

const CATEGORY_LABELS: Record<string, string> = {
  YKS_STRATEJI: "YKS Strateji",
  SORU_COZUM: "Soru Çözüm",
  KAYNAK_ONERI: "Kaynak Öneri",
  MOTIVASYON: "Motivasyon",
  YAPAY_ZEKA: "Yapay Zekâ",
};

export function CommunityPreview({ posts, activeUsers }: CommunityPreviewProps) {
  const { t } = useUi();
  return (
    <section id="topluluk" className="border-b border-white/[0.08] bg-[#080808] py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#929292]">{t.community.kicker}</p>
            <h2 className="mt-1.5 text-2xl font-medium tracking-tight text-[#F2F2F2]">
              {t.community.title}
            </h2>
            <p className="mt-1.5 text-[13px] text-[#929292]">
              {t.community.subtitle}
            </p>
          </div>
          <Link
            href="/topluluk"
            className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.1] bg-[#101010] px-3.5 py-2 text-xs font-medium text-[#F2F2F2] hover:border-white/25"
          >
            {t.community.allBtn}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8">
            {posts.length === 0 ? (
              <div className="rounded-lg border border-white/[0.08] bg-[#101010] p-6 text-center text-xs text-[#929292]">
                {t.community.empty}
              </div>
            ) : (
              <div className="divide-y divide-white/[0.08] rounded-lg border border-white/[0.08] bg-[#101010]">
                {posts.map((post) => (
                  <div key={post.id} className="p-4 sm:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#929292]">
                      <div className="flex items-center gap-2">
                        <span>
                          {t.community.categories[post.category as keyof typeof t.community.categories] ??
                            CATEGORY_LABELS[post.category] ??
                            post.category}
                        </span>
                        {post.postType === "QUESTION" && (
                          <span>· {post.isSolved ? t.community.solved : t.community.pending}</span>
                        )}
                      </div>
                      <span>{post.createdAt}</span>
                    </div>

                    <Link
                      href={`/topluluk?post=${post.id}`}
                      className="mt-1.5 block text-sm font-medium text-[#F2F2F2] hover:underline"
                    >
                      {post.title}
                    </Link>

                    <div className="mt-2.5 flex items-center justify-between text-xs text-[#929292]">
                      <span>
                        {post.authorName} (@{post.authorUsername})
                      </span>
                      <span>
                        {post.likeCount} {t.community.likes} · {post.commentCount} {t.community.comments}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-4">
            <div className="rounded-lg border border-white/[0.08] bg-[#101010] p-5">
              <h3 className="border-b border-white/[0.08] pb-3 text-xs font-medium text-[#F2F2F2]">
                {t.community.activeUsers}
              </h3>

              {activeUsers.length === 0 ? (
                <p className="mt-3 text-xs text-[#929292]">{t.community.noUsers}</p>
              ) : (
                <ul className="mt-3 divide-y divide-white/[0.06]">
                  {activeUsers.map((u) => (
                    <li key={u.id} className="flex items-center justify-between py-2.5 text-xs">
                      <div>
                        <p className="font-medium text-[#F2F2F2]">{u.displayName}</p>
                        <p className="text-[11px] text-[#929292]">@{u.username}</p>
                      </div>
                      <span className="text-[11px] text-[#929292]">
                        {u.postCount} {t.community.postsCount}
                      </span>
                    </li>
                  ))}
                </ul>
              )}

              <div className="mt-4 border-t border-white/[0.08] pt-4">
                <Link
                  href="/kayit"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#F2F2F2] hover:underline"
                >
                  {t.community.joinBtn} <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Search,
  Plus,
  Heart,
  Bookmark,
  MessageSquare,
  CheckCircle2,
  Flag,
  UserPlus,
  Award,
  Send,
  Trash2,
} from "lucide-react";
import { SpotlightCard } from "@/components/reactbits/SpotlightCard";
import { useUi } from "@/components/providers/UiProvider";
import { EXTRA_DICT, localizeBadge } from "@/lib/i18n-extra";

export interface CommunityPostData {
  id: string;
  authorId: string;
  title: string;
  content: string;
  category: string;
  postType: string;
  imageUrl: string | null;
  isSolved: boolean;
  bestAnswerId: string | null;
  createdAt: string;
  authorName: string;
  authorUsername: string;
  likeCount: number;
  bookmarkCount: number;
  comments: Array<{
    id: string;
    authorId: string;
    content: string;
    createdAt: string;
    authorName: string;
    authorUsername: string;
  }>;
}

interface CommunityClientProps {
  currentUserId: string | null;
  initialPosts: CommunityPostData[];
  activeUsers: Array<{ id: string; displayName: string; username: string; postCount: number }>;
  badges: Array<{ code: string; name: string; description: string }>;
}

const CATEGORIES = [
  { id: "", label: "Tümü" },
  { id: "YKS_STRATEJI", label: "YKS Strateji" },
  { id: "SORU_COZUM", label: "Soru Çözüm" },
  { id: "KAYNAK_ONERI", label: "Kaynak Öneri" },
  { id: "MOTIVASYON", label: "Motivasyon" },
  { id: "YAPAY_ZEKA", label: "Yapay Zekâ" },
];

export function CommunityClient({
  currentUserId,
  initialPosts,
  activeUsers,
  badges,
}: CommunityClientProps) {
  const { lang, t } = useUi();
  const tx = EXTRA_DICT[lang].communityExtra;
  const [posts, setPosts] = useState<CommunityPostData[]>(initialPosts);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [filter, setFilter] = useState<"recent" | "popular" | "unanswered">("recent");

  const [showNew, setShowNew] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [newCat, setNewCat] = useState("YKS_STRATEJI");
  const [postType, setPostType] = useState<"DISCUSSION" | "QUESTION">("DISCUSSION");
  const [imageUrl, setImageUrl] = useState("");
  const [msg, setMsg] = useState("");

  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});

  const filteredPosts = posts.filter((p) => {
    if (category && p.category !== category) return false;
    if (filter === "unanswered" && (p.postType !== "QUESTION" || p.isSolved)) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      if (!p.title.toLowerCase().includes(q) && !p.content.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  const sortedPosts =
    filter === "popular"
      ? [...filteredPosts].sort((a, b) => b.likeCount - a.likeCount)
      : filteredPosts;

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");
    const res = await fetch("/api/community/posts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, content, category: newCat, postType, imageUrl }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMsg(data.error ?? "Gönderi oluşturulamadı.");
      return;
    }
    window.location.reload();
  };

  const toggleLike = async (postId: string) => {
    if (!currentUserId) {
      setMsg("Beğenmek için giriş yapmalısınız.");
      return;
    }
    const res = await fetch(`/api/community/posts/${postId}/like`, { method: "POST" });
    const data = await res.json();
    if (res.ok) {
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId ? { ...p, likeCount: p.likeCount + (data.liked ? 1 : -1) } : p
        )
      );
    }
  };

  const toggleBookmark = async (postId: string) => {
    if (!currentUserId) {
      setMsg("Kaydetmek için giriş yapmalısınız.");
      return;
    }
    const res = await fetch(`/api/community/posts/${postId}/bookmark`, { method: "POST" });
    const data = await res.json();
    if (res.ok) {
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? { ...p, bookmarkCount: p.bookmarkCount + (data.saved ? 1 : -1) }
            : p
        )
      );
    }
  };

  const submitComment = async (postId: string) => {
    const text = (commentInputs[postId] ?? "").trim();
    if (!text) return;
    if (!currentUserId) {
      setMsg("Yorum yapmak için giriş yapmalısınız.");
      return;
    }
    const res = await fetch(`/api/community/posts/${postId}/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: text }),
    });
    const data = await res.json();
    if (res.ok && data.comment) {
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? {
                ...p,
                comments: [
                  ...p.comments,
                  {
                    id: data.comment.id,
                    authorId: data.comment.authorId,
                    content: data.comment.content,
                    createdAt: "Az önce",
                    authorName:
                      data.comment.author?.profile?.displayName ??
                      data.comment.author?.username ??
                      "Üye",
                    authorUsername: data.comment.author?.username ?? "uye",
                  },
                ],
              }
            : p
        )
      );
      setCommentInputs((prev) => ({ ...prev, [postId]: "" }));
    }
  };

  const markSolved = async (postId: string, commentId: string) => {
    const res = await fetch(`/api/community/posts/${postId}/solve`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ commentId }),
    });
    if (res.ok) {
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId ? { ...p, isSolved: true, bestAnswerId: commentId } : p
        )
      );
    }
  };

  const followUser = async (targetUserId: string) => {
    if (!currentUserId) {
      setMsg("Takip etmek için giriş yapmalısınız.");
      return;
    }
    const res = await fetch("/api/community/follow", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ targetUserId }),
    });
    const data = await res.json();
    if (res.ok) {
      setMsg(data.following ? "Kullanıcı takip edildi." : "Takipten çıkıldı.");
    }
  };

  const reportPost = async (postId: string) => {
    if (!currentUserId) {
      setMsg("Şikâyet bildirmek için giriş yapmalısınız.");
      return;
    }
    const res = await fetch("/api/community/report", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        targetType: "POST",
        targetId: postId,
        reason: "Topluluk kurallarına aykırı içerik inceleme talebi",
      }),
    });
    if (res.ok) setMsg("Şikâyetiniz moderasyon ekibine iletildi.");
  };

  const deletePost = async (postId: string) => {
    const res = await fetch(`/api/community/posts/${postId}`, { method: "DELETE" });
    if (res.ok) {
      setPosts((prev) => prev.filter((p) => p.id !== postId));
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
      {/* Üst Başlık */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#929292]">{t.community.page.badge}</p>
          <h1 className="mt-1 text-2xl font-medium tracking-tight text-[#F2F2F2]">
            {t.community.page.title}
          </h1>
          <p className="mt-1 text-[13px] text-[#929292]">
            {t.community.page.subtitle}
          </p>
        </div>

        {currentUserId ? (
          <button
            type="button"
            onClick={() => setShowNew((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#F2F2F2] px-4 py-2 text-xs font-medium text-[#080808] hover:bg-white"
          >
            <Plus className="h-3.5 w-3.5" />
            {t.community.page.newPostBtn}
          </button>
        ) : (
          <Link
            href="/giris"
            className="rounded-md bg-[#F2F2F2] px-4 py-2 text-xs font-medium text-[#080808] hover:bg-white"
          >
            {t.nav.login}
          </Link>
        )}
      </div>

      {msg && (
        <div className="mt-4 rounded-xl border border-[#F2F2F2]/30 bg-[#101010] px-4 py-3 text-xs text-[#D4D4D4]">
          {msg}
        </div>
      )}

      {/* Yeni Gönderi Formu */}
      {showNew && (
        <SpotlightCard className="mt-6 p-6">
          <h2 className="text-base font-semibold text-[#F2F2F2]">{t.community.page.newPostBtn}</h2>
          <form onSubmit={handleCreatePost} className="mt-4 space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <select
                value={postType}
                onChange={(e) => setPostType(e.target.value as "DISCUSSION" | "QUESTION")}
                className="rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#080808] px-3 py-2 text-sm text-[#F2F2F2]"
              >
                <option value="DISCUSSION">{t.community.page.discussion}</option>
                <option value="QUESTION">{t.community.page.question}</option>
              </select>
              <select
                value={newCat}
                onChange={(e) => setNewCat(e.target.value)}
                className="rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#080808] px-3 py-2 text-sm text-[#F2F2F2]"
              >
                {CATEGORIES.filter((c) => c.id !== "").map((c) => {
                  const catKey = c.id as keyof typeof t.community.categories;
                  return (
                    <option key={c.id} value={c.id}>
                      {t.community.categories[catKey] ?? c.label}
                    </option>
                  );
                })}
              </select>
              <input
                type="url"
                placeholder="URL (Optional)"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                className="rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#080808] px-3 py-2 text-sm text-[#F2F2F2]"
              />
            </div>
            <input
              type="text"
              required
              placeholder={t.community.page.titlePlaceholder}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#080808] px-3.5 py-2.5 text-sm text-[#F2F2F2]"
            />
            <textarea
              rows={4}
              required
              placeholder={t.community.page.contentPlaceholder}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="w-full rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#080808] p-3.5 text-sm text-[#F2F2F2]"
            />
            <div className="flex gap-2">
              <button
                type="submit"
                className="rounded-xl bg-[#F2F2F2] text-[#080808] px-5 py-2.5 text-sm font-semibold "
              >
                {t.community.page.publishBtn}
              </button>
              <button
                type="button"
                onClick={() => setShowNew(false)}
                className="rounded-xl border border-[rgba(255,255,255,0.14)] px-4 py-2.5 text-sm text-[#929292]"
              >
                {t.community.page.cancelBtn}
              </button>
            </div>
          </form>
        </SpotlightCard>
      )}

      {/* Filtre & Arama Barı */}
      <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => {
            const catKey = (c.id || "ALL") as keyof typeof t.community.categories;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategory(c.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  category === c.id
                    ? "bg-[#F2F2F2] text-[#080808]"
                    : "border border-[rgba(255,255,255,0.1)] bg-[#101010] text-[#929292]"
                }`}
              >
                {t.community.categories[catKey] ?? c.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#929292]" />
            <input
              type="search"
              placeholder={t.community.page.searchPlaceholder}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#101010] py-2 pl-9 pr-3 text-xs text-[#F2F2F2]"
            />
          </div>
          {(
            [
              { id: "recent", label: t.community.page.recent },
              { id: "popular", label: t.community.page.popular },
              { id: "unanswered", label: t.community.page.unanswered },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`rounded-lg px-3 py-2 text-xs font-medium ${
                filter === f.id
                  ? "bg-[#141414] text-[#F2F2F2] border border-[#F2F2F2]/40"
                  : "bg-[#101010] text-[#929292]"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Ana Grid */}
      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          {sortedPosts.length === 0 ? (
            <SpotlightCard className="p-8 text-center text-sm text-[#929292]">
              Bu kriterlere uygun gönderi bulunamadı.
            </SpotlightCard>
          ) : (
            sortedPosts.map((post) => (
              <SpotlightCard key={post.id} className="p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/profil/${post.authorUsername}`}
                      className="font-semibold text-[#F2F2F2] hover:text-[#F2F2F2]"
                    >
                      {post.authorName}
                    </Link>
                    <span className="text-[#64748B]">@{post.authorUsername}</span>
                    {currentUserId && currentUserId !== post.authorId && (
                      <button
                        type="button"
                        onClick={() => followUser(post.authorId)}
                        className="inline-flex items-center gap-1 rounded border border-[rgba(255,255,255,0.12)] px-2 py-0.5 text-[11px] text-[#F2F2F2] hover:bg-[#101010]"
                      >
                        <UserPlus className="h-3 w-3" /> {tx.follow}
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {post.postType === "QUESTION" && (
                      <span
                        className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-semibold ${
                          post.isSolved
                            ? "bg-emerald-500/15 text-emerald-400"
                            : "bg-amber-500/15 text-amber-300"
                        }`}
                      >
                        {post.isSolved && <CheckCircle2 className="h-3 w-3" />}
                        {post.isSolved ? t.community.solved : t.community.pending}
                      </span>
                    )}
                    <span className="text-[#64748B]">{post.createdAt}</span>
                  </div>
                </div>

                <h2 className="mt-3 text-lg font-bold text-[#F2F2F2]">{post.title}</h2>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#929292]">
                  {post.content}
                </p>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[rgba(255,255,255,0.07)] pt-3 text-xs text-[#929292]">
                  <div className="flex items-center gap-4">
                    <button
                      type="button"
                      onClick={() => toggleLike(post.id)}
                      className="inline-flex items-center gap-1.5 hover:text-[#F2F2F2]"
                    >
                      <Heart className="h-4 w-4 text-[#F2F2F2]" /> {post.likeCount}
                    </button>
                    <span className="inline-flex items-center gap-1.5">
                      <MessageSquare className="h-4 w-4 text-[#F2F2F2]" /> {post.comments.length}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleBookmark(post.id)}
                      className="inline-flex items-center gap-1.5 hover:text-[#F2F2F2]"
                    >
                      <Bookmark className="h-4 w-4 text-[#F2F2F2]" /> {post.bookmarkCount}
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    {currentUserId === post.authorId && (
                      <button
                        type="button"
                        onClick={() => deletePost(post.id)}
                        className="inline-flex items-center gap-1 text-rose-400 hover:underline"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> {t.community.page.deleteBtn}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => reportPost(post.id)}
                      className="inline-flex items-center gap-1 hover:text-amber-300"
                    >
                      <Flag className="h-3.5 w-3.5" /> {t.community.page.reportBtn}
                    </button>
                  </div>
                </div>

                {/* Yorumlar / Cevaplar */}
                <div className="mt-4 space-y-2.5 border-t border-[rgba(255,255,255,0.06)] pt-4">
                  {post.comments.map((c) => {
                    const isBest = post.bestAnswerId === c.id;
                    return (
                      <div
                        key={c.id}
                        className={`rounded-xl p-3 text-xs ${
                          isBest
                            ? "border border-emerald-500/40 bg-emerald-500/10"
                            : "bg-[#101010]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#F2F2F2]">
                            {c.authorName}{" "}
                            <span className="font-normal text-[#64748B]">@{c.authorUsername}</span>
                          </span>
                          <div className="flex items-center gap-2">
                            {isBest && (
                              <span className="inline-flex items-center gap-1 font-semibold text-emerald-400">
                                <CheckCircle2 className="h-3.5 w-3.5" /> {tx.bestAnswer}
                              </span>
                            )}
                            {currentUserId === post.authorId &&
                              post.postType === "QUESTION" &&
                              !isBest && (
                                <button
                                  type="button"
                                  onClick={() => markSolved(post.id, c.id)}
                                  className="rounded border border-emerald-500/40 px-2 py-0.5 text-[11px] font-medium text-emerald-300 hover:bg-emerald-500/20"
                                >
                                  {tx.selectBest}
                                </button>
                              )}
                          </div>
                        </div>
                        <p className="mt-1.5 text-[#929292]">{c.content}</p>
                      </div>
                    );
                  })}

                  {currentUserId && (
                    <div className="flex gap-2 pt-1">
                      <input
                        type="text"
                        placeholder={t.community.page.commentPlaceholder}
                        value={commentInputs[post.id] ?? ""}
                        onChange={(e) =>
                          setCommentInputs((prev) => ({ ...prev, [post.id]: e.target.value }))
                        }
                        className="flex-1 rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#080808] px-3 py-2 text-xs text-[#F2F2F2]"
                      />
                      <button
                        type="button"
                        onClick={() => submitComment(post.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#F2F2F2] text-[#080808] px-3 py-2 text-xs font-semibold "
                      >
                        <Send className="h-3.5 w-3.5" /> {t.community.page.sendBtn}
                      </button>
                    </div>
                  )}
                </div>
              </SpotlightCard>
            ))
          )}
        </div>

        {/* Sağ Sütun: Aktif Üyeler ve Rozetler */}
        <div className="space-y-4 lg:col-span-4">
          <SpotlightCard className="p-5">
            <h3 className="text-sm font-semibold text-[#F2F2F2]">{t.community.activeUsers}</h3>
            <ul className="mt-3 space-y-2">
              {activeUsers.map((u) => (
                <li
                  key={u.id}
                  className="flex items-center justify-between rounded-lg bg-[#101010] px-3 py-2 text-xs"
                >
                  <Link href={`/profil/${u.username}`} className="text-[#F2F2F2] hover:text-[#F2F2F2]">
                    {u.displayName}
                  </Link>
                  <span className="text-[#D4D4D4]">{u.postCount} {t.community.postsCount}</span>
                </li>
              ))}
            </ul>
          </SpotlightCard>

          <SpotlightCard className="p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#F2F2F2]">
              <Award className="h-4 w-4 text-[#F2F2F2]" />
              <span>{t.community.page.badgesTitle}</span>
            </div>
            <ul className="mt-3 space-y-2">
              {badges.map((b) => {
                const loc = localizeBadge(lang, b.code, b.name, b.description);
                return (
                <li key={b.code} className="rounded-lg bg-[#101010] p-2.5 text-xs">
                  <p className="font-semibold text-[#D4D4D4]">{loc.name}</p>
                  <p className="mt-0.5 text-[#929292]">{loc.description}</p>
                </li>
                );
              })}
            </ul>
          </SpotlightCard>
        </div>
      </div>
    </div>
  );
}

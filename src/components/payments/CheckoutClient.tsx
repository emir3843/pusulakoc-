"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CreditCard, Landmark, Coins, ShieldCheck, CheckCircle2, AlertCircle } from "lucide-react";
import { SpotlightCard } from "@/components/reactbits/SpotlightCard";
import { useUi } from "@/components/providers/UiProvider";
import { localizeProduct } from "@/lib/i18n";

interface ProductItem {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  price: number;
  currency: string;
  membershipCode: string | null;
}

interface CreatedOrderInfo {
  orderNo: string;
  status: string;
  totalAmount: number;
  payments: Array<{
    id: string;
    invoiceNo: string | null;
    status: string;
    environment: string;
    bankTransfer?: { referenceCode: string; iban: string; recipientName: string } | null;
    cryptoTxn?: { network: string; coin: string; amountCrypto: string; walletAddress: string; status: string } | null;
  }>;
}

export function CheckoutClient({
  products,
  initialPlan,
  isAuthenticated,
}: {
  products: ProductItem[];
  initialPlan?: string;
  isAuthenticated: boolean;
}) {
  const { lang, t } = useUi();
  const defaultProd =
    products.find((p) => p.membershipCode === initialPlan) ?? products[0] ?? null;

  const [selectedId, setSelectedId] = useState(defaultProd?.id ?? "");
  const [method, setMethod] = useState<"CARD" | "BANK_TRANSFER" | "CRYPTO">("CARD");
  const [senderNote, setSenderNote] = useState("");
  const [receiptUrl, setReceiptUrl] = useState("");
  const [cryptoNetwork, setCryptoNetwork] = useState<"TRC20" | "ERC20" | "SOL">("TRC20");
  const [cryptoCoin, setCryptoCoin] = useState<"USDT" | "USDC">("USDT");
  const [txHash, setTxHash] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [createdOrder, setCreatedOrder] = useState<CreatedOrderInfo | null>(null);

  const selectedProduct = products.find((p) => p.id === selectedId) ?? null;

  const handleReceiptUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || file.size > 150 * 1024) {
      setError("Dekont görseli en fazla 150 KB olabilir.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setReceiptUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      window.location.href = "/giris";
      return;
    }
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/payments/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: selectedId,
          methodCode: method,
          receiptUrl: method === "BANK_TRANSFER" ? receiptUrl : undefined,
          senderNote: method === "BANK_TRANSFER" ? senderNote : undefined,
          cryptoNetwork: method === "CRYPTO" ? cryptoNetwork : undefined,
          cryptoCoin: method === "CRYPTO" ? cryptoCoin : undefined,
          txHash: method === "CRYPTO" ? txHash : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Sipariş oluşturulamadı.");
        return;
      }
      setCreatedOrder(data.order);
    } finally {
      setLoading(false);
    }
  };

  if (createdOrder) {
    const pay = createdOrder.payments[0];
    return (
      <>
        <div className="mb-8">
          <p className="text-xs text-[#929292]">{t.checkout.kicker}</p>
          <h1 className="mt-1 text-2xl font-medium tracking-tight text-[#F2F2F2]">{t.checkout.title}</h1>
          <p className="mt-1 text-[13px] text-[#929292]">{t.checkout.subtitle}</p>
        </div>
        <SpotlightCard className="mx-auto max-w-2xl p-8">
          <div className="flex items-center gap-3 text-emerald-400">
            <CheckCircle2 className="h-7 w-7" />
            <div>
              <h2 className="text-xl font-bold text-[#F2F2F2]">{t.checkout.orderCreatedTitle}</h2>
              <p className="text-xs text-[#929292]">
                {t.checkout.orderNoLabel} <strong className="text-[#F2F2F2]">{createdOrder.orderNo}</strong> ·{" "}
                {t.checkout.invoiceLabel} {pay?.invoiceNo} · {t.checkout.envLabel}{" "}
                <span className="uppercase">{pay?.environment}</span>
              </p>
            </div>
          </div>

          {pay?.bankTransfer && (
            <div className="mt-6 space-y-2 rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#080808] p-4 text-xs text-[#929292]">
              <p className="font-semibold text-[#F2F2F2]">{t.checkout.ibanInfoTitle}</p>
              <p>{t.checkout.recipientLabel} {pay.bankTransfer.recipientName}</p>
              <p>IBAN: {pay.bankTransfer.iban}</p>
              <p>
                {t.checkout.refCodeLabel}{" "}
                <strong className="text-[#F2F2F2]">{pay.bankTransfer.referenceCode}</strong>
              </p>
              <p>{t.checkout.totalAmount}: ₺{createdOrder.totalAmount}</p>
            </div>
          )}

          {pay?.cryptoTxn && (
            <div className="mt-6 space-y-2 rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#080808] p-4 text-xs text-[#929292]">
              <p className="font-semibold text-[#F2F2F2]">{t.checkout.cryptoInfoTitle}</p>
              <p>
                {t.checkout.networkLabel} / {t.checkout.coinLabel}: {pay.cryptoTxn.network} · {pay.cryptoTxn.coin}
              </p>
              <p>
                {t.checkout.totalAmount}: <strong className="text-[#F2F2F2]">{pay.cryptoTxn.amountCrypto} {pay.cryptoTxn.coin}</strong>
              </p>
              <p className="break-all">{t.checkout.walletLabel} {pay.cryptoTxn.walletAddress}</p>
            </div>
          )}

          {!pay?.bankTransfer && !pay?.cryptoTxn && (
            <div className="mt-6 rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#080808] p-4 text-xs text-[#929292]">
              {t.checkout.cardNotice} (<strong className="text-[#F2F2F2]">{pay?.status}</strong>)
            </div>
          )}

          <div className="mt-6 flex gap-3">
            <Link
              href="/panel?tab=odemeler"
              className="rounded-xl bg-[#F2F2F2] text-[#080808] px-5 py-2.5 text-xs font-semibold "
            >
              {t.checkout.goToOrders}
            </Link>
            <button
              type="button"
              onClick={() => setCreatedOrder(null)}
              className="rounded-xl border border-[rgba(255,255,255,0.14)] px-4 py-2.5 text-xs font-medium text-[#F2F2F2]"
            >
              {t.checkout.newOrder}
            </button>
          </div>
        </SpotlightCard>
      </>
    );
  }

  return (
    <>
      <div className="mb-8">
        <p className="text-xs text-[#929292]">{t.checkout.kicker}</p>
        <h1 className="mt-1 text-2xl font-medium tracking-tight text-[#F2F2F2]">{t.checkout.title}</h1>
        <p className="mt-1 text-[13px] text-[#929292]">{t.checkout.subtitle}</p>
      </div>
      <form onSubmit={handleOrder} className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <SpotlightCard className="p-6">
            <h2 className="text-base font-semibold text-[#F2F2F2]">{t.checkout.step1}</h2>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {products.map((p) => {
                const loc = localizeProduct(lang, p.slug, p.name, p.description);
                return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedId(p.id)}
                  className={`rounded-xl border p-4 text-left transition-colors ${
                    selectedId === p.id
                      ? "border-[#F2F2F2] bg-[#101010]"
                      : "border-[rgba(255,255,255,0.08)] bg-[#080808]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-[#F2F2F2]">{loc.name}</span>
                    <span className="text-sm font-bold text-[#F2F2F2]">₺{p.price}</span>
                  </div>
                  <p className="mt-1.5 text-xs text-[#929292]">{loc.description}</p>
                </button>
                );
              })}
            </div>
          </SpotlightCard>

          <SpotlightCard className="p-6">
            <h2 className="text-base font-semibold text-[#F2F2F2]">{t.checkout.step2}</h2>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {[
                { id: "CARD", label: t.checkout.card, icon: <CreditCard className="h-4 w-4" /> },
                { id: "BANK_TRANSFER", label: t.checkout.bank, icon: <Landmark className="h-4 w-4" /> },
                { id: "CRYPTO", label: t.checkout.crypto, icon: <Coins className="h-4 w-4" /> },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMethod(m.id as typeof method)}
                  className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-xs font-semibold transition-colors ${
                    method === m.id
                      ? "border-[#F2F2F2] bg-white/[0.08] text-white"
                      : "border-[rgba(255,255,255,0.1)] bg-[#080808] text-[#929292]"
                  }`}
                >
                  {m.icon}
                  <span>{m.label}</span>
                </button>
              ))}
            </div>

            {method === "CARD" && (
              <div className="mt-5 rounded-xl border border-[rgba(255,255,255,0.08)] bg-[#080808] p-4 text-xs text-[#929292]">
                <p>{t.checkout.cardNotice}</p>
              </div>
            )}

            {method === "BANK_TRANSFER" && (
              <div className="mt-5 space-y-3 rounded-xl border border-[rgba(255,255,255,0.08)] bg-[#080808] p-4 text-xs">
                <p className="text-[#929292]">{t.checkout.bankNotice}</p>
                <input
                  type="text"
                  placeholder={t.checkout.senderNotePlaceholder}
                  value={senderNote}
                  onChange={(e) => setSenderNote(e.target.value)}
                  className="w-full rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#101010] px-3 py-2 text-[#F2F2F2]"
                />
                <label className="block text-[#929292]">
                  {t.checkout.receiptLabel}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleReceiptUpload}
                    className="mt-1.5 block w-full text-xs text-[#929292]"
                  />
                </label>
                {receiptUrl && <p className="text-emerald-400">{t.checkout.receiptReady}</p>}
              </div>
            )}

            {method === "CRYPTO" && (
              <div className="mt-5 grid grid-cols-1 gap-3 rounded-xl border border-[rgba(255,255,255,0.08)] bg-[#080808] p-4 text-xs sm:grid-cols-3">
                <select
                  value={cryptoNetwork}
                  onChange={(e) => setCryptoNetwork(e.target.value as typeof cryptoNetwork)}
                  className="rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#101010] px-3 py-2 text-[#F2F2F2]"
                >
                  <option value="TRC20">TRC20</option>
                  <option value="ERC20">ERC20</option>
                  <option value="SOL">Solana</option>
                </select>
                <select
                  value={cryptoCoin}
                  onChange={(e) => setCryptoCoin(e.target.value as typeof cryptoCoin)}
                  className="rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#101010] px-3 py-2 text-[#F2F2F2]"
                >
                  <option value="USDT">USDT</option>
                  <option value="USDC">USDC</option>
                </select>
                <input
                  type="text"
                  placeholder={t.checkout.txHashPlaceholder}
                  value={txHash}
                  onChange={(e) => setTxHash(e.target.value)}
                  className="rounded-lg border border-[rgba(255,255,255,0.12)] bg-[#101010] px-3 py-2 text-[#F2F2F2]"
                />
              </div>
            )}
          </SpotlightCard>
        </div>

        <div className="lg:col-span-4">
          <SpotlightCard className="p-6">
            <h2 className="text-base font-semibold text-[#F2F2F2]">{t.checkout.summaryTitle}</h2>
            {selectedProduct && (
              <div className="mt-4 space-y-3 border-t border-[rgba(255,255,255,0.08)] pt-4 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#929292]">
                    {localizeProduct(lang, selectedProduct.slug, selectedProduct.name, selectedProduct.description).name}
                  </span>
                  <span className="font-semibold text-[#F2F2F2]">₺{selectedProduct.price}</span>
                </div>
                <div className="flex justify-between border-t border-[rgba(255,255,255,0.07)] pt-3 text-base font-bold">
                  <span>{t.checkout.totalAmount}</span>
                  <span className="text-[#F2F2F2]">₺{selectedProduct.price}</span>
                </div>
              </div>
            )}

            {error && (
              <div className="mt-4 flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading || !selectedId}
              className="mt-5 w-full rounded-md bg-[#F2F2F2] py-2.5 text-[13px] font-medium text-[#080808] hover:bg-white disabled:opacity-60"
            >
              {loading
                ? t.checkout.creatingOrder
                : isAuthenticated
                ? t.checkout.createOrder
                : t.nav.login}
            </button>

            <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-[#929292]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#929292]" />
              {!isAuthenticated ? t.checkout.loginHint : t.hero.dbNote}
            </p>
          </SpotlightCard>
        </div>
      </form>
    </>
  );
}

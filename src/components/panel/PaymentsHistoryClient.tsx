"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CreditCard, Plus } from "lucide-react";
import { SpotlightCard } from "@/components/reactbits/SpotlightCard";

interface OrderRecord {
  id: string;
  orderNo: string;
  totalAmount: number;
  currency: string;
  status: string;
  createdAt: string;
  items: Array<{ product: { name: string } }>;
  payments: Array<{
    invoiceNo: string | null;
    status: string;
    paymentMethod: { name: string };
    bankTransfer?: { referenceCode: string; reviewStatus: string } | null;
    cryptoTxn?: { network: string; coin: string; status: string } | null;
  }>;
}

export function PaymentsHistoryClient() {
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/payments/orders")
      .then((r) => r.json())
      .then((d) => setOrders(d.orders ?? []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <CreditCard className="h-5 w-5 text-[#F2F2F2]" />
          <h2 className="text-lg font-semibold text-[#F2F2F2]">Satın Alımlar &amp; Ödeme Geçmişim</h2>
        </div>
        <Link
          href="/odeme"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#F2F2F2] text-[#080808] px-4 py-2 text-xs font-semibold "
        >
          <Plus className="h-4 w-4" /> Yeni Ürün / Paket Satın Al
        </Link>
      </div>

      <SpotlightCard className="p-6">
        {loading ? (
          <p className="text-xs text-[#929292]">Sipariş geçmişi yükleniyor...</p>
        ) : orders.length === 0 ? (
          <p className="text-xs text-[#929292]">Henüz bir satın alma işleminiz bulunmuyor.</p>
        ) : (
          <div className="space-y-3">
            {orders.map((o) => {
              const p = o.payments[0];
              return (
                <div
                  key={o.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[rgba(255,255,255,0.08)] bg-[#101010] p-4 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-semibold text-[#F2F2F2]">{o.orderNo}</span>
                      <span className="text-[#64748B]">• Fatura: {p?.invoiceNo ?? "-"}</span>
                    </div>
                    <p className="mt-1 text-sm font-semibold text-[#F2F2F2]">
                      {o.items.map((i) => i.product.name).join(", ")}
                    </p>
                    <p className="mt-0.5 text-[#929292]">
                      Yöntem: {p?.paymentMethod.name}
                      {p?.bankTransfer && ` · Kod: ${p.bankTransfer.referenceCode} (${p.bankTransfer.reviewStatus})`}
                      {p?.cryptoTxn && ` · ${p.cryptoTxn.network} ${p.cryptoTxn.coin} (${p.cryptoTxn.status})`}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-base font-bold text-[#F2F2F2]">₺{o.totalAmount}</p>
                    <span className="mt-1 inline-block rounded bg-[#141414] px-2 py-0.5 font-semibold text-[#D4D4D4]">
                      {o.status}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </SpotlightCard>
    </div>
  );
}

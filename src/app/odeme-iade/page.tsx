import React from "react";
import { InfoPageLayout } from "@/components/layout/InfoPageLayout";

export default function OdemeIadePage() {
  return (
    <InfoPageLayout
      badge="Ticari Şeffaflık"
      title="Ödeme ve İade Politikası"
      subtitle="Dijital ürünler, abonelik yenileme, Havale/EFT ve kripto ödeme kuralları."
    >
      <p>
        Kredi/banka kartı, Havale/EFT ve kripto para ödemeleri yalnızca güvenli sunucu tarafı doğrulama veya yönetici
        dekont onayı tamamlandıktan sonra üyeliğe/bakiyeye yansıtılır.
      </p>
      <p>
        Ödeme ortamı yapılandırması test ve canlı mod olarak ayrılmıştır. Kullanılmamış dijital paketler ve abonelik
        iade talepleri destek merkezi üzerinden incelenir.
      </p>
    </InfoPageLayout>
  );
}

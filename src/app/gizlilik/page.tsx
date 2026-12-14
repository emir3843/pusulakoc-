import React from "react";
import { InfoPageLayout } from "@/components/layout/InfoPageLayout";

export default function GizlilikPage() {
  return (
    <InfoPageLayout
      badge="Güvenlik & Veri"
      title="Gizlilik Politikası"
      subtitle="Kişisel verilerinizin nasıl işlendiği ve korunduğuna dair ilkelerimiz."
    >
      <p>
        PusulaKoç üzerinde oluşturulan hesap bilgileri, şifreler güçlü hash algoritmalarıyla (bcryptjs) korunur ve
        oturumlar imzalı HttpOnly çerezler aracılığıyla yönetilir.
      </p>
      <p>
        Ödeme işlemlerinde kredi/banka kartı bilgileri platform veritabanında saklanmaz; yalnızca sunucu tarafı ödeme
        sağlayıcı doğrulamaları ve işlem referansları tutulur.
      </p>
    </InfoPageLayout>
  );
}

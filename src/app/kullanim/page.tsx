import React from "react";
import { InfoPageLayout } from "@/components/layout/InfoPageLayout";

export default function KullanimPage() {
  return (
    <InfoPageLayout
      badge="Koşullar"
      title="Kullanım Koşulları"
      subtitle="PusulaKoç platformu, topluluk ve dijital ürün kullanım esasları."
    >
      <p>
        PusulaKoç, YKS hazırlık sürecinde planlama, analiz ve topluluk etkileşimi sağlayan bir dijital platformdur.
        ÖSYM veya MEB ile resmî bir bağı bulunmaz ve sınav sıralama garantisi vermez.
      </p>
      <p>
        Topluluk alanında spam, hakaret veya telif ihlali oluşturan paylaşımlar moderasyon ekibi tarafından kaldırılabilir.
      </p>
    </InfoPageLayout>
  );
}

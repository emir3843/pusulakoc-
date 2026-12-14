import React from "react";
import { InfoPageLayout } from "@/components/layout/InfoPageLayout";
import { LocalizedHelpBody } from "@/components/layout/LocalizedInfoHeader";

export default function YardimPage() {
  return (
    <InfoPageLayout
      i18nKey="help"
      badge="Yardım Merkezi"
      title="Yardım Merkezi & Sıkça Sorulan Sorular"
      subtitle="PusulaKoç çalışma araçları, üyelik seviyeleri ve topluluk kuralları hakkında temel yanıtlar."
    >
      <LocalizedHelpBody />
    </InfoPageLayout>
  );
}

import React from "react";
import { InfoPageLayout } from "@/components/layout/InfoPageLayout";
import { LocalizedAboutBody } from "@/components/layout/LocalizedInfoHeader";

export default function HakkimizdaPage() {
  return (
    <InfoPageLayout
      i18nKey="about"
      badge="PusulaKoç Ekosistemi"
      title="Hakkımızda"
      subtitle="YKS çalışma disiplini, yapay zekâ destekli analiz ve topluluk dayanışmasını tek bir çatı altında buluşturuyoruz."
    >
      <LocalizedAboutBody />
    </InfoPageLayout>
  );
}

import React from "react";
import Link from "next/link";
import { InfoPageLayout } from "@/components/layout/InfoPageLayout";

export default function IletisimPage() {
  return (
    <InfoPageLayout
      badge="İletişim"
      title="Bizimle İletişime Geçin"
      subtitle="Teknik destek, koçluk iş birlikleri ve kurumsal talepler için kanallarımız."
    >
      <p>
        En hızlı yanıt için hesabınıza giriş yaparak sağ alt köşedeki canlı destek simgesinden talep oluşturabilirsiniz.
      </p>
      <p>
        Kurumsal ve akademik iletişim için{" "}
        <Link href="/yardim" className="text-[#F2F2F2] underline">
          Yardım Merkezi
        </Link>{" "}
        sayfamızı da ziyaret edebilirsiniz.
      </p>
    </InfoPageLayout>
  );
}

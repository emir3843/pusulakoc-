import React from "react";
import { InfoPageLayout } from "@/components/layout/InfoPageLayout";

export default function KvkkPage() {
  return (
    <InfoPageLayout
      badge="6698 Sayılı Kanun"
      title="KVKK Aydınlatma Metni"
      subtitle="Kişisel Verilerin Korunması Kanunu kapsamında bilgilendirme."
    >
      <p>
        6698 sayılı KVKK uyarınca ad, kullanıcı adı, e-posta adresi, çalışma kayıtları ve destek talepleriniz yalnızca
        platform hizmetlerinin sunulması, üyelik güvenliğinin sağlanması ve yasal yükümlülüklerin yerine getirilmesi amacıyla işlenir.
      </p>
      <p>
        Kullanıcılar hesap ayarlarından gizlilik tercihlerini düzenleyebilir veya hesap silme talebiyle verilerinin kaldırılmasını isteyebilir.
      </p>
    </InfoPageLayout>
  );
}

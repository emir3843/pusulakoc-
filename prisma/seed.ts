import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  // 1. Roller ve Izinler
  const permissionsData = [
    { code: "users.manage", description: "Kullanıcıları yönetme ve askıya alma" },
    { code: "memberships.manage", description: "Üyelik paketlerini ve sürelerini düzenleme" },
    { code: "products.manage", description: "Dijital ürün ekleme ve fiyat düzenleme" },
    { code: "payments.approve", description: "Havale/EFT ve iade işlemlerini onaylama" },
    { code: "posts.moderate", description: "Topluluk gönderi ve yorumlarını yönetme" },
    { code: "support.reply", description: "Canlı destek taleplerini yanıtlama" },
    { code: "badges.manage", description: "Rozet tanımlama ve atama" },
    { code: "settings.manage", description: "Sistem ve AI limit ayarlarını yönetme" },
    { code: "logs.view", description: "Güvenlik ve işlem kayıtlarını görüntüleme" },
  ];

  const permMap: Record<string, string> = {};
  for (const p of permissionsData) {
    const rec = await prisma.permission.upsert({
      where: { code: p.code },
      update: { description: p.description },
      create: p,
    });
    permMap[p.code] = rec.id;
  }

  const rolesData = [
    {
      code: "SUPER_ADMIN",
      name: "Super Admin",
      description: "Tam sistem yetkisi",
      perms: permissionsData.map((p) => p.code),
    },
    {
      code: "ADMIN",
      name: "Admin",
      description: "Platform ve ticari operasyon yöneticisi",
      perms: [
        "users.manage",
        "memberships.manage",
        "products.manage",
        "payments.approve",
        "posts.moderate",
        "support.reply",
        "badges.manage",
        "logs.view",
      ],
    },
    {
      code: "MODERATOR",
      name: "Moderatör",
      description: "Topluluk güvenliği ve içerik moderasyonu",
      perms: ["posts.moderate", "badges.manage"],
    },
    {
      code: "SUPPORT",
      name: "Destek Personeli",
      description: "Canlı destek ve kullanıcı talepleri",
      perms: ["support.reply"],
    },
    {
      code: "USER",
      name: "Normal Kullanıcı",
      description: "Standart platform üyesi",
      perms: [],
    },
  ];

  const roleMap: Record<string, string> = {};
  for (const r of rolesData) {
    const role = await prisma.role.upsert({
      where: { code: r.code },
      update: { name: r.name, description: r.description },
      create: { code: r.code, name: r.name, description: r.description },
    });
    roleMap[r.code] = role.id;

    for (const permCode of r.perms) {
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: role.id, permissionId: permMap[permCode] } },
        update: {},
        create: { roleId: role.id, permissionId: permMap[permCode] },
      });
    }
  }

  // 2. Uyelik Seviyeleri (Free / Plus / Premium)
  const memberships = [
    {
      code: "FREE",
      name: "Free",
      tagline: "YKS yolculuğuna sağlam bir başlangıç",
      monthlyPrice: 0,
      yearlyPrice: 0,
      aiDailyLimit: 5,
      postDailyLimit: 5,
      isHighlighted: false,
      featuresJson: JSON.stringify([
        "Standart platform ve YKS çalışma alanı erişimi",
        "5 adımlı tanışma sihirbazı ve 7 günlük akıllı plan",
        "Topluluk gönderilerini görüntüleme ve günlük 5 paylaşım",
        "Günlük 5 yapay zekâ öneri ve analiz hakkı",
        "Pomodoro odaklanma motoru ve deneme net hesaplayıcı",
      ]),
    },
    {
      code: "PLUS",
      name: "Plus",
      tagline: "Düzenli çalışanlar için hızlandırılmış tempo",
      monthlyPrice: 149,
      yearlyPrice: 1390,
      aiDailyLimit: 35,
      postDailyLimit: 25,
      isHighlighted: true,
      featuresJson: JSON.stringify([
        "Gelişmiş yapay zekâ destekli haftalık program optimizasyonu",
        "Günlük 35 yapay zekâ analiz ve soru çözüm rehberi hakkı",
        "Özel Plus profil rozeti ve toplulukta öncelikli görünürlük",
        "Detaylı deneme konu-hata dağılım grafikleri",
        "Özel ders çalışma paketleri ve ekstra araçlara erişim",
      ]),
    },
    {
      code: "PREMIUM",
      name: "Premium",
      tagline: "Tam kapsamlı AI koçluk ve sınırsız ekosistem",
      monthlyPrice: 299,
      yearlyPrice: 2790,
      aiDailyLimit: 200,
      postDailyLimit: 100,
      isHighlighted: false,
      featuresJson: JSON.stringify([
        "En geniş yapay zekâ kullanım hakları ve derin deneme analizi",
        "Özel Premium topluluk kanalları ve derece koçlarıyla etkileşim",
        "7/24 öncelikli canlı destek kuyruğu",
        "Premium profil görünümü ve özel dijital içerik kütüphanesi",
        "Veli gelişim raporu paylaşımı ve sınırsız kaynak arşivi",
      ]),
    },
  ];

  const membershipMap: Record<string, string> = {};
  for (const m of memberships) {
    const rec = await prisma.membership.upsert({
      where: { code: m.code },
      update: m,
      create: m,
    });
    membershipMap[m.code] = rec.id;
  }

  // 3. Dijital Urunler
  const products = [
    {
      slug: "plus-aylik-uyelik",
      name: "PusulaKoç Plus (Aylık)",
      description: "30 günlük Plus üyelik, gelişmiş AI araçları ve özel profil rozeti.",
      category: "MEMBERSHIP",
      price: 149,
      membershipCode: "PLUS",
      durationDays: 30,
      aiCredits: 0,
    },
    {
      slug: "premium-aylik-uyelik",
      name: "PusulaKoç Premium (Aylık)",
      description: "30 günlük Premium üyelik, öncelikli destek ve tüm AI ekosistem erişimi.",
      category: "MEMBERSHIP",
      price: 299,
      membershipCode: "PREMIUM",
      durationDays: 30,
      aiCredits: 0,
    },
    {
      slug: "ek-ai-kredi-100",
      name: "100 Ek Yapay Zekâ Kredisi",
      description: "Deneme hata analizi ve akıllı program üretimi için tek seferlik ek kredi.",
      category: "AI_CREDITS",
      price: 79,
      aiCredits: 100,
    },
    {
      slug: "ayt-sayisal-strateji-paketi",
      name: "AYT Sayısal Strateji & Soru Analiz Paketi",
      description: "MEB 2026 uyumlu konu ağırlık haritası ve örnek çözüm şablonları.",
      category: "TOOL_PACK",
      price: 119,
      aiCredits: 25,
    },
  ];

  for (const prod of products) {
    await prisma.product.upsert({
      where: { slug: prod.slug },
      update: prod,
      create: prod,
    });
  }

  // 4. Odeme Yontemleri
  const paymentMethods = [
    {
      code: "CARD",
      name: "Kredi ve Banka Kartı",
      description: "3D Secure ve sunucu tarafı webhook doğrulamalı güvenli ödeme",
      isActive: true,
      configJson: JSON.stringify({ provider: "iyzico / Stripe uyumlu", mode: "test" }),
    },
    {
      code: "BANK_TRANSFER",
      name: "Havale / EFT",
      description: "IBAN ve açıklama kodu ile dekont yükleyerek ödeme",
      isActive: true,
      configJson: JSON.stringify({
        bankName: "PusulaKoç Teknoloji A.Ş. (Test Hesabı)",
        iban: "TR00 0000 0000 0000 0000 0000 00",
        recipient: "PusulaKoç Eğitim Teknolojileri",
      }),
    },
    {
      code: "CRYPTO",
      name: "Kripto Para",
      description: "USDT (TRC20 / ERC20) veya USDC (SOL) ile ağ doğrulamalı ödeme",
      isActive: true,
      configJson: JSON.stringify({
        networks: ["TRC20", "ERC20", "SOL"],
        coins: ["USDT", "USDC"],
      }),
    },
  ];

  for (const pm of paymentMethods) {
    await prisma.paymentMethod.upsert({
      where: { code: pm.code },
      update: pm,
      create: pm,
    });
  }

  // 5. Rozetler
  const badges = [
    { code: "ILK_KATKI", name: "İlk Katkı", description: "Toplulukta ilk gönderi veya yorumu paylaştı.", icon: "Sparkles", color: "#38BDF8" },
    { code: "YARDIMSEVER", name: "Yardımsever", description: "En az bir soruda en iyi cevap seçildi.", icon: "HeartHandshake", color: "#10B981" },
    { code: "AKTIF_UYE", name: "Aktif Üye", description: "Düzenli çalışma ve topluluk katılımı.", icon: "Flame", color: "#F59E0B" },
    { code: "BILGI_USTASI", name: "Bilgi Ustası", description: "Yüksek beğeni alan kapsamlı paylaşımlar.", icon: "Award", color: "#60A5FA" },
    { code: "TOPLULUK_LIDERI", name: "Topluluk Lideri", description: "Topluluğa yön veren rehber üye.", icon: "Crown", color: "#A78BFA" },
    { code: "PREMIUM_UYE", name: "Premium Üye", description: "PusulaKoç Premium ekosistem üyesi.", icon: "Zap", color: "#38BDF8" },
  ];

  for (const b of badges) {
    await prisma.badge.upsert({
      where: { code: b.code },
      update: b,
      create: b,
    });
  }

  // 6. Platform Ayarlari
  const settings = [
    { key: "site_name", value: "PusulaKoç" },
    { key: "maintenance_mode", value: "false" },
    { key: "registration_open", value: "true" },
    { key: "ai_global_daily_cap", value: "5000" },
  ];
  for (const s of settings) {
    await prisma.platformSetting.upsert({
      where: { key: s.key },
      update: { value: s.value },
      create: s,
    });
  }

  // 7. Ornek Yonetici ve Test Kullanicisi (Yalnızca gelistirme ortami icin)
  const adminHash = await bcrypt.hash("PusulaAdmin2026!", 10);
  const adminUser = await prisma.user.upsert({
    where: { email: "admin@pusulakoc.local" },
    update: {},
    create: {
      email: "admin@pusulakoc.local",
      username: "pusula_admin",
      passwordHash: adminHash,
      emailVerifiedAt: new Date(),
      roleId: roleMap["SUPER_ADMIN"],
      profile: {
        create: {
          displayName: "PusulaKoç Yönetici",
          bio: "PusulaKoç platform yöneticisi.",
          yksRole: "COACH",
        },
      },
      subscriptions: {
        create: {
          membershipId: membershipMap["PREMIUM"],
          status: "ACTIVE",
        },
      },
    },
  });

  // Gercek bir baslangic topluluk rehber gonderisi (Admin tarafindan)
  const existingPosts = await prisma.communityPost.count();
  if (existingPosts === 0) {
    await prisma.communityPost.create({
      data: {
        authorId: adminUser.id,
        title: "PusulaKoç Topluluğuna Hoş Geldiniz: Nasıl Verimli Soru Sorulur?",
        content:
          "Bu alanda YKS hazırlık sürecinde takıldığınız konuları, deneme stratejilerinizi ve kaynak önerilerinizi paylaşabilirsiniz. Soru sorarken sınav türünü (TYT/AYT) ve denediğiniz çözüm adımını eklemek daha hızlı yanıt almanızı sağlar.",
        category: "YKS_STRATEJI",
        postType: "DISCUSSION",
        isPinned: true,
      },
    });
  }

  console.log("PusulaKoç seed tamamlandı.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

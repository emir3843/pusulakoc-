import type { Metadata } from "next";
import "./globals.css";
import { UiProvider } from "@/components/providers/UiProvider";

export const metadata: Metadata = {
  title: "PusulaKoç — YKS Çalışma Merkezi & Topluluk",
  description:
    "YKS çalışma planlama, deneme analizi, koçluk takibi ve bilgi paylaşım topluluğu.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr" className="dark h-full antialiased">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Google+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-full flex flex-col bg-[#080808] font-sans text-sm text-[#F2F2F2] selection:bg-white/15 selection:text-white">
        <UiProvider>{children}</UiProvider>
      </body>
    </html>
  );
}

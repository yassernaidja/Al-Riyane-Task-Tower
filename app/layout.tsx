import type { Metadata } from "next";
import localFont from "next/font/local";
import { LangProvider } from "@/components/LangProvider";
import { readLang } from "@/lib/lang";
import { t } from "@/lib/i18n";
import "./globals.css";

const sans = localFont({ src: "../assets/fonts/site/Figtree-400.woff2", weight: "400 700", variable: "--font-figtree", display: "swap" });
const display = localFont({ src: "../assets/fonts/site/Fraunces-500.woff2", weight: "500 700", variable: "--font-fraunces", display: "swap" });
const arabic = localFont({ src: "../assets/fonts/site/NotoKufiArabic-500.woff2", weight: "500 700", variable: "--font-kufi", display: "swap" });
const mono = localFont({
  src: [
    { path: "../assets/fonts/site/IBMPlexMono-400.woff2", weight: "400", style: "normal" },
    { path: "../assets/fonts/site/IBMPlexMono-500.woff2", weight: "500", style: "normal" },
  ],
  variable: "--font-plex",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const lang = await readLang();
  const copy = t(lang);
  return {
    title: { default: copy.name, template: `%s — ${copy.name}` },
    description: lang === "ar" ? "برج مهام يومي للوحة ESP32-C3 SuperMini ومصابيح WS2812B." : "Daily task tower for ESP32-C3 SuperMini and WS2812B LEDs.",
    icons: { icon: "/brand/favicon.svg" },
    robots: { index: false, follow: false },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = await readLang();
  return (
    <html lang={lang} dir={lang === "ar" ? "rtl" : "ltr"} className={`${sans.variable} ${display.variable} ${arabic.variable} ${mono.variable}`}>
      <body>
        <LangProvider lang={lang}>{children}</LangProvider>
      </body>
    </html>
  );
}

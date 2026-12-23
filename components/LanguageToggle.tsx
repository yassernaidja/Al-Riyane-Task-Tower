"use client";

import { useRouter } from "next/navigation";
import type { Lang } from "@/lib/i18n";

export function LanguageToggle({ lang, tone = "light" }: { lang: Lang; tone?: "light" | "dark" }) {
  const router = useRouter();
  function choose(next: Lang) {
    document.cookie = `lang=${next};path=/;max-age=31536000;samesite=lax`;
    document.documentElement.lang = next;
    document.documentElement.dir = next === "ar" ? "rtl" : "ltr";
    router.refresh();
  }
  const idle = tone === "dark" ? "text-white" : "text-muted";
  return (
    <div className={`flex rounded-full p-1 ${tone === "dark" ? "bg-white/10" : "bg-white shadow-[inset_0_0_0_1px_#e4dceb]"}`}>
      <button type="button" className={`rounded-full px-2.5 py-1 text-sm ${lang === "en" ? "chip-on" : idle}`} onClick={() => choose("en")}>EN</button>
      <button type="button" className={`arabic rounded-full px-2.5 py-1 text-sm ${lang === "ar" ? "chip-on" : idle}`} onClick={() => choose("ar")}>عربي</button>
    </div>
  );
}

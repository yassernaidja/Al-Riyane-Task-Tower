"use client";

import { createContext, useContext } from "react";
import { t, type Copy, type Lang } from "@/lib/i18n";

const LangContext = createContext<{ lang: Lang; copy: Copy }>({ lang: "en", copy: t("en") });

export function LangProvider({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  return <LangContext.Provider value={{ lang, copy: t(lang) }}>{children}</LangContext.Provider>;
}

export function useLang() {
  return useContext(LangContext);
}

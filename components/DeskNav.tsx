"use client";

import { usePathname } from "next/navigation";
import { LanguageToggle } from "./LanguageToggle";
import { useLang } from "./LangProvider";

function Glyph({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" className="desk-ico" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

export function DeskNav() {
  const path = usePathname();
  const { lang, copy } = useLang();
  const links = [
    ["/", copy.today, "M4 5h16v15H4zM8 3v4M16 3v4M4 10h16"],
    ["/tasks", copy.task, "M5 7h14M5 12h14M5 17h9"],
    ["/tower", copy.tower, "M12 3v18M8 7h8M7 12h10M6 17h12"],
    ["/lights", copy.lights, "M12 3a6 6 0 0 1 6 6c0 4-3 5-3 8H9c0-3-3-4-3-8a6 6 0 0 1 6-6zM9 21h6"],
    ["/flash", copy.flash, "M13 2 4 14h7l-1 8 10-14h-7z"],
    ["/connect", copy.api, "M10 13a4 4 0 0 0 6 0l2-2a4 4 0 0 0-6-6l-1 1M14 11a4 4 0 0 0-6 0l-2 2a4 4 0 0 0 6 6l1-1"],
    ["/settings", copy.settings, "M12 15.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4zM4.8 12h1.6M17.6 12h1.6M12 4.8v1.6M12 17.6v1.6"],
  ] as const;

  return (
    <aside className="desk-side">
      <div className="flex items-center justify-between gap-2">
        <a href="/" className="desk-brand">
          <img src="/brand/mark.svg" alt="" className="h-8 w-8 invert" />
          <span>
            <span className={`block text-sm font-semibold leading-tight ${lang === "ar" ? "arabic" : ""}`}>{copy.name}</span>
            <span className="arabic block text-xs text-lilac">الريان</span>
          </span>
        </a>
      </div>
      <LanguageToggle lang={lang} tone="dark" />
      <nav className="desk-group" aria-label={copy.desk}>
        <p className="desk-label">{copy.desk}</p>
        {links.map(([href, label, icon]) => {
          const on = href === "/" ? path === "/" : path.startsWith(href);
          return (
            <a key={href} href={href} className={`desk-link ${on ? "on" : ""}`}>
              <Glyph d={icon} />
              {label}
            </a>
          );
        })}
      </nav>
      <div className="desk-foot">
        <p className="px-2 text-xs text-lilac">ESP32-C3 SuperMini · WS2812B</p>
      </div>
    </aside>
  );
}

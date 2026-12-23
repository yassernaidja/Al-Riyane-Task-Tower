"use client";

import { useLang } from "./LangProvider";
import type { DeskMode } from "@/lib/types";

export function ModeSwitch({ mode, busy, onChange }: { mode: DeskMode; busy?: boolean; onChange: (mode: DeskMode) => void }) {
  const { copy } = useLang();
  return (
    <div className="mode-switch" role="group" aria-label={copy.lights}>
      <button className={`mode-chip ${mode === "tower" ? "on" : ""}`} type="button" disabled={busy} onClick={() => onChange("tower")}>
        {copy.modeTower}
      </button>
      <button className={`mode-chip ${mode === "lights" ? "on" : ""}`} type="button" disabled={busy} onClick={() => onChange("lights")}>
        {copy.modeLights}
      </button>
    </div>
  );
}

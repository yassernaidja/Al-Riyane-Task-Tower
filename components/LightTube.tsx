"use client";

import { useEffect, useState } from "react";
import { renderLights } from "@/lib/lights";
import type { Settings } from "@/lib/types";

export function LightTube({
  settings,
  paint,
  onPaint,
}: {
  settings: Settings;
  paint?: boolean;
  onPaint?: (index: number) => void;
}) {
  const [leds, setLeds] = useState(() => renderLights(settings));

  useEffect(() => {
    let frame = 0;
    const tick = () => {
      setLeds(renderLights(settings));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [settings]);

  return (
    <div className="light-tube" aria-hidden={!paint}>
      {leds.map((color, index) => (
        <button
          key={index}
          type="button"
          className={`light-cell ${color === "000000" ? "off" : ""}`}
          style={{ background: `#${color}`, color: `#${color}` }}
          disabled={!paint}
          onClick={() => onPaint?.(index)}
        />
      ))}
    </div>
  );
}

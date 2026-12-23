import type { LightEffect, LightSettings, Settings } from "./types";

export const LIGHT_EFFECTS: LightEffect[] = ["solid", "rainbow", "breath", "chase", "wave", "sparkle", "gradient", "fire", "paint", "off"];

export const LIGHT_SCENES = [
  { id: "glow", effect: "solid" as const, color: "593580", color2: "9575b5" },
  { id: "focus", effect: "breath" as const, color: "f0b429", color2: "593580" },
  { id: "party", effect: "rainbow" as const, color: "ea3d60", color2: "1f9d55" },
  { id: "ember", effect: "fire" as const, color: "ea3d60", color2: "f0b429" },
  { id: "night", effect: "wave" as const, color: "3e215c", color2: "593580" },
] as const;

export function defaultLights(count = 16): LightSettings {
  return {
    effect: "solid",
    color: "593580",
    color2: "ea3d60",
    speed: 5,
    pixels: Array.from({ length: count }, () => "593580"),
  };
}

export function isLightEffect(value: string): value is LightEffect {
  return LIGHT_EFFECTS.includes(value as LightEffect);
}

export function cleanHex(value: string, fallback: string) {
  const hex = value.replace("#", "").trim().toLowerCase();
  return /^[0-9a-f]{6}$/.test(hex) ? hex : fallback;
}

export function normalizeLights(input: Partial<LightSettings> | undefined, count: number): LightSettings {
  const base = defaultLights(count);
  const lights = { ...base, ...input };
  lights.effect = isLightEffect(String(lights.effect)) ? lights.effect : base.effect;
  lights.color = cleanHex(String(lights.color ?? ""), base.color);
  lights.color2 = cleanHex(String(lights.color2 ?? ""), base.color2);
  lights.speed = Math.max(1, Math.min(10, Number(lights.speed) || base.speed));
  const pixels = Array.isArray(input?.pixels) ? input.pixels : lights.pixels;
  lights.pixels = Array.from({ length: count }, (_, index) => cleanHex(String(pixels[index] ?? lights.color), lights.color));
  return lights;
}

export function nextEffect(effect: LightEffect): LightEffect {
  const index = LIGHT_EFFECTS.indexOf(effect);
  return LIGHT_EFFECTS[(Math.max(0, index) + 1) % LIGHT_EFFECTS.length];
}

function hexToRgb(hex: string) {
  const value = Number.parseInt(hex, 16);
  return { r: (value >> 16) & 255, g: (value >> 8) & 255, b: value & 255 };
}

function rgbToHex(r: number, g: number, b: number) {
  return [r, g, b].map((part) => Math.max(0, Math.min(255, Math.round(part))).toString(16).padStart(2, "0")).join("");
}

function mix(a: string, b: string, amount: number) {
  const left = hexToRgb(a);
  const right = hexToRgb(b);
  return rgbToHex(left.r + (right.r - left.r) * amount, left.g + (right.g - left.g) * amount, left.b + (right.b - left.b) * amount);
}

function scale(hex: string, amount: number) {
  const rgb = hexToRgb(hex);
  return rgbToHex(rgb.r * amount, rgb.g * amount, rgb.b * amount);
}

function hue(index: number, count: number, time: number, speed: number) {
  const turn = ((index / Math.max(1, count)) + time * 0.00008 * speed) % 1;
  const h = turn * 6;
  const x = 1 - Math.abs((h % 2) - 1);
  const rgb = h < 1 ? [1, x, 0] : h < 2 ? [x, 1, 0] : h < 3 ? [0, 1, x] : h < 4 ? [0, x, 1] : h < 5 ? [x, 0, 1] : [1, 0, x];
  return rgbToHex(rgb[0] * 255, rgb[1] * 255, rgb[2] * 255);
}

function noise(seed: number) {
  const value = Math.sin(seed * 12.9898) * 43758.5453;
  return value - Math.floor(value);
}

export function renderLights(settings: Settings, time = Date.now()): string[] {
  const count = settings.ledCount;
  const lights = normalizeLights(settings.lights, count);
  const speed = lights.speed;
  return Array.from({ length: count }, (_, index) => {
    if (lights.effect === "off") return "000000";
    if (lights.effect === "solid") return lights.color;
    if (lights.effect === "paint") return lights.pixels[index] || lights.color;
    if (lights.effect === "rainbow") return hue(index, count, time, speed);
    if (lights.effect === "breath") {
      const wave = (Math.sin(time * 0.0016 * speed) + 1) / 2;
      return scale(lights.color, 0.12 + wave * 0.88);
    }
    if (lights.effect === "chase") {
      const head = Math.floor(time * 0.004 * speed) % count;
      const dist = (index - head + count) % count;
      return dist === 0 ? lights.color : dist === 1 ? scale(lights.color, 0.45) : dist === 2 ? scale(lights.color, 0.16) : "000000";
    }
    if (lights.effect === "wave") {
      const wave = (Math.sin(index * 0.55 - time * 0.003 * speed) + 1) / 2;
      return mix(lights.color2, lights.color, wave);
    }
    if (lights.effect === "sparkle") {
      const flash = noise(index * 17 + Math.floor(time * 0.008 * speed));
      return flash > 0.82 ? lights.color : scale(lights.color2, 0.18 + flash * 0.2);
    }
    if (lights.effect === "gradient") {
      return mix(lights.color, lights.color2, count === 1 ? 0 : index / (count - 1));
    }
    const flicker = noise(index * 9 + Math.floor(time * 0.012 * speed));
    return mix("3a0d08", mix(lights.color, lights.color2, flicker), 0.35 + flicker * 0.65);
  });
}

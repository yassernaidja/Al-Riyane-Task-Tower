import { NextResponse } from "next/server";
import { isLightEffect, normalizeLights } from "@/lib/lights";
import { setDeskMode, withStore } from "@/lib/store";
import { deskState } from "@/lib/tower";
import type { LightSettings } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function PATCH(request: Request) {
  const body = await request.json();
  await withStore((store) => {
    const next: Partial<LightSettings> = { ...store.settings.lights };
    if (typeof body.effect === "string" && isLightEffect(body.effect)) next.effect = body.effect;
    if (typeof body.color === "string") next.color = body.color;
    if (typeof body.color2 === "string") next.color2 = body.color2;
    if (Number.isFinite(Number(body.speed))) next.speed = Number(body.speed);
    if (Array.isArray(body.pixels)) next.pixels = body.pixels.map((value: unknown) => String(value));
    if (Number.isFinite(Number(body.pixel)) && typeof body.pixelColor === "string") {
      const pixels = [...(next.pixels || store.settings.lights.pixels)];
      const index = Math.max(0, Math.min(store.settings.ledCount - 1, Number(body.pixel)));
      pixels[index] = body.pixelColor;
      next.pixels = pixels;
      next.effect = "paint";
    }
    store.settings.lights = normalizeLights(next, store.settings.ledCount);
    if (body.mode !== "keep") setDeskMode(store, "lights");
  });
  return NextResponse.json(await deskState());
}

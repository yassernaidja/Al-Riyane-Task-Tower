import { randomBytes } from "crypto";
import { NextResponse } from "next/server";
import { normalizeLights } from "@/lib/lights";
import { cleanHex, withStore } from "@/lib/store";
import { deskState } from "@/lib/tower";

export const dynamic = "force-dynamic";

export async function PATCH(request: Request) {
  const body = await request.json();
  await withStore((store) => {
    if (Number.isFinite(Number(body.ledCount))) store.settings.ledCount = Math.max(1, Math.min(120, Number(body.ledCount)));
    if (Number.isFinite(Number(body.ledPin))) store.settings.ledPin = Math.max(0, Math.min(21, Number(body.ledPin)));
    if (Number.isFinite(Number(body.buttonPin))) store.settings.buttonPin = Math.max(0, Math.min(21, Number(body.buttonPin)));
    if (Number.isFinite(Number(body.brightness))) store.settings.brightness = Math.max(1, Math.min(255, Number(body.brightness)));
    if (typeof body.autoStart === "boolean") store.settings.autoStart = body.autoStart;
    if (Number.isFinite(Number(body.autoStartHour))) store.settings.autoStartHour = Math.max(0, Math.min(23, Number(body.autoStartHour)));
    if (body.colors && typeof body.colors === "object") {
      store.settings.colors.todo = cleanHex(String(body.colors.todo ?? ""), store.settings.colors.todo);
      store.settings.colors.progress = cleanHex(String(body.colors.progress ?? ""), store.settings.colors.progress);
      store.settings.colors.done = cleanHex(String(body.colors.done ?? ""), store.settings.colors.done);
      store.settings.colors.empty = cleanHex(String(body.colors.empty ?? ""), store.settings.colors.empty);
      store.settings.colors.idle = cleanHex(String(body.colors.idle ?? ""), store.settings.colors.idle);
    }
    if (body.rotateToken) store.settings.token = randomBytes(18).toString("hex");
    store.settings.lights = normalizeLights(store.settings.lights, store.settings.ledCount);
  });
  return NextResponse.json(await deskState());
}

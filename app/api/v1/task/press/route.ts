import { NextResponse } from "next/server";
import { cycleDeskTask, cycleLightEffect, getToday, touchDevice, withStore } from "@/lib/store";
import { bearerToken, towerView } from "@/lib/tower";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const token = bearerToken(request.headers.get("authorization"));
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "device";
  const payload = await withStore((store) => {
    if (!token || token !== store.settings.token) return null;
    if (store.settings.mode === "lights") cycleLightEffect(store);
    else cycleDeskTask(store, getToday());
    touchDevice(store, ip);
    return towerView(store, getToday());
  });
  if (!payload) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  return NextResponse.json(payload);
}

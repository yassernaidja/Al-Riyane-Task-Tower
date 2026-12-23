import { NextResponse } from "next/server";
import { getToday, touchDevice, withStore } from "@/lib/store";
import { bearerToken, towerView } from "@/lib/tower";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const token = bearerToken(request.headers.get("authorization")) || url.searchParams.get("token") || "";
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "device";

  const payload = await withStore((store) => {
    if (!token || token !== store.settings.token) return null;
    touchDevice(store, ip);
    return towerView(store, getToday());
  });

  if (!payload) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  return NextResponse.json(payload);
}

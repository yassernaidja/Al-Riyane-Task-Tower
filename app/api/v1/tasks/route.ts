import { NextResponse } from "next/server";
import { getToday, todayTasks, withStore } from "@/lib/store";
import { bearerToken } from "@/lib/tower";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const token = bearerToken(request.headers.get("authorization")) || url.searchParams.get("token") || "";
  const payload = await withStore((store) => {
    if (!token || token !== store.settings.token) return null;
    const today = url.searchParams.get("date") || getToday();
    return { ok: true, date: today, tasks: todayTasks(store, today) };
  });
  if (!payload) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  return NextResponse.json(payload);
}

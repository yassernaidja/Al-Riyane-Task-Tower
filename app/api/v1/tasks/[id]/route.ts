import { NextResponse } from "next/server";
import { getToday, setTaskStatus, withStore } from "@/lib/store";
import { bearerToken } from "@/lib/tower";
import type { TaskStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

const statuses: TaskStatus[] = ["todo", "progress", "done"];

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const url = new URL(request.url);
  const token = bearerToken(request.headers.get("authorization")) || url.searchParams.get("token") || "";
  const body = await request.json();
  const payload = await withStore((store) => {
    if (!token || token !== store.settings.token) return { error: "Unauthorized", status: 401 as const };
    if (!statuses.includes(body.status)) return { error: "Invalid status", status: 400 as const };
    const task = store.tasks.find((item) => item.id === id);
    if (!task) return { error: "Not found", status: 404 as const };
    setTaskStatus(store, getToday(), id, body.status);
    return { ok: true, id, status: body.status };
  });
  if ("error" in payload) return NextResponse.json({ ok: false, error: payload.error }, { status: payload.status });
  return NextResponse.json(payload);
}

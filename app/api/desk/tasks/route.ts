import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { getToday, nextSlot, withStore } from "@/lib/store";
import { deskState } from "@/lib/tower";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = await request.json();
  const title = String(body.title ?? "").trim();
  if (!title) return NextResponse.json({ error: "Title is required" }, { status: 400 });
  await withStore((store) => {
    const task = {
      id: randomUUID(),
      title,
      notes: String(body.notes ?? "").trim(),
      slot: Number.isFinite(Number(body.slot)) ? Math.max(0, Math.min(store.settings.ledCount - 1, Number(body.slot))) : nextSlot(store),
      recurring: Boolean(body.recurring),
      date: body.recurring ? null : String(body.date || getToday()),
      createdAt: new Date().toISOString(),
    };
    store.tasks.push(task);
    const today = getToday();
    const day = store.days[today];
    if (day?.started && (task.recurring || task.date === today)) {
      day.items.push({ taskId: task.id, status: "todo" });
    }
  });
  return NextResponse.json(await deskState());
}

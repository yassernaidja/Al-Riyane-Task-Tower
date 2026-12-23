import { NextResponse } from "next/server";
import { getToday, setTaskStatus, withStore } from "@/lib/store";
import { deskState } from "@/lib/tower";
import type { TaskStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

const statuses: TaskStatus[] = ["todo", "progress", "done"];

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await request.json();
  await withStore((store) => {
    const task = store.tasks.find((item) => item.id === id);
    if (!task) return;
    if (typeof body.title === "string" && body.title.trim()) task.title = body.title.trim();
    if (typeof body.notes === "string") task.notes = body.notes.trim();
    if (typeof body.recurring === "boolean") {
      task.recurring = body.recurring;
      task.date = body.recurring ? null : task.date || getToday();
    }
    if (Number.isFinite(Number(body.slot))) task.slot = Math.max(0, Math.min(store.settings.ledCount - 1, Number(body.slot)));
    if (statuses.includes(body.status)) setTaskStatus(store, getToday(), id, body.status);
  });
  return NextResponse.json(await deskState());
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await withStore((store) => {
    store.tasks = store.tasks.filter((task) => task.id !== id);
    for (const day of Object.values(store.days)) {
      day.items = day.items.filter((item) => item.taskId !== id);
    }
  });
  return NextResponse.json(await deskState());
}

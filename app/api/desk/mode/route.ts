import { NextResponse } from "next/server";
import { setDeskMode, withStore } from "@/lib/store";
import { deskState } from "@/lib/tower";

export const dynamic = "force-dynamic";

export async function PATCH(request: Request) {
  const body = await request.json();
  await withStore((store) => setDeskMode(store, body.mode === "lights" ? "lights" : "tower"));
  return NextResponse.json(await deskState());
}

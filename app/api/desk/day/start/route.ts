import { NextResponse } from "next/server";
import { getToday, startDay, withStore } from "@/lib/store";
import { deskState } from "@/lib/tower";

export const dynamic = "force-dynamic";

export async function POST() {
  await withStore((store) => startDay(store, getToday()));
  return NextResponse.json(await deskState());
}

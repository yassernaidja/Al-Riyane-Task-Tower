import { NextResponse } from "next/server";
import { cycleDeskTask, getToday, withStore } from "@/lib/store";
import { deskState } from "@/lib/tower";

export const dynamic = "force-dynamic";

export async function POST() {
  await withStore((store) => cycleDeskTask(store, getToday()));
  return NextResponse.json(await deskState());
}

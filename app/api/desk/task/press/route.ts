import { NextResponse } from "next/server";
import { cycleDeskTask, cycleLightEffect, getToday, withStore } from "@/lib/store";
import { deskState } from "@/lib/tower";

export const dynamic = "force-dynamic";

export async function POST() {
  await withStore((store) => {
    if (store.settings.mode === "lights") cycleLightEffect(store);
    else cycleDeskTask(store, getToday());
  });
  return NextResponse.json(await deskState());
}

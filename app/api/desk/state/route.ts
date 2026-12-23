import { NextResponse } from "next/server";
import { deskState } from "@/lib/tower";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(await deskState());
}

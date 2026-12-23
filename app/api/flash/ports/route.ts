import { NextResponse } from "next/server";
import { detectBoard } from "@/lib/ports";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(await detectBoard());
}

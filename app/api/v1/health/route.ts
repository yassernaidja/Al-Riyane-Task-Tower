import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ ok: true, name: "Alriyane Task Tower", version: "1.0.0" });
}

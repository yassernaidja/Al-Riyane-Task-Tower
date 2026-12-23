import { access } from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const files = ["bootloader.bin", "partitions.bin", "boot_app0.bin", "firmware.bin"];

export async function GET() {
  const ready: Record<string, boolean> = {};
  for (const file of files) {
    try {
      await access(path.join(process.cwd(), "public", "firmware", file));
      ready[file] = true;
    } catch {
      ready[file] = false;
    }
  }
  return NextResponse.json({ ok: files.every((file) => ready[file]), files: ready });
}

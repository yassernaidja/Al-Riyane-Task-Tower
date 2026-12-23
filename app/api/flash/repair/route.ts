import { execFile } from "child_process";
import path from "path";
import { promisify } from "util";
import { NextResponse } from "next/server";
import { detectBoard } from "@/lib/ports";

const execFileAsync = promisify(execFile);

export const dynamic = "force-dynamic";

export async function POST() {
  const script = path.join(process.cwd(), "scripts", "repair-c3-driver.ps1");
  try {
    await execFileAsync("powershell.exe", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", script], { windowsHide: true, timeout: 30000 });
  } catch {
    try {
      await execFileAsync("powershell.exe", [
        "-NoProfile",
        "-Command",
        `Start-Process powershell -Verb RunAs -Wait -ArgumentList '-NoProfile -ExecutionPolicy Bypass -File "${script.replace(/\\/g, "\\\\")}"'`,
      ], { windowsHide: false, timeout: 120000 });
    } catch (error) {
      return NextResponse.json({
        ok: false,
        error: error instanceof Error ? error.message : "Windows needs permission to switch the USB driver.",
        board: await detectBoard(),
      }, { status: 500 });
    }
  }
  return NextResponse.json({ ok: true, board: await detectBoard() });
}

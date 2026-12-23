import { execFile } from "child_process";
import { access } from "fs/promises";
import path from "path";
import { promisify } from "util";
import { NextResponse } from "next/server";

const execFileAsync = promisify(execFile);

export const dynamic = "force-dynamic";

async function esptoolPath() {
  const candidates = [
    path.join(process.env.USERPROFILE || "", ".platformio", "packages", "tool-esptoolpy", "esptool.py"),
    "esptool.py",
  ];
  for (const candidate of candidates) {
    try {
      if (candidate === "esptool.py") return candidate;
      await access(candidate);
      return candidate;
    } catch {
      // keep looking
    }
  }
  return candidates[0];
}

export async function POST(request: Request) {
  const body = await request.json();
  const port = String(body.port || "");
  if (!/^COM\d+$/i.test(port)) return NextResponse.json({ ok: false, error: "Pick a COM port first." }, { status: 400 });

  const firmware = path.join(process.cwd(), "public", "firmware");
  const tool = await esptoolPath();
  const args = [
    tool,
    "--chip", "esp32c3",
    "--port", port.toUpperCase(),
    "--baud", "460800",
    "write_flash",
    "0x0", path.join(firmware, "bootloader.bin"),
    "0x8000", path.join(firmware, "partitions.bin"),
    "0xe000", path.join(firmware, "boot_app0.bin"),
    "0x10000", path.join(firmware, "firmware.bin"),
  ];

  try {
    const { stdout, stderr } = await execFileAsync("python", args, { windowsHide: true, timeout: 120000, maxBuffer: 1024 * 1024 });
    return NextResponse.json({ ok: true, log: `${stdout}\n${stderr}`.trim() });
  } catch (error) {
    const err = error as { stdout?: string; stderr?: string; message?: string };
    return NextResponse.json({ ok: false, error: err.stderr || err.stdout || err.message || "Flash failed" }, { status: 500 });
  }
}

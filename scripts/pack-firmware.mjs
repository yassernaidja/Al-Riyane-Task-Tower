import { copyFile, mkdir, access } from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import os from "os";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const build = path.join(root, "firmware", ".pio", "build", "esp32-c3-supermini");
const out = path.join(root, "public", "firmware");

async function findBootApp0() {
  const home = os.homedir();
  const candidates = [
    path.join(home, ".platformio", "packages", "framework-arduinoespressif32", "tools", "partitions", "boot_app0.bin"),
    path.join(root, "firmware", ".pio", "packages", "framework-arduinoespressif32", "tools", "partitions", "boot_app0.bin"),
  ];
  for (const candidate of candidates) {
    try {
      await access(candidate);
      return candidate;
    } catch {
      // keep looking
    }
  }
  throw new Error("boot_app0.bin not found");
}

await mkdir(out, { recursive: true });
await copyFile(path.join(build, "bootloader.bin"), path.join(out, "bootloader.bin"));
await copyFile(path.join(build, "partitions.bin"), path.join(out, "partitions.bin"));
await copyFile(path.join(build, "firmware.bin"), path.join(out, "firmware.bin"));
await copyFile(await findBootApp0(), path.join(out, "boot_app0.bin"));
console.log("Packed firmware into public/firmware");

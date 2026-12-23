const ESPRESSIF_VID = 0x303a;
const FLASH_FILES = [
  { name: "bootloader.bin", address: 0x0 },
  { name: "partitions.bin", address: 0x8000 },
  { name: "boot_app0.bin", address: 0xe000 },
  { name: "firmware.bin", address: 0x10000 },
] as const;

export function serialSupported() {
  return typeof navigator !== "undefined" && "serial" in navigator;
}

export function portLabel(port: SerialPort) {
  const info = port.getInfo();
  const vid = info.usbVendorId?.toString(16).padStart(4, "0") ?? "----";
  const pid = info.usbProductId?.toString(16).padStart(4, "0") ?? "----";
  return `USB ${vid}:${pid}`;
}

export function isEspressifPort(port: SerialPort) {
  return port.getInfo().usbVendorId === ESPRESSIF_VID;
}

export async function listGrantedPorts() {
  if (!serialSupported()) return [];
  const ports = await navigator.serial.getPorts();
  const espressif = ports.filter(isEspressifPort);
  return espressif.length ? espressif : ports;
}

export async function requestBoardPort(allPorts = false) {
  if (!serialSupported()) throw new Error("Web Serial is not available");
  return navigator.serial.requestPort(allPorts ? undefined : { filters: [{ usbVendorId: ESPRESSIF_VID }] });
}

function toBinaryString(buffer: ArrayBuffer) {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return binary;
}

async function readFirmware(name: string) {
  const response = await fetch(`/firmware/${name}`, { cache: "no-store", credentials: "same-origin" });
  if (!response.ok) throw new Error(`Could not read ${name}`);
  return toBinaryString(await response.arrayBuffer());
}

export async function flashBoard(
  port: SerialPort,
  onLog: (line: string) => void,
  onProgress: (value: number) => void,
) {
  const { ESPLoader, Transport } = await import("esptool-js");
  const files = [];
  for (const file of FLASH_FILES) {
    files.push({ data: await readFirmware(file.name), address: file.address });
  }

  const transport = new Transport(port, true);
  const loader = new ESPLoader({
    transport,
    baudrate: 460800,
    romBaudrate: 115200,
    terminal: {
      clean() {
        onLog("");
      },
      writeLine(data: string) {
        onLog(data);
      },
      write(data: string) {
        onLog(data);
      },
    },
  });

  try {
    const chip = await loader.main();
    onLog(chip);
    await loader.writeFlash({
      fileArray: files,
      flashSize: "keep",
      flashMode: "keep",
      flashFreq: "keep",
      eraseAll: false,
      compress: true,
      reportProgress(fileIndex, written, total) {
        const fileShare = 100 / files.length;
        onProgress(Math.round(fileIndex * fileShare + (written / Math.max(total, 1)) * fileShare));
      },
    });
    await loader.after("hard_reset");
    onProgress(100);
  } finally {
    await transport.disconnect().catch(() => undefined);
  }
}

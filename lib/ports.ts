import { execFile } from "child_process";
import { promisify } from "util";

const execFileAsync = promisify(execFile);

export type DetectedPort = {
  path: string;
  name: string;
  kind: "esp32" | "serial";
};

export type BoardState = {
  connected: boolean;
  serialReady: boolean;
  driverProblem: boolean;
  ports: DetectedPort[];
  detail: string;
};

async function powershell(command: string) {
  const { stdout } = await execFileAsync("powershell.exe", ["-NoProfile", "-Command", command], { windowsHide: true, timeout: 15000 });
  return stdout.trim();
}

export async function detectBoard(): Promise<BoardState> {
  if (process.platform !== "win32") {
    return { connected: false, serialReady: false, driverProblem: false, ports: [], detail: "Flash the SuperMini from the local Windows Task Tower desk." };
  }

  const raw = await powershell(`
    $ports = @()
    Get-CimInstance Win32_SerialPort | ForEach-Object { $ports += [pscustomobject]@{ path = $_.DeviceID; name = $_.Name } }
    $devices = @(Get-PnpDevice -PresentOnly | Where-Object { $_.InstanceId -match 'VID_303A&PID_1001' })
    $adb = @($devices | Where-Object { $_.InstanceId -match 'MI_00' -and ($_.FriendlyName -match 'ADB' -or $_.Class -eq 'AndroidUsbDeviceClass') })
    [pscustomobject]@{
      connected = $devices.Count -gt 0
      adb = $adb.Count -gt 0
      ports = $ports
    } | ConvertTo-Json -Compress
  `);

  const parsed = JSON.parse(raw || "{}") as { connected?: boolean; adb?: boolean; ports?: Array<{ path: string; name: string }> | { path: string; name: string } };
  const portList = Array.isArray(parsed.ports) ? parsed.ports : parsed.ports ? [parsed.ports] : [];
  const ports = portList
    .filter((port) => port?.path)
    .map((port) => ({
      path: port.path,
      name: port.name || port.path,
      kind: /303A|Serial|JTAG|USB/i.test(port.name) ? "esp32" as const : "serial" as const,
    }));

  const connected = Boolean(parsed.connected);
  const driverProblem = Boolean(parsed.adb) && ports.length === 0;
  const serialReady = ports.length > 0;
  let detail = "Plug the ESP32-C3 SuperMini into USB.";
  if (driverProblem) detail = "The SuperMini is connected, but Windows installed the Android ADB driver, so no COM port exists yet.";
  else if (serialReady) detail = `Ready on ${ports.map((port) => port.path).join(", ")}.`;
  else if (connected) detail = "The SuperMini is connected. Waiting for a COM port.";

  return { connected, serialReady, driverProblem, ports, detail };
}

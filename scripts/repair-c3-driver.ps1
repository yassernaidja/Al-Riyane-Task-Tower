$ErrorActionPreference = "Stop"
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public class DriverUpdate {
  [DllImport("newdev.dll", CharSet=CharSet.Auto, SetLastError=true)]
  public static extern bool UpdateDriverForPlugAndPlayDevices(IntPtr hwndParent, string HardwareId, string FullInfPath, uint InstallFlags, out bool bRebootRequired);
}
"@
$reboot = $false
$ok = [DriverUpdate]::UpdateDriverForPlugAndPlayDevices([IntPtr]::Zero, "USB\VID_303A&PID_1001&MI_00", "C:\Windows\INF\usbser.inf", 1, [ref]$reboot)
if (-not $ok) {
  $code = [Runtime.InteropServices.Marshal]::GetLastWin32Error()
  Write-Error "Driver update failed with Win32 error $code"
}
Write-Output "USB serial driver installed. Reboot required: $reboot"

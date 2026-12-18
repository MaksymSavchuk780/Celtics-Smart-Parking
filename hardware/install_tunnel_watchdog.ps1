#Requires -RunAsAdministrator
# Keep celticssmartparking.tech reachable. After the PC sleeps, the Cloudflared service can keep running
# without a tunnel connection, and the site shows Cloudflare error 1033 (HTTP 530).
# Run once in an elevated PowerShell: powershell -ExecutionPolicy Bypass -File hardware\install_tunnel_watchdog.ps1
$dir = "$env:ProgramData\celtics"
New-Item -ItemType Directory -Force $dir | Out-Null
$check = "$dir\tunnel_watchdog.ps1"
@'
# Restart Cloudflared only for a tunnel error: 502 means Docker is down, no answer means the internet is down.
try {
    Invoke-WebRequest https://celticssmartparking.tech/ -UseBasicParsing -TimeoutSec 15 | Out-Null
} catch {
    if ($_.Exception.Response -and [int]$_.Exception.Response.StatusCode -eq 530) { Restart-Service Cloudflared -Force }
}
'@ | Set-Content $check -Encoding ascii

$action = New-ScheduledTaskAction -Execute powershell.exe -Argument "-NoProfile -ExecutionPolicy Bypass -File `"$check`""
# Every 2 minutes, so the site is back within about 2 minutes of the PC waking up.
$trigger = New-ScheduledTaskTrigger -Once -At (Get-Date) -RepetitionInterval (New-TimeSpan -Minutes 2)
$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -ExecutionTimeLimit (New-TimeSpan -Minutes 1) -MultipleInstances IgnoreNew
Register-ScheduledTask -TaskName "Celtics Tunnel Watchdog" -Action $action -Trigger $trigger -Settings $settings -User SYSTEM -RunLevel Highest -Force | Out-Null

Restart-Service Cloudflared -Force
"Cloudflared restarted. Watchdog installed. Remove with: Unregister-ScheduledTask 'Celtics Tunnel Watchdog'"

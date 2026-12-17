# Start the Arduino serial bridge in the background at every Windows logon.
# Run once from the repository root: powershell -ExecutionPolicy Bypass -File hardware\install_autostart.ps1
$root = Split-Path $PSScriptRoot -Parent
$pythonw = Join-Path $root ".venv\Scripts\pythonw.exe"
if (-not (Test-Path $pythonw)) { throw "Create the venv first: python -m venv .venv; .venv\Scripts\pip install pyserial" }

$action = New-ScheduledTaskAction -Execute $pythonw -Argument "`"$root\hardware\serial_bridge.py`"" -WorkingDirectory $root
$trigger = New-ScheduledTaskTrigger -AtLogOn -User $env:USERNAME
$settings = New-ScheduledTaskSettingsSet -ExecutionTimeLimit 0 -RestartCount 999 -RestartInterval (New-TimeSpan -Minutes 1) -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
Register-ScheduledTask -TaskName "Celtics Arduino Bridge" -Action $action -Trigger $trigger -Settings $settings -Force | Out-Null
Start-ScheduledTask -TaskName "Celtics Arduino Bridge"

# Docker Desktop brings the site back: the compose services use restart: unless-stopped.
# It needs its own task, because a task runs its actions in sequence and the bridge never exits.
$docker = "$env:ProgramFiles\Docker\Docker\Docker Desktop.exe"
if (Test-Path $docker) {
    Register-ScheduledTask -TaskName "Celtics Docker Desktop" -Action (New-ScheduledTaskAction -Execute $docker) -Trigger $trigger -Settings $settings -Force | Out-Null
    Start-ScheduledTask -TaskName "Celtics Docker Desktop"
}
"Installed. Remove with: Unregister-ScheduledTask 'Celtics Arduino Bridge','Celtics Docker Desktop'"

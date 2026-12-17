# Start the Arduino serial bridge in the background at every Windows logon.
# Run once from the repository root: powershell -ExecutionPolicy Bypass -File hardware\install_autostart.ps1
$root = Split-Path $PSScriptRoot -Parent
$pythonw = Join-Path $root ".venv\Scripts\pythonw.exe"
if (-not (Test-Path $pythonw)) { throw "Create the venv first: python -m venv .venv; .venv\Scripts\pip install pyserial" }

$action = @(New-ScheduledTaskAction -Execute $pythonw -Argument "`"$root\hardware\serial_bridge.py`"" -WorkingDirectory $root)
# Docker Desktop brings the site back too: the compose services use restart: unless-stopped.
$docker = "$env:ProgramFiles\Docker\Docker\Docker Desktop.exe"
if (Test-Path $docker) { $action += New-ScheduledTaskAction -Execute $docker }
$trigger = New-ScheduledTaskTrigger -AtLogOn -User $env:USERNAME
$settings = New-ScheduledTaskSettingsSet -ExecutionTimeLimit 0 -RestartCount 999 -RestartInterval (New-TimeSpan -Minutes 1) -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
Register-ScheduledTask -TaskName "Celtics Arduino Bridge" -Action $action -Trigger $trigger -Settings $settings -Force | Out-Null
Start-ScheduledTask -TaskName "Celtics Arduino Bridge"
"Installed. Remove with: Unregister-ScheduledTask 'Celtics Arduino Bridge'"

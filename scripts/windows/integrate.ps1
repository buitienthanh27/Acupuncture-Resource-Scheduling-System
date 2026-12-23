# Installed copy only. No machine changes without -Register. The application and backup directories are separate.
[CmdletBinding()]
param([switch]$Register)
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
$root = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..\..')).Path
$program = (Resolve-Path -LiteralPath (Join-Path $root '..\..')).Path
$ref = Get-Content -LiteralPath (Join-Path $root 'station.ref') -Raw | ConvertFrom-Json
$desk = Get-Content -LiteralPath (Join-Path $ref.directory 'desk.json') -Raw | ConvertFrom-Json
$monitor = Get-Content -LiteralPath (Join-Path $ref.directory 'monitor.json') -Raw | ConvertFrom-Json
$pg = Join-Path $root 'runtime\postgresql\18\bin\pg_ctl.exe'
$node = Join-Path $root 'runtime\node\node.exe'
$job = Join-Path $PSScriptRoot 'daily-task.mjs'
$exe = Join-Path $program 'ClinicFlow.exe'
$service = 'ClinicFlowPG18'
foreach ($p in @($pg,$node,$job,$exe,(Join-Path $desk.data 'PG_VERSION'),(Join-Path $desk.directory 'enabled'))) {
  if (!(Test-Path -LiteralPath $p -PathType Leaf)) {throw 'Missing installation files'}
}
foreach ($dir in @($desk.target,$desk.directory,$desk.data)) {
  if ((Get-Content -LiteralPath (Join-Path $dir 'dataset.id') -Raw).Trim() -ne $ref.datasetId) {throw 'Wrong dataset'}
}
if ($desk.datasetId -ne $ref.datasetId -or $desk.systemIdentifier -ne $ref.systemIdentifier -or
    $monitor.systemIdentifier -ne $ref.systemIdentifier -or $monitor.datasetId -ne $ref.datasetId -or $monitor.target -ne $desk.target) {throw 'Binding mismatch'}
if ((Get-TimeZone).Id -ne 'SE Asia Standard Time') {throw 'Expected Asia/Ho_Chi_Minh'}
$control = Join-Path $root 'runtime\postgresql\18\bin\pg_controldata.exe'
$cluster = & $control $desk.data
$expectedId = '^Database system identifier:\s*' + [regex]::Escape($ref.systemIdentifier) + '\s*' + [char]36
if ($LASTEXITCODE -ne 0 -or !($cluster -match $expectedId)) {throw 'Wrong PostgreSQL cluster'}
$taskNames = @('ClinicFlow-Daily','ClinicFlow-Watch','ClinicFlow-Replicate')
if (!$Register) {Write-Output 'PASS Windows binding and task paths. No registration requested.'; return}
if (![Security.Principal.WindowsPrincipal]::new([Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {throw 'Elevation required'}
if (Get-Service -Name $service -ErrorAction SilentlyContinue) {throw 'Service name occupied'}
if (Get-Process -Name ClinicFlow -ErrorAction SilentlyContinue) {throw 'Exit ClinicFlow including its tray first'}
if (Test-Path -LiteralPath (Join-Path $desk.data 'postmaster.pid')) {throw 'Cluster already active'}
foreach ($key in $taskNames) {
  if (Get-ScheduledTask -TaskName $key -ErrorAction SilentlyContinue) {throw 'Task name occupied'}
}
$identity='NT AUTHORITY\LocalService'
$runKey='HKCU:\Software\Microsoft\Windows\CurrentVersion\Run'
. (Join-Path $PSScriptRoot 'registration-state.ps1')
Assert-ClinicDeskAccount
if (Read-ClinicStartup) {throw 'Startup entry occupied'}
function Grant-StationAccess([string]$Directory, [string]$Grant) {
  & "$env:SystemRoot\System32\icacls.exe" $Directory /grant ('*S-1-5-19:(OI)(CI)'+$Grant) | Out-Null
  if ($LASTEXITCODE -ne 0) {throw 'Cannot grant service access'}
}
Grant-StationAccess $program 'RX'
foreach ($dir in @($desk.data,$desk.directory,$desk.target)) {Grant-StationAccess $dir 'M'}
& (Join-Path $PSScriptRoot 'private-access.ps1') -Profile $desk.directory
$principal=New-ScheduledTaskPrincipal -UserId 'S-1-5-19' -LogonType ServiceAccount -RunLevel Limited
$policy=New-ScheduledTaskSettingsSet -StartWhenAvailable -MultipleInstances IgnoreNew -RestartCount 12 -RestartInterval (New-TimeSpan -Minutes 5) -ExecutionTimeLimit ([TimeSpan]::Zero) -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
function Add-StationTask([string]$Name, [string]$JobMode, [object[]]$Triggers) {
  $action=New-ScheduledTaskAction -Execute $node -Argument ('"'+$job+'" '+$JobMode) -WorkingDirectory $root
  Register-ScheduledTask -TaskName $Name -Action $action -Trigger $Triggers -Settings $policy -Principal $principal | Out-Null
}
& $pg register -N $service -D $desk.data -U $identity -S auto
if ($LASTEXITCODE -ne 0) {throw 'Service registration failed'}
Start-Service -Name $service
$boot=New-ScheduledTaskTrigger -AtStartup
$midnight=New-ScheduledTaskTrigger -Daily -At '00:00'
Add-StationTask $taskNames[0] 'daily' @($midnight,$boot)
Add-StationTask $taskNames[1] 'watch' @($boot)
$minute=New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) -RepetitionInterval (New-TimeSpan -Minutes 1)
Add-StationTask $taskNames[2] 'replicate' @($minute)
New-ItemProperty -LiteralPath $runKey -Name ClinicFlow -PropertyType String -Value ('"'+$exe+'"') | Out-Null
Start-ScheduledTask -TaskName $taskNames[1]
Start-ScheduledTask -TaskName $taskNames[0]
Write-Output 'Service and task registration issued. Check execution evidence separately.'

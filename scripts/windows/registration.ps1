# The technician invokes this only for a bound ClinicFlow installation.
[CmdletBinding()]
param(
  [Parameter(Mandatory)][ValidateSet('inspect','suspend','resume','remove')][string]$Action,
  [Parameter(Mandatory)][string]$Program,
  [Parameter(Mandatory)][string]$Profile
)
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
$programPath = (Resolve-Path -LiteralPath $Program).Path
$profilePath = (Resolve-Path -LiteralPath $Profile).Path
$app = Join-Path $programPath 'resources\app'
$ref = Get-Content -LiteralPath (Join-Path $app 'station.ref') -Raw | ConvertFrom-Json
$desk = Get-Content -LiteralPath (Join-Path $profilePath 'desk.json') -Raw | ConvertFrom-Json
if ($ref.directory -ne $profilePath -or $desk.directory -ne $profilePath -or
    $desk.datasetId -ne $ref.datasetId -or $desk.systemIdentifier -ne $ref.systemIdentifier) {throw 'Wrong station'}
foreach ($p in @($desk.directory,$desk.data,$desk.target)) {
  if ((Get-Content -LiteralPath (Join-Path $p 'dataset.id') -Raw).Trim() -ne $ref.datasetId) {throw 'Wrong dataset'}
}
$serviceName = 'ClinicFlowPG18'
$service = Get-CimInstance -ClassName Win32_Service -Filter "Name = 'ClinicFlowPG18'"
$pg = Join-Path $app 'runtime\postgresql\18\bin\pg_ctl.exe'
$node = Join-Path $app 'runtime\node\node.exe'
$job = Join-Path $app 'scripts\windows\daily-task.mjs'
$exe = Join-Path $programPath 'ClinicFlow.exe'
$launchValue = '"' + $exe + '"'
$startKey = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run'
. (Join-Path $PSScriptRoot 'registration-state.ps1')
$registeredStart = Read-ClinicStartup
if ($registeredStart -and $registeredStart -ne $launchValue) {throw 'Startup belongs to another installation'}

if ($service) {
  $cmd = $service.PathName
  $validExe = $cmd.StartsWith('"' + $pg + '" ', [StringComparison]::OrdinalIgnoreCase)
  $validPath = $cmd -match ('(?:^|\s)-D\s+"?' + [regex]::Escape($desk.data) + '(?:"\s|"$|\s|$)')
  if (!$validExe -or !$validPath -or $cmd -notmatch '(?:^|\s)runservice(?:\s|$)' -or
      $service.StartName -ne 'NT AUTHORITY\LocalService') {throw 'The service is not owned by this installation'}
}
$actions = [ordered]@{'ClinicFlow-Daily'='daily';'ClinicFlow-Watch'='watch';'ClinicFlow-Replicate'='replicate'}
$ownedTasks = @()
foreach ($name in $actions.Keys) {
  $task = Get-ScheduledTask -TaskPath '\' -TaskName $name -ErrorAction SilentlyContinue
  if (!$task) {continue}
  if (@($task.Actions).Count -ne 1 -or $task.Actions[0].Execute -ne $node -or
      $task.Actions[0].Arguments -ne ('"' + $job + '" ' + $actions[$name]) -or
      $task.Actions[0].WorkingDirectory -ne $app) {throw 'A task belongs to another installation'}
  $ownedTasks += $name
}
$isRunning = @(Get-Process -Name ClinicFlow -ErrorAction SilentlyContinue).Count -gt 0
if ($Action -eq 'inspect') {
  [pscustomobject]@{ service = [bool]$service; tasks = $ownedTasks.Count; startup = [bool]$registeredStart; appRunning = $isRunning } | ConvertTo-Json -Compress
  return
}
if (![Security.Principal.WindowsPrincipal]::new([Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {throw 'Elevation required'}
if ($isRunning) {throw 'Exit ClinicFlow from the tray before maintenance'}
if ($Action -eq 'resume') {
  if (!$service -or $ownedTasks.Count -lt 2 -or !$registeredStart) {throw 'Incomplete station registration'}
  Set-Service -Name $serviceName -StartupType Automatic
  Start-Service -Name $serviceName
  foreach ($name in $ownedTasks) { Enable-ScheduledTask -TaskName $name -TaskPath '\' | Out-Null }
  Start-ScheduledTask -TaskName 'ClinicFlow-Watch' -TaskPath '\'
  Start-ScheduledTask -TaskName 'ClinicFlow-Daily' -TaskPath '\'
  return
}
# Disable triggers and let any backup already in progress complete before touching the runtime.
$scheduler=New-Object -ComObject 'Schedule.Service'
$scheduler.Connect()
$folder=$scheduler.GetFolder('\')
foreach ($name in $ownedTasks) { Disable-ScheduledTask -TaskName $name -TaskPath '\' | Out-Null }
foreach ($name in $ownedTasks) {
  $task=$folder.GetTask($name)
  if ($name -eq 'ClinicFlow-Watch' -and $task.GetInstances(0).Count) {
    Stop-ScheduledTask -TaskName $name -TaskPath '\'
  }
  $until=[DateTime]::UtcNow.AddSeconds(30)
  while($task.GetInstances(0).Count -and [DateTime]::UtcNow -lt $until){ Start-Sleep -Milliseconds 500 }
  if($task.GetInstances(0).Count){throw 'A ClinicFlow task is still running. Its files and PostgreSQL were not stopped.'}
}
if ($service) {
  Set-Service -Name $serviceName -StartupType Disabled
  if ((Get-Service -Name $serviceName).Status -ne 'Stopped') { Stop-Service -Name $serviceName }
  (Get-Service -Name $serviceName).WaitForStatus('Stopped',[TimeSpan]::FromSeconds(45))
}
if ($Action -eq 'remove') {
  foreach ($name in $ownedTasks) { Unregister-ScheduledTask -TaskName $name -TaskPath '\' -Confirm:$false }
  if ($service) {
    & $pg unregister -N $serviceName
    if ($LASTEXITCODE -ne 0) {throw 'Service removal failed'}
  }
  if ($registeredStart) { Remove-ItemProperty -LiteralPath $startKey -Name ClinicFlow }
}

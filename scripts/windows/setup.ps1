# Entry point for the verified offline package. Check is read-only apart from a write probe.
[CmdletBinding()]
param(
  [Parameter(Mandatory)][ValidateSet('Check','CheckAccount','Install')][string]$Action,
  [Parameter(Mandatory)][string]$ProfileFile,
  [Parameter(Mandatory)][ValidatePattern('^[a-f0-9]{64}$')][string]$ManifestHash
)
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..\..')).Path
$node = Join-Path $root 'runtime\node\node.exe'
$setup = Join-Path $PSScriptRoot 'install.mjs'
. (Join-Path $PSScriptRoot 'registration-state.ps1')

if ($Action -ne 'Check') {
  if (![Security.Principal.WindowsPrincipal]::new([Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {throw 'Elevation required'}
  Assert-ClinicDeskAccount
  if ($Action -eq 'CheckAccount') {return}
  if ((Get-TimeZone).Id -ne 'SE Asia Standard Time') {throw 'Expected Asia/Ho_Chi_Minh'}
  if (Get-Process -Name ClinicFlow -ErrorAction SilentlyContinue) {throw 'Exit ClinicFlow from the tray first'}
  if (Get-Service -Name ClinicFlowPG18 -ErrorAction SilentlyContinue) {throw 'The service name is already in use'}
  foreach ($name in @('ClinicFlow-Daily','ClinicFlow-Watch','ClinicFlow-Replicate')) {
    if (Get-ScheduledTask -TaskName $name -TaskPath '\' -ErrorAction SilentlyContinue) {throw 'A ClinicFlow task name is already in use'}
  }
  if (Read-ClinicStartup) {throw 'The startup slot is already in use'}
}
$mode = if ($Action -eq 'Install') {'initialize-station'} else {'check'}
& $node $setup $mode $ProfileFile $ManifestHash
if ($LASTEXITCODE -ne 0) {throw 'Preflight or provisioning failed'}
if ($Action -eq 'Install') {
  & (Join-Path $PSScriptRoot 'integrate.ps1') -Register
  Write-Output 'Ready for the Owner to complete local handover.'
}

# Source pattern: Smart Weighbridge standalone-installer.nsh customInit.
# An OS file handle serializes maintenance and releases the lock on process exit.
[CmdletBinding()]
param(
  [Parameter(Mandatory)][ValidateSet('upgrade','uninstall','reattach','repair')][string]$Action,
  [Parameter(Mandatory)][string]$Program,
  [Parameter(Mandatory)][string]$Profile,
  [Parameter(Mandatory)][ValidatePattern('^[a-f0-9]{64}$')][string]$ManifestHash
)
$ErrorActionPreference = 'Stop'
if (![Security.Principal.WindowsPrincipal]::new([Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {throw 'Elevation required'}
. (Join-Path $PSScriptRoot 'registration-state.ps1')
Assert-ClinicDeskAccount
$full = (Resolve-Path -LiteralPath $Profile).Path
if ($full -notmatch '^[a-z]:\\' -or !(Test-Path -LiteralPath (Join-Path $full 'installation.json') -PathType Leaf)) {throw 'Unknown local installation'}
$item = Get-Item -LiteralPath $full
while ($item) {
  if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) {throw 'A junction is not an installation profile'}
  $item = $item.Parent
}
$lock = [IO.File]::Open((Join-Path $full 'maintenance.lock'),[IO.FileMode]::OpenOrCreate,[IO.FileAccess]::ReadWrite,[IO.FileShare]::None)
try {
  $node = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..\..\runtime\node\node.exe')).Path
  & $node (Join-Path $PSScriptRoot 'manage.mjs') $Action $Program $full $ManifestHash
  if ($LASTEXITCODE -ne 0) {throw 'Station maintenance failed'}
} finally { $lock.Dispose() }

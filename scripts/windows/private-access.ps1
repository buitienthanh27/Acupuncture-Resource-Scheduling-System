# Applied only to a verified station by the elevated installer or maintenance entry point.
[CmdletBinding()]
param([Parameter(Mandatory)][string]$Profile)
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
$administrators = [Security.Principal.SecurityIdentifier]::new('S-1-5-32-544')
$system = [Security.Principal.SecurityIdentifier]::new('S-1-5-18')
$service = [Security.Principal.SecurityIdentifier]::new('S-1-5-19')
if (![Security.Principal.WindowsPrincipal]::new([Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole($administrators)) {
  throw 'ELEVATION_REQUIRED'
}
$profileDirectory = (Resolve-Path -LiteralPath $Profile).Path
$private = Join-Path $profileDirectory 'private'
$admin = Join-Path $private 'admin'
foreach ($dir in @($private,$admin)) {
  $item = Get-Item -LiteralPath $dir -Force
  if (!$item.PSIsContainer -or ($item.Attributes -band [IO.FileAttributes]::ReparsePoint)) {throw 'PRIVATE_ACCESS_INVALID'}
}

function Read-Tree([IO.DirectoryInfo]$Entry, [bool]$IncludeService) {
  if ($Entry.Attributes -band [IO.FileAttributes]::ReparsePoint) {throw 'PRIVATE_ACCESS_INVALID'}
  [pscustomobject]@{Entry=$Entry; IncludeService=$IncludeService}
  foreach ($child in (Get-ChildItem -LiteralPath $Entry.FullName -Force)) {
    if ($child.Attributes -band [IO.FileAttributes]::ReparsePoint) {throw 'PRIVATE_ACCESS_INVALID'}
    $allow = $IncludeService -and ($child.FullName -ine $admin)
    if ($child.PSIsContainer) { Read-Tree $child $allow }
    else { [pscustomobject]@{Entry=$child; IncludeService=$allow} }
  }
}
$entries = @(Read-Tree (Get-Item -LiteralPath $private -Force) $true)
# Protect children first so tightening their ancestors does not reintroduce inherited access.
[array]::Reverse($entries)
foreach ($record in $entries) {
  $item = $record.Entry
  $acl = if ($item.PSIsContainer) { [Security.AccessControl.DirectorySecurity]::new() }
    else { [Security.AccessControl.FileSecurity]::new() }
  $acl.SetOwner($administrators)
  $acl.SetAccessRuleProtection($true,$false)
  $inheritance = if ($item.PSIsContainer) { [Security.AccessControl.InheritanceFlags]'ContainerInherit, ObjectInherit' }
    else { [Security.AccessControl.InheritanceFlags]::None }
  foreach ($id in @($administrators,$system)) {
    $acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new($id,'FullControl',$inheritance,'None','Allow'))
  }
  if ($record.IncludeService) {
    $acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new($service,'Modify',$inheritance,'None','Allow'))
  }
  Set-Acl -LiteralPath $item.FullName -AclObject $acl
}

# The desk can update its ordinary files but cannot replace the protected child via the parent.
$desk = [Security.Principal.WindowsIdentity]::GetCurrent().User
$acl = [Security.AccessControl.DirectorySecurity]::new()
$acl.SetOwner($administrators)
$acl.SetAccessRuleProtection($true,$false)
$children = [Security.AccessControl.InheritanceFlags]'ContainerInherit, ObjectInherit'
foreach ($id in @($administrators,$system)) {
  $acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new($id,'FullControl',$children,'None','Allow'))
}
$acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new($service,'Modify',$children,'None','Allow'))
$acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new($desk,'ReadAndExecute, Write','None','None','Allow'))
$acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new($desk,'Modify',$children,'InheritOnly','Allow'))
Set-Acl -LiteralPath $profileDirectory -AclObject $acl

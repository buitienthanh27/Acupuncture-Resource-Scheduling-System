# Live Cloudinary acceptance uses a new synthetic dataset, not data from the installed clinic.
[CmdletBinding(DefaultParameterSetName='prepare')]
param(
  [Parameter(ParameterSetName='prepare',Mandatory)][switch]$PrepareCredential,
  [Parameter(ParameterSetName='run',Mandatory)][switch]$RunFixture,
  [Parameter(Mandatory)][string]$CredentialFile
)
$ErrorActionPreference = 'Stop'
$full = [IO.Path]::GetFullPath($CredentialFile)
if ($PrepareCredential) {
  if (Test-Path -LiteralPath $full) { throw 'The protected credential file already exists. Choose a new file.' }
  $cloudName = Read-Host 'Cloud name của môi trường thử'
  $assetFolder = Read-Host 'Đường dẫn thư mục Cloudinary dành riêng cho dữ liệu giả'
  $apiKey = Read-Host 'API key thử'
  $apiSecret = Read-Host 'API secret thử' -AsSecureString
  if ($cloudName -notmatch '^[a-z0-9][a-z0-9_-]{1,70}$' -or
      $assetFolder -notmatch '^[A-Za-z0-9_-]+(/[A-Za-z0-9_-]+)*$' -or $apiKey -notmatch '^\d+$' -or $apiSecret.Length -lt 10) {
    throw 'Invalid Cloudinary test credential input'
  }
  [pscustomobject]@{ cloudName=$cloudName; assetFolder=$assetFolder; apiKey=$apiKey; apiSecret=$apiSecret } |
    Export-Clixml -LiteralPath $full -NoClobber
  Write-Output 'Saved a Windows-user-protected credential. This file is not part of the release or test evidence.'
  return
}
$source = Import-Clixml -LiteralPath $full
if ($source.apiSecret -isnot [Security.SecureString]) { throw 'The protected API secret is invalid' }
$heap = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($source.apiSecret)
$repo = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..\..')).Path
Push-Location -LiteralPath $repo
try {
  $fields = [ordered]@{ fixtureOnly=$true;folderRole='Contributor';config=[ordered]@{
    cloudName=$source.cloudName;assetFolder=$source.assetFolder;apiKey=$source.apiKey
    apiSecret=[Runtime.InteropServices.Marshal]::PtrToStringBSTR($heap)
  }}
  $fields | ConvertTo-Json -Compress -Depth 4 | & node scripts/windows/test-release.mjs --cloud-live
  if ($LASTEXITCODE -ne 0) { throw 'The Cloudinary fixture did not pass. Inspect the sanitized result.' }
}finally{
  $fields=$null
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($heap)
  Pop-Location
}

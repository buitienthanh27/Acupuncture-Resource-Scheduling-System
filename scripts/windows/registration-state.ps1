function Assert-ClinicDeskAccount {
  $console = (Get-CimInstance -ClassName Win32_ComputerSystem).UserName
  if (!$console) {throw 'DESK_WINDOWS_ACCOUNT_REQUIRED'}
  $consoleSid = [Security.Principal.NTAccount]::new($console).Translate([Security.Principal.SecurityIdentifier])
  if (![Security.Principal.WindowsIdentity]::GetCurrent().User.Equals($consoleSid)) {throw 'DESK_WINDOWS_ACCOUNT_MISMATCH'}
}

function Read-ClinicStartup {
  $run = Get-Item -LiteralPath 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run' -ErrorAction SilentlyContinue
  if ($run) {
    try { $run.GetValue('ClinicFlow', $null, [Microsoft.Win32.RegistryValueOptions]::DoNotExpandEnvironmentNames) }
    finally { $run.Close() }
  }
}

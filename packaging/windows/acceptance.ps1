# Acts only on a designated disposable ClinicFlow acceptance plan. It never removes other applications.
[CmdletBinding()]
param(
  [Parameter(Mandatory)][ValidateSet('Install','ResumeInstall','Collect','Lifecycle','Upgrade','PackageLifecycle','Nightly','RestartService','Remove','Reattach')][string]$Action,
  [Parameter(Mandatory)][string]$PlanFile,
  [string]$MaintenanceRelease,
  [string]$VerifiedPayload
)
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
$path = (Resolve-Path -LiteralPath $PlanFile).Path
$root = Split-Path -Parent $path
$plan = Get-Content -LiteralPath $path -Raw | ConvertFrom-Json
if ($plan.purpose -ne 'ClinicFlow disposable acceptance on a designated Windows PC' -or
    $plan.root -ne $root -or (Split-Path -Leaf $root) -notmatch '^pc-acceptance-[A-Za-z0-9]{6}$') {
  throw 'An isolated acceptance plan is required'
}
$p = Get-Content -LiteralPath (Join-Path $root 'setup.json') -Raw | ConvertFrom-Json
$program = Join-Path $root 'program'
$profile = Join-Path $root 'profile'
if ($plan.program -ne $program -or $plan.profileFile -ne (Join-Path $root 'setup.json') -or
    $p.directory -ne $profile -or $p.data -ne (Join-Path $root 'data') -or
    $p.target -ne (Join-Path $root 'archive')) { throw 'Acceptance paths changed' }
$rootItem = Get-Item -LiteralPath $root
while ($rootItem) {
  if ($rootItem.Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'Reparse point in the acceptance path' }
  $rootItem = $rootItem.Parent
}
foreach ($sub in @($p.directory,$p.data,$p.target,$program)) {
  if (Test-Path -LiteralPath $sub) {
    if ((Get-Item -LiteralPath $sub).Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'Reparse point in the acceptance path' }
  }
}

$evidence = Join-Path $root ('evidence-' + $Action.ToLowerInvariant() + '-' + [guid]::NewGuid() + '.json')
$result = [ordered]@{ action=$Action; began=[DateTimeOffset]::UtcNow.ToString('o'); machineBuild=[Environment]::OSVersion.Version.Build
  installerSha256=$plan.installerSha256; manifestSha256=$plan.manifestSha256; result='Failed'; cleanWindows=$false }
$serviceName = 'ClinicFlowPG18'
$tsk = @('ClinicFlow-Daily','ClinicFlow-Watch','ClinicFlow-Replicate')
$owned = Join-Path $program 'resources\app\scripts\windows\registration.ps1'
$runKey = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run'
function Read-ClinicStartup {
  $run = Get-Item -LiteralPath 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run' -ErrorAction SilentlyContinue
  if ($run) {
    try { $run.GetValue('ClinicFlow', $null, [Microsoft.Win32.RegistryValueOptions]::DoNotExpandEnvironmentNames) }
    finally { $run.Close() }
  }
}
function Read-OptionalJson([string]$File) {
  if (Test-Path -LiteralPath $File -PathType Leaf) { Get-Content -LiteralPath $File -Raw | ConvertFrom-Json }
}
function Get-OwnedRegistration {
  if (!(Test-Path -LiteralPath $owned -PathType Leaf)) { throw 'Test installation missing' }
  & $owned -Action inspect -Program $program -Profile $profile | ConvertFrom-Json
}
function Start-Setup([string]$Mode,[string]$SetupProfile) {
  $installer=$plan.installer
  $expectedSha=$plan.installerSha256
  if ($MaintenanceRelease) {
    $alternate=Get-Content -LiteralPath $MaintenanceRelease -Raw | ConvertFrom-Json
    if($alternate.mode -ne 'release' -or $alternate.manifest -ne $plan.manifestSha256 -or
       $alternate.sha256 -notmatch '^[a-f0-9]{64}$') {throw 'Different payload is outside the lab lifecycle test'}
    $installer=$alternate.filename
    $expectedSha=$alternate.sha256
  }
  $sum=(Get-FileHash -LiteralPath $installer -Algorithm SHA256).Hash.ToLowerInvariant()
  if ($sum -ne $expectedSha) { throw 'Installer checksum not as approved' }
  $args=@('/S',('/MODE='+$Mode),('/PROGRAM="'+$program+'"'),('/PROFILE="'+$SetupProfile+'"'))
  $run=Start-Process -FilePath $installer -ArgumentList $args -WindowStyle Hidden -PassThru
  if (!$run.WaitForExit(480000)) { throw 'Installer still running after the acceptance timeout' }
  $result['installerExit']=$run.ExitCode
  $result['executedInstallerSha256']=$sum
  if ($run.ExitCode -ne 0) { throw 'Installer returned an error' }
}
function Set-EvidenceSnapshot {
  $service=Get-CimInstance -ClassName Win32_Service -Filter "Name = 'ClinicFlowPG18'"
  if ($service) {
    $result['service']=[ordered]@{ status=$service.State; startMode=$service.StartMode; localService=($service.StartName -match '(^|\\)LocalService$') }
  }
  $list=@()
  foreach ($name in $tsk) {
    $job=Get-ScheduledTask -TaskName $name -TaskPath '\' -ErrorAction SilentlyContinue
    if ($job) {
      $info=Get-ScheduledTaskInfo -InputObject $job
      $times=@($job.Triggers | ForEach-Object {$_.StartBoundary})
      $raw=[string]$job.Principal.UserId
      try { $sid=if($raw -match '^S-1-'){ $raw }else{([Security.Principal.NTAccount]::new($raw)).Translate([Security.Principal.SecurityIdentifier]).Value} }
      catch { $sid=$null }
      $list+= [ordered]@{ task=$name; localService=($sid -eq 'S-1-5-19'); logonType=[string]$job.Principal.LogonType
        triggers=@($job.Triggers | ForEach-Object {$_.CimClass.CimClassName}); times=$times; state=[string]$job.State
        lastRun=$info.LastRunTime.ToUniversalTime().ToString('o'); lastResult=$info.LastTaskResult }
    }
  }
  $result['tasks']=$list
  $result['listenerAddresses']=@(Get-NetTCPConnection -LocalPort $p.port -State Listen -ErrorAction SilentlyContinue |
    Select-Object -ExpandProperty LocalAddress -Unique)
  $result['startupRegistered']=((Read-ClinicStartup) -eq ('"'+(Join-Path $program 'ClinicFlow.exe')+'"'))
  $result['usedByAnotherPg']=@(Get-Service | Where-Object {$_.Name -match 'postgres' -and $_.Name -ne $serviceName} |
    Select-Object Name,Status,StartType)
  $result['boot']=(Get-CimInstance Win32_OperatingSystem).LastBootUpTime.ToUniversalTime().ToString('o')
  $result['defaultRoutes']=@(Get-NetRoute -ErrorAction SilentlyContinue | Where-Object DestinationPrefix -In @('0.0.0.0/0','::/0')).Count
  $snapshot=Read-OptionalJson (Join-Path $profile 'status.json')
  $backup=Read-OptionalJson (Join-Path $profile 'archive.json')
  $wait=Read-OptionalJson (Join-Path $profile 'backup-start.json')
  if ($snapshot) { $result['monitor']=[ordered]@{ asOf=$snapshot.asOf; postgres=$snapshot.postgres; disk=$snapshot.disk } }
  if ($backup) { $result['archives']=[ordered]@{ count=@($backup.generations).Count; failed=$backup.failed; last=$backup.asOf } }
  if ($wait) { $result['backupStart']=[ordered]@{ status=$wait.status; at=$wait.at } }
  $result['fixturePgDataPresent']=Test-Path -LiteralPath (Join-Path $p.data 'PG_VERSION')
}
try {
  if ($Action -ne 'Collect' -and ![Security.Principal.WindowsPrincipal]::new(
      [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    throw 'Windows administrator consent is required'
  }
  if ([Environment]::OSVersion.Version.Build -lt 22000 -or ![Environment]::Is64BitOperatingSystem) {
    throw 'Windows 11 x64 is required'
  }
  switch ($Action) {
    'Install' {
      if ((Get-Service $serviceName -ErrorAction SilentlyContinue) -or (Test-Path -LiteralPath $program)) { throw 'There is an existing ClinicFlow installation' }
      foreach ($name in $tsk) { if (Get-ScheduledTask -TaskName $name -TaskPath '\' -ErrorAction SilentlyContinue) { throw 'Task name occupied' } }
      if (Read-ClinicStartup) { throw 'Startup entry occupied' }
      Start-Setup 'install' $plan.profileFile
      $r=Get-OwnedRegistration
      if (!$r.service -or !$r.startup -or $r.tasks -ne 3) { throw 'The service, tasks or startup entry was not registered correctly' }
    }
    'ResumeInstall' {
      if ((Get-Service $serviceName -ErrorAction SilentlyContinue) -or
          (Test-Path -LiteralPath (Join-Path $p.data 'PG_VERSION'))) { throw 'Resume is for an unprovisioned staged program' }
      $releaseFile=Join-Path $program 'release.json'
      if ((Get-FileHash -LiteralPath $releaseFile -Algorithm SHA256).Hash.ToLowerInvariant() -ne $plan.manifestSha256) { throw 'Staged manifest differs' }
      $log=Join-Path $root 'setup-native.log'
      $sys=Join-Path $env:SystemRoot 'System32/WindowsPowerShell/v1.0/powershell.exe'
      $setup=Join-Path $program 'resources/app/scripts/windows/setup.ps1'
      & $sys -NoProfile -NonInteractive -File $setup -Action Install -ProfileFile $plan.profileFile -ManifestHash $plan.manifestSha256 *> $log
      $result['nativeSetupExit']=$LASTEXITCODE
      if ($LASTEXITCODE -ne 0) {throw 'Native setup failed. Inspect the sanitized setup-native.log'}
      $r=Get-OwnedRegistration
      if (!$r.service -or !$r.startup -or $r.tasks -ne 3) { throw 'The service, tasks or startup entry was not registered correctly' }
    }
    'Nightly' {
      $r=Get-OwnedRegistration
      if (!$r.service -or $r.tasks -ne 3) { throw 'No test scheduler registration' }
      $before=Get-ScheduledTaskInfo -TaskName 'ClinicFlow-Daily' -TaskPath '\'
      $result['dailyBefore']=$before.LastRunTime.ToUniversalTime().ToString('o')
      Start-ScheduledTask -TaskName 'ClinicFlow-Daily' -TaskPath '\'
      $deadline=[DateTime]::UtcNow.AddMinutes(4)
      do {
        Start-Sleep -Seconds 2
        $after=Get-ScheduledTaskInfo -TaskName 'ClinicFlow-Daily' -TaskPath '\'
        $job=Get-ScheduledTask -TaskName 'ClinicFlow-Daily' -TaskPath '\'
      } while ([DateTime]::UtcNow -lt $deadline -and ($after.LastRunTime -le $before.LastRunTime -or $job.State -eq 'Running'))
      if ($after.LastRunTime -le $before.LastRunTime -or $job.State -eq 'Running' -or $after.LastTaskResult -ne 0) {
        throw 'Scheduled backup did not finish successfully'
      }
    }
    'RestartService' {
      $r=Get-OwnedRegistration
      if (!$r.service -or $r.appRunning) { throw 'Close the fixture application before restarting its database' }
      Restart-Service -Name $serviceName
      (Get-Service -Name $serviceName).WaitForStatus('Running',[TimeSpan]::FromSeconds(45))
    }
    'Upgrade' {
      $r=Get-OwnedRegistration
      if (!$r.service -or $r.appRunning) { throw 'Close the fixture application before upgrading' }
      $bindingFile=Join-Path $profile 'installation.json'
      $prior=Get-Content -LiteralPath $bindingFile -Raw | ConvertFrom-Json
      if ($prior.release -eq $plan.manifestSha256) { throw 'A distinct new release is required' }
      Start-Setup 'upgrade' $profile
      $r=Get-OwnedRegistration
      $after=Get-Content -LiteralPath $bindingFile -Raw | ConvertFrom-Json
      if (!$r.service -or !$r.startup -or $r.tasks -ne 3 -or $after.release -ne $plan.manifestSha256 -or
          $after.datasetId -ne $prior.datasetId) { throw 'Upgrade registration or binding differs' }
      $result['priorManifestSha256']=$prior.release
      $result['datasetPreserved']=$true
    }
    'Lifecycle' {
      $ownedState=Get-OwnedRegistration
      if (!$ownedState.service -or $ownedState.appRunning) {throw 'Close the fixture window before restarting the test service'}
      function Read-ArchiveProof {
        $index=Read-OptionalJson (Join-Path $profile 'archive.json')
        if(!$index -or $index.failed -or @($index.generations).Count -lt 1){throw 'Verified local archive missing'}
        $hashes=[ordered]@{}
        foreach($item in ($index.generations | Sort-Object id)){
          $id=([guid]$item.id).ToString()
          $hashes[$id]=(Get-FileHash -LiteralPath (Join-Path $p.target ($id+'.enc')) -Algorithm SHA256).Hash
        }
        $hashes
      }
      function Confirm-ArchiveProof($Expected){
        foreach($id in $Expected.Keys){
          $hash=(Get-FileHash -LiteralPath (Join-Path $p.target ($id+'.enc')) -Algorithm SHA256).Hash
          if($hash -ne $Expected[$id]){throw 'A verified archive was changed or removed'}
        }
      }
      $roles=Read-ArchiveProof
      $result['verifiedArchivesBeforeCycle']=@($roles.Keys).Count
      Restart-Service -Name $serviceName
      (Get-Service -Name $serviceName).WaitForStatus('Running',[TimeSpan]::FromSeconds(45))
      $result['restartedFixtureService']=((Get-Service $serviceName).Status -eq 'Running')
      $before=Get-ScheduledTaskInfo -TaskName 'ClinicFlow-Daily' -TaskPath '\'
      Start-ScheduledTask -TaskName 'ClinicFlow-Daily' -TaskPath '\'
      $deadline=[DateTime]::UtcNow.AddMinutes(4)
      do{
        Start-Sleep -Seconds 2
        $after=Get-ScheduledTaskInfo -TaskName 'ClinicFlow-Daily' -TaskPath '\'
        $job=Get-ScheduledTask -TaskName 'ClinicFlow-Daily' -TaskPath '\'
      }while([DateTime]::UtcNow -lt $deadline -and ($after.LastRunTime -le $before.LastRunTime -or $job.State -eq 'Running'))
      if($after.LastRunTime -le $before.LastRunTime -or $after.LastTaskResult -ne 0 -or ((Read-ArchiveProof)|ConvertTo-Json -Compress) -ne ($roles|ConvertTo-Json -Compress)){
        throw 'Scheduled same-day catch-up did not keep exactly the same verified archives'
      }
      $result['scheduledCatchupIdempotent']=$true
      Start-Setup 'uninstall' $profile
      if((Get-Service $serviceName -ErrorAction SilentlyContinue) -or (Read-ClinicStartup) -or
         (Test-Path -LiteralPath $program)){throw 'Removal left the service or the original program slot'}
      Confirm-ArchiveProof $roles
      foreach($name in $tsk){if(Get-ScheduledTask -TaskName $name -TaskPath '\' -ErrorAction SilentlyContinue){throw 'Task still registered'}}
      $result['uninstalledWithoutDataLoss']=$true
      Start-Setup 'reattach' $profile
      $afterAttach=Get-OwnedRegistration
      Confirm-ArchiveProof $roles
      if(!$afterAttach.service -or !$afterAttach.startup -or $afterAttach.tasks -ne 3){
        throw 'Reattach evidence differs'
      }
      $result['reattachedRegistrationAndArchives']=$true
    }
    'PackageLifecycle' {
      if (!$VerifiedPayload) { throw 'Supply the verified offline package pointer' }
      $candidate=Get-Content -LiteralPath $VerifiedPayload -Raw | ConvertFrom-Json
      $pathRoot=(Resolve-Path -LiteralPath $candidate.target).Path
      if ((Split-Path -Parent $pathRoot) -ne (Split-Path -Parent $root) -or
          (Split-Path -Leaf $pathRoot) -notmatch '^win64-[a-f0-9-]{36}$') {throw 'Recovery or system payload is outside the lab workspace'}
      $payloadApp=Join-Path $pathRoot 'resources/app'
      if($candidate.app -ne $payloadApp -or (Get-FileHash -LiteralPath (Join-Path $pathRoot 'release.json') -Algorithm SHA256).Hash.ToLowerInvariant() -ne $candidate.digest) {
        throw 'Payload manifest differs'
      }
      $result['maintenancePayloadSha256']=$candidate.digest
      function Invoke-LabMaintenance([string]$Op){
        $log=Join-Path $root ('maintenance-'+$Op+'-'+[guid]::NewGuid()+'.log')
        & (Join-Path $payloadApp 'scripts/windows/manage.ps1') -Action $Op -Program $program -Profile $profile -ManifestHash $candidate.digest *> $log
        if(!$?){throw ('Maintenance action failed: '+$Op+'. See the protected fixture log.')}
        if((Get-Content -LiteralPath $log -Raw) -notmatch 'Station maintenance completed'){throw ('Maintenance confirmation missing: '+$Op)}
      }
      $initial=Get-OwnedRegistration
      if(!$initial.service -or $initial.appRunning){throw 'The test application must be closed'}
      $binding=Get-Content -LiteralPath (Join-Path $profile 'installation.json') -Raw|ConvertFrom-Json
      $prior=[ordered]@{}
      $index=Read-OptionalJson (Join-Path $profile 'archive.json')
      foreach($g in $index.generations){
        $id=([guid]$g.id).ToString()
        $prior[$id]=(Get-FileHash -LiteralPath (Join-Path $p.target ($id+'.enc')) -Algorithm SHA256).Hash
      }
      if($prior.Count -lt 1){throw 'No verified local generation'}
      function Assert-ArchivePreserved {
        foreach($id in $prior.Keys){
          if((Get-FileHash -LiteralPath (Join-Path $p.target ($id+'.enc')) -Algorithm SHA256).Hash -ne $prior[$id]){
            throw 'An original archive changed'
          }
        }
      }
      if ($binding.release -ne $candidate.digest) {
        Invoke-LabMaintenance upgrade
        Assert-ArchivePreserved
        $result['upgradedFixtureProgram']=$true
      }
      Invoke-LabMaintenance uninstall
      if((Get-Service -Name $serviceName -ErrorAction SilentlyContinue) -or (Read-ClinicStartup) -or
         (Test-Path -LiteralPath $program) -or !(Test-Path -LiteralPath (Join-Path $p.data 'PG_VERSION'))) {
        throw 'Uninstall did not leave the expected isolated state'
      }
      foreach($name in $tsk){if(Get-ScheduledTask -TaskName $name -TaskPath '\' -ErrorAction SilentlyContinue){throw 'Test task still registered'}}
      Assert-ArchivePreserved
      $result['uninstalledWithoutDataLoss']=$true
      Invoke-LabMaintenance reattach
      $new=Get-OwnedRegistration
      if(!$new.service -or !$new.startup -or $new.tasks -ne 3){throw 'Incomplete registration after reattach'}
      Assert-ArchivePreserved
      $current=Get-Content -LiteralPath (Join-Path $profile 'installation.json') -Raw|ConvertFrom-Json
      if($current.datasetId -ne $binding.datasetId -or $current.release -ne $candidate.digest){throw 'Dataset or release changed unexpectedly'}
      $result['reattachedRegistrationAndArchives']=$true
    }
    'Remove' {
      [void](Get-OwnedRegistration)
      Start-Setup 'uninstall' $profile
      if (Test-Path -LiteralPath $program) { throw 'The tested program is still in its slot' }
    }
    'Reattach' { Start-Setup 'reattach' $profile; [void](Get-OwnedRegistration) }
  }
  Set-EvidenceSnapshot
  $result.result='Passed'
}catch{
  $result['error']=$_.Exception.Message
  try{ Set-EvidenceSnapshot }catch{}
  throw
}finally{
  $result['finished']=[DateTimeOffset]::UtcNow.ToString('o')
  [pscustomobject]$result | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath $evidence -Encoding UTF8
  Write-Output $evidence
}

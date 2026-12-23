Unicode true
!include "MUI2.nsh"
!include "nsDialogs.nsh"
!include "FileFunc.nsh"

Name "ClinicFlow"
OutFile "${OUTFILE}"
InstallDir "$PROGRAMFILES64\ClinicFlow"
!ifdef CHECK_BUILD
  RequestExecutionLevel user
!else
  RequestExecutionLevel admin
!endif
SetCompressor zlib
ShowInstDetails show

Var ClinicSetupGuard
Var ClinicSetupProfile
Var ClinicSetupMode
Var ClinicSetupProfileInput
Var ClinicSetupModeInput
Var ClinicSetupOptions

!insertmacro MUI_PAGE_DIRECTORY
Page custom SetupOptions SetupOptionsLeave
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Vietnamese"

; The exclusive CreateFileW handle follows Smart Weighbridge standalone-installer.nsh.
Function .onInit
  ${GetParameters} $ClinicSetupOptions
  ${GetOptions} $ClinicSetupOptions "/PROFILE=" $ClinicSetupProfile
  ${GetOptions} $ClinicSetupOptions "/MODE=" $ClinicSetupMode
  ${GetOptions} $ClinicSetupOptions "/PROGRAM=" $1
  ${If} $1 != ""
    StrCpy $INSTDIR $1
  ${EndIf}
  ${If} $ClinicSetupMode == ""
    StrCpy $ClinicSetupMode "check"
  ${EndIf}
  !ifdef CHECK_BUILD
    StrCpy $ClinicSetupMode "check"
  !endif
  System::Call 'kernel32::CreateFileW(w "$TEMP\ClinicFlow-Setup.lock", i 0xC0000000, i 0, p 0, i 4, i 128, p 0) p .r0'
  StrCpy $ClinicSetupGuard $0
  ${If} $ClinicSetupGuard == -1
    SetErrorLevel 2
    Quit
  ${EndIf}
FunctionEnd

Function SetupOptions
  !insertmacro MUI_HEADER_TEXT "Kiểm tra ClinicFlow" "Chọn thao tác và hồ sơ cài đặt trước khi tiếp tục."
  nsDialogs::Create 1018
  Pop $0
  ${If} $0 == error
    Abort
  ${EndIf}
  ${NSD_CreateLabel} 0 2u 100% 13u "Thao tác"
  Pop $0
  ${NSD_CreateDropList} 0 18u 100% 50u ""
  Pop $ClinicSetupModeInput
  ${NSD_CB_AddString} $ClinicSetupModeInput "check"
  !ifndef CHECK_BUILD
    ${NSD_CB_AddString} $ClinicSetupModeInput "install"
    ${NSD_CB_AddString} $ClinicSetupModeInput "upgrade"
    ${NSD_CB_AddString} $ClinicSetupModeInput "uninstall"
    ${NSD_CB_AddString} $ClinicSetupModeInput "reattach"
    ${NSD_CB_AddString} $ClinicSetupModeInput "repair"
  !endif
  ${NSD_CB_SelectString} $ClinicSetupModeInput $ClinicSetupMode
  ${NSD_CreateLabel} 0 46u 100% 13u "Hồ sơ JSON khi cài mới hoặc thư mục hồ sơ khi bảo trì"
  Pop $0
  ${NSD_CreateText} 0 63u 100% 14u "$ClinicSetupProfile"
  Pop $ClinicSetupProfileInput
  nsDialogs::Show
FunctionEnd

Function SetupOptionsLeave
  ${NSD_GetText} $ClinicSetupModeInput $ClinicSetupMode
  ${NSD_GetText} $ClinicSetupProfileInput $ClinicSetupProfile
  ${If} $ClinicSetupProfile == ""
    MessageBox MB_ICONEXCLAMATION "Vui lòng chọn hồ sơ ClinicFlow."
    Abort
  ${EndIf}
FunctionEnd

; Guided and silent modes share this entry point. All writes use the validated Node and PS handlers.
Section "ClinicFlow"
  ${If} $ClinicSetupProfile == ""
    SetErrorLevel 2
    Abort
  ${EndIf}
  InitPluginsDir
  SetOutPath "$PLUGINSDIR\payload"
  File /r "${PAYLOAD}\*.*"
  StrCpy $2 "$PLUGINSDIR\payload\resources\app"
  StrCpy $3 "$SYSDIR\WindowsPowerShell\v1.0\powershell.exe"
  ; The x86 NSIS bootstrap must invoke native PowerShell on x64 Windows.
  IfFileExists "$WINDIR\Sysnative\WindowsPowerShell\v1.0\powershell.exe" 0 +2
  StrCpy $3 "$WINDIR\Sysnative\WindowsPowerShell\v1.0\powershell.exe"
  StrCpy $0 1
  ${If} $ClinicSetupMode == "check"
    ExecWait '"$2\runtime\node\node.exe" "$2\scripts\windows\fresh.mjs" check "$INSTDIR" "$ClinicSetupProfile" "${PAYLOAD_SHA}"' $0
  !ifndef CHECK_BUILD
    ${ElseIf} $ClinicSetupMode == "install"
      ExecWait '"$3" -NoProfile -NonInteractive -File "$2\scripts\windows\setup.ps1" -Action CheckAccount -ProfileFile "$ClinicSetupProfile" -ManifestHash "${PAYLOAD_SHA}"' $0
      ${If} $0 == 0
        ExecWait '"$2\runtime\node\node.exe" "$2\scripts\windows\fresh.mjs" stage "$INSTDIR" "$ClinicSetupProfile" "${PAYLOAD_SHA}"' $0
      ${EndIf}
      ${If} $0 == 0
        ExecWait '"$3" -NoProfile -NonInteractive -File "$INSTDIR\resources\app\scripts\windows\setup.ps1" -Action Install -ProfileFile "$ClinicSetupProfile" -ManifestHash "${PAYLOAD_SHA}"' $0
      ${EndIf}
    ${Else}
      ExecWait '"$3" -NoProfile -NonInteractive -File "$2\scripts\windows\manage.ps1" -Action "$ClinicSetupMode" -Program "$INSTDIR" -Profile "$ClinicSetupProfile" -ManifestHash "${PAYLOAD_SHA}"' $0
  !endif
  ${EndIf}
  ${If} $0 != 0
    SetErrorLevel 2
    Abort "ClinicFlow dừng thao tác. Kiểm tra hồ sơ, thư mục và trạng thái tại quầy."
  ${EndIf}
SectionEnd

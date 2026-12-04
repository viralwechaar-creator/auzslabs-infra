; AUZslab Agent installer for Windows (NSIS). Build: makensis -DVERSION=0.1.0 -DEXE=..\target\release\auzslab-agent.exe installers\windows.nsi
Unicode true
!ifndef VERSION
  !define VERSION "0.0.0"
!endif
!ifndef EXE
  !define EXE "..\target\release\auzslab-agent.exe"
!endif
!include "MUI2.nsh"
Name "AUZslab Agent"
OutFile "..\target\AUZslab-Agent-Setup.exe"
InstallDir "$PROGRAMFILES64\AUZslab Agent"
RequestExecutionLevel admin
SetCompressor /SOLID lzma
VIProductVersion "${VERSION}.0"
VIAddVersionKey "ProductName" "AUZslab Agent"
VIAddVersionKey "FileVersion" "${VERSION}"
VIAddVersionKey "CompanyName" "AUZslab"
!define MUI_ABORTWARNING
!define MUI_FINISHPAGE_RUN "$INSTDIR\auzslab-agent.exe"
!define MUI_FINISHPAGE_RUN_TEXT "Start AUZslab Agent now"
!define MUI_FINISHPAGE_SHOWREADME ""
!define MUI_FINISHPAGE_SHOWREADME_TEXT "Start AUZslab Agent when I sign in to Windows"
!define MUI_FINISHPAGE_SHOWREADME_FUNCTION SetAutostart
!define MUI_FINISHPAGE_SHOWREADME_NOTCHECKED
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"

Function SetAutostart
  ; only when the person ticks the box on the last page (consent)
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "AUZslab Agent" '"$INSTDIR\auzslab-agent.exe"'
FunctionEnd

Section "Install"
  SetOutPath "$INSTDIR"
  ; stop an older copy that is running so the file can be replaced
  nsExec::Exec 'taskkill /F /IM auzslab-agent.exe'
  File "${EXE}"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateDirectory "$SMPROGRAMS\AUZslab"
  CreateShortcut "$SMPROGRAMS\AUZslab\AUZslab Agent.lnk" "$INSTDIR\auzslab-agent.exe"
  WriteRegStr HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\AUZslabAgent" "DisplayName" "AUZslab Agent"
  WriteRegStr HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\AUZslabAgent" "DisplayVersion" "${VERSION}"
  WriteRegStr HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\AUZslabAgent" "Publisher" "AUZslab"
  WriteRegStr HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\AUZslabAgent" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegDWORD HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\AUZslabAgent" "NoModify" 1
SectionEnd

Section "Uninstall"
  nsExec::Exec 'taskkill /F /IM auzslab-agent.exe'
  DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "AUZslab Agent"
  Delete "$INSTDIR\auzslab-agent.exe"
  Delete "$INSTDIR\Uninstall.exe"
  Delete "$SMPROGRAMS\AUZslab\AUZslab Agent.lnk"
  RMDir "$SMPROGRAMS\AUZslab"
  RMDir "$INSTDIR"
  DeleteRegKey HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\AUZslabAgent"
  ; the pairing and queue data in %APPDATA%\AUZslabAgent is kept; delete that folder by hand to remove it completely
SectionEnd

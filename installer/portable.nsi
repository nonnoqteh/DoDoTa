Unicode true
ManifestDPIAware true
SetCompressor /SOLID lzma
!include "LogicLib.nsh"
!include "common.nsh"
!define APP "DoDoTa"
!ifndef VER
  !define VER "1.4.5"
!endif
Name "DoDoTa"
OutFile "DoDoTa-Portable-${VER}.exe"
Icon "icon.ico"
RequestExecutionLevel user
SilentInstall silent
VIProductVersion "${VER}.0"
VIAddVersionKey "ProductName" "${APP}"
VIAddVersionKey "FileDescription" "${APP} Portable"
VIAddVersionKey "FileVersion" "${VER}"
VIAddVersionKey "ProductVersion" "${VER}"
VIAddVersionKey "LegalCopyright" "${APP}"

Section
  !insertmacro CheckWebView2
  ; unpack next to the user's temp, run, clean up when the app closes
  InitPluginsDir
  SetOutPath "$PLUGINSDIR\app"
  File "..\dist-win\${APP}.exe"
  !if /FileExists "../dist-win/WebView2Loader.dll"
    File "..\dist-win\WebView2Loader.dll"
  !endif
  ExecWait '"$PLUGINSDIR\app\${APP}.exe"'
  SetOutPath "$TEMP"
SectionEnd

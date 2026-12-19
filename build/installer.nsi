Unicode true
!include "MUI2.nsh"
!addplugindir /x86-unicode "${PLUGIN_DIR}"
Name "FLOATAIL 0.9.1"
OutFile "${OUT_EXE}"
InstallDir "$LOCALAPPDATA\Programs\FLOATAIL"
RequestExecutionLevel user
SetCompressor /SOLID zlib
Icon "${APP_ICON}"
UninstallIcon "${APP_ICON}"
VIProductVersion "0.9.1.0"
VIAddVersionKey /LANG=1028 "ProductName" "FLOATAIL"
VIAddVersionKey /LANG=1028 "FileDescription" "FLOATAIL Setup"
VIAddVersionKey /LANG=1028 "FileVersion" "0.9.1"
VIAddVersionKey /LANG=1028 "LegalCopyright" "FLOATAIL"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "TradChinese"
Function .onInit
  StrCmp $INSTDIR "$LOCALAPPDATA\Programs\FLOATAIL" +2
  Abort
  nsProcess::_FindProcess "FLOATAIL.exe"
  Pop $0
  nsProcess::_Unload
  StrCmp $0 "603" done
  MessageBox MB_OK|MB_ICONEXCLAMATION "請先從系統匣完全結束 FLOATAIL，再重新執行安裝。"
  Abort
  done:
FunctionEnd
Section
  SetShellVarContext current
  SetOutPath "$INSTDIR"
  File /r "${APP_DIR}/*"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateDirectory "$SMPROGRAMS\FLOATAIL"
  CreateShortcut "$SMPROGRAMS\FLOATAIL\FLOATAIL.lnk" "$INSTDIR\FLOATAIL.exe"
  CreateShortcut "$DESKTOP\FLOATAIL.lnk" "$INSTDIR\FLOATAIL.exe"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\FLOATAIL" "DisplayName" "FLOATAIL"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\FLOATAIL" "DisplayVersion" "0.9.1"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\FLOATAIL" "Publisher" "FLOATAIL"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\FLOATAIL" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\FLOATAIL" "UninstallString" '$\"$INSTDIR\Uninstall.exe$\"'
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\FLOATAIL" "DisplayIcon" "$INSTDIR\FLOATAIL.exe"
  WriteRegDWORD HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\FLOATAIL" "NoModify" 1
  WriteRegDWORD HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\FLOATAIL" "NoRepair" 1
SectionEnd
Function un.onInit
  StrCmp $INSTDIR "$LOCALAPPDATA\Programs\FLOATAIL" +2
  Abort
  nsProcess::_FindProcess "FLOATAIL.exe"
  Pop $0
  nsProcess::_Unload
  StrCmp $0 "603" done
  MessageBox MB_OK|MB_ICONEXCLAMATION "請先完全結束 FLOATAIL，再重新執行解除安裝。"
  Abort
  done:
FunctionEnd
Section "Uninstall"
  SetShellVarContext current
  ReadRegStr $0 HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "FLOATAIL"
  StrCmp $0 '$\"$INSTDIR\FLOATAIL.exe$\"' 0 +2
  DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "FLOATAIL"
  Delete "$SMPROGRAMS\FLOATAIL\FLOATAIL.lnk"
  RMDir "$SMPROGRAMS\FLOATAIL"
  Delete "$DESKTOP\FLOATAIL.lnk"
  DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\FLOATAIL"
  Delete "$INSTDIR\vulkan-1.dll"
  Delete "$INSTDIR\vk_swiftshader_icd.json"
  Delete "$INSTDIR\vk_swiftshader.dll"
  Delete "$INSTDIR\version"
  Delete "$INSTDIR\v8_context_snapshot.bin"
  Delete "$INSTDIR\snapshot_blob.bin"
  Delete "$INSTDIR\resources.pak"
  Delete "$INSTDIR\resources\elevate.exe"
  Delete "$INSTDIR\resources\default_app.asar"
  Delete "$INSTDIR\resources\app.asar"
  Delete "$INSTDIR\locales\zh-TW.pak"
  Delete "$INSTDIR\locales\zh-CN.pak"
  Delete "$INSTDIR\locales\vi.pak"
  Delete "$INSTDIR\locales\ur.pak"
  Delete "$INSTDIR\locales\uk.pak"
  Delete "$INSTDIR\locales\tr.pak"
  Delete "$INSTDIR\locales\th.pak"
  Delete "$INSTDIR\locales\te.pak"
  Delete "$INSTDIR\locales\ta.pak"
  Delete "$INSTDIR\locales\sw.pak"
  Delete "$INSTDIR\locales\sv.pak"
  Delete "$INSTDIR\locales\sr.pak"
  Delete "$INSTDIR\locales\sl.pak"
  Delete "$INSTDIR\locales\sk.pak"
  Delete "$INSTDIR\locales\ru.pak"
  Delete "$INSTDIR\locales\ro.pak"
  Delete "$INSTDIR\locales\pt-PT.pak"
  Delete "$INSTDIR\locales\pt-BR.pak"
  Delete "$INSTDIR\locales\pl.pak"
  Delete "$INSTDIR\locales\nl.pak"
  Delete "$INSTDIR\locales\nb.pak"
  Delete "$INSTDIR\locales\ms.pak"
  Delete "$INSTDIR\locales\mr.pak"
  Delete "$INSTDIR\locales\ml.pak"
  Delete "$INSTDIR\locales\lv.pak"
  Delete "$INSTDIR\locales\lt.pak"
  Delete "$INSTDIR\locales\ko.pak"
  Delete "$INSTDIR\locales\kn.pak"
  Delete "$INSTDIR\locales\ja.pak"
  Delete "$INSTDIR\locales\it.pak"
  Delete "$INSTDIR\locales\id.pak"
  Delete "$INSTDIR\locales\hu.pak"
  Delete "$INSTDIR\locales\hr.pak"
  Delete "$INSTDIR\locales\hi.pak"
  Delete "$INSTDIR\locales\he.pak"
  Delete "$INSTDIR\locales\gu.pak"
  Delete "$INSTDIR\locales\fr.pak"
  Delete "$INSTDIR\locales\fil.pak"
  Delete "$INSTDIR\locales\fi.pak"
  Delete "$INSTDIR\locales\fa.pak"
  Delete "$INSTDIR\locales\et.pak"
  Delete "$INSTDIR\locales\es.pak"
  Delete "$INSTDIR\locales\es-419.pak"
  Delete "$INSTDIR\locales\en-US.pak"
  Delete "$INSTDIR\locales\en-GB.pak"
  Delete "$INSTDIR\locales\el.pak"
  Delete "$INSTDIR\locales\de.pak"
  Delete "$INSTDIR\locales\da.pak"
  Delete "$INSTDIR\locales\cs.pak"
  Delete "$INSTDIR\locales\ca.pak"
  Delete "$INSTDIR\locales\bn.pak"
  Delete "$INSTDIR\locales\bg.pak"
  Delete "$INSTDIR\locales\ar.pak"
  Delete "$INSTDIR\locales\am.pak"
  Delete "$INSTDIR\locales\af.pak"
  Delete "$INSTDIR\icudtl.dat"
  Delete "$INSTDIR\ffmpeg.dll"
  Delete "$INSTDIR\electron_wer.dll"
  Delete "$INSTDIR\dxcompiler.dll"
  Delete "$INSTDIR\d3dcompiler_47.dll"
  Delete "$INSTDIR\chrome_200_percent.pak"
  Delete "$INSTDIR\chrome_100_percent.pak"
  Delete "$INSTDIR\LICENSES.chromium.html"
  Delete "$INSTDIR\LICENSE.electron.txt"
  Delete "$INSTDIR\FLOATAIL.exe"
  RMDir "$INSTDIR\resources"
  RMDir "$INSTDIR\locales"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
SectionEnd

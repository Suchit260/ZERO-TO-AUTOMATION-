; Electron's sandbox needs read/execute rights when LocalAppData has inherited
; AppContainer entries. Never apply permissions to a user-selected parent,
; an all-users install or the separate roaming profile.
!macro customInstall
  ${If} $installMode == "CurrentUser"
  ${AndIf} $INSTDIR == "$LOCALAPPDATA\Programs\${APP_FILENAME}"
    nsExec::ExecToLog '"$SYSDIR\icacls.exe" "$INSTDIR" /grant "*S-1-15-2-1:(OI)(CI)(RX)" /L'
    Pop $0
    ${If} $0 != "0"
      MessageBox MB_OK|MB_ICONSTOP "Windows could not grant the game sandbox read access to $INSTDIR. Run setup again and choose a dedicated folder under Games." /SD IDOK
      SetErrorLevel 5
      Abort
    ${EndIf}
  ${EndIf}
!macroend

# ZERO TO AUTOMATION for desktop

## Play on Windows 10 or 11 (x64)

Choose one file from the Windows build artifact. Extract the artifact ZIP before opening either file.

- **Zero-To-Automation-Setup-1.0.1-x64.exe** installs the game with a Start menu entry, desktop shortcut and uninstaller. Choose the per-user installation for a personal PC.
- **Zero-To-Automation-Portable-1.0.1-x64.exe** runs without installation. Allow time for extraction on launch. Saves live in your Windows user profile, so copying this executable alone to a different PC does not transfer progress.

Close the game before upgrading. The default per-user directory is `%LOCALAPPDATA%\Programs\ZERO TO AUTOMATION`. Setup grants Windows sandboxed applications read and execute access to that game folder and its contents. It leaves the parent, custom locations and player data alone. If moving from a custom folder, select the default game directory in setup.

Windows uses software rendering by default. To try hardware acceleration, enable **View → Hardware acceleration (restart required)**, quit normally and reopen the game. A GPU failure or interrupted accelerated launch returns the next session to software rendering. This choice is local to the Windows profile.

The default builds are unsigned. Check the file source and compare `Get-FileHash -Algorithm SHA256 -LiteralPath <file>` with the supplied SHA256-win.txt. An unsigned build may trigger SmartScreen or be blocked by organizational policy. Do not disable Windows security. Ask the publisher for a signed build if your device requires one.

The game runs from packaged files, including Python, SQLite, NumPy, pandas, Matplotlib, fonts and the editor. It needs no local Python, Node, browser or network connection. Open **Help → Offline handbook** for the player guide. Music uses an optional audio file you choose each session. Sound effects and ocean ambience are generated locally.

## Move saves and scripts

In the browser open **Menu → New game & save files → Export current save**. In the desktop game choose an empty slot, open the same menu, choose **Import into slot**, select the JSON and confirm. To move back, export a desktop campaign and import its JSON in the browser. Each side mode has a separate autosave. Campaign transfers include editor buffers and passed project versions. Use exported JSON for transfers, not the internal slot files.

**View → Open data folder** opens the operating system's Electron user data directory. On Windows look under %APPDATA%\\ZERO TO AUTOMATION. On macOS check ~/Library/Application Support and on Linux check $XDG_CONFIG_HOME or ~/.config. Saves holds versioned slot files, Backups holds five generations per slot, Settings holds preferences, Scripts and Projects are the default export locations, Screenshots holds captures and Logs records launch and storage events. Keep a separate copy before migrating to a new computer.

| Shortcut | Operation |
| --- | --- |
| F5 or Ctrl+Enter | Run or resume |
| Shift+F5 | Stop the Python worker |
| F10 | Step or pause |
| Ctrl+N, Ctrl+O, Ctrl+S | New script, import Python, save Python as |
| Ctrl+Shift+S | Save current game |
| Ctrl+Z, Ctrl+Y | Undo, redo |
| F11, F12 | Toggle fullscreen, save screenshot |
| Escape | Pause menu or return to play |

Use Command in place of Control on macOS. Imported scripts open as editable copies and never execute on import. F11 returns to windowed mode. Borderless fullscreen hides the application menu. Resolution controls the window size in logical pixels, limited by the available desktop. Fullscreen uses the monitor resolution. Fixed island maps are fully visible, so there is no render-distance slider. Lower the world frame limit or use Economy quality on a slower machine.

## Build from source

Use Node 24, npm and a native build host. From the repository root run:

```powershell
npm.cmd ci
npm.cmd run desktop:setup
npm.cmd run desktop:dev
```

Use npm in place of npm.cmd on macOS or Linux. The first build needs network access for dependencies and platform tools. Development compiles the shared game and launches Electron on a local snapshot. Restart that command after edits. The web commands remain `npm run dev` and `npm run build`. The desktop dependency tree and lockfile live under electron/. No Electron module is imported by the web UI.

- `npm test` runs the game simulation checks. `npm run desktop:test` builds and runs storage and Electron integration tests using temporary data directories.
- `npm run desktop:build` compiles the shared game and desktop code, generates icons, and stages only game resources and the handbook.
- `npm run desktop:win` produces both Windows builds. `npm run desktop:portable` produces only the portable executable. On Windows run `node --test electron/tests/packaged.cjs` to exercise the packaged executable under release/win-unpacked. The test uses an isolated temporary user profile.
- `npm run desktop:linux` builds x64 AppImage and Debian packages. `npm run desktop:mac` builds a universal DMG for Intel and Apple Silicon. On Linux make an AppImage executable before opening it. For macOS drag the app from the disk image to Applications. Builds without a Developer ID may be blocked by Gatekeeper.
- All outputs land under release/. Generate local installer checksums with `node electron/scripts/checksums.cjs win` or substitute linux or mac.

## Distribution

The desktop workflow builds on pushes to feature/desktop-app and matching version tags. A branch build uploads artifacts only. To prepare a release, update both package versions and lockfiles, verify the tests and push a matching vX.Y.Z tag from the reviewed commit. The tag job verifies checksums and uses the workflow's short-lived token to create a **draft** with the packages attached. Inspect all three artifacts before publishing separately. Never store installers, signing certificates, tokens or passwords in Git.

Updates are opt-in. The default workflow deliberately generates unsigned packages. Neither automatic checks nor installation run on unsigned builds, portable copies, Linux or macOS. For an authenticated Windows channel, the publisher must first provision a trusted Authenticode identity. Use a protected signing environment with WIN_CSC_LINK, WIN_CSC_KEY_PASSWORD and ZTA_WINDOWS_PUBLISHER matching the certificate subject. Supply these only to the trusted Windows packaging step. The builder requires signing with this configuration. Check signature status and the pinned publisher in app-update.yml before distribution. Publish the signed setup, its blockmap and latest.yml together in a manually reviewed GitHub Release. Do not use an unsigned release as the feed for signed clients. Distribute the first signed installer manually.

Eligible installed copies show version and check controls in Settings. Check at launch is optional. Download and restart require explicit actions. The updater checks the installer signature against the configured publisher. A restart waits for the game's save acknowledgement. No install occurs on ordinary quit. The game data folder is separate from installed binaries.

## Troubleshooting

- **Windows launch failure** — If an earlier build closes immediately, reinstall 1.0.1 in the default per-user directory. If access cannot be granted, choose a dedicated game folder under Games. Keep Electron's sandbox enabled.
- **Graphics issues** — Leave hardware acceleration unchecked and restart. The desktop log records the rendering mode and unexpected GPU exits. The software path can still have a Chromium process named GPU.
- **Python stalls** — Stop with Shift+F5, then run again. Retry restarts a failed interpreter. Leave the application open while the local science libraries initialize.
- **Damaged saves** — A failed integrity check causes the game to try verified backups. A newer format or irrecoverable slot is protected. Close the game and copy the whole data directory before attempting recovery. Restore a known good copy of the matching slot from Backups to Saves under the original slot filename. For a newer format install the appropriate newer game instead.
- **Save or close fails** — Check available space, write permissions and desktop.log. Export the campaign to a writable folder before restarting.
- **Update unavailable** — Check the build type and connectivity. Offline play is unaffected. For an unsigned install use a trusted replacement installer after exporting progress.
- **Build issues** — Run both clean installs, confirm that vendor/ contains the Python wheels, and allow time for the Electron and NSIS caches to populate. A failed Python wheel digest check means the vendor files must be restored from the verified checkout.

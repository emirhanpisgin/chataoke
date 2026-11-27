# Chataoke 1.2.0

The app is now **Chataoke**. This release renames the product, installer and
local profile, and adds a first-run setup guide and a Spotify search fix.

## Rename

- **Chataoke** is the new display name, executable, installer
  (`Chataoke.Setup.exe`) and app id (`com.emirhanpisgin.chataoke`).
- The local profile moves to `%APPDATA%\chataoke`.
- Windows treats Chataoke as a separate application: the old Quelody install
  remains until you uninstall it. Shortcuts, the Start menu entry and
  "Apps & features" now show Chataoke.
- Quelody's in-app updater cannot replace itself with the renamed app. Running
  its update installs Chataoke alongside Quelody. After Chataoke opens and the
  migrated data is confirmed, uninstall Quelody from Windows Settings. The old
  `%APPDATA%\quelody` folder is left in place.
- The public repository is now `emirhanpisgin/chataoke`.

## Existing data

- On first launch, Chataoke copies the existing `%APPDATA%\quelody` profile
  once: settings and encrypted credentials, queue history, the current-song
  file and song-request history. The old profile is left in place and is not
  modified.
- Chataoke never overwrites an existing `%APPDATA%\chataoke` config.
- Coming directly from Melodify 1.0.7? Install Quelody 1.1.1 first so its
  profile migration runs, then install Chataoke 1.2.0.
- Uninstalling Chataoke does not delete `%APPDATA%\chataoke` or
  `%APPDATA%\quelody`.

## New first-run guide

- A short onboarding flow explains the local-only model and links each step to
  Spotify, Kick and optional Twitch setup.
- Credential dialogs can be opened from the guide, and the provider list
  updates as each service is configured or connected.
- The guide can be dismissed and reopened from Settings > About.

## Fixes

- **Spotify search now prefers the requested track.** Results are scored by
  exact title, title words and artist instead of trusting Spotify's first
  result, so a request for a specific song no longer queues a more popular
  unrelated match. If nothing matches, the first provider result is still used.
- Search asks Spotify for 10 candidates instead of 1 before ranking.

## Installation notes

- Windows 10/11, x64 only.
- This build is **unsigned**. SmartScreen may show "Unknown publisher"; verify
  the SHA-256 checksums published with the release before running it.
- No new permissions, accounts, telemetry or cloud services. Credentials and
  settings stay on the local machine.

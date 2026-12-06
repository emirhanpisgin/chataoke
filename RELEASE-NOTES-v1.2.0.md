# Chataoke 1.2.0

The app is now **Chataoke**. This release renames the product, installer and
local profile, and adds a first-run setup guide and a Spotify search fix.

## Rename

- **Chataoke** is the new display name, executable, installer
  (`Chataoke.Setup.exe`) and app id (`com.emirhanpisgin.chataoke`).
- The local profile is now `%APPDATA%\chataoke`.
- Windows treats Chataoke as a separate application. Remove any older Melodify
  or Quelody build in Windows Settings; Chataoke does not upgrade it in place.
- The public repository is now `emirhanpisgin/chataoke`.

## Existing data

- Chataoke starts with a clean `%APPDATA%\chataoke` profile. It does not read or
  copy the older `%APPDATA%\melodify` or `%APPDATA%\quelody` profiles.
- Chataoke never overwrites an existing `%APPDATA%\chataoke` config.
- Uninstalling Chataoke does not delete `%APPDATA%\chataoke`.

## First-run setup

- A three-step onboarding flow: welcome, Spotify setup, then Kick or optional
  Twitch.
- Each platform step pairs numbered setup instructions with the matching
  credential form: create the developer app, add the redirect URI, copy the
  credentials.
- Credentials are verified automatically once both fields are filled. A
  persistent status card shows saved, checking, error and verified states.
- Kick and Twitch setup use the same layout; Twitch remains optional.
- The guide can be dismissed and reopened from **Settings → General → Show
  welcome guide**.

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

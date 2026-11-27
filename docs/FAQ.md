# FAQ

## The installer shows “Unknown publisher” or Smart App Control blocks it

The 1.2.0 installer is unsigned. Verify the SHA-256 checksum published with the
release. Checksums prove the download matches the release; they do not bypass
SmartScreen or Smart App Control. A signed build is the reliable fix.

## Spotify says “No active device”

Open Spotify on the PC or phone, start playback once, then retry. Chataoke adds
tracks to the active Spotify queue. Spotify Premium is required for queue
control.

## Spotify login does not return to Chataoke

Use the exact redirect URI shown in **Settings → API Keys** in your Spotify
developer app. Only loopback URLs are accepted. Close other apps that may be
using the callback port, then retry.

## `!sr` does nothing

Check, in order:

1. Requests are enabled and the command is enabled in **Settings → Commands**.
2. The viewer has the required role/badge, or **Anyone can request** is on.
3. The global/per-user cooldown has expired.
4. **Live-only requests** is off, or the stream is detected as live.
5. The request text follows the configured prefix and has a song name or
   Spotify track URL.

## Kick chat is not read

Kick chat reading uses Kick's public chat transport and needs a public channel.
Replies need a Kick OAuth login. If chat stops after a Kick-side change, update
Chataoke; the transport is not a stable public API.

## Twitch chat is not read

Twitch is optional. Connect Twitch in Settings, confirm the account has the
required scopes, and check that chat reading is enabled. Revoked or expired
tokens require a reconnect.

## A reward redemption is rejected

Rewards still pass the live gate and cooldowns. A rejected paid redemption is
logged with the requester and platform for manual reconciliation. Refunds are
handled in the provider dashboard, not by Chataoke.

## Updates fail

Chataoke checks stable GitHub Releases and verifies a signed update manifest.
Errors usually mean the release metadata expired, the network is unavailable, or
the release is not signed correctly. Download the installer manually from the
release page if needed.

## Where is my data?

Everything is under `%APPDATA%\chataoke`. Credentials are encrypted with Windows
DPAPI. See [DATA-LIFECYCLE.md](DATA-LIFECYCLE.md) for retention and deletion.

## I upgraded from Quelody. Why are there two apps?

Chataoke installs beside Quelody because the app identity changed. Chataoke does
not copy the old profile; set up the providers again, then uninstall Quelody in
Windows Settings. `%APPDATA%\quelody` is left untouched.

## How do I delete everything?

Quit Chataoke, delete `%APPDATA%\chataoke`, and uninstall the app. Delete
`%APPDATA%\quelody` separately if it is no longer needed.

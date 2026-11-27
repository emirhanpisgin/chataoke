# Chataoke

Chataoke is a Windows desktop app for streamers. It connects Spotify with Kick and Twitch so viewers can request songs through chat commands or channel-point rewards. Requests are added to the active Spotify playback queue; Chataoke runs locally and does not require a Chataoke account or cloud service.

**Current release:** Chataoke 1.2.0 — [download](https://github.com/emirhanpisgin/chataoke/releases/tag/v1.2.0)

**Previous name:** Quelody 1.1.1. Chataoke installs as a separate Windows application and copies the existing `%APPDATA%\quelody` profile once on first launch. Quelody's own updater cannot replace itself with the renamed app, so it installs Chataoke alongside; remove Quelody in Windows Settings after confirming the migrated data. The old `%APPDATA%\quelody` folder is left untouched.

**Legacy:** Melodify 1.0.7. Melodify installs do not upgrade directly to 1.2.0; install Quelody 1.1.1 first if you need its profile migrated, then install Chataoke.

**Status:** free, local-only, unsigned Windows build. Live provider QA is still outstanding.

**Website:** `chataoke.com` (owned; site planned).

**Branding:** Chataoke is the public display and installer name. `package.json` uses the internal name `chataoke`, the app id is `com.emirhanpisgin.chataoke`, and the local profile is `%APPDATA%\chataoke`. Existing `%APPDATA%\quelody` config, queue history, current-song file and song-request history are copied once on first launch and left untouched.

## Features

- **Kick and Twitch chat requests** — viewers type `!sr <song name or Spotify URL>`.
- **Reward redemptions** — a configured Kick or Twitch reward title works as a request.
- **Spotify queue insertion** — searches Spotify (or resolves a track URL/URI) and adds the track to the active Spotify queue. A request counts as successful only after Spotify accepts it.
- **Relevant search ranking** — Spotify results are scored by title and artist, so a specific request is less likely to queue an unrelated popular track.
- **Configurable request rules** — permissions/badges, global and per-user cooldowns, reply templates, prefix, and optional current-song text file output.
- **Commands** — built-in `!sr` and moderator-only `!volume`, with editable aliases and moderators.
- **First-run setup guide** — walks through Spotify, Kick and optional Twitch setup.
- **Local data** — credentials, settings, request logs and counters stay on the local machine. There is no Chataoke API, account system, cloud sync, web dashboard or persistent server-side queue.
- **English and Turkish** UI.
- **GitHub Releases updater** — checks for stable updates; Chataoke does not install one silently.

## Requirements

- Windows 10/11
- [Node.js](https://nodejs.org/) 22+ and npm (development only)
- Spotify Premium and an active Spotify playback device for queue additions
- Your own Spotify, Kick and (optional) Twitch developer-app credentials

Chataoke does not ship shared API credentials. Create your own Spotify/Kick/Twitch applications and enter the Client ID/Secret values in **Settings → API Keys**. Secrets are stored locally in the Electron user-data `config.json`; treat that file as sensitive.

### Unsigned builds and Smart App Control

The 1.2.0 installer is unsigned. SmartScreen may show “Unknown publisher”; verify the SHA-256 checksums published with the release. On clean Windows 11 installs, Smart App Control can block unsigned apps that Windows cannot vouch for; checksums verify the download but do not bypass SAC. A signed build is the reliable fix.

## Getting started (development)

```sh
git clone https://github.com/emirhanpisgin/chataoke.git
cd chataoke
npm ci
npm start
```

`npm start` launches Electron Forge in development mode.

### Build

```sh
npm run package   # unpacked app
npm run make      # platform installer/artifacts
```

### Verification

```sh
npx tsc --noEmit
npm run lint
npm run validate-translations
npm run test:config        # plus the other focused test:* scripts
```

The focused suites are defined under `scripts` in `package.json`: `test:kick`, `test:spotify`, `test:home`, `test:config`, `test:ui-states`, `test:twitch`, `test:permissions`, `test:logging`, `test:i18n`, `test:security`, `test:routing`, `test:release`. `npm test` runs the full suite serially; there is no `npm run build` script.

Release preparation and the local Windows Sandbox smoke-test boundary are
maintained in the internal release checklist. The public workflow is
`.github/workflows/build-and-publish.yml`.

## How it works

1. Connect Spotify, Kick, and optionally Twitch in Settings.
2. Start the stream and open chat.
3. A viewer types `!sr <song>` or redeems the configured reward.
4. Chataoke searches Spotify and adds the track to the active Spotify queue.
5. If enabled, Chataoke posts a configurable reply in chat and records the accepted request locally.

A request is not a promise of playback order: Spotify controls the playback queue, and Chataoke does not implement reordering, removal or Undo.

## Project structure

- `src/main/` — Electron main process, preload bridge, IPC, OAuth callback servers, updater
- `src/renderer/` — React renderer entry
- `src/core/` — config, commands, i18n, logging, IPC handlers
- `src/features/` — Spotify, Kick, Twitch and Settings features
- `src/ui/` — shared React UI components
- `src/shared/` — shared types and constants
- `src/assets/` — icons and static assets
- `test/` — focused `node:test` suites
- `scripts/` — translation validation and maintenance scripts

## Free and local

Chataoke is free for private use and is provided **as-is, without
warranty**. The developer collects no data, runs no server and receives no
telemetry. Everything stays on the user's PC.

Each user supplies their own Spotify, Kick and Twitch developer credentials and
is responsible for following those platforms' terms. Chataoke is **not
affiliated with or endorsed by Spotify, Kick or Twitch**; platform names are
used descriptively as plain text, and no platform logos are shipped.

## Privacy

Chataoke is local-first: no account, no telemetry and no developer-operated
server. It stores its profile under `%APPDATA%\chataoke` and keeps 30 days of
local logs. Credentials are encrypted with Windows DPAPI; this protects the
profile from other Windows accounts, not from malware or another process running
as the same Windows user.

- English notice: [docs/PRIVACY.md](docs/PRIVACY.md)
- KVKK aydınlatma metni: [docs/PRIVACY.tr.md](docs/PRIVACY.tr.md)

## Support

See [SUPPORT.md](SUPPORT.md) for supported versions and issue guidance, and
[docs/FAQ.md](docs/FAQ.md) for common setup, request, chat and update problems.
Security issues go through [SECURITY.md](SECURITY.md), never a public issue.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Please read [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md). Report vulnerabilities privately using [SECURITY.md](SECURITY.md); do not open a public issue.

## License

[MIT](LICENSE)

Chataoke is not affiliated with Kick, Twitch or Spotify. Use at your own risk.

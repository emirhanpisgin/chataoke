# Support

Chataoke is a free, local-only Windows app maintained on a best-effort basis.
There is no support SLA, account system or remote access.

## Supported versions

- **1.2.x:** supported.
- **1.1.x and earlier:** unsupported. Upgrade, then remove the old
  `%APPDATA%\quelody` profile manually if it is no longer needed.
- Pre-release and locally built versions are not supported.

Supported platform: Windows 10/11, x64.

## Where to ask

- **Bugs and setup problems:** open a GitHub issue using the bug report
  template. Include the Chataoke version, Windows version, provider involved and
  the smallest reproduction.
- **Feature requests:** use the feature request template.
- **Security vulnerabilities:** do not open a public issue. Use the private
  reporting link in [SECURITY.md](../SECURITY.md).
- **Privacy and data questions:** see [docs/PRIVACY.md](docs/PRIVACY.md) and
  [docs/DATA-LIFECYCLE.md](docs/DATA-LIFECYCLE.md).

## Before posting

- Read [docs/FAQ.md](docs/FAQ.md).
- Export logs from **Settings → Logs → Export**.
- Remove API keys, OAuth tokens, real chat contents, usernames and other
  personal data. Use dummy values in screenshots.
- Never post your Spotify, Kick or Twitch client secret or refresh token.

## Data deletion

Quit Chataoke, then delete `%APPDATA%\chataoke`. Uninstalling does not remove
the profile. Delete `%APPDATA%\quelody` separately after migration if you no
longer need the old profile. See [docs/DATA-LIFECYCLE.md](docs/DATA-LIFECYCLE.md).

## Response expectations

Issues are reviewed when time allows. Security reports take priority. There is
no paid bug bounty and no guaranteed response time.

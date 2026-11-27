/**
 * First-run decision for the welcome guide. Existing profiles that already
 * store a provider credential must not see onboarding after an update; a
 * fresh profile must.
 */

const PROVIDER_SETUP_FLAGS = [
    "hasSpotifyClientSecret",
    "hasSpotifyAccessToken",
    "hasSpotifyRefreshToken",
    "hasKickClientSecret",
    "hasKickAccessToken",
    "hasKickRefreshToken",
    "hasTwitchClientSecret",
    "hasTwitchAccessToken",
    "hasTwitchRefreshToken",
] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
    return !!value && typeof value === "object" && !Array.isArray(value);
}

export function hasExistingProviderSetup(config: unknown): boolean {
    if (!isRecord(config)) return false;
    return PROVIDER_SETUP_FLAGS.some((key) => config[key] === true);
}

export function shouldShowOnboarding(config: unknown): boolean {
    if (!isRecord(config)) return false;
    if (config.onboardingCompleted === true) return false;
    return !hasExistingProviderSetup(config);
}

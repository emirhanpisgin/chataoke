import {
    renderAuthResultPage,
    type AuthResultPageOptions,
    type AuthResultTone,
} from "../../../shared/authResultPage";

export type SpotifyAuthPageTone = AuthResultTone;
export type SpotifyAuthPageOptions = Omit<
    AuthResultPageOptions,
    "platformGlow"
>;

/**
 * Spotify keeps its own wrapper so the callback server and tests stay
 * platform-specific while sharing the result-page layout.
 */
export function renderSpotifyAuthPage(options: SpotifyAuthPageOptions): string {
    return renderAuthResultPage(options);
}

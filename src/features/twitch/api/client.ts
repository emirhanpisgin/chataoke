import fetch from "node-fetch";
import Config from "@/core/config";
import { logWarn } from "@/core/logging";

interface TwitchTokens {
    accessToken: string;
    refreshToken: string;
    expiresAt: number;
}

class TwitchClient {
    private authUrl = "https://id.twitch.tv/oauth2/token";
    private accessToken: string | null = null;
    private refreshToken: string | null = null;
    private expiresAt: number | null = null;
    private tokenGeneration = 0;
    private refreshInFlight: Promise<string | null> | null = null;
    private tokensLoaded = false;

    /**
     * Tokens must be read lazily: the config holds ciphertext until
     * Config.unlockSecrets() runs after app ready, and this singleton is
     * constructed during module import.
     */
    private loadTokens(): void {
        const accessToken = Config.get("twitchAccessToken") || null;
        const refreshToken = Config.get("twitchRefreshToken") || null;
        const expiresAt = Config.get("twitchExpiresAt") || null;
        this.accessToken = accessToken;
        this.refreshToken = refreshToken;
        this.expiresAt = expiresAt;
        this.tokensLoaded = Boolean(accessToken && refreshToken && expiresAt);
    }

    private ensureTokensLoaded(): void {
        if (this.tokensLoaded) return;
        this.loadTokens();
    }

    private saveTokens(tokens: TwitchTokens): void {
        this.accessToken = tokens.accessToken;
        this.refreshToken = tokens.refreshToken;
        this.expiresAt = tokens.expiresAt;
        this.tokensLoaded = true;

        Config.set({
            twitchAccessToken: tokens.accessToken,
            twitchRefreshToken: tokens.refreshToken,
            twitchExpiresAt: tokens.expiresAt,
        });
    }

    public clearTokens(): void {
        this.tokenGeneration++;
        this.refreshInFlight = null;
        this.accessToken = null;
        this.refreshToken = null;
        this.expiresAt = null;
        this.tokensLoaded = false;

        Config.set({
            twitchAccessToken: undefined,
            twitchRefreshToken: undefined,
            twitchExpiresAt: undefined,
            // A token invalidation ends this account's identity too. Keeping a
            // stale broadcaster ID would make a later different-account login
            // silently reuse the old broadcaster.
            twitchUsername: undefined,
            twitchUserId: undefined,
            twitchBotUserId: undefined,
        });
    }

    public hasTokens(): boolean {
        this.ensureTokensLoaded();
        return !!(this.accessToken && this.refreshToken && this.expiresAt);
    }

    public isTokenExpired(): boolean {
        this.ensureTokensLoaded();
        if (!this.expiresAt) return true;
        return Date.now() >= this.expiresAt;
    }

    public getAccessToken(): string | null {
        this.ensureTokensLoaded();
        return this.accessToken;
    }

    public async getValidAccessToken(): Promise<string | null> {
        this.ensureTokensLoaded();
        if (!this.isTokenExpired()) return this.accessToken;
        if (!this.refreshToken) return null;
        if (this.refreshInFlight) return this.refreshInFlight;

        const generation = this.tokenGeneration;
        const refresh = this.refreshAccessToken(generation);
        this.refreshInFlight = refresh;
        try {
            return await refresh;
        } finally {
            if (this.refreshInFlight === refresh) this.refreshInFlight = null;
        }
    }

    public async getLiveStatus(): Promise<boolean | null> {
        const userId = Config.get("twitchUserId");
        const clientId = Config.get("twitchClientId");
        if (!userId || !clientId || !this.hasTokens()) return null;
        const token = await this.getValidAccessToken();
        if (!token) return null;
        try {
            const response = await fetch(
                `https://api.twitch.tv/helix/streams?user_id=${encodeURIComponent(userId)}`,
                {
                    headers: {
                        "Client-Id": clientId,
                        Authorization: `Bearer ${token}`,
                    },
                    signal: AbortSignal.timeout(10000),
                }
            );
            if (!response.ok) return null;
            const data = (await response.json()) as { data?: unknown };
            if (!Array.isArray(data.data)) return null;
            return data.data.length > 0;
        } catch {
            return null;
        }
    }

    private async refreshAccessToken(
        generation: number
    ): Promise<string | null> {
        const refreshToken = this.refreshToken;
        const clientId = Config.get("twitchClientId");
        const clientSecret = Config.get("twitchClientSecret");
        if (!refreshToken || !clientId || !clientSecret) return null;

        try {
            const response = await fetch(this.authUrl, {
                method: "POST",
                headers: {
                    "Content-Type": "application/x-www-form-urlencoded",
                },
                body: new URLSearchParams({
                    grant_type: "refresh_token",
                    refresh_token: refreshToken,
                    client_id: clientId,
                    client_secret: clientSecret,
                }).toString(),
                signal: AbortSignal.timeout(15000),
            });
            const data = (await response.json()) as {
                access_token?: unknown;
                refresh_token?: unknown;
                expires_in?: unknown;
                message?: unknown;
            };
            if (generation !== this.tokenGeneration) return null;
            if (!response.ok) {
                // Only a definitive refresh-token rejection discards the session.
                // Network, rate-limit, server and client-configuration errors retain it.
                if (
                    (response.status === 400 || response.status === 401) &&
                    typeof data?.message === "string" &&
                    data.message.toLowerCase() === "invalid refresh token"
                ) {
                    this.clearTokens();
                }
                logWarn(
                    `Twitch token refresh rejected (HTTP ${response.status})`
                );
                return null;
            }
            if (
                typeof data?.access_token !== "string" ||
                !data.access_token.trim() ||
                typeof data.expires_in !== "number" ||
                !Number.isFinite(data.expires_in) ||
                data.expires_in <= 0 ||
                (data.refresh_token !== undefined &&
                    (typeof data.refresh_token !== "string" ||
                        !data.refresh_token.trim()))
            ) {
                logWarn("Twitch token refresh returned invalid token data");
                return null;
            }
            this.saveTokens({
                accessToken: data.access_token,
                refreshToken:
                    typeof data.refresh_token === "string"
                        ? data.refresh_token
                        : refreshToken,
                expiresAt: Date.now() + data.expires_in * 1000,
            });
            return this.accessToken;
        } catch {
            // Do not log token endpoint response bodies or credential-bearing errors.
            logWarn("Twitch token refresh unavailable; saved session retained");
            return null;
        }
    }

    public updateTokens(tokens: TwitchTokens): void {
        this.tokenGeneration++;
        this.refreshInFlight = null;
        this.saveTokens(tokens);
    }
}

export const twitchClient = new TwitchClient();

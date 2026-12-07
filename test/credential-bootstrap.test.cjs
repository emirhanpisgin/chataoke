"use strict";

/**
 * Regression coverage for startup ordering: provider clients must read OAuth
 * tokens from the config after the DPAPI secret store unlocks, not only once
 * at module import time.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const Module = require("node:module");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const SECRET_KEYS = new Set([
    "kickAccessToken",
    "kickRefreshToken",
    "twitchAccessToken",
    "twitchRefreshToken",
]);

function configHarness() {
    const values = {
        kickClientId: "kick-id",
        kickClientSecret: "kick-secret",
        kickAccessToken: "kick-access",
        kickRefreshToken: "kick-refresh",
        kickExpiresAt: Date.now() + 60 * 60 * 1000,
        twitchClientId: "twitch-id",
        twitchClientSecret: "twitch-secret",
        twitchAccessToken: "twitch-access",
        twitchRefreshToken: "twitch-refresh",
        twitchExpiresAt: Date.now() + 60 * 60 * 1000,
    };
    let unlocked = false;

    return {
        values,
        unlock() {
            unlocked = true;
        },
        config: {
            get(key) {
                // Matches the real config: secret fields are unavailable until
                // Config.unlockSecrets() runs after app ready.
                if (!unlocked && SECRET_KEYS.has(key)) return undefined;
                return values[key];
            },
            set(data) {
                Object.assign(values, data);
            },
        },
    };
}

function loadClient(relativePath, exportName, config) {
    const originalLoad = Module._load;
    Module._load = function (request, parent, isMain) {
        if (request === "node-fetch") {
            return {
                __esModule: true,
                default: async () => ({
                    ok: true,
                    status: 200,
                    json: async () => ({
                        access_token: "refreshed-access",
                        refresh_token: "refreshed-refresh",
                        expires_in: 3600,
                    }),
                }),
            };
        }
        if (request === "@/core/config") {
            return { __esModule: true, default: config };
        }
        if (request === "@/core/logging") {
            return {
                logInfo() {},
                logDebug() {},
                logWarn() {},
                logError() {},
            };
        }
        if (request === "@/core/logging/utils") {
            return { redactSecrets: (value) => value };
        }
        return originalLoad.call(this, request, parent, isMain);
    };
    try {
        const resolved = require.resolve(path.join(root, relativePath));
        delete require.cache[resolved];
        return require(resolved)[exportName];
    } finally {
        Module._load = originalLoad;
    }
}

const PROVIDERS = [
    {
        name: "Kick",
        path: "src/features/kick/api/client.ts",
        exportName: "kickClient",
        accessToken: "kick-access",
    },
    {
        name: "Twitch",
        path: "src/features/twitch/api/client.ts",
        exportName: "twitchClient",
        accessToken: "twitch-access",
    },
];

for (const provider of PROVIDERS) {
    test(`${provider.name} tokens are visible after the secret store unlocks`, () => {
        const harness = configHarness();
        const client = loadClient(
            provider.path,
            provider.exportName,
            harness.config
        );

        assert.equal(client.hasTokens(), false, "locked config has no tokens");
        harness.unlock();
        assert.equal(
            client.hasTokens(),
            true,
            "the client must re-read tokens after unlock"
        );
    });

    test(`${provider.name} valid access token is available after unlock`, async () => {
        const harness = configHarness();
        const client = loadClient(
            provider.path,
            provider.exportName,
            harness.config
        );

        harness.unlock();
        assert.equal(await client.getValidAccessToken(), provider.accessToken);
    });
}

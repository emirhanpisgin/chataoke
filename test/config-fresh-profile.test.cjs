"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const Module = require("node:module");

const root = path.resolve(__dirname, "..");

function loadConfig(appDataDirectory, appOverrides = {}) {
    const originalLoad = Module._load;
    const originalResolve = Module._resolveFilename;
    Module._resolveFilename = function (request, ...args) {
        return originalResolve.call(
            this,
            request.startsWith("@/")
                ? path.join(root, "src", request.slice(2))
                : request,
            ...args
        );
    };
    Module._load = function (request, parent, isMain) {
        if (request === "electron") {
            return {
                app: {
                    getPath: (name) =>
                        name === "appData"
                            ? appDataDirectory
                            : appDataDirectory,
                    getSystemLocale: () => "en-US",
                    ...appOverrides,
                },
                safeStorage: {
                    isEncryptionAvailable: () => false,
                },
            };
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
        const resolved = require.resolve(
            path.join(root, "src/core/config/index.ts")
        );
        delete require.cache[resolved];
        return require(resolved).default;
    } finally {
        Module._load = originalLoad;
        Module._resolveFilename = originalResolve;
    }
}

test("a fresh app-data directory is created before the first config save", (t) => {
    const appData = fs.mkdtempSync(
        path.join(os.tmpdir(), "chataoke-fresh-profile-")
    );
    t.after(() => fs.rmSync(appData, { recursive: true, force: true }));

    const Config = loadConfig(appData);
    assert.equal(
        Config.getLoadState().ok,
        true,
        "a missing profile directory must not fail config load"
    );

    const configPath = path.join(appData, "chataoke", "config.json");
    assert.equal(
        fs.existsSync(configPath),
        true,
        "the first save must create the profile directory"
    );
    assert.equal(Config.get("prefix"), "!");
});

test("a fresh profile uses the pre-ready Intl locale when getSystemLocale is unavailable", (t) => {
    const appData = fs.mkdtempSync(
        path.join(os.tmpdir(), "chataoke-locale-profile-")
    );
    const previousEnv = {
        LANG: process.env.LANG,
        LC_ALL: process.env.LC_ALL,
        LC_MESSAGES: process.env.LC_MESSAGES,
    };
    for (const key of Object.keys(previousEnv)) delete process.env[key];

    const originalResolvedOptions =
        Intl.DateTimeFormat.prototype.resolvedOptions;
    Intl.DateTimeFormat.prototype.resolvedOptions = function () {
        return {
            ...originalResolvedOptions.call(this),
            locale: "tr-TR",
        };
    };

    t.after(() => {
        Intl.DateTimeFormat.prototype.resolvedOptions = originalResolvedOptions;
        for (const [key, value] of Object.entries(previousEnv)) {
            if (value === undefined) delete process.env[key];
            else process.env[key] = value;
        }
        fs.rmSync(appData, { recursive: true, force: true });
    });

    const Config = loadConfig(appData, {
        isReady: () => false,
        getSystemLocale: () => {
            throw new Error(
                "app.getSystemLocale() can only be called after app is ready"
            );
        },
    });

    assert.equal(Config.getLoadState().ok, true);
    assert.equal(
        Config.get("language"),
        "tr",
        "a pre-ready fresh profile must use the Intl locale, not fall back to English"
    );
    assert.equal(Config.get("defaultsLanguage"), "tr");
});

"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Module = require("node:module");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");

const {
    hasExistingProviderSetup,
    shouldShowOnboarding,
} = require("../src/features/onboarding/onboardingState");

const root = path.resolve(__dirname, "..");
const read = (relativePath) =>
    fs.readFileSync(path.join(root, relativePath), "utf8");
const en = require("../src/core/i18n/locales/en.json");

function translatorFor(locale) {
    return (key, options = {}) => {
        let value = locale;
        for (const part of key.split(".")) {
            if (!value || typeof value !== "object") return key;
            value = value[part];
        }
        if (typeof value !== "string") return key;
        return value.replace(/\{\{(\w+)\}\}/g, (_match, name) =>
            options[name] === undefined ? `{{${name}}}` : String(options[name])
        );
    };
}

function renderComponent(relativePath, props = {}) {
    const originalResolve = Module._resolveFilename;
    const originalLoad = Module._load;
    const originalCss = require.extensions[".css"];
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
        if (request === "react-i18next") {
            return {
                useTranslation: () => ({
                    t: translatorFor(en),
                }),
            };
        }
        return originalLoad.call(this, request, parent, isMain);
    };
    require.extensions[".css"] = () => {};
    try {
        const resolved = require.resolve(path.join(root, relativePath));
        delete require.cache[resolved];
        const Component = require(resolved).default;
        return renderToStaticMarkup(
            React.createElement(Component, props)
        );
    } finally {
        Module._resolveFilename = originalResolve;
        Module._load = originalLoad;
        if (originalCss) require.extensions[".css"] = originalCss;
        else delete require.extensions[".css"];
    }
}

test("fresh profiles see onboarding exactly once", () => {
    assert.equal(shouldShowOnboarding({}), true);
    assert.equal(shouldShowOnboarding({ onboardingCompleted: false }), true);
    assert.equal(shouldShowOnboarding({ onboardingCompleted: true }), false);
});

test("existing provider setup suppresses onboarding", () => {
    for (const flag of [
        "hasSpotifyClientSecret",
        "hasKickClientSecret",
        "hasTwitchClientSecret",
        "hasSpotifyAccessToken",
        "hasKickAccessToken",
        "hasTwitchAccessToken",
    ]) {
        assert.equal(hasExistingProviderSetup({ [flag]: true }), true, flag);
        assert.equal(shouldShowOnboarding({ [flag]: true }), false, flag);
    }
    assert.equal(hasExistingProviderSetup({ hasSpotifyClientSecret: "yes" }), false);
    assert.equal(shouldShowOnboarding({ hasSpotifyClientSecret: "yes" }), true);
});

test("invalid config does not block the app with onboarding", () => {
    assert.equal(shouldShowOnboarding(null), false);
    assert.equal(shouldShowOnboarding("bad"), false);
    assert.equal(shouldShowOnboarding([]), false);
});

test("welcome step renders the first-run guide", () => {
    const html = renderComponent(
        "src/features/onboarding/OnboardingDialog.tsx",
        { onClose() {} }
    );
    assert.match(html, /Welcome to Chataoke/);
    assert.match(html, /Local only/);
    assert.match(html, /Set up Spotify/);
    assert.match(html, /Skip for now/);
    assert.match(html, /role="dialog"/);
    assert.match(html, /aria-modal="true"/);
});

test("first-run guide is wired to config, real credentials, and OAuth", () => {
    const app = read("src/renderer/App.tsx");
    assert.match(app, /shouldShowOnboarding/);
    assert.match(app, /OnboardingDialog/);
    assert.match(app, /onboardingCompleted: true/);

    const dialog = read("src/features/onboarding/OnboardingDialog.tsx");
    assert.match(dialog, /CredentialSetupDialog/);
    assert.match(dialog, /beginSpotifyAuth/);
    assert.match(dialog, /onboarding\.spotifyHeading/);
    assert.match(dialog, /onboarding\.chatHeading/);
    assert.match(dialog, /home\.connections\.actionConnect/);

    const settings = read(
        "src/features/settings/components/Settings.tsx"
    );
    const general = read(
        "src/features/settings/components/sections/General.tsx"
    );
    assert.match(settings, /onOpenOnboarding/);
    assert.match(general, /onOpenOnboarding/);
    assert.match(general, /general\.welcomeGuide/);
});

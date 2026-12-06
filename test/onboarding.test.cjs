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
        return renderToStaticMarkup(React.createElement(Component, props));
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
    assert.equal(
        hasExistingProviderSetup({ hasSpotifyClientSecret: "yes" }),
        false
    );
    assert.equal(shouldShowOnboarding({ hasSpotifyClientSecret: "yes" }), true);
});

test("invalid config does not block the app with onboarding", () => {
    assert.equal(shouldShowOnboarding(null), false);
    assert.equal(shouldShowOnboarding("bad"), false);
    assert.equal(shouldShowOnboarding([]), false);
});

test("welcome step renders as a full page with a graphic stage", () => {
    const html = renderComponent("src/features/onboarding/OnboardingPage.tsx", {
        onClose() {},
    });
    assert.match(html, /Welcome to/);
    assert.match(html, /onboarding-title-brand/);
    assert.match(html, />Chataoke</);
    assert.doesNotMatch(html, /onboarding-feature-list/);
    assert.match(html, /Get started/);
    assert.match(html, /Skip for now/);
    assert.match(html, /class="onboarding-page"/);
    assert.match(html, /class="onboarding-visual"/);
    assert.match(html, /onboarding-shapes/);
    assert.equal((html.match(/onboarding-progress-line/g) || []).length, 3);
    assert.doesNotMatch(html, /onboarding-progress-dot/);
    assert.match(html, /<main class="onboarding-page"/);
    assert.doesNotMatch(html, /role="dialog"/);
    assert.doesNotMatch(html, /aria-modal="true"/);
});

test("Spotify step uses inline credentials and automatic verification", () => {
    const page = read("src/features/onboarding/OnboardingPage.tsx");
    assert.doesNotMatch(page, /onboarding\.spotifyNotConnected/);
    assert.match(page, /className="onboarding-platform"/);
    assert.match(page, /onboarding\.chatPickLead/);
    assert.match(page, /onboarding\.chatKickHeading/);
    assert.match(page, /onboarding\.chatTwitchHeading/);
    assert.match(page, /onboarding-platform-grid/);
    assert.match(page, /const goBack/);
    assert.match(page, /onboarding-connect-card/);
    assert.match(page, /onboarding-connect-steps/);
    assert.match(page, /onboarding-connect-fields/);
    assert.match(page, /onboarding-connect-verified/);
    assert.doesNotMatch(page, /onboarding-chat-grid/);
    assert.doesNotMatch(page, /onboarding-provider/);
    assert.match(page, /i18nKey="onboarding\.spotifyStepCreate"/);
    assert.match(page, /className="onboarding-inline-link"/);
    assert.doesNotMatch(page, /onboarding\.openDashboard/);
    assert.match(page, /className="onboarding-progress-step"/);
    assert.match(page, /onboarding-progress-line/);
    assert.doesNotMatch(page, /onboarding-progress-dot/);
    assert.match(page, /disabled=\{index >= step\}/);
    assert.match(page, /disabled=\{step === 0\}/);
    assert.match(page, /\{view\.state !== "setup" && \(/);
    assert.match(page, /className="onboarding-title-spotify"/);
    assert.match(page, /className="onboarding-connect-card"/);
    assert.match(page, /className="onboarding-connect-guide"/);
    assert.match(page, /className="onboarding-connect-fields"/);
    assert.match(page, /saveServiceSecrets\(/);
    assert.match(page, /spotify:auth/);
    assert.match(page, /SpotifyBrandIcon/);
    assert.match(page, /KickBrandIcon/);
    assert.match(page, /TwitchBrandIcon/);
    assert.match(page, /iconOnly/);
    assert.match(page, /data-copied/);
    assert.match(page, /onboarding\.chatStepCredentialsTitle/);
    assert.match(page, /disabled=\{!canContinue\}/);
    assert.match(page, /views\.kick\.state === "connected"/);
    assert.match(page, /views\.twitch\.state === "connected"/);
    assert.match(page, /onboarding-connect-verified/);
    assert.match(page, /onboarding-connect-status/);
    assert.doesNotMatch(page, /onboarding\.checkConnection/);
    assert.doesNotMatch(page, /onboarding\.replaceCredentials/);
    assert.doesNotMatch(page, /onboarding\.addCredentials/);
    assert.doesNotMatch(page, /KeyRound/);

    assert.match(en.onboarding.spotifyStepCreate, /<dashboard>.*<\/dashboard>/);
    assert.match(
        en.onboarding.spotifyStepCreate,
        /Spotify developer dashboard/
    );
    assert.match(en.common.setupStepCreate, /\{\{service\}\}/);

    const dialog = read(
        "src/features/settings/components/sections/CredentialSetupDialog.tsx"
    );
    assert.match(dialog, /showGuide = true/);
    assert.match(dialog, /mode === "replace" \|\| !showGuide \? 2 : 1/);
    assert.match(dialog, /\{showGuide && \(/);
    assert.match(dialog, /startsOnCredentials/);
    assert.match(dialog, /studio-credential-dialog-footer--end/);
    assert.match(dialog, /studio-credential-guide/);
    assert.match(dialog, /serviceId === "twitch"/);
    assert.match(dialog, /serviceId === "kick"/);
    assert.match(en.common.setupGuideKickBot, /bot/);
    assert.match(en.common.setupGuideKickPermissions, /chat feed/);
    assert.match(en.common.setupGuideCategory, /Chat Bot/);

    const visual = read("src/features/onboarding/OnboardingVisual.tsx");
    assert.doesNotMatch(visual, /<Check\b/);

    const css = read("src/features/onboarding/onboarding.css");
    assert.match(
        css,
        /\.onboarding-code \{[^}]*justify-content: space-between/s
    );
    assert.match(
        css,
        /\.onboarding-code \.studio-button \{[^}]*margin-left: auto/s
    );
    assert.match(
        css,
        /@media \(max-width: 900px\)[\s\S]*?\.onboarding-visual \{\s*display: none;/
    );
});

test("chat step picks a platform, then shows its isolated setup screen", () => {
    const page = read("src/features/onboarding/OnboardingPage.tsx");
    assert.match(page, /type ChatService = "kick" \| "twitch";/);
    assert.match(page, /step === 2 && !chatService/);
    assert.match(page, /step === 2 && chatService && chatGuide/);
    assert.match(page, /onboarding-connect-card/);
    assert.match(page, /onboarding-connect-steps/);
    assert.match(page, /onboarding-connect-fields/);
    assert.match(page, /onboarding-connect-verified/);
    assert.match(page, /onboarding-content--chat/);
    assert.match(page, /onboarding\.chatStepCreate/);
    assert.match(page, /chatService\}:auth/);
    assert.match(page, /data-brand=\{chatService\}/);
    assert.doesNotMatch(page, /onboarding-provider/);

    const css = read("src/features/onboarding/onboarding.css");
    assert.match(css, /\.onboarding-platform::before[^}]*width: 4px/s);
    assert.match(css, /--platform-belt: #53fc18/);
    assert.match(css, /--platform-belt: #9146ff/);
    assert.match(css, /onboarding-chat-view-in/);

    assert.match(en.onboarding.chatStepCreate, /<dashboard>.*<\/dashboard>/);
    assert.match(en.onboarding.chatPickLead, /Kick or Twitch/);
});

test("first-run page is wired to config, real credentials, and OAuth", () => {
    const app = read("src/renderer/App.tsx");
    assert.match(app, /shouldShowOnboarding/);
    assert.match(app, /OnboardingPage/);
    assert.match(app, /onboardingCompleted: true/);

    const page = read("src/features/onboarding/OnboardingPage.tsx");
    assert.match(page, /PlatformButton/);
    assert.match(page, /beginSpotifyAuth/);
    assert.match(page, /onboarding\.spotifyHeading/);
    assert.match(page, /onboarding\.chatHeading/);
    assert.match(page, /onboarding\.chatPickLead/);

    const visual = read("src/features/onboarding/OnboardingVisual.tsx");
    assert.match(visual, /onboarding-shapes/);
    assert.match(visual, /Music2/);
    assert.doesNotMatch(visual, /🎵|💬|🎧/);
    assert.doesNotMatch(visual, /onboarding-vinyl/);
    assert.doesNotMatch(visual, /onboarding-channel/);
    assert.doesNotMatch(visual, /BrandMark/);

    const titlebar = read("src/ui/components/Titlebar.tsx");
    assert.match(titlebar, /disabled=\{!onHome\}/);
    assert.match(app, /onHome=\{onboardingOpen \? undefined : handleHome\}/);

    const settings = read("src/features/settings/components/Settings.tsx");
    const general = read(
        "src/features/settings/components/sections/General.tsx"
    );
    assert.match(settings, /onOpenOnboarding/);
    assert.match(general, /onOpenOnboarding/);
    assert.match(general, /general\.welcomeGuide/);
});

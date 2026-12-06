const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const {
    renderSpotifyAuthPage,
} = require("../src/features/spotify/auth/page.ts");
const { renderAuthResultPage } = require("../src/shared/authResultPage.ts");

const root = path.resolve(__dirname, "..");
const read = (relativePath) =>
    fs.readFileSync(path.join(root, relativePath), "utf8");

test("Spotify auth success page is branded and escapes the display name", () => {
    const html = renderSpotifyAuthPage({
        tone: "success",
        title: "Spotify connected",
        message: "Signed in as <script>alert(1)</script>.",
        hint: "You can close this tab and return to Chataoke.",
    });

    assert.match(html, /data-tone="success"/);
    assert.match(html, /Spotify connected/);
    assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
    assert.match(html, /You can close this tab/);
    assert.match(html, /Chataoke/);
    assert.doesNotMatch(html, /<script/i);
});

test("Spotify auth error page uses the error tone", () => {
    const html = renderSpotifyAuthPage({
        tone: "error",
        title: "Spotify not connected",
        message: "Spotify returned an error.",
        hint: "Close this tab and try again from Chataoke.",
    });

    assert.match(html, /data-tone="error"/);
    assert.match(html, /Spotify not connected/);
    assert.match(html, /#fda4af/);
});

test("Kick and Twitch result pages use their platform glow and escape names", () => {
    const kick = renderAuthResultPage({
        tone: "success",
        title: "Kick connected",
        message: "Signed in as <b>bad</b>.",
        hint: "You can close this tab and return to Chataoke.",
        platformGlow: "rgba(83, 252, 24, 0.10)",
    });

    assert.match(kick, /data-tone="success"/);
    assert.match(kick, /Kick connected/);
    assert.match(kick, /&lt;b&gt;bad&lt;\/b&gt;/);
    assert.match(kick, /83, 252, 24/);
    assert.match(kick, /Chataoke/);
    assert.doesNotMatch(kick, /<script/i);

    const twitch = renderAuthResultPage({
        tone: "cancelled",
        title: "Twitch connection cancelled",
        message: "No changes were made.",
        hint: "You can close this tab.",
        platformGlow: "rgba(145, 70, 255, 0.16)",
    });

    assert.match(twitch, /data-tone="cancelled"/);
    assert.match(twitch, /Twitch connection cancelled/);
    assert.match(twitch, /145, 70, 255/);
    assert.match(twitch, /#fcd34d/);
});

test("Kick and Twitch callbacks serve branded result pages", () => {
    const kick = read("src/features/kick/auth/server.ts");
    const twitch = read("src/features/twitch/auth/server.ts");

    assert.match(kick, /sendKickPage/);
    assert.match(kick, /Kick connected/);
    assert.match(kick, /Kick connection cancelled/);
    assert.match(kick, /access_denied/);
    assert.doesNotMatch(kick, /✅|❌/);

    assert.match(twitch, /sendTwitchPage/);
    assert.match(twitch, /Twitch connected/);
    assert.match(twitch, /Twitch connection cancelled/);
    assert.match(twitch, /access_denied/);
    assert.doesNotMatch(twitch, /✅|❌/);
});

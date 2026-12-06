"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const read = (relativePath) =>
    fs.readFileSync(path.join(root, relativePath), "utf8");

const { chatReply } = require("../src/shared/chatReplies");
const {
    songRequestErrorMessage,
} = require("../src/shared/songRequestOutcome");

test("chat replies follow the selected reply language", () => {
    assert.equal(
        chatReply("permissionDenied", "en"),
        "You don't have permission to request songs."
    );
    assert.equal(
        chatReply("permissionDenied", "tr"),
        "Şarkı isteği yapma izniniz yok."
    );
    assert.equal(
        chatReply("volumeRange", "tr"),
        "Lütfen 0 ile 100 arasında bir ses seviyesi girin."
    );
    assert.equal(
        songRequestErrorMessage("not-found", "tr"),
        "Eşleşen parça bulunamadı."
    );
    assert.equal(
        songRequestErrorMessage("offline", "en"),
        "Song requests are only accepted while the stream is live."
    );
});

test("request and volume replies no longer ship hard-coded English", () => {
    const songRequest = read("src/core/commands/songRequest.ts");
    const registry = read("src/core/commands/registry.ts");

    assert.doesNotMatch(songRequest, /You don't have permission/);
    assert.doesNotMatch(songRequest, /Please provide a song name/);
    assert.doesNotMatch(registry, /Something went wrong, please try again/);
    assert.doesNotMatch(registry, /Spotify is not connected\./);
    assert.doesNotMatch(registry, /Please enter a volume between 0 and 100/);
    assert.match(registry, /requestedVolume < 0/);
    assert.match(registry, /requestedVolume > 100/);
});

test("fresh profiles allow anyone to request by default", () => {
    const config = read("src/core/config/index.ts");
    assert.match(config, /canAnyonePlaySong: true/);
});

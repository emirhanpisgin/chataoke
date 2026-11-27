"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");

const {
    selectBestTrack,
} = require("../src/features/spotify/playback/searchRanking");

const blindingLightsSingle = {
    uri: "spotify:track:6qYkmqFsXbj8CQjAdbYz07",
    name: "Blinding Lights",
    artists: [{ name: "The Weeknd" }],
    popularity: 65,
    is_playable: true,
};
const blindingLightsAlbum = {
    uri: "spotify:track:0VjIjW4GlUZAMYd2vXMi3b",
    name: "Blinding Lights",
    artists: [{ name: "The Weeknd" }],
    popularity: 92,
    is_playable: true,
};
const starboy = {
    uri: "spotify:track:7MXVkk9YMctZqd1Srtv4MB",
    name: "Starboy",
    artists: [{ name: "The Weeknd" }, { name: "Daft Punk" }],
    popularity: 93,
    is_playable: true,
};
const asItWas = {
    uri: "spotify:track:4Dvkj6JhhA12EX05fT7y2e",
    name: "As It Was",
    artists: [{ name: "Harry Styles" }],
    popularity: 91,
    is_playable: true,
};
const cover = {
    uri: "spotify:track:4RxbD7XKE1xxeQ7y8l8w1a",
    name: "Blinding Lights",
    artists: [{ name: "RAVANO" }],
    popularity: 9,
    is_playable: true,
};

test("spotify ranking skips higher-popularity unrelated first result", () => {
    const selected = selectBestTrack("blinding lights", [
        starboy,
        asItWas,
        blindingLightsSingle,
        cover,
    ]);
    assert.equal(selected.uri, blindingLightsSingle.uri);
});

test("spotify ranking prefers exact title and artist match", () => {
    const selected = selectBestTrack("blinding lights the weeknd", [
        starboy,
        blindingLightsSingle,
        blindingLightsAlbum,
        cover,
    ]);
    assert.equal(selected.uri, blindingLightsAlbum.uri);
});

test("spotify ranking still picks an exact title when query is only a title", () => {
    const selected = selectBestTrack("starboy", [starboy, asItWas]);
    assert.equal(selected.uri, starboy.uri);
});

test("spotify ranking falls back to the provider order when nothing matches", () => {
    const selected = selectBestTrack("unknown random phrase", [
        starboy,
        asItWas,
    ]);
    assert.equal(selected.uri, starboy.uri);
});

test("spotify ranking handles case, punctuation and diacritics", () => {
    const sam = {
        uri: "spotify:track:sam",
        name: "Şam",
        artists: [{ name: "Şam" }],
        popularity: 64,
        is_playable: true,
    };
    const selected = selectBestTrack("  SAM!!! ", [starboy, sam]);
    assert.equal(selected.uri, sam.uri);
});

test("spotify ranking skips an unplayable exact match when possible", () => {
    const unplayable = {
        ...blindingLightsSingle,
        uri: "spotify:track:unplayable",
        is_playable: false,
    };
    const selected = selectBestTrack("blinding lights", [
        unplayable,
        cover,
    ]);
    assert.equal(selected.uri, cover.uri);
});

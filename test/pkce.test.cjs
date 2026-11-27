"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");

const {
    generateCodeVerifier,
    generateCodeChallenge,
} = require("../src/shared/utils/pkce");

test("PKCE verifier does not depend on Math.random", () => {
    const original = Math.random;
    Math.random = () => 0.42;
    try {
        const first = generateCodeVerifier();
        const second = generateCodeVerifier();
        assert.notEqual(first, second, "two verifiers must not be predictable");
        assert.match(first, /^[A-Za-z0-9\-._~]{43,128}$/);
        assert.match(second, /^[A-Za-z0-9\-._~]{43,128}$/);
    } finally {
        Math.random = original;
    }
});

test("PKCE challenge is the base64url SHA-256 of the verifier", () => {
    const crypto = require("node:crypto");
    const verifier = "test-verifier";
    const expected = crypto
        .createHash("sha256")
        .update(verifier)
        .digest("base64")
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/, "");
    assert.equal(generateCodeChallenge(verifier), expected);
});

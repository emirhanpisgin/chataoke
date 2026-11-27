import crypto, { randomBytes } from "crypto";

export function generateCodeVerifier(length = 128) {
    // PKCE verifier must come from a CSPRNG. Math.random is predictable and
    // would let a code-interception attacker guess the verifier.
    const size =
        Number.isInteger(length) && length >= 43 && length <= 128
            ? length
            : 128;
    return randomBytes(size).toString("base64url").slice(0, size);
}

export function generateCodeChallenge(codeVerifier: string) {
    const hash = crypto.createHash("sha256").update(codeVerifier).digest();
    // base64-url encode (replace + / = characters)
    return hash
        .toString("base64")
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/, "");
}

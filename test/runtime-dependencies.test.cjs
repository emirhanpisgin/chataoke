"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const pkg = require("../package.json");

/**
 * Imports that ship in the Electron bundle must be declared dependencies.
 * Relying on a transitive dev dependency makes `npm ci --omit=dev` and
 * third-party notice generation non-reproducible.
 */
test("shipped runtime imports are declared dependencies", () => {
    const runtimeImports = {
        express: [
            "src/features/kick/auth/server.ts",
            "src/features/twitch/auth/server.ts",
            "src/features/spotify/auth/server.ts",
        ],
        ws: ["src/features/twitch/chat/listener.ts"],
        chalk: ["src/core/logging/index.ts"],
    };

    for (const [moduleName, files] of Object.entries(runtimeImports)) {
        for (const file of files) {
            const source = fs.readFileSync(path.join(root, file), "utf8");
            assert.match(
                source,
                new RegExp(`from\\s+["']${moduleName}["']`),
                `${file} must import ${moduleName}`
            );
        }
        assert.ok(
            pkg.dependencies?.[moduleName],
            `${moduleName} is bundled at runtime and must be a dependency`
        );
    }

    const notices = fs.readFileSync(
        path.join(root, "THIRD-PARTY-NOTICES.md"),
        "utf8"
    );
    for (const moduleName of Object.keys(runtimeImports)) {
        assert.match(
            notices,
            new RegExp(`\\|\\s+\\\`${moduleName}\\\`\\s+\\|`),
            `${moduleName} must appear in the generated third-party notices`
        );
    }
});

test("test-only YAML parsing is declared as a dev dependency", () => {
    const source = fs.readFileSync(
        path.join(root, "test/release-workflow.test.cjs"),
        "utf8"
    );
    assert.match(source, /require\("js-yaml"\)/);
    assert.ok(pkg.devDependencies?.["js-yaml"]);
});

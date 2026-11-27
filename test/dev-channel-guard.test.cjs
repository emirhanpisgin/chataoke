"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");

test("tray test channel is gated to development builds", () => {
    const source = fs.readFileSync(
        path.join(root, "src/main/index.ts"),
        "utf8"
    );
    const start = source.indexOf('ipcMain.on("tray:test-create"');
    assert.notEqual(start, -1, "tray:test-create handler must exist");
    const end = source.indexOf("\n});", start);
    assert.notEqual(end, -1, "tray:test-create handler must end");
    const handler = source.slice(start, end + 4);

    assert.match(
        handler,
        /process\.env\.NODE_ENV\s*!==\s*["']development["']/,
        "production builds must ignore tray:test-create"
    );
});

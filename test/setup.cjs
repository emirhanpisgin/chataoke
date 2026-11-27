"use strict";

/**
 * ts-node registers `.ts` after `.json`, so an extensionless import of a module
 * that has both `name.ts` and `name.json` siblings resolves to the JSON file.
 * `@/shared/brand` is exactly that shape (brand.ts + brand.json), which breaks
 * tests that import the typed constants. Make TypeScript win over JSON.
 */
const Module = require("node:module");

const extensions = Module._extensions;
const current = { ...extensions };
const preferred = [".js", ".ts", ".tsx", ".jsx", ".json", ".node"];

for (const key of Object.keys(extensions)) delete extensions[key];
for (const key of preferred) {
    if (current[key]) extensions[key] = current[key];
}
for (const [key, loader] of Object.entries(current)) {
    if (!(key in extensions)) extensions[key] = loader;
}

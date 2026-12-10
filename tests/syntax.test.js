const fs = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");

const server = fs.readFileSync("server.js", "utf8");
const html = fs.readFileSync("public/index.html", "utf8");

assert.doesNotThrow(() => new vm.Script(server, { filename: "server.js" }));

const inlineScripts = [...html.matchAll(/<script\\b[^>]*>([\\s\\S]*?)<\\/script>/gi)]
  .map(match => match[1].trim())
  .filter(Boolean);

assert.ok(inlineScripts.length > 0, "Expected at least one inline browser script");
inlineScripts.forEach((script, index) => {
  assert.doesNotThrow(
    () => new vm.Script(script, { filename: "public/index.html:inline-" + index }),
    "Inline browser script " + index + " must parse"
  );
});

assert.match(server, /const INFINITE_RESOURCES=false/);
assert.match(server, /const INFINITE_TROOPS=true/);
assert.match(server, /breedingRemainingDays:14/);
assert.match(server, /app\\.post\\("\/api\/horse\/buy"/);
assert.match(server, /function mineStorageCapacity\\(level\\)/);
assert.match(server, /app\\.post\\("\/api\/mines\/transport"/);

console.log("Syntax and core-rule checks passed.");

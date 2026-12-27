"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const read = (file, encoding = "utf8") => fs.readFileSync(path.join(__dirname, "public", file), encoding);
const dist = path.join(__dirname, "dist");
const license = fs.readFileSync(path.join(__dirname, "LICENSE"), "utf8").trim();
const audioCredits = read("audio/credits.txt").trim();

// Embed only the PNGs the renderer loads, leaving the original chroma-key atlas out.
const inlineScript = file => read(file)
  .replace(/"(assets\/[\w-]+\.png)(?:\?[^"]*)?"/g, (_, file) => `"data:image/png;base64,${read(file, "base64")}"`)
  .replace(/"(audio\/[\w-]+\.(wav|mp3))"/g, (_, file, format) => {
    const mime = format === "mp3" ? "audio/mpeg" : "audio/wav";
    return `"data:${mime};base64,${read(file, "base64")}"`;
  })
  .replace(/<\/script/gi, "<\\/script");

const html = read("index.html")
  .replace(/(?=<html\b)/, () => `<!--\nScrapstorm Squadron\n\n${license}\n\n${audioCredits}\n-->\n`)
  .replace(/<link rel="stylesheet" href="styles\.css(?:\?[^"]*)?"\s*\/>/, () => `<style>\n${read("styles.css")}\n</style>`)
  .replace(/<script src="([\w-]+\.js)(?:\?[^"]*)?"><\/script>/g, (_, file) => `<script>\n${inlineScript(file)}\n</script>`);

assert.ok(license && html.includes(license), "Expected the license in the standalone HTML");
assert.ok(html.includes("<style>") && html.includes("<script>"), "Expected inline CSS and game script");
// Missing art would silently switch the game to its procedural fallback.
assert.equal(html.match(/loadGameImage\("data:image\/png;base64,/g)?.length, 2, "Expected the sprite atlas and battlefield");
assert.equal(html.match(/"data:audio\/wav;base64,/g)?.length, 12, "Expected all sound effects");
assert.equal(html.match(/"data:audio\/mpeg;base64,/g)?.length, 2, "Expected both music tracks");
assert.ok(!/<script[^>]+src=|<link rel="stylesheet"|["'](?:assets|audio)\//i.test(html), "Found an external game resource");

fs.mkdirSync(dist, { recursive: true });
fs.copyFileSync(path.join(__dirname, "public", "social.jpg"), path.join(dist, "social.jpg"));
fs.writeFileSync(path.join(dist, "index.html"), html);
console.log(`Built dist/index.html (${(Buffer.byteLength(html) / 1024 / 1024).toFixed(2)} MiB)`);

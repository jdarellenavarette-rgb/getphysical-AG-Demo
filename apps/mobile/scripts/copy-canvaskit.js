/**
 * Puts Skia's browser engine (canvaskit.wasm) in public/, so the web app serves it at
 * /canvaskit.wasm. It is loaded only when a Prism screen first needs it. Run before a web build.
 */
const fs = require("fs");
const path = require("path");

const source = require.resolve("canvaskit-wasm/bin/full/canvaskit.wasm", {
  paths: [path.dirname(require.resolve("@shopify/react-native-skia/package.json"))],
});
const target = path.join(__dirname, "..", "public", "canvaskit.wasm");
fs.copyFileSync(source, target);
console.log(`Copied Skia's web engine to ${path.relative(process.cwd(), target)}`);

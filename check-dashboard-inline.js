import { readFileSync } from "node:fs";
import { Script } from "node:vm";

const workerPath = new URL("./worker.js", import.meta.url);
const source = readFileSync(workerPath, "utf8");
const marker = "const DASHBOARD_HTML = ";
const assignment = source.indexOf(marker);

if (assignment === -1) {
  throw new Error("Could not find DASHBOARD_HTML in worker.js");
}

let cursor = assignment + marker.length;
if (source[cursor] !== '"') {
  throw new Error("DASHBOARD_HTML is not assigned a double-quoted string literal");
}

const literalStart = cursor++;
let escaped = false;
let closed = false;

for (; cursor < source.length; cursor++) {
  const char = source[cursor];
  if (escaped) {
    escaped = false;
  } else if (char === "\\") {
    escaped = true;
  } else if (char === '"') {
    cursor++;
    closed = true;
    break;
  }
}

if (!closed) {
  throw new Error("DASHBOARD_HTML string literal is not terminated");
}

const literal = source.slice(literalStart, cursor);
// Compile only the string-literal expression; do not execute Worker code.
const html = new Script(literal, { filename: "worker.js:DASHBOARD_HTML" }).runInNewContext();
if (typeof html !== "string") {
  throw new Error("DASHBOARD_HTML did not evaluate to a string");
}

const inlineScripts = [...html.matchAll(/<script\\b[^>]*>([\\s\\S]*?)<\\/script\\s*>/gi)];
if (inlineScripts.length === 0) {
  throw new Error("No inline scripts found in DASHBOARD_HTML");
}

for (let index = 0; index < inlineScripts.length; index++) {
  const body = inlineScripts[index][1].trim();
  if (!body) continue;
  new Script(body, { filename: `worker.js:inline-script-${index + 1}` });
}

console.log(`Checked ${inlineScripts.length} inline script(s) in DASHBOARD_HTML.`);

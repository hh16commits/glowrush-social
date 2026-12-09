import { readFileSync } from "node:fs";
import { Script } from "node:vm";

const source = readFileSync(new URL("./worker.js", import.meta.url), "utf8");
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

// Compile only the string-literal expression; do not execute Worker code.
const literal = source.slice(literalStart, cursor);
const html = new Script(literal, { filename: "worker.js:DASHBOARD_HTML" }).runInNewContext();
if (typeof html !== "string") {
  throw new Error("DASHBOARD_HTML did not evaluate to a string");
}

const scripts = [];
let searchFrom = 0;
while (true) {
  const openTag = html.indexOf("<script", searchFrom);
  if (openTag === -1) break;
  const tagEnd = html.indexOf(">", openTag + 7);
  if (tagEnd === -1) throw new Error("Unterminated inline script opening tag");
  const closeTag = html.indexOf("</script>", tagEnd + 1);
  if (closeTag === -1) throw new Error("Unterminated inline script body");
  scripts.push(html.slice(tagEnd + 1, closeTag));
  searchFrom = closeTag + "</script>".length;
}

if (scripts.length === 0) {
  throw new Error("No inline scripts found in DASHBOARD_HTML");
}

for (let index = 0; index < scripts.length; index++) {
  const body = scripts[index].trim();
  if (!body) continue;
  new Script(body, { filename: `worker.js:inline-script-${index + 1}` });
}

console.log(`Checked ${scripts.length} inline script(s) in DASHBOARD_HTML.`);

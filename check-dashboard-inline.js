import { Script } from "node:vm";
import { DASHBOARD_HTML } from "./dashboard-ui.js";

if (typeof DASHBOARD_HTML !== "string") throw new Error("Dashboard HTML is not a string");

function extractBlocks(html, tagName) {
  const blocks = [];
  const expression = new RegExp("<" + tagName + "\\b[^>]*>([\\s\\S]*?)</" + tagName + ">", "gi");
  for (const match of html.matchAll(expression)) blocks.push(match[1]);
  return blocks;
}

function validateCssBraces(css, filename) {
  let depth = 0;
  let quote = null;
  let comment = false;
  let escaped = false;
  for (let index = 0; index < css.length; index++) {
    const char = css[index];
    const next = css[index + 1];
    if (comment) {
      if (char === "*" && next === "/") { comment = false; index++; }
      continue;
    }
    if (quote) {
      if (escaped) { escaped = false; continue; }
      if (char === "\\\\") { escaped = true; continue; }
      if (char === quote) quote = null;
      continue;
    }
    if (char === "/" && next === "*") { comment = true; index++; continue; }
    if (char === "'" || char === '"') { quote = char; continue; }
    if (char === "{") depth++;
    if (char === "}") {
      depth--;
      if (depth < 0) throw new Error(filename + ": unexpected closing CSS brace at offset " + index);
    }
  }
  if (comment) throw new Error(filename + ": unterminated CSS comment");
  if (quote) throw new Error(filename + ": unterminated CSS string");
  if (depth !== 0) throw new Error(filename + ": unbalanced CSS braces (depth " + depth + ")");
}

const scripts = extractBlocks(DASHBOARD_HTML, "script");
if (scripts.length === 0) throw new Error("No inline scripts found in dashboard");
for (let index = 0; index < scripts.length; index++) {
  const body = scripts[index].trim();
  if (body) new Script(body, { filename: `dashboard:inline-script-${index + 1}` });
}

const styles = extractBlocks(DASHBOARD_HTML, "style");
if (styles.length === 0) throw new Error("No inline styles found in dashboard");
for (let index = 0; index < styles.length; index++) {
  validateCssBraces(styles[index], `dashboard:inline-style-${index + 1}`);
}

if (!DASHBOARD_HTML.includes('id="appDialog"')) throw new Error("Accessible dialog is missing");
if (!DASHBOARD_HTML.includes('aria-label="Основная навигация"')) throw new Error("Primary navigation label is missing");
console.log(`Checked ${scripts.length} inline script(s) and ${styles.length} inline style block(s) in dashboard.`);

import { Script } from "node:vm";
import { DASHBOARD_HTML } from "./dashboard-ui.js";

if (typeof DASHBOARD_HTML !== "string") throw new Error("Dashboard HTML is not a string");
const scripts = [];
let searchFrom = 0;
while (true) {
  const openTag = DASHBOARD_HTML.indexOf("<script", searchFrom);
  if (openTag === -1) break;
  const tagEnd = DASHBOARD_HTML.indexOf(">", openTag + 7);
  if (tagEnd === -1) throw new Error("Unterminated inline script opening tag");
  const closeTag = DASHBOARD_HTML.indexOf("</script>", tagEnd + 1);
  if (closeTag === -1) throw new Error("Unterminated inline script body");
  scripts.push(DASHBOARD_HTML.slice(tagEnd + 1, closeTag));
  searchFrom = closeTag + "</script>".length;
}
if (scripts.length === 0) throw new Error("No inline scripts found in dashboard");
for (let index = 0; index < scripts.length; index++) {
  const body = scripts[index].trim();
  if (body) new Script(body, {filename: `dashboard:inline-script-${index + 1}`});
}
if (!DASHBOARD_HTML.includes('id="appDialog"')) throw new Error("Accessible dialog is missing");
if (!DASHBOARD_HTML.includes('aria-label="Основная навигация"')) throw new Error("Primary navigation label is missing");
console.log(`Checked ${scripts.length} inline script(s) in dashboard.`);

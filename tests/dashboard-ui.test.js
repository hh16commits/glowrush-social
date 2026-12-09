import test from "node:test";
import assert from "node:assert/strict";
import { DASHBOARD_HTML } from "../dashboard-ui.js";

const scriptStart = DASHBOARD_HTML.indexOf("<script>");
const scriptEnd = DASHBOARD_HTML.indexOf("</script>", scriptStart);
assert.ok(scriptStart >= 0 && scriptEnd > scriptStart, "dashboard inline script exists");
const script = DASHBOARD_HTML.slice(scriptStart + "<script>".length, scriptEnd);

test("dashboard uses responsive navigation, accessible dialog and reduced-motion support", () => {
  assert.ok(DASHBOARD_HTML.includes('aria-label="Основная навигация"'));
  assert.ok(DASHBOARD_HTML.includes('id="appDialog"'));
  assert.ok(DASHBOARD_HTML.includes("max-width:760px"));
  assert.ok(DASHBOARD_HTML.includes("max-width:420px"));
  assert.ok(DASHBOARD_HTML.includes("overflow-x:auto"));
  assert.ok(DASHBOARD_HTML.includes("prefers-reduced-motion"));
  assert.ok(DASHBOARD_HTML.includes('aria-live="polite"'));
});

test("dashboard IDs are unique and blocking native dialogs are absent", () => {
  const ids = Array.from(DASHBOARD_HTML.matchAll(/id="([^"]+)"/g), match => match[1]);
  assert.deepEqual(ids.filter((id, index) => ids.indexOf(id) !== index), []);
  for (const nativeDialog of ["prompt(", "confirm(", "alert("]) {
    assert.equal(script.includes(nativeDialog), false, "blocking browser dialog remains: " + nativeDialog);
  }
  for (const helper of ["function uiForm(", "function uiPrompt(", "function uiConfirm("]) {
    assert.ok(script.includes(helper), "shared dialog helper is missing: " + helper);
  }
});

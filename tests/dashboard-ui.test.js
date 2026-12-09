import test from "node:test";
import assert from "node:assert/strict";
import { DASHBOARD_HTML } from "../dashboard-ui.js";

const script=DASHBOARD_HTML.match(/<script>([\\s\\S]*?)<\\/script>/i)?.[1]||"";

test("dashboard uses responsive navigation, accessible dialog and reduced-motion support",()=>{
  assert.match(DASHBOARD_HTML,/aria-label="Основная навигация"/);
  assert.match(DASHBOARD_HTML,/id="appDialog"/);
  assert.match(DASHBOARD_HTML,/max-width:760px/);
  assert.match(DASHBOARD_HTML,/max-width:420px/);
  assert.match(DASHBOARD_HTML,/overflow-x:auto/);
  assert.match(DASHBOARD_HTML,/prefers-reduced-motion/);
  assert.match(DASHBOARD_HTML,/aria-live="polite"/);
});

test("dashboard IDs are unique and blocking native dialogs are absent",()=>{
  const ids=[...DASHBOARD_HTML.matchAll(/\\bid="([^"]+)"/g)].map(match=>match[1]);
  assert.deepEqual(ids.filter((id,index)=>ids.indexOf(id)!==index),[]);
  assert.doesNotMatch(script,/\\b(?:window\\.)?(?:prompt|confirm|alert)\\s*\\(/);
  for(const name of ["uiForm","uiPrompt","uiConfirm"])assert.match(script,new RegExp("function "+name+"\\("));
});

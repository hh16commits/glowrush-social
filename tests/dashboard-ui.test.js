import test from "node:test";
import assert from "node:assert/strict";
import { DASHBOARD_HTML } from "../dashboard-ui.js";

import { readFileSync } from "node:fs";
import { Script } from "node:vm";

const workerSource = readFileSync(new URL("../worker.js", import.meta.url), "utf8").replace(/\r\n/g,"\n");
const readStringConstant = (name, source) => {
  const marker = "const " + name + " = ";
  const start = source.indexOf(marker);
  assert.ok(start >= 0, "missing " + name + " constant");
  const valueStart = start + marker.length;
  const end = source.indexOf(";\n", valueStart);
  assert.ok(end > valueStart, "unterminated " + name + " constant");
  return JSON.parse(source.slice(valueStart, end));
};
const serviceWorkerSource = readStringConstant("PWA_SERVICE_WORKER", workerSource);
const rootRouteStart = workerSource.indexOf('if (request.method === "GET" && url.pathname === "/")');
const healthRouteStart = workerSource.indexOf('if (request.method === "GET" && url.pathname === "/health")', rootRouteStart);
const rootRoute = workerSource.slice(rootRouteStart, healthRouteStart);

const scriptStart = DASHBOARD_HTML.indexOf("<script>");
const scriptEnd = DASHBOARD_HTML.indexOf("</script>", scriptStart);
assert.ok(scriptStart >= 0 && scriptEnd > scriptStart, "dashboard inline script exists");
const script = DASHBOARD_HTML.slice(scriptStart + "<script>".length, scriptEnd);
const navScriptMarker = 'var app=document.querySelector(".app")';
const navScriptStart = DASHBOARD_HTML.lastIndexOf("<script>", DASHBOARD_HTML.indexOf(navScriptMarker));
const navScriptEnd = DASHBOARD_HTML.indexOf("</script>", navScriptStart);
const navScript = DASHBOARD_HTML.slice(navScriptStart + "<script>".length, navScriptEnd);

test("dashboard uses responsive navigation, accessible dialog and reduced-motion support", () => {
  assert.ok(DASHBOARD_HTML.includes('aria-label="Основная навигация"'));
  assert.ok(DASHBOARD_HTML.includes('id="appDialog"'));
  assert.ok(DASHBOARD_HTML.includes("max-width:760px"));
  assert.ok(DASHBOARD_HTML.includes("max-width:420px"));
  assert.ok(DASHBOARD_HTML.includes("overflow-x:auto"));
  assert.ok(DASHBOARD_HTML.includes("prefers-reduced-motion"));
  assert.ok(DASHBOARD_HTML.includes('aria-live="polite"'));
});

test("navigation uses accessible icon rail with a persistent expand control", () => {
  assert.ok(DASHBOARD_HTML.includes('id="navCollapseToggle"'));
  assert.ok(DASHBOARD_HTML.includes('aria-label="Свернуть навигацию"'));
  assert.ok(DASHBOARD_HTML.includes('aria-label="Instagram Grid"'));
  assert.ok(DASHBOARD_HTML.includes('class="nav-icon" aria-hidden="true"'));
  assert.ok(DASHBOARD_HTML.includes('localStorage.setItem("glowrush-nav-expanded"'));
  assert.ok(DASHBOARD_HTML.includes(".app.nav-expanded{grid-template-columns:252px minmax(0,1fr)}"));
  assert.ok(DASHBOARD_HTML.includes("@media(max-width:760px)"));
});

test("mobile navigation is an accessible dismissible drawer with keyboard focus management", () => {
  assert.ok(DASHBOARD_HTML.includes('id="navMobileToggle"'));
  assert.ok(DASHBOARD_HTML.includes('aria-controls="sideNavPanel"'));
  assert.ok(DASHBOARD_HTML.includes('id="navMobileBackdrop"'));
  assert.match(navScript, /matchMedia\("\(max-width:1100px\)"\)/);
  assert.equal(DASHBOARD_HTML.includes('.app{display:block!important;grid-template-columns:minmax(0,1fr)!important}'), false);
  assert.equal(DASHBOARD_HTML.includes('.side{position:relative!important;top:auto!important;height:auto!important'), false);
  assert.equal(DASHBOARD_HTML.includes('.side{padding:8px 10px 7px!important}'), false);
  assert.ok(DASHBOARD_HTML.includes("mobile-nav-open"));
  assert.match(navScript, /event\.key==="Escape"/);
  assert.match(navScript, /event\.shiftKey&&document\.activeElement===first/);
  assert.match(navScript, /setMobileOpen\(false,true\)/);
  assert.ok(DASHBOARD_HTML.includes("translateX(-105%)"));
});

test("Growth Hub stacks cards on compact screens and hides raw Meta delete diagnostics", () => {
  assert.match(DASHBOARD_HTML, /@media\(max-width:1100px\)\{[\s\S]*?\.growth-grid\{grid-template-columns:minmax\(0,1fr\)\}/);
  assert.ok(DASHBOARD_HTML.includes("Токен для удаления недействителен или истёк."));
  assert.ok(DASHBOARD_HTML.includes("Код Meta "+"'+errorCode"));
  assert.equal(DASHBOARD_HTML.includes("'. Код: '+String(code)"), false);
});

test("Instagram post video preview exposes playback controls without autoplay", () => {
  assert.match(DASHBOARD_HTML, /<video id="feedVideo" controls playsinline preload="metadata" aria-label="Предпросмотр видео публикации"><\/video>/);
  assert.match(DASHBOARD_HTML, /<video id="videoPreview" class="media" controls playsinline><\/video>/);
  assert.doesNotMatch(DASHBOARD_HTML, /<video id="feedVideo"[^>]*autoplay/);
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

test("dashboard provides a skip link and a keyboard-focusable main landmark", () => {
  assert.ok(DASHBOARD_HTML.includes('<a class="skip-link" href="#mainContent">'));
  assert.ok(DASHBOARD_HTML.includes('<main id="mainContent" class="main" tabindex="-1">'));
  assert.ok(DASHBOARD_HTML.includes('aria-label="Основная навигация"'));
  assert.match(script, /setAttribute\("aria-current",button===activeNav\?"page":"false"\)/);
});

test("light and dark themes are toggleable and persist without overriding the system default", () => {
  assert.ok(DASHBOARD_HTML.includes('id="themeToggle"'));
  assert.match(script, /const THEME_STORAGE_KEY="glowrush-social-theme"/);
  assert.match(script, /function applyTheme\(theme,save=true\)/);
  assert.match(script, /localStorage\.setItem\(THEME_STORAGE_KEY,next\)/);
  assert.match(script, /matchMedia\("\(prefers-color-scheme: dark\)"\)/);
  assert.match(script, /dataset\.theme=next/);
  assert.ok(DASHBOARD_HTML.includes('html[data-theme="dark"] body'));
  for (const selector of [".side", ".field", ".calendar-day", ".calendar-filter-toolbar", ".calendar-time-head", ".calendar-time-label", ".calendar-time-slot", ".activity-card", ".activity-toolbar", ".activity-message", ".activity-empty", ".media-library-card", ".media-library-toolbar", ".media-view-switch", ".media-folder-chips", ".media-folder-chip", ".media-library-message", ".media-card", ".media-card-preview", ".media-card-tag", ".media-card-actions button", ".media-library-footer", ".growth-card", ".notification-panel"]) {
    assert.ok(DASHBOARD_HTML.includes('html[data-theme="dark"] ' + selector), "dark theme missing " + selector);
  }
});

test("phone layout keeps the month grid readable and controls comfortable to tap", () => {
  assert.ok(DASHBOARD_HTML.includes("@media(max-width:760px)"));
  assert.ok(DASHBOARD_HTML.includes("@media(max-width:420px)"));
  assert.ok(DASHBOARD_HTML.includes(".calendar-scroll>.calendar-weekdays,.calendar-scroll>.calendar-month-grid{min-width:700px}"));
  assert.ok(DASHBOARD_HTML.includes(".calendar-day{min-height:94px"));
  assert.ok(DASHBOARD_HTML.includes("min-height:44px"));
  const scrollStart = DASHBOARD_HTML.indexOf('<div class="calendar-scroll">');
  const weekdays = DASHBOARD_HTML.indexOf('id="calendarWeekdays"', scrollStart);
  const calendar = DASHBOARD_HTML.indexOf('id="calendarGrid"', weekdays);
  const scrollEnd = DASHBOARD_HTML.indexOf("</div></div><div class=\"calendar-legend\"", calendar);
  assert.ok(scrollStart >= 0 && weekdays > scrollStart && calendar > weekdays);
  assert.ok(scrollEnd > calendar, "calendar heading and grid must share a scroll container");
});

test("all visible search and filter fields expose accessible names", () => {
  for (const id of [
    "key", "historySearch", "historyFilter", "historyType",
    "mediaSearch", "mediaTypeFilter", "mediaFolderFilter", "mediaUploadedFrom", "mediaUploadedTo", "mediaSort"
  ]) {
    const input = Array.from(DASHBOARD_HTML.matchAll(/<(?:input|select)\b[^>]*>/g))
      .map(match => match[0])
      .find(tag => tag.includes('id="' + id + '"'));
    assert.ok(input, "missing form control " + id);
    assert.match(input, /aria-label=/, "missing accessible name for " + id);
  }
  assert.ok(DASHBOARD_HTML.includes('id="revealKey" type="button" aria-label='));
  assert.ok(DASHBOARD_HTML.includes('id="growthRefreshTeam" class="btn secondary" type="button" aria-label='));
});

test("admin key field identifies the current Worker and avoids saved-password autofill", () => {
  const input = Array.from(DASHBOARD_HTML.matchAll(/<input\b[^>]*>/g))
    .map(match => match[0])
    .find(tag => tag.includes('id="key"'));
  assert.ok(input, "admin key input exists");
  assert.match(input, /name="glowrush-social-admin-api-key"/);
  assert.match(input, /autocomplete="off"/);
  assert.match(input, /data-lpignore="true"/);
  assert.ok(DASHBOARD_HTML.includes("Ключ относится к текущему Worker."));
  assert.ok(DASHBOARD_HTML.includes("Production и Preview используют разные ключи."));
});

test("Growth Hub staff name is isolated from saved login autofill", () => {
  const input = Array.from(DASHBOARD_HTML.matchAll(/<input\b[^>]*>/g))
    .map(match => match[0])
    .find(tag => tag.includes('id="growthMemberName"'));
  assert.ok(input, "Growth Hub staff-name input exists");
  assert.match(input, /name="glowrush-team-member-name"/);
  assert.match(input, /autocomplete="off"/);
  assert.match(input, /autocapitalize="words"/);
  assert.match(input, /spellcheck="false"/);
});

test("PWA install prompt renders inside the header slot rather than obscuring page content", () => {
  assert.ok(DASHBOARD_HTML.includes('class="install-slot"'));
  assert.doesNotMatch(rootRoute, /document\.body\.insertBefore/);
  assert.match(rootRoute, /querySelector\("\.install-slot"\)/);
  assert.match(rootRoute, /slot\.appendChild\(b\)/);
  assert.match(rootRoute, /aria-label/);
  new Script(serviceWorkerSource, { filename: "pwa:service-worker" });
  assert.match(serviceWorkerSource, /await cache\.put\(r,response\.clone\(\)\)/);
  assert.match(serviceWorkerSource, /glowrush-social-shell-v5/);
});

test("dashboard groups the workspace and exposes Instagram Trial Reels options", () => {
  assert.ok(DASHBOARD_HTML.includes('navgroup-label'));
  assert.ok(DASHBOARD_HTML.includes('Trial Reels'));
  assert.ok(DASHBOARD_HTML.includes('trialGraduation'));
  assert.match(script,/isTrialReel/);
  assert.match(script,/trialGraduationStrategy/);
});

test("dashboard avoids global container-query collapse and keeps compact screens readable", () => {
  assert.doesNotMatch(DASHBOARD_HTML, /\.app\s*\{[^}]*container-type\s*:\s*inline-size/);
  assert.doesNotMatch(DASHBOARD_HTML, /@container\s+glowrush-app/);
  assert.doesNotMatch(DASHBOARD_HTML, /@media\s*\(min-width:\s*761px\)\s*and\s*\(max-width:\s*1360px\)/);
  assert.match(DASHBOARD_HTML, /@media\s*\(min-width:\s*761px\)\s+and\s*\(max-width:\s*1200px\)/);
  assert.match(DASHBOARD_HTML, /@media\s*\(min-width:\s*761px\)\s+and\s*\(max-width:\s*900px\)/);
  assert.ok(DASHBOARD_HTML.includes(".stats{grid-template-columns:repeat(2,minmax(0,1fr))}.stats .stat:last-child{grid-column:1/-1}"));
});

test("desktop dashboard keeps readable controls and a properly sized Instagram preview", () => {
  assert.ok(DASHBOARD_HTML.includes(".nav button{min-height:44px;padding:10px 12px;border-radius:11px;font-size:13px"));
  assert.ok(DASHBOARD_HTML.includes(".field{min-height:44px;border-color:#e4dce5;border-radius:10px;font-size:13px}"));
  assert.ok(DASHBOARD_HTML.includes(".insta{width:100%;max-width:420px;border-radius:15px"));
  assert.match(DASHBOARD_HTML, /@media\(min-width:761px\)\{[\s\S]*?\.media-grid\{grid-template-columns:repeat\(auto-fill,minmax\(240px,1fr\)\)/);
});

test("phone-specific dashboard grids remain independent from desktop module sizing", () => {
  assert.match(DASHBOARD_HTML, /@media\(max-width:1100px\)[\s\S]*?\.layout\{grid-template-columns:minmax\(0,1fr\)\}/);
  assert.match(DASHBOARD_HTML, /@media\(max-width:420px\)[\s\S]*?\.media-grid\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)\}/);
  assert.match(DASHBOARD_HTML, /@media\(min-width:761px\)[\s\S]*?\.media-grid\{grid-template-columns:repeat\(auto-fill,minmax\(240px,1fr\)\)/);
});
  
test("small-phone KPI grid remains two columns after broad phone overrides", () => {
  const finalSmallPhoneRule = "@media(max-width:420px){.stats{grid-template-columns:repeat(2,minmax(0,1fr))}.stats .stat:last-child{grid-column:1/-1}}";
  const finalSmallPhoneBreakpoint = DASHBOARD_HTML.indexOf(finalSmallPhoneRule);
  const broadPhoneBreakpoint = DASHBOARD_HTML.lastIndexOf("@media(max-width:760px){", finalSmallPhoneBreakpoint);
  assert.ok(broadPhoneBreakpoint >= 0 && finalSmallPhoneBreakpoint > broadPhoneBreakpoint);
  const finalSmallPhoneCss = DASHBOARD_HTML.slice(finalSmallPhoneBreakpoint);
  assert.ok(finalSmallPhoneCss.startsWith("@media(max-width:420px){.stats{grid-template-columns:repeat(2,minmax(0,1fr))}.stats .stat:last-child{grid-column:1/-1}}"));
  assert.ok(DASHBOARD_HTML.lastIndexOf(".stats{grid-template-columns:repeat(2,minmax(0,1fr))}") > broadPhoneBreakpoint);
});

test("wide desktop keeps activity history and media library readable", () => {
  const wideDesktopStart = DASHBOARD_HTML.lastIndexOf("@media (min-width:901px){");
  assert.ok(wideDesktopStart >= 0, "wide desktop-only CSS breakpoint must exist");
  const wideDesktopCss = DASHBOARD_HTML.slice(wideDesktopStart);
  assert.ok(wideDesktopCss.includes(".activity-summary{font-size:12px;line-height:1.55}"));
  assert.ok(wideDesktopCss.includes(".activity-meta,.activity-time{font-size:10px}"));
  assert.ok(wideDesktopCss.includes(".media-grid{grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:18px;padding:20px}"));
  assert.ok(wideDesktopCss.includes(".media-card-actions button{min-height:40px;padding:8px 7px;font-size:10px}"));
  assert.ok(wideDesktopCss.includes(".navtitle{font-size:11px;letter-spacing:1.4px}"));
  assert.ok(wideDesktopCss.includes(".navgroup-label{font-size:10px;letter-spacing:1.35px}"));
  assert.ok(wideDesktopCss.includes(".head .eyebrow{font-size:11px}"));
  assert.ok(wideDesktopCss.includes(".sub,.hint,.counter,.online,.sidefoot{font-size:11px}"));
});


test("dark theme contrast overrides are applied after the final desktop shell styles", () => {
  const darkPass = DASHBOARD_HTML.lastIndexOf("/* Final dark-theme contrast pass: keep it after the desktop shell overrides. */");
  assert.ok(darkPass > DASHBOARD_HTML.lastIndexOf(".label{font-size:12px;color:#514657}"));
  assert.ok(darkPass > DASHBOARD_HTML.lastIndexOf(".upload{min-height:148px"));
  const finalDarkCss = DASHBOARD_HTML.slice(darkPass);
  for (const rule of [
    'html[data-theme="dark"] .label{color:#e0d3e2}',
    'html[data-theme="dark"] .stat label{color:#bcaec0}',
    'html[data-theme="dark"] .stat strong{color:#f4ecf4}',
    'html[data-theme="dark"] .head p{color:#c1b4c3}',
    'html[data-theme="dark"] .upload{background:linear-gradient(145deg,#302638,#352738);border-color:#76506a;color:#f0dce9}',
    'html[data-theme="dark"] .upload.drag{background:#46293c;border-color:#ef81b5}',
    'html[data-theme="dark"] .upload b{color:#f5eaf2}',
    'html[data-theme="dark"] .upload small{color:#b8a9bb}'
  ]) assert.ok(finalDarkCss.includes(rule), "dark theme contrast rule missing: " + rule);
});

test("tablet sidebar stays inside its grid track instead of overlapping the workspace", () => {
  const shellStart = DASHBOARD_HTML.indexOf("--ui-bg:#f6f4f7");
  assert.ok(shellStart >= 0, "shared dashboard design tokens must exist");
  const shellEnd = DASHBOARD_HTML.indexOf("</style>", shellStart);
  const shellCss = DASHBOARD_HTML.slice(shellStart, shellEnd);
  assert.ok(shellCss.includes("@media(max-width:1100px)"));
  assert.ok(shellCss.includes("position:fixed;inset:0 auto 0 0"));
  assert.ok(shellCss.includes(".app.mobile-nav-open .side"));
  assert.ok(shellCss.includes("grid-template-columns:220px minmax(0,1fr)"));
  assert.doesNotMatch(shellCss, /\.side\{[^}]*!important/);
});

test("compact layouts stack Instagram preview above its helper copy", () => {
  const marker = "/* Keep Instagram preview readable when the workspace column is compact. */";
  const compactPreviewStart = DASHBOARD_HTML.lastIndexOf(marker);
  assert.ok(compactPreviewStart > DASHBOARD_HTML.lastIndexOf("/* Final dark-theme contrast pass:"));
  const compactPreviewCss = DASHBOARD_HTML.slice(compactPreviewStart);
  assert.match(compactPreviewCss, /@media\(max-width:1200px\)\{\.previewbody\{flex-direction:column;align-items:center\}\.insta\{width:100%;flex:0 1 auto\}\.previewhint\{width:100%;max-width:420px\}\}/);
});

test("tablet workspace uses full-width editor and preview with a deliberate two-row toolbar", () => {
  const marker = "/* Tablet workspace composition: prioritize readable panels over side-by-side columns. */";
  const start = DASHBOARD_HTML.lastIndexOf(marker);
  assert.ok(start > DASHBOARD_HTML.lastIndexOf("@media(min-width:761px) and (max-width:1200px)"));
  const css = DASHBOARD_HTML.slice(start);
  assert.ok(css.includes("@media(min-width:761px) and (max-width:1100px)"));
  for (const rule of [
    ".layout{grid-template-columns:minmax(0,1fr)!important;align-items:stretch;gap:16px}",
    ".preview{position:static;top:auto}",
    ".layout>.card{width:100%;min-width:0}",
    ".insta{width:100%;max-width:min(100%,420px)}",
    ".top{display:grid;grid-template-columns:minmax(0,1fr) 44px max-content max-content 44px max-content;grid-template-rows:auto auto",
    ".crumb{grid-column:1/-1;grid-row:1;white-space:nowrap}",
    ".notification-wrap{grid-column:2;grid-row:2}",
    ".top>.chip{grid-column:3;grid-row:2}",
    ".top>#trialToggle{grid-column:4;grid-row:2}",
    ".top>#themeToggle{grid-column:5;grid-row:2}"
  ]) assert.ok(css.includes(rule), "tablet workspace rule missing: " + rule);
  assert.match(css, /\.top>\.install-slot\{grid-column:6;grid-row:2\}/);
});

test("responsive audit keeps tablet Growth Hub and AI Caption in readable single columns", () => {
  const marker = "/* Responsive audit fixes: keep navigation and section grids usable. */";
  const start = DASHBOARD_HTML.lastIndexOf(marker);
  assert.ok(start > DASHBOARD_HTML.lastIndexOf("/* Tablet workspace composition:"));
  const css = DASHBOARD_HTML.slice(start);
  assert.match(css, /@media\(min-width:761px\) and \(max-width:1100px\)\{\.growth-grid\{grid-template-columns:minmax\(0,1fr\)!important;gap:16px\}\.caption-ai-layout\{grid-template-columns:minmax\(0,1fr\)!important\}\}/);
});

test("desktop sidebar stays viewport-bound and independently scrollable", () => {
  const marker = "/* Responsive audit fixes: keep navigation and section grids usable. */";
  const css = DASHBOARD_HTML.slice(DASHBOARD_HTML.lastIndexOf(marker));
  assert.match(css, /@media\(min-width:761px\)\{\.side\{position:sticky;top:0;height:100vh;max-height:100vh;min-height:0;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;align-self:start/);
  assert.match(css, /\.side>\.brand,\.side>div:nth-child\(2\),\.side>\.keycard,\.side>\.sidefoot\{flex:0 0 auto\}/);
});

test("mobile navigation flattens grouped links into one horizontal scroll row", () => {
  const marker = "/* Responsive audit fixes: keep navigation and section grids usable. */";
  const css = DASHBOARD_HTML.slice(DASHBOARD_HTML.lastIndexOf(marker));
  assert.match(css, /@media\(max-width:760px\)\{\.navgroup\{display:contents\}\.navgroup-label\{display:none\}\}/);
});

test("compact desktop and tablet density preserves readable typography and desktop navigation", () => {
  const marker = "/* Compact layout pass: reduce excess chrome without shrinking readable text. */";
  const start = DASHBOARD_HTML.lastIndexOf(marker);
  assert.ok(start > DASHBOARD_HTML.lastIndexOf("/* Responsive audit fixes:"));
  const compact = DASHBOARD_HTML.slice(start);
  for (const rule of [
    "@media(min-width:761px){.side{padding:18px 13px 14px;gap:15px}",
    ".nav button{min-height:36px;padding:8px 10px;font-size:11px}",
    ".brand b{font-size:14px;letter-spacing:-.35px;white-space:nowrap}",
    ".field{min-height:38px;padding:9px 11px;font-size:12px}",
    "@media(min-width:761px) and (max-width:1100px){.main{padding-left:16px;padding-right:16px}",
    ".growth-card-body{padding:11px 13px}",
    ".caption-ai-result textarea{min-height:180px}"
  ]) assert.ok(compact.includes(rule), "compact desktop/tablet rule missing: " + rule);
});

test("compact mobile layout keeps touch targets at 40px while reducing navigation and card spacing", () => {
  const marker = "/* Compact layout pass: reduce excess chrome without shrinking readable text. */";
  const compact = DASHBOARD_HTML.slice(DASHBOARD_HTML.lastIndexOf(marker));
  assert.match(compact, /@media\(max-width:760px\)\{\.side\{padding:8px 10px 7px!important;gap:6px!important\}/);
  assert.match(compact, /\.nav button\{min-height:36px!important;padding:7px 9px!important;font-size:10px!important\}/);
  assert.match(compact, /\.field\{min-height:40px!important/);
  assert.match(compact, /\.btn\{min-height:40px!important/);
  assert.match(compact, /@media\(max-width:420px\)\{\.brand \.logo\{width:33px!important;height:33px!important\}/);
});

test("compact typography never drops secondary labels and phone navigation below 10px", () => {
  const marker = "/* Compact layout pass: reduce excess chrome without shrinking readable text. */";
  const compact = DASHBOARD_HTML.slice(DASHBOARD_HTML.lastIndexOf(marker));
  assert.ok(compact.includes(".growth-row-text{font-size:10px;line-height:1.4}"));
  assert.ok(compact.includes(".connect{min-height:34px!important;padding:7px 9px!important;font-size:10px!important}"));
  assert.ok(compact.includes(".nav button{min-height:34px!important;padding:6px 8px!important;font-size:10px!important}"));
});

test("analytics top posts and Growth Hub use compact readable card layouts", () => {
  assert.match(DASHBOARD_HTML, /\.analytics-post-title\{font-size:13px;line-height:1\.5/);
  assert.match(DASHBOARD_HTML, /\.analytics-post-metrics\{min-width:76px/);
  assert.match(DASHBOARD_HTML, /\.analytics-post-meta a\{[^}]*font-size:11px!important/);
  assert.match(DASHBOARD_HTML, /\.growth-card-head\{padding:11px 13px\}/);
  assert.match(DASHBOARD_HTML, /\.growth-card-body\{padding:10px 12px\}/);
});

test("sidebar connection controls open as an accessible standalone dialog", () => {
  assert.match(DASHBOARD_HTML, /\.side>\.keycard\{display:none!important\}/);
  assert.match(DASHBOARD_HTML, /className='connection-dialog';dialog\.id='connectionDialog'/);
  assert.match(DASHBOARD_HTML, /aria-controls','connectionDialog'/);
  assert.ok(DASHBOARD_HTML.includes('aria-modal="true"'));
  assert.match(DASHBOARD_HTML, /event\.key==='Escape'/);
});

test("Instagram Grid provides a rich delete preview, display settings and video Insights overlays", () => {
  assert.equal(DASHBOARD_HTML.includes('id="gridCheckCleanup"'), false);
  assert.equal(DASHBOARD_HTML.includes('id="gridCleanupPermission"'), false);
  assert.ok(DASHBOARD_HTML.includes('id="gridDisplaySettings"'));
  assert.ok(DASHBOARD_HTML.includes('id="instagramGrid"'));
  assert.ok(script.includes("function openInstagramGridSettings()"));
  assert.ok(script.includes("glowrush-social-grid-display-v1"));
  assert.ok(DASHBOARD_HTML.includes("layout-list"));
  assert.ok(DASHBOARD_HTML.includes("density-compact"));
  assert.ok(script.includes("showCaptions"));
  assert.ok(script.includes("showVideoMetrics"));
  assert.ok(script.includes("instagram-grid-metrics"));
  assert.ok(script.includes("/admin/grid/insights?ids="));
  assert.ok(script.includes("data-grid-video-metrics"));
  assert.ok(workerSource.includes('encodeURIComponent(metricNames.join(","))'));
  assert.ok(script.includes("async function deleteInstagramMedia(item,button)"));
  assert.ok(script.includes("/admin/instagram/media/"));
  assert.ok(script.includes('method:"DELETE"'));
  assert.ok(script.includes("JSON.stringify({confirmed:true})"));
  assert.ok(script.includes("const confirmed=await uiConfirm("));
  assert.ok(script.includes("app-dialog-preview"));
  assert.ok(script.includes("imageUrl:mediaUrl"));
  assert.ok(script.includes('["owner","admin"].includes(adminRole)'));
  assert.ok(workerSource.includes("instagramMediaDeleteMatch"));
  assert.ok(workerSource.includes("/admin/grid/insights"));
  for(const obsolete of ["getInstagramCleanupStatus","instagram/cleanup/status","Дополнительный токен или разрешение не помогут"]){
    assert.equal(script.includes(obsolete),false,obsolete+" must not remain");
  }
  assert.ok(workerSource.includes("META_INSTAGRAM_DELETE_USER_ACCESS_TOKEN"));
});


test("Instagram delete readiness is exposed as a read-only owner/admin check", () => {
  assert.ok(DASHBOARD_HTML.includes('id="growthDeleteReadiness"'));
  assert.ok(DASHBOARD_HTML.includes('id="growthCheckDeleteAccess"'));
  assert.ok(script.includes("async function growthVerifyInstagramDeleteAccess()"));
  assert.ok(script.includes("api('/admin/health'"));
  assert.ok(script.includes('$("growthCheckDeleteAccess").hidden=!(owner||admin)'));
  assert.ok(script.includes("instagram_manage_contents"));
  assert.ok(script.includes("Meta подтвердила разрешения instagram_basic и instagram_manage_contents"));
  assert.ok(script.includes("Удаление публикаций Instagram через GlowRush Social доступно"));
  assert.ok(workerSource.includes('url.pathname==="/admin/health"'));
});

test("shared dialog renders delete previews as safe DOM text and multiline descriptions", () => {
  assert.ok(script.includes('previewCard.className="app-dialog-preview"'));
  assert.ok(script.includes("previewImage.src=mediaUrl"));
  assert.ok(script.includes("previewCaption.textContent=preview.caption"));
  assert.ok(DASHBOARD_HTML.includes("white-space:pre-line"));
  assert.ok(script.includes('preview,fields:[],submitLabel:preview?"Удалить публикацию":"Подтвердить"'));
});

test("Growth catalog search ignores stale responses and invalidates selection as soon as inputs change", () => {
  assert.ok(DASHBOARD_HTML.includes("growthCatalogSearchRequestId=0"));
  assert.ok(DASHBOARD_HTML.includes("const requestId=++growthCatalogSearchRequestId"));
  assert.ok(DASHBOARD_HTML.includes('if(requestId!==growthCatalogSearchRequestId||q!==input.value.trim()||locale!==$("growthIdeaLanguage").value)return;'));
  assert.ok(DASHBOARD_HTML.includes("growthCatalogSearchRequestId++;growthSelectedProduct=null"));
  assert.ok(DASHBOARD_HTML.includes('$("growthIdeaLanguage").addEventListener("change"'));
  assert.ok(DASHBOARD_HTML.includes('if(requestId===growthCatalogSearchRequestId&&q===input.value.trim()&&locale===$("growthIdeaLanguage").value)growthEmpty(host,error.message);'));
});

test("Instagram Analytics ignores stale range responses and keeps the active refresh state", () => {
  assert.ok(DASHBOARD_HTML.includes("analyticsRequestId=0"));
  assert.ok(DASHBOARD_HTML.includes("const requestId=++analyticsRequestId,requestedDays=analyticsDays"));
  assert.ok(DASHBOARD_HTML.includes("if(requestId!==analyticsRequestId||requestedDays!==analyticsDays)return;"));
  assert.ok(DASHBOARD_HTML.includes("if(requestId===analyticsRequestId)$(\"refreshAnalytics\").disabled=false;"));
});

test("90-day analytics explains Meta's retention limit for previous-period comparisons", () => {
  assert.ok(DASHBOARD_HTML.includes("comparison?.unavailableReason"));
  assert.ok(DASHBOARD_HTML.includes("Текущий период · сравнение недоступно"));
  assert.ok(DASHBOARD_HTML.includes("if(data.notes?.range)messages.push(data.notes.range)"));
});

test("GlowRush Social premium design layer and separate Reels filters are present", () => {
  assert.ok(DASHBOARD_HTML.includes('id="gridMediaFilterReels"'));
  assert.ok(DASHBOARD_HTML.includes('id="gridMediaFilterTrials"'));
  assert.ok(DASHBOARD_HTML.includes('id="gridMediaFilterPosts"'));
  assert.ok(DASHBOARD_HTML.includes("grid-media-filter-bar"));
  assert.ok(DASHBOARD_HTML.includes("TRIAL REEL"));
  assert.ok(DASHBOARD_HTML.includes("Обычные Reels"));
  assert.ok(DASHBOARD_HTML.includes("GlowRush Content Control") || DASHBOARD_HTML.includes("GLOWRUSH CONTENT CONTROL"));
});


test("Trial Reel Grid discovers old trials, supports manual imports and offers original-media deletion", () => {
  assert.ok(DASHBOARD_HTML.includes('id="gridTrialReelSyncButton"'));
  assert.ok(DASHBOARD_HTML.includes('id="gridTrialReelSyncStatus"'));
  assert.ok(script.includes('"/admin/grid/trial-reels/sync"'));
  assert.ok(DASHBOARD_HTML.includes("Найти мои старые Trial Reels"));
  assert.ok(script.includes("gridTrialScan=data.trialScan"));
  assert.ok(script.includes("Удалить Trial Reel Instagram"));
  assert.ok(script.includes("gridTrialReels=gridTrialReels.filter"));
  assert.ok(DASHBOARD_HTML.includes('id="gridTrialReelImportForm"'));
  assert.ok(script.includes("async function importInstagramTrialReels()"));
  assert.ok(script.includes("/admin/grid/trial-reels/import"));
});

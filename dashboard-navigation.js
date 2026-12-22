const NAV_ITEMS = {
  navCreate: ["Создать публикацию", "M12 5v14M5 12h14"],
  navHistory: ["Контент-план", "M6 3h12a2 2 0 0 1 2 2v16l-8-4-8 4V5a2 2 0 0 1 2-2z"],
  navCalendar: ["Календарь", "M8 2v4m8-4v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14H3V6a2 2 0 0 1 2-2z"],
  navMedia: ["Медиатека", "M4 5h16v14H4zM8 15l3-3 2 2 2-3 3 4"],
  navCaptionAI: ["AI Caption", "M12 3v18m-9-9h18M5.6 5.6l12.8 12.8m0-12.8L5.6 18.4"],
  navPlanner: ["Carousel & Stories", "M4 5h16v14H4zM8 9h8M8 13h8M8 17h5"],
  navGrid: ["Instagram Grid", "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"],
  navAnalytics: ["Аналитика", "M4 19V5m0 14h17M8 15l3-4 3 2 5-7"],
  navGrowth: ["Growth Hub", "M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2z"],
  navBrand: ["Brand Intelligence", "M12 3l2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"],
  navActivity: ["Журнал действий", "M5 3h14v18H5zM8 8h8M8 12h8M8 16h5"],
};

const NAVIGATION_CSS = String.raw`
.app{grid-template-columns:76px minmax(0,1fr);transition:grid-template-columns .22s ease}
.side{padding:20px 10px 16px;gap:16px;overflow-x:hidden}
.brand{justify-content:center;min-height:45px;padding:0}
.brand>div:last-child{display:none}
.brand .logo{width:43px;height:43px}
.navtitle{font-size:0;padding:0;margin:0;height:0}
.nav{gap:5px}
.navgroup{gap:5px;margin:0}
.navgroup-label{display:none}
.nav button{position:relative;justify-content:center;gap:0;width:54px;height:50px;min-height:50px;padding:8px;border-radius:14px;color:#b8aabd;transition:background .16s ease,color .16s ease,transform .16s ease}
.nav button:hover{transform:none}
.nav button:hover{background:rgba(234,118,174,.1);color:#a62d67}
.nav button.active{background:rgba(221,75,139,.12);color:#a62d67;box-shadow:inset 3px 0 0 #d94387}
.nav-icon{width:25px;height:25px;display:grid;place-items:center;flex:0 0 25px;color:currentColor}
.nav-icon svg{width:23px;height:23px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.nav-label{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap}
.keycard{width:60px;padding:8px;margin:0 auto}
.keycard>b,.keycard>small,.keyrow,.connect{display:none}
.online{display:grid;place-items:center;width:40px;height:40px;margin:0 auto;font-size:0}
.online i{width:11px;height:11px;margin:0;box-shadow:0 0 0 5px rgba(22,160,106,.1)}
.online:not(.on) i{background:#a99eaa}
.sidefoot{display:none}
.nav-collapse-toggle{display:grid;place-items:center;width:42px;height:42px;margin:0 auto;border:1px solid rgba(218,198,221,.28);border-radius:14px;background:rgba(255,255,255,.07);color:inherit;font-size:19px;cursor:pointer}
.nav-collapse-toggle svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.app.nav-expanded{grid-template-columns:252px minmax(0,1fr)}
.app.nav-expanded .side{padding:25px 17px 18px;gap:25px}
.app.nav-expanded .brand{justify-content:flex-start;padding:0 7px}
.app.nav-expanded .brand>div:last-child{display:block}
.app.nav-expanded .navtitle{height:auto;margin-bottom:8px;padding:0 10px;font-size:10px}
.app.nav-expanded .navgroup{gap:3px;margin-bottom:14px}
.app.nav-expanded .navgroup-label{display:block}
.app.nav-expanded .nav button{justify-content:flex-start;gap:8px;width:100%;height:auto;min-height:41px;padding:9px 11px;border-radius:11px}
.app.nav-expanded .nav button:hover{background:rgba(234,118,174,.1);color:#a62d67}
.app.nav-expanded .nav button.active{background:rgba(221,75,139,.12);color:#a62d67;box-shadow:inset 3px 0 0 #d94387}
.app.nav-expanded .nav-label{position:static;width:auto;height:auto;overflow:visible;clip:auto;white-space:normal}
.app.nav-expanded .keycard{width:auto;margin-top:auto;padding:13px}
.app.nav-expanded .keycard>b,.app.nav-expanded .keycard>small,.app.nav-expanded .keyrow,.app.nav-expanded .connect{display:block}
.app.nav-expanded .keyrow{display:flex}
.app.nav-expanded .online{display:block;width:auto;height:auto;margin:9px 0 0;font-size:10px}
.app.nav-expanded .online i{width:7px;height:7px;margin-right:6px;box-shadow:none}
.app.nav-expanded .sidefoot{display:block}
html[data-theme="dark"] .nav-collapse-toggle{border-color:#514054;background:#2d2432;color:#f4eaf3}
html[data-theme="dark"] .nav button:hover,html[data-theme="dark"] .nav button.active,html[data-theme="dark"] .app.nav-expanded .nav button:hover,html[data-theme="dark"] .app.nav-expanded .nav button.active{color:#ffd6e9}
/* Final layout and component polish. These rules intentionally follow the legacy page styles. */
.main{min-width:0;max-width:1680px;width:100%;margin:0 auto;padding-left:clamp(20px,3.2vw,48px);padding-right:clamp(20px,3.2vw,48px)}
.top{min-height:54px;flex-wrap:wrap;margin-bottom:24px;padding:0 0 13px;border-bottom:1px solid rgba(128,103,128,.14)}
.crumb{letter-spacing:.055em;text-transform:uppercase}
.head{margin-bottom:24px}
.head p{max-width:760px}
.grid-preview-card{border-radius:20px}
.grid-preview-toolbar{padding:15px 18px;gap:12px}
.grid-preview-modes{max-width:100%;overflow-x:auto;scrollbar-width:thin}
.grid-preview-modes button{min-height:38px}
.grid-media-filter-bar{padding:15px 18px;gap:12px}
.grid-media-filters button{min-height:38px;font-size:10px}
.trial-reel-discovery{margin:0;padding:17px 18px;gap:12px;background:linear-gradient(110deg,#fffafd,#fff);border-bottom:1px solid #f1e8f0}
.trial-reel-discovery .trial-reel-import-copy b{font-size:13px}
.trial-reel-discovery .trial-reel-import-copy span{max-width:820px;font-size:11px}
.trial-reel-discovery .trial-reel-import-actions{align-items:center;gap:12px}
#gridTrialReelSyncButton{min-height:42px}
.grid-preview-summary{padding:14px 18px}
.grid-preview-message{padding:8px 18px 14px}
.instagram-grid{gap:5px;padding:8px}
.instagram-grid-card{border-radius:9px}
.instagram-grid-empty{min-height:150px;padding:24px;color:#776b7a}
.nav-collapse-toggle{transition:background .16s ease,border-color .16s ease,transform .16s ease}
.nav-collapse-toggle:hover{background:rgba(234,118,174,.14);border-color:#bd789c}
.nav button:focus-visible,.nav-collapse-toggle:focus-visible,.grid-preview-modes button:focus-visible,.grid-media-filters button:focus-visible,#gridTrialReelSyncButton:focus-visible{outline:3px solid #e98ab6;outline-offset:2px}
html[data-theme="dark"] .trial-reel-discovery{background:linear-gradient(110deg,#251d2a,#211a26);border-color:#3d3043}
html[data-theme="dark"] .trial-reel-discovery .trial-reel-import-copy b{color:#f5e9f3}
html[data-theme="dark"] .trial-reel-discovery .trial-reel-import-copy span{color:#c3b4c5}
html[data-theme="dark"] .instagram-grid-empty{color:#d0c1d1}
@media(max-width:1000px){
 .app{grid-template-columns:76px minmax(0,1fr)}
 .app.nav-expanded{grid-template-columns:220px minmax(0,1fr)}
 .app.nav-expanded .side{padding-left:14px;padding-right:14px}
 .main{padding-left:22px;padding-right:22px}
}
@media(max-width:760px){
 .app,.app.nav-expanded{display:block}
 .side,.app.nav-expanded .side{width:100%;height:auto;min-height:0;padding:9px 12px;gap:8px;position:sticky;top:0;overflow:visible}
 .brand,.app.nav-expanded .brand{display:none}
 .nav-collapse-toggle{display:none}
 .navtitle,.app.nav-expanded .navtitle{display:none}
 .nav,.app.nav-expanded .nav{display:flex;overflow-x:auto;gap:5px;padding:0 0 3px;scrollbar-width:none}
 .nav::-webkit-scrollbar{display:none}
 .navgroup,.app.nav-expanded .navgroup{display:flex;flex:0 0 auto;gap:4px;margin:0;padding:0 6px 0 0;border-right:1px solid rgba(218,198,221,.28)}
 .navgroup-label{display:none!important}
 .nav button,.app.nav-expanded .nav button{width:auto;min-height:42px;height:42px;padding:8px 10px;gap:7px;border-radius:12px;white-space:nowrap}
 .nav button.active,.app.nav-expanded .nav button.active{box-shadow:inset 0 -2px 0 #ed78ad}
 .nav-icon{width:21px;height:21px;flex-basis:21px}
 .nav-icon svg{width:20px;height:20px}
 .nav-label,.app.nav-expanded .nav-label{position:static;width:auto;height:auto;overflow:visible;clip:auto;white-space:nowrap;font-size:11px}
 .keycard,.app.nav-expanded .keycard{display:none}
 .sidefoot,.app.nav-expanded .sidefoot{display:none}
 .main{max-width:none;padding:16px 14px 34px}
 .top{align-items:flex-start;gap:9px;margin-bottom:19px;padding-bottom:10px}
 .grid-preview-card{border-radius:16px}
 .grid-preview-toolbar{padding:12px}
 .grid-preview-modes button{min-height:36px;padding:8px 10px}
 .trial-reel-discovery{padding:14px 12px}
 .trial-reel-discovery .trial-reel-import-actions{align-items:stretch}
 .instagram-grid{gap:3px;padding:4px}
 .instagram-grid-card{border-radius:5px}
 .instagram-grid-empty{min-height:132px;padding:18px}
}
@media(max-width:420px){.main{padding-left:10px;padding-right:10px}.top{gap:7px}.grid-preview-toolbar{padding:10px}.trial-reel-discovery{padding:12px 10px}.grid-media-filters button{font-size:9px}}
`;

function replaceNavigationItems(html) {
  return html.replace(/<button id="(nav(?:Create|History|Calendar|Media|CaptionAI|Planner|Grid|Analytics|Growth|Brand|Activity))"([^>]*)>([^<]*(?:&nbsp;)?[^<]*)<\/button>/g,
    (button, id, attributes, oldLabel) => {
      const item = NAV_ITEMS[id];
      if (!item) return button;
      const [label, path] = item;
      return `<button id="${id}"${attributes} aria-label="${label}" title="${label}"><span class="nav-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="${path}"/></svg></span><span class="nav-label">${label}</span></button>`;
    });
}

export function enhanceDashboardNavigation(html) {
  const withIcons = replaceNavigationItems(html);
  const withToggle = withIcons.replace('<div class="navtitle">РАБОЧЕЕ ПРОСТРАНСТВО</div>',
    '<button class="nav-collapse-toggle" id="navCollapseToggle" type="button" aria-label="Развернуть навигацию" aria-expanded="false" title="Развернуть навигацию"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button><div class="navtitle">РАБОЧЕЕ ПРОСТРАНСТВО</div>');
  const withCss = withToggle.replace('</head>', `<style>${NAVIGATION_CSS}</style></head>`);
  return withCss.replace('</body>', `<script>
(function(){
  var app=document.querySelector(".app"),toggle=document.getElementById("navCollapseToggle");
  if(!app||!toggle)return;
  try{if(localStorage.getItem("glowrush-nav-expanded")==="1")app.classList.add("nav-expanded")}catch{}
  function sync(){var expanded=app.classList.contains("nav-expanded");toggle.setAttribute("aria-expanded",String(expanded));toggle.setAttribute("aria-label",expanded?"Свернуть навигацию":"Развернуть навигацию");toggle.title=expanded?"Свернуть навигацию":"Развернуть навигацию"}
  toggle.addEventListener("click",function(){app.classList.toggle("nav-expanded");try{localStorage.setItem("glowrush-nav-expanded",app.classList.contains("nav-expanded")?"1":"0")}catch{}sync()});
  sync();
})();
</script></body>`);
}

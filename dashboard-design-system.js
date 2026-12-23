export const DASHBOARD_DESIGN_CSS = String.raw`
:root{
  --ui-bg:#f6f4f7;--ui-surface:#fff;--ui-surface-soft:#faf8fb;--ui-ink:#302638;
  --ui-muted:#756b7d;--ui-subtle:#93889a;--ui-line:#e9e3eb;--ui-line-strong:#dcd3e0;
  --ui-accent:#c92f78;--ui-accent-hover:#a92363;--ui-accent-soft:#fbeaf2;
  --ui-focus:#8d42bd;--ui-shadow:0 12px 32px rgba(48,29,52,.07);
  --ui-radius:16px;--ui-radius-sm:11px;--ui-space:16px;
}
*{box-sizing:border-box}
html{scrollbar-gutter:stable}
body{min-width:320px;background:var(--ui-bg);color:var(--ui-ink);font-size:14px;line-height:1.55;-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}
button,input,select,textarea{font:inherit}
button{touch-action:manipulation}
button:focus-visible,a:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible,[tabindex]:focus-visible{outline:3px solid var(--ui-focus);outline-offset:2px}
::selection{background:#f3c5db;color:#3a2032}
.app{grid-template-columns:76px minmax(0,1fr);min-height:100vh;min-height:100dvh;transition:grid-template-columns .22s cubic-bezier(.2,.7,.2,1)}
.app.nav-expanded{grid-template-columns:252px minmax(0,1fr)}
.side{z-index:20;min-width:0;min-height:100vh;min-height:100dvh;height:100vh;height:100dvh;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;padding:18px 10px 16px;gap:16px;background:var(--ui-surface);border-right:1px solid var(--ui-line);scrollbar-width:thin;scrollbar-color:#c9b9ca transparent}
.brand{min-height:44px;justify-content:center;padding:0}
.brand>div:last-child{display:none;min-width:0}
.brand b{color:var(--ui-ink);font-size:15px;letter-spacing:-.02em}
.brand small{color:var(--ui-subtle);font-size:11px;letter-spacing:.08em;text-transform:uppercase}
.brand .logo{width:40px;height:40px;border-radius:13px}
.nav-collapse-toggle{position:relative;display:grid;place-items:center;width:42px;height:42px;flex:0 0 42px;margin:0 auto;border:1px solid var(--ui-line-strong);border-radius:12px;background:var(--ui-surface-soft);color:var(--ui-ink);font-size:0;cursor:pointer;transition:background .16s ease,border-color .16s ease,color .16s ease}
.nav-collapse-toggle::after{content:"";position:absolute;inset:-5px;border-radius:16px}
.nav-collapse-toggle:hover{background:var(--ui-accent-soft);border-color:#e7b6ce;color:var(--ui-accent)}
.nav-collapse-toggle svg{position:relative;z-index:1;width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;transition:transform .2s ease}
.app.nav-expanded .nav-collapse-toggle svg{transform:rotate(180deg)}
.navtitle{height:0;margin:0;padding:0;overflow:hidden;font-size:0}
.nav{display:grid;gap:5px}
.navgroup{display:grid;gap:4px;margin:0 0 8px}
.navgroup-label{height:0;margin:0;padding:0;overflow:hidden;font-size:0}
.nav button{position:relative;display:flex;align-items:center;justify-content:center;gap:0;width:54px;min-width:0;height:48px;min-height:48px;margin:0 auto;padding:8px;border:1px solid transparent;border-radius:12px;background:transparent;color:#6f6477;font-size:13px;font-weight:650;line-height:1.3;text-align:left;cursor:pointer;transition:background .16s ease,border-color .16s ease,color .16s ease,transform .16s ease}
.nav button:hover{background:#f8f3f8;color:var(--ui-accent)}
.nav button:active{transform:scale(.97)}
.nav button.active{background:var(--ui-accent-soft);border-color:#f2d2e1;color:var(--ui-accent-hover);box-shadow:inset 3px 0 0 var(--ui-accent)}
.nav-icon{display:grid;place-items:center;width:23px;height:23px;flex:0 0 23px;color:currentColor}
.nav button .nav-icon,.nav button.active .nav-icon{border-radius:0;background:transparent;color:currentColor}
.nav-icon svg{display:block;width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.nav-label{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap}
.app.nav-expanded .side{padding:20px 15px 15px;gap:14px}
.app.nav-expanded .brand{justify-content:flex-start;padding:0 5px}
.app.nav-expanded .brand>div:last-child{display:block}
.app.nav-expanded .nav-collapse-toggle{margin:0 0 0 auto}
.app.nav-expanded .navtitle{height:auto;margin:-4px 6px 0;padding:0;overflow:visible;color:var(--ui-subtle);font-size:10px;font-weight:750;letter-spacing:.1em}
.app.nav-expanded .navgroup{gap:4px;margin:0 0 7px}
.app.nav-expanded .navgroup-label{height:auto;margin:0;padding:7px 9px 3px;overflow:visible;color:#9b8fa0;font-size:10px;font-weight:750;letter-spacing:.09em}
.app.nav-expanded .nav button{justify-content:flex-start;gap:11px;width:100%;height:auto;min-height:43px;margin:0;padding:9px 11px;border-radius:10px}
.app.nav-expanded .nav button.active{box-shadow:inset 3px 0 0 var(--ui-accent)}
.app.nav-expanded .nav-label{position:static;width:auto;height:auto;overflow:visible;clip:auto;white-space:normal}
.keycard{display:none}
.side>.keycard{display:none!important}
.connection-open{display:inline-flex;align-items:center;gap:8px;min-height:40px;padding:9px 13px;border:1px solid var(--ui-line);border-radius:12px;background:var(--ui-surface);color:var(--ui-ink);font-size:12px;font-weight:750;cursor:pointer;transition:border-color .16s ease,background .16s ease,color .16s ease}
.connection-open:hover{border-color:#e7b6ce;background:var(--ui-accent-soft);color:var(--ui-accent)}
.connection-open svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.connection-dialog{position:fixed;inset:0;z-index:180;display:grid;place-items:center;padding:20px;background:rgba(35,25,39,.48);backdrop-filter:blur(3px)}
.connection-dialog[hidden]{display:none}
.connection-dialog-panel{width:min(100%,420px);padding:18px;border:1px solid var(--ui-line);border-radius:18px;background:var(--ui-surface);box-shadow:0 24px 70px rgba(31,20,34,.24)}
.connection-dialog-head{display:flex;align-items:flex-start;justify-content:space-between;gap:14px;margin-bottom:15px}
.connection-dialog-head h2{margin:0;color:var(--ui-ink);font-size:18px;line-height:1.3}
.connection-dialog-head p{margin:5px 0 0;color:var(--ui-muted);font-size:12px;line-height:1.5}
.connection-dialog-close{display:grid;place-items:center;width:36px;height:36px;flex:0 0 36px;border:1px solid var(--ui-line);border-radius:10px;background:var(--ui-surface-soft);color:var(--ui-muted);font-size:19px;cursor:pointer}
.connection-dialog .keycard{display:block!important;width:100%;margin:0;padding:0;border:0;border-radius:0;background:transparent;box-shadow:none}
.connection-dialog .keycard>b{display:none}
.connection-dialog .keycard>small{margin:0 0 12px;font-size:12px;line-height:1.55}
.connection-dialog .keyrow{gap:8px;margin-top:0}
.connection-dialog .keyrow input{min-height:42px;padding:10px 12px;font-size:13px}
.connection-dialog .keyrow button{width:42px;min-width:42px;min-height:42px}
.connection-dialog .connect{min-height:42px;margin-top:10px;padding:11px 14px;font-size:13px}
.connection-dialog .online{font-size:12px}
@media(max-width:760px){.connection-open{width:40px;justify-content:center;padding:9px;font-size:0}.connection-open svg{width:18px;height:18px}.connection-dialog{padding:14px}.connection-dialog-panel{padding:16px;border-radius:16px}}
.app.nav-expanded .keycard{display:block;width:auto;margin-top:auto;padding:13px;border-color:var(--ui-line);border-radius:14px;background:var(--ui-surface-soft)}
.app.nav-expanded .keycard>b{font-size:12px}
.app.nav-expanded .keycard>small{display:block;color:var(--ui-muted);font-size:11px;line-height:1.45}
.app.nav-expanded .keyrow{display:flex}
.app.nav-expanded .connect{display:block;min-height:40px}
.app.nav-expanded .online{display:block;width:auto;height:auto;margin:9px 0 0;font-size:11px}
.app.nav-expanded .online i{width:8px;height:8px;margin-right:7px;box-shadow:none}
.app.nav-expanded .sidefoot{display:block;color:var(--ui-subtle);font-size:10px}
.main{width:100%;max-width:1680px;min-width:0;margin:0 auto;padding:26px clamp(22px,3vw,48px) 56px}
.top{position:relative;z-index:10;display:flex;min-height:54px;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:24px;padding:0 0 13px;border-bottom:1px solid var(--ui-line)}
.crumb{color:var(--ui-muted);font-size:12px;font-weight:700;letter-spacing:.035em}
.head{margin-bottom:24px}
.head .eyebrow{font-size:11px;letter-spacing:.13em}
.head h1{font-size:clamp(28px,2.2vw,36px);line-height:1.15;letter-spacing:-.035em}
.head p{max-width:780px;color:var(--ui-muted);font-size:14px;line-height:1.6}
.card,.historycard,.calendar-card,.analytics-panel,.media-library-card,.grid-preview-card,.caption-ai-card,.planner-card,.growth-card,.activity-card{border-color:var(--ui-line);border-radius:var(--ui-radius);box-shadow:var(--ui-shadow)}
.growth-grid{width:100%;min-width:0}
.growth-card,.growth-card-body,.growth-grid-readiness{min-width:0;overflow-wrap:anywhere}
.cardhead,.historyhead,.calendar-toolbar,.analytics-panel-head,.grid-preview-toolbar,.planner-card-head,.growth-card-head,.activity-toolbar{padding:16px 18px;border-color:var(--ui-line);background:var(--ui-surface)}
.cardhead b,.historyhead b,.analytics-panel-head b,.planner-card-head b,.growth-card-head b,.activity-toolbar b{font-size:15px;letter-spacing:-.01em}
.sub,.hint,.cardhead .sub,.historyhead .sub{color:var(--ui-muted);font-size:12px;line-height:1.5}
.body{padding:20px}
.btn{min-height:42px;padding:10px 15px;border-radius:10px;font-size:13px;font-weight:700;line-height:1.25;transition:transform .14s ease,background .16s ease,border-color .16s ease,color .16s ease,box-shadow .16s ease}
.btn:not(:disabled):active{transform:translateY(1px) scale(.99)}
.btn:disabled,button:disabled{cursor:not-allowed;opacity:.6}
.primary{background:var(--ui-accent);box-shadow:0 5px 14px rgba(201,47,120,.18)}
.primary:hover:not(:disabled){background:var(--ui-accent-hover);box-shadow:0 7px 17px rgba(201,47,120,.2)}
.secondary{border:1px solid var(--ui-line-strong);background:var(--ui-surface);color:var(--ui-ink)}
.secondary:hover:not(:disabled){border-color:#d4abc1;background:#fdf8fb;color:var(--ui-accent-hover)}
.field,input:not([type=checkbox]):not([type=radio]):not([type=file]),select,textarea{min-height:42px;border-color:var(--ui-line-strong);border-radius:10px;color:var(--ui-ink);font-size:14px}
textarea{min-height:100px}
.switch{gap:5px;padding:4px;border:1px solid var(--ui-line);border-radius:12px;background:var(--ui-surface-soft)}
.switch button{min-height:38px;padding:8px 12px;border-radius:9px;font-size:12px}
.stats{gap:14px}
.stat{border-color:var(--ui-line);border-radius:14px;padding:16px 18px;box-shadow:0 3px 12px rgba(48,29,52,.035)}
.stat label,.analytics-stat label{font-size:12px}
.stat strong,.analytics-stat strong{font-variant-numeric:tabular-nums}
.status{font-size:12px;line-height:1.5}
.badge,.tag{font-size:11px}
.empty{font-size:13px;line-height:1.55}
.toast{z-index:150;max-width:min(420px,calc(100vw - 32px));padding:13px 16px;border:1px solid rgba(255,255,255,.12);font-size:13px;box-shadow:0 12px 30px rgba(22,14,24,.2)}
.grid-preview-card{border-radius:18px}
.grid-preview-toolbar,.grid-media-filter-bar{gap:12px;padding:15px 18px}
.grid-preview-modes{max-width:100%;overflow:auto;scrollbar-width:thin}
.grid-preview-modes button{min-height:40px;padding:9px 12px;font-size:11px}
.grid-media-filter-copy b{font-size:12px}
.grid-media-filter-copy span{font-size:11px}
.grid-media-filters button{min-height:40px;padding:8px 12px;font-size:11px}
.trial-reel-discovery{margin:0;padding:17px 18px;gap:13px;background:linear-gradient(110deg,#fffafd,#fff);border-bottom:1px solid var(--ui-line)}
.trial-reel-discovery .trial-reel-import-copy b{font-size:14px}
.trial-reel-discovery .trial-reel-import-copy span{max-width:820px;color:var(--ui-muted);font-size:12px;line-height:1.55}
.trial-reel-discovery .trial-reel-import-actions{align-items:center;gap:12px}
#gridTrialReelSyncButton{min-height:44px}
.grid-preview-summary{padding:15px 18px}
.grid-preview-summary b{font-size:13px}
.grid-preview-summary span,.grid-preview-message,.grid-order-hint{font-size:11px}
.instagram-grid{gap:5px;padding:8px}
.instagram-grid-card{border-radius:9px}
.instagram-grid-kind{font-size:9px}
.instagram-grid-empty{min-height:150px;padding:24px;font-size:13px}
.calendar-filter-toolbar,.analytics-toolbar,.media-library-toolbar,.planner-toolbar,.activity-toolbar{gap:12px;flex-wrap:wrap}
.calendar-scroll,.analytics-chart-wrap,.media-grid,.planner-items-grid,.historylist{min-width:0;max-width:100%}
.media-library-message,.activity-message,.growth-message,.caption-ai-message,.analytics-message{font-size:13px;line-height:1.55}
.media-card,.post,.growth-row,.activity-row{min-width:0}
.media-card img,.media-card video,.instagram-grid img,.instagram-grid video{max-width:100%;height:auto}
.nav-mobile-toggle{display:none;place-items:center;width:42px;height:42px;flex:0 0 42px;padding:0;border:1px solid var(--ui-line-strong);border-radius:12px;background:var(--ui-surface);color:var(--ui-ink);cursor:pointer;transition:background .16s ease,border-color .16s ease,color .16s ease}
.nav-mobile-toggle:hover{background:var(--ui-accent-soft);border-color:#e7b6ce;color:var(--ui-accent)}
.nav-mobile-toggle svg{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.nav-mobile-backdrop{display:none}
html[data-theme="dark"]{
  --ui-bg:#17131b;--ui-surface:#231d28;--ui-surface-soft:#2a2230;--ui-ink:#f3eaf4;
  --ui-muted:#c0b3c3;--ui-subtle:#a99aab;--ui-line:#3d3043;--ui-line-strong:#514054;
  --ui-accent:#e64e99;--ui-accent-hover:#f276b2;--ui-accent-soft:#3a2635;--ui-focus:#d7a0f2;
  --ui-shadow:0 12px 32px rgba(0,0,0,.16)
}
html[data-theme="dark"] .side{background:#201923;border-color:var(--ui-line)}
html[data-theme="dark"] .nav button{color:#c9bacd}
html[data-theme="dark"] .nav button:hover{background:#302637;color:#ffd3e7}
html[data-theme="dark"] .nav button.active{background:#40293b;border-color:#65445b;color:#ffd7e9;box-shadow:inset 3px 0 0 #e95a9c}
html[data-theme="dark"] .nav-collapse-toggle,html[data-theme="dark"] .nav-mobile-toggle{background:#2a2230;border-color:#514054;color:#f3eaf4}
html[data-theme="dark"] .nav-collapse-toggle:hover,html[data-theme="dark"] .nav-mobile-toggle:hover{background:#40293b;border-color:#80516d;color:#ffd7e9}
html[data-theme="dark"] .navgroup-label{color:#ad9bb0}
html[data-theme="dark"] .app.nav-expanded .navgroup-label{color:#ad9bb0}
html[data-theme="dark"] .keycard{background:#2a2230;border-color:#514054}
html[data-theme="dark"] .nav-mobile-backdrop{background:rgba(10,7,12,.64)}
html[data-theme="dark"] .secondary{background:#2d2432;border-color:#514054;color:#eee3ef}
html[data-theme="dark"] .secondary:hover:not(:disabled){background:#392b3b;border-color:#83536f;color:#ffd6e9}
html[data-theme="dark"] .field,html[data-theme="dark"] input:not([type=checkbox]):not([type=radio]):not([type=file]),html[data-theme="dark"] select,html[data-theme="dark"] textarea{background:#1d1722;border-color:#514054;color:#f3eaf4}
html[data-theme="dark"] .field::placeholder,html[data-theme="dark"] input::placeholder,html[data-theme="dark"] textarea::placeholder{color:#a898ac}
html[data-theme="dark"] .switch{background:#1d1722;border-color:#47354b}
html[data-theme="dark"] .switch button.active{background:#3a2b3d;color:#ffd5e8}
html[data-theme="dark"] .stat{background:#29212f;border-color:#47354b}
html[data-theme="dark"] .grid-preview-toolbar,html[data-theme="dark"] .grid-preview-summary,html[data-theme="dark"] .grid-media-filter-bar{background:#211a26;border-color:#3d3043}
html[data-theme="dark"] .grid-media-filters button{background:#302537;color:#e0d2e2}
html[data-theme="dark"] .grid-media-filters button.active{background:#4b2b43;border-color:#80516d;color:#ffd4e7}
html[data-theme="dark"] .trial-reel-discovery{background:linear-gradient(110deg,#251d2a,#211a26);border-color:#3d3043}
html[data-theme="dark"] .trial-reel-discovery .trial-reel-import-copy b,html[data-theme="dark"] .grid-preview-summary b{color:#f5e9f3}
html[data-theme="dark"] .trial-reel-discovery .trial-reel-import-copy span,html[data-theme="dark"] .grid-preview-summary span{color:#c3b4c5}
html[data-theme="dark"] .instagram-grid-empty{background:#241d29;border-color:#55425a;color:#d0c1d1}
@media(max-width:1100px){
  .app.nav-expanded{grid-template-columns:220px minmax(0,1fr)}
  .app.nav-expanded .side{padding-left:13px;padding-right:13px}
  .main{padding-left:22px;padding-right:22px}
  .stats{gap:10px}
  .growth-grid{grid-template-columns:minmax(0,1fr)}
}
@media(max-width:1100px){
  .app,.app.nav-expanded{display:block;min-height:100vh;min-height:100dvh}
  .side,.app.nav-expanded .side{position:fixed;inset:0 auto 0 0;z-index:120;display:flex;width:min(320px,88vw);height:100vh;height:100dvh;min-height:100vh;min-height:100dvh;align-items:stretch;gap:15px;padding:18px 15px 14px;overflow-x:hidden;overflow-y:auto;border-right:1px solid var(--ui-line);box-shadow:none;transform:translateX(-105%);transition:transform .24s cubic-bezier(.2,.7,.2,1),box-shadow .24s ease}
  .app.mobile-nav-open .side,.app.nav-expanded.mobile-nav-open .side{transform:translateX(0);box-shadow:20px 0 55px rgba(23,14,27,.2)}
  .brand,.app.nav-expanded .brand{display:flex;justify-content:flex-start;min-height:44px;padding:0 3px}
  .brand>div:last-child,.app.nav-expanded .brand>div:last-child{display:block}
  .brand .logo,.app.nav-expanded .brand .logo{width:38px;height:38px}
  .nav-collapse-toggle{display:none}
  .navtitle,.app.nav-expanded .navtitle{height:auto;margin:0;padding:0 8px;color:var(--ui-subtle);font-size:10px;letter-spacing:.1em;overflow:visible}
  .nav,.app.nav-expanded .nav{display:grid;gap:5px;overflow:visible;padding:0}
  .navgroup,.app.nav-expanded .navgroup{display:grid;gap:3px;margin:0 0 7px;padding:0;border:0}
  .app .side .navgroup-label{display:block;height:auto;margin:0;padding:7px 9px 3px;color:var(--ui-subtle);font-size:10px;letter-spacing:.09em;overflow:visible}
  .nav button,.app.nav-expanded .nav button{justify-content:flex-start;gap:11px;width:100%;height:auto;min-height:44px;margin:0;padding:9px 11px;border-radius:10px;font-size:13px;white-space:normal}
  .nav-label,.app.nav-expanded .nav-label{position:static;width:auto;height:auto;overflow:visible;clip:auto;white-space:normal}
  .keycard,.app.nav-expanded .keycard{display:block;width:auto;margin-top:auto;padding:12px;border-color:var(--ui-line);border-radius:14px;background:var(--ui-surface-soft)}
  .keycard>b,.keycard>small,.keyrow,.connect,.app.nav-expanded .keycard>b,.app.nav-expanded .keycard>small,.app.nav-expanded .keyrow,.app.nav-expanded .connect{display:block}
  .keyrow,.app.nav-expanded .keyrow{display:flex}
  .online,.app.nav-expanded .online{display:block;width:auto;height:auto;margin:9px 0 0;font-size:11px}
  .sidefoot,.app.nav-expanded .sidefoot{display:block}
  .app.nav-expanded .keycard{display:block;width:auto;margin-top:auto;padding:12px}
  .app.nav-expanded .keycard>b,.app.nav-expanded .keycard>small,.app.nav-expanded .keyrow,.app.nav-expanded .connect{display:block}
  .app.nav-expanded .keyrow{display:flex}
  .app.nav-expanded .online{display:block;width:auto;height:auto;margin:9px 0 0;font-size:11px}
  .app.nav-expanded .online i{width:8px;height:8px;margin-right:7px}
  .app.nav-expanded .sidefoot{display:block}
  .nav-mobile-backdrop{position:fixed;inset:0;z-index:110;display:block;width:100%;height:100%;padding:0;border:0;background:rgba(22,15,25,.48);opacity:1;transition:opacity .2s ease;cursor:pointer}
  .nav-mobile-backdrop[hidden]{display:none}
  .main{max-width:none;padding:14px 16px 36px}
  .top{min-height:48px;gap:9px;margin-bottom:19px;padding-bottom:10px}
  .nav-mobile-toggle{display:grid}
  .crumb{flex:1;min-width:80px;font-size:11px}
  .notification-wrap{order:0}
  .chip{max-width:min(44vw,220px);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .head{margin-bottom:18px}
  .head h1{font-size:clamp(26px,6vw,32px)}
  .head p{font-size:13px}
  .stats{grid-template-columns:repeat(3,minmax(0,1fr));gap:9px}
  .stat{min-width:0;padding:13px}
  .layout{grid-template-columns:minmax(0,1fr)}
  .preview{position:static}
  .grid-preview-card,.card,.historycard,.calendar-card,.analytics-panel,.media-library-card,.caption-ai-card,.planner-card,.growth-card,.activity-card{border-radius:14px}
  .grid-preview-toolbar{padding:12px}
  .grid-preview-modes{width:100%;flex-wrap:wrap}
  .grid-preview-modes button{flex:1;min-width:115px}
  .grid-media-filter-bar{align-items:flex-start;padding:12px}
  .grid-media-filters{display:grid;width:100%;grid-template-columns:repeat(2,minmax(0,1fr))}
  .grid-media-filters button{justify-content:space-between;min-width:0;white-space:normal}
  .trial-reel-discovery{padding:14px 12px}
  .trial-reel-discovery .trial-reel-import-actions{align-items:stretch}
  #gridTrialReelSyncButton{width:100%}
  .calendar-scroll{max-width:100%;overflow-x:auto}
  .analytics-panels{grid-template-columns:repeat(2,minmax(0,1fr))}
  .analytics-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
  .media-library-toolbar{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}
  .media-library-toolbar>*{min-width:0;max-width:100%}
  .historytools,.planner-toolbar-actions,.calendar-toolbar-tools{flex-wrap:wrap}
  .actions{flex-wrap:wrap}
  .actions .btn{min-width:min(100%,160px)}
  .instagram-grid{gap:3px;padding:4px}
  .instagram-grid-card{border-radius:5px}
  .instagram-grid-empty{min-height:132px;padding:18px}
  .toast{right:12px;bottom:12px;left:12px;width:auto;max-width:none}
}
@media(max-width:420px){
  .crumb span#crumb{display:none}
  .main{padding-left:12px;padding-right:12px}
  .top{gap:7px}
  .head h1{font-size:27px}
  .stats{gap:7px}
  .stat{padding:11px}
  .grid-preview-toolbar{padding:10px}
  .trial-reel-discovery{padding:12px 10px}
  .analytics-panels,.analytics-grid{grid-template-columns:minmax(0,1fr)}
  .media-library-toolbar{grid-template-columns:minmax(0,1fr)}
  .calendar-toolbar{align-items:flex-start;flex-wrap:wrap}
}
@media(max-width:760px){.stats{grid-template-columns:repeat(2,minmax(0,1fr))}}
/* Analytics ranking and Growth Hub: reduce visual bulk while keeping controls readable. */
.analytics-content{padding:6px 14px 8px}
.analytics-post{grid-template-columns:minmax(0,1fr) minmax(76px,auto);gap:12px;padding:11px 4px;border-bottom-color:var(--ui-line);align-items:start}
.analytics-post>div:first-child{min-width:0}
.analytics-post-title{font-size:13px;line-height:1.5;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden}
.analytics-post-meta{font-size:11px;line-height:1.5;margin-top:6px;overflow-wrap:anywhere}
.analytics-post-meta a{display:inline-block;margin-left:4px;color:var(--ui-accent);font-size:11px!important;font-weight:700;text-decoration:none}
.analytics-post-meta a:hover{text-decoration:underline}
.analytics-post-metrics{min-width:76px;padding-top:2px;color:var(--ui-ink);font-size:14px;font-variant-numeric:tabular-nums}
.analytics-post-metrics small{font-size:10px;line-height:1.4}
.growth-grid{gap:10px}
.growth-card{border-radius:14px}
.growth-card-head{padding:11px 13px}
.growth-card-body{padding:10px 12px}
.growth-card-head b{font-size:14px}
.growth-card-body .field,.growth-card-body input:not([type=checkbox]):not([type=radio]):not([type=file]),.growth-card-body select,.growth-card-body textarea{min-height:38px;font-size:13px}
.growth-card-body textarea{min-height:78px}
.growth-card-body .btn{min-height:38px;padding:8px 12px;font-size:12px}
.growth-card-body .growth-two{gap:7px}
.growth-card-body .growth-row{gap:7px;padding:8px}
@media(max-width:760px){.analytics-post{grid-template-columns:minmax(0,1fr) auto;gap:8px;padding:10px 2px}.analytics-post-title{font-size:12px}.analytics-post-metrics{min-width:66px;font-size:13px}.growth-grid{gap:9px}.growth-card-head{padding:10px 12px}.growth-card-body{padding:9px 11px}}
@media(max-width:420px){.analytics-content{padding:5px 10px 7px}.analytics-post{grid-template-columns:minmax(0,1fr) 60px;gap:6px}.analytics-post-meta a{margin-left:0}.analytics-post-metrics{min-width:60px;font-size:12px}.analytics-post-metrics small{font-size:9px}}
@media(prefers-reduced-motion:reduce){
  *,*::before,*::after{scroll-behavior:auto!important;transition-duration:.01ms!important;animation-duration:.01ms!important;animation-iteration-count:1!important}
}

/* GlowRush Studio visual language: restrained glass, editorial media, clear actions. */
:root{--ui-motion-fast:150ms;--ui-motion-base:220ms;--ui-ease:cubic-bezier(.2,.7,.2,1)}
.card,.historycard,.calendar-card,.analytics-panel,.media-library-card,.grid-preview-card,.caption-ai-card,.planner-card,.growth-card,.activity-card{transition:border-color var(--ui-motion-base) var(--ui-ease),box-shadow var(--ui-motion-base) var(--ui-ease),background var(--ui-motion-base) var(--ui-ease)}
.card:hover,.historycard:hover,.calendar-card:hover,.analytics-panel:hover,.media-library-card:hover,.grid-preview-card:hover,.caption-ai-card:hover,.planner-card:hover,.growth-card:hover,.activity-card:hover{border-color:var(--ui-line-strong)}
button,a{-webkit-tap-highlight-color:transparent}
.instagram-grid{gap:clamp(7px,.85vw,12px);padding:clamp(8px,1vw,14px)}
.instagram-grid-card{position:relative;isolation:isolate;overflow:hidden;border:1px solid color-mix(in srgb,var(--ui-line) 72%,transparent);border-radius:15px;background:var(--ui-surface-soft);box-shadow:0 8px 24px rgba(26,16,29,.07);transition:transform 240ms var(--ui-ease),box-shadow 240ms var(--ui-ease),border-color 180ms ease}
.instagram-grid-card:hover{transform:translateY(-3px);border-color:color-mix(in srgb,var(--ui-accent) 42%,var(--ui-line));box-shadow:0 16px 34px rgba(30,17,32,.15)}
.instagram-grid-tile{position:relative;display:block;overflow:hidden;aspect-ratio:4/5;background:linear-gradient(145deg,var(--ui-surface-soft),var(--ui-surface));border-radius:inherit}
.instagram-grid-tile>img,.instagram-grid-tile>video{display:block;width:100%;height:100%;max-width:none;object-fit:cover;transition:transform 500ms var(--ui-ease),filter 240ms ease}
.instagram-grid-card:hover .instagram-grid-tile>img,.instagram-grid-card:hover .instagram-grid-tile>video{transform:scale(1.035)}
.instagram-grid-overlay{background:linear-gradient(180deg,rgba(16,12,19,.02) 35%,rgba(16,12,19,.78) 100%);opacity:.96;transition:opacity 180ms ease}
.instagram-grid-caption{font-size:11px;line-height:1.45;text-shadow:0 1px 8px rgba(0,0,0,.35)}
.instagram-grid-kind,.instagram-grid-type,.instagram-grid-status{z-index:3;backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,.18);box-shadow:0 4px 12px rgba(0,0,0,.12)}
.instagram-grid-kind{border-radius:999px;padding:5px 8px;font-size:9px;letter-spacing:.055em}
.instagram-grid-actions{position:absolute;z-index:9;top:10px;right:10px;display:flex;align-items:center;gap:6px;opacity:0;transform:translateY(-5px);transition:opacity 170ms ease,transform 220ms var(--ui-ease)}
.instagram-grid-card:hover .instagram-grid-actions,.instagram-grid-card:focus-within .instagram-grid-actions{opacity:1;transform:translateY(0)}
.instagram-grid-action{display:grid;place-items:center;width:36px;height:36px;padding:0;border:1px solid rgba(255,255,255,.22);border-radius:12px;background:rgba(28,21,32,.66);color:#fff;font-size:0;line-height:1;cursor:pointer;box-shadow:0 5px 18px rgba(0,0,0,.2);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);transition:transform 150ms ease,background 150ms ease,border-color 150ms ease,box-shadow 150ms ease}
.instagram-grid-action::before{font-size:19px;font-weight:600;line-height:1}
.instagram-grid-action:hover:not(:disabled){transform:translateY(-2px);box-shadow:0 8px 22px rgba(0,0,0,.26)}
.instagram-grid-download{background:linear-gradient(145deg,rgba(224,67,143,.96),rgba(175,39,111,.94));border-color:rgba(255,255,255,.3)}
.instagram-grid-download::before{content:"↓";font-size:22px}
.instagram-grid-delete{background:rgba(36,27,37,.72);color:#ffe5ec;border-color:rgba(255,214,226,.24)}
.instagram-grid-delete::before{content:"×";font-size:23px;font-weight:400}
.instagram-grid-unlink{width:auto;padding:0 11px;font-size:10px}
.instagram-grid-unlink::before{content:none}
.instagram-grid-list-meta{min-width:0;padding:12px 13px;background:var(--ui-surface)}
.instagram-grid-list-title{font-size:13px;line-height:1.45}
.instagram-grid-open{color:var(--ui-accent);font-weight:750}
.instagram-grid-empty{border:1px dashed var(--ui-line-strong);border-radius:15px;background:var(--ui-surface-soft);color:var(--ui-muted)}
html[data-theme="dark"] .instagram-grid-card{border-color:rgba(255,255,255,.08);box-shadow:0 10px 28px rgba(0,0,0,.2)}
html[data-theme="dark"] .instagram-grid-card:hover{border-color:rgba(230,78,153,.55);box-shadow:0 18px 38px rgba(0,0,0,.34)}
html[data-theme="dark"] .instagram-grid-actions .instagram-grid-delete{background:rgba(20,15,24,.72);color:#ffe1eb}
html[data-theme="dark"] .instagram-grid-list-meta{background:var(--ui-surface)}
@media(max-width:760px){
 .instagram-grid{gap:5px;padding:7px}
 .instagram-grid-card{border-radius:10px;box-shadow:0 4px 14px rgba(26,16,29,.08)}
 .instagram-grid-actions{top:6px;right:6px;gap:4px;opacity:1;transform:none}
 .instagram-grid-action{width:31px;height:31px;border-radius:10px}
 .instagram-grid-action::before{font-size:17px}
 .instagram-grid-download::before{font-size:20px}
 .instagram-grid-list-meta{padding:10px}
}
@media(max-width:420px){
 .instagram-grid{gap:4px;padding:5px}
 .instagram-grid-card{border-radius:8px}
 .instagram-grid-actions{top:5px;right:5px;gap:3px}
 .instagram-grid-action{width:28px;height:28px;border-radius:9px}
 .instagram-grid-action::before{font-size:15px}
 .instagram-grid-download::before{font-size:18px}
}
@media(prefers-reduced-motion:reduce){
 .instagram-grid-card,.instagram-grid-tile>img,.instagram-grid-tile>video,.instagram-grid-actions,.instagram-grid-action{transition:none!important}
 .instagram-grid-card:hover{transform:none}
}


/* Instagram Grid — media detail dialog */
.instagram-grid-dialog{
  width:min(1080px,calc(100vw - 40px));max-width:1080px;max-height:min(860px,calc(100dvh - 40px));
  padding:0;border:1px solid rgba(255,255,255,.22);border-radius:22px;overflow:hidden;
  color:var(--ui-ink);background:var(--ui-surface);box-shadow:0 28px 100px rgba(24,12,30,.34);
  opacity:0;transform:translateY(12px) scale(.985);
  transition:opacity .2s ease,transform .2s cubic-bezier(.2,.7,.2,1);
}
.instagram-grid-dialog[open]{opacity:1;transform:translateY(0) scale(1)}
.instagram-grid-dialog::backdrop{background:rgba(22,14,26,.68);backdrop-filter:blur(8px);animation:gridDialogBackdrop .2s ease both}
.instagram-grid-dialog-head{height:58px;display:flex;align-items:center;justify-content:space-between;gap:16px;padding:0 20px;border-bottom:1px solid var(--ui-line);background:var(--ui-surface)}
.instagram-grid-dialog-head strong{font-size:14px;font-weight:750;letter-spacing:.01em}
.instagram-grid-dialog-close{width:36px;height:36px;display:grid;place-items:center;border:1px solid var(--ui-line);border-radius:12px;background:var(--ui-surface-soft);color:var(--ui-ink);font-size:24px;line-height:1;cursor:pointer;transition:background .18s ease,transform .18s ease}
.instagram-grid-dialog-close:hover{background:var(--ui-accent-soft);transform:rotate(90deg)}
.instagram-grid-dialog-body{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(300px,.8fr);min-height:420px;max-height:calc(min(860px,100dvh - 98px) - 58px);overflow:auto}
.instagram-grid-dialog-media{min-width:0;min-height:420px;display:grid;place-items:center;position:relative;overflow:hidden;background:radial-gradient(ellipse at 50% 35%,#332638 0%,#17121b 76%)}
.instagram-grid-dialog-media video,.instagram-grid-dialog-media img{display:block;width:100%;height:100%;max-height:calc(100dvh - 100px);object-fit:contain;background:#17121b}
.instagram-grid-dialog-media video{aspect-ratio:9/16}
.instagram-grid-dialog-media img{object-fit:contain}
.instagram-grid-placeholder{width:100%;min-height:420px;display:grid;place-content:center;justify-items:center;gap:12px;padding:32px;color:#f7eefa;text-align:center;background:radial-gradient(ellipse at 50% 42%,rgba(201,47,120,.22),transparent 55%)}
.instagram-grid-placeholder::before{content:"G";width:58px;height:58px;display:grid;place-items:center;border:1px solid rgba(255,255,255,.2);border-radius:19px;background:rgba(255,255,255,.08);font-size:25px;font-weight:800}
.instagram-grid-dialog-info{min-width:0;display:flex;flex-direction:column;gap:16px;padding:24px;background:var(--ui-surface)}
.instagram-grid-dialog-caption{font-size:14px;line-height:1.7;white-space:pre-wrap;overflow-wrap:anywhere}
.instagram-grid-dialog-meta{color:var(--ui-muted);font-size:12px;line-height:1.6}
.instagram-grid-dialog-actions{display:flex;flex-wrap:wrap;gap:9px;margin-top:auto;padding-top:16px;border-top:1px solid var(--ui-line)}
.instagram-grid-dialog-actions button,.instagram-grid-dialog-actions a{min-height:42px;display:inline-flex;align-items:center;justify-content:center;padding:0 15px;border:1px solid var(--ui-line-strong);border-radius:12px;background:var(--ui-surface);color:var(--ui-ink);font-size:12px;font-weight:700;text-decoration:none;cursor:pointer;transition:transform .18s ease,border-color .18s ease,background .18s ease}
.instagram-grid-dialog-actions button:hover,.instagram-grid-dialog-actions a:hover{transform:translateY(-1px);border-color:var(--ui-accent);background:var(--ui-accent-soft)}
.instagram-grid-dialog-actions button.primary{border-color:var(--ui-accent);background:var(--ui-accent);color:#fff}
.instagram-grid-dialog-actions button:disabled{opacity:.6;cursor:wait;transform:none}
@keyframes gridDialogBackdrop{from{opacity:0}to{opacity:1}}
@media(max-width:760px){
 .instagram-grid-dialog{width:min(620px,calc(100vw - 20px));max-height:calc(100dvh - 20px);border-radius:18px}
 .instagram-grid-dialog-head{height:52px;padding:0 14px}
 .instagram-grid-dialog-body{grid-template-columns:minmax(0,1fr);max-height:calc(100dvh - 74px)}
 .instagram-grid-dialog-media{min-height:0;max-height:58dvh;aspect-ratio:4/5}
 .instagram-grid-dialog-media video,.instagram-grid-dialog-media img{max-height:58dvh}
 .instagram-grid-placeholder{min-height:260px}
 .instagram-grid-dialog-info{gap:12px;padding:17px}
 .instagram-grid-dialog-actions{margin-top:4px;padding-top:12px}
}
@media(max-width:420px){
 .instagram-grid-dialog{width:calc(100vw - 12px);max-height:calc(100dvh - 12px);border-radius:15px}
 .instagram-grid-dialog-body{max-height:calc(100dvh - 64px)}
 .instagram-grid-dialog-media{max-height:52dvh}
 .instagram-grid-dialog-media video,.instagram-grid-dialog-media img{max-height:52dvh}
 .instagram-grid-dialog-info{padding:14px}
 .instagram-grid-dialog-actions>*{flex:1 1 100%}
}
@media(prefers-reduced-motion:reduce){
 .instagram-grid-dialog,.instagram-grid-dialog-close,.instagram-grid-dialog-actions button,.instagram-grid-dialog-actions a{transition:none!important}
 .instagram-grid-dialog::backdrop{animation:none}
}

/* GlowRush Social — Premium Editorial System v2 */
:root{--ui-bg:#fbf9fb;--ui-surface:#fff;--ui-surface-soft:#f5f1f5;--ui-ink:#302638;--ui-muted:#766a7b;--ui-subtle:#958799;--ui-line:#eae3eb;--ui-line-strong:#d9cfdb;--ui-accent:#d94387;--ui-accent-hover:#c42f76;--ui-accent-soft:#fff3f8;--ui-focus:#8b6bc2;--ui-shadow:0 12px 34px rgba(48,38,56,.065);--ui-shadow-hover:0 20px 48px rgba(48,38,56,.12);--ui-radius:18px;--ui-radius-sm:12px;--ui-space:16px;--gr-font:Inter,system-ui,-apple-system,"Segoe UI",sans-serif}
html[data-theme="dark"]{--ui-bg:#211923;--ui-surface:#2b202d;--ui-surface-soft:#403347;--ui-ink:#faf4fb;--ui-muted:#c0b2c3;--ui-subtle:#a996ad;--ui-line:#504256;--ui-line-strong:#68566f;--ui-accent:#e77eac;--ui-accent-hover:#f09bc1;--ui-accent-soft:#493047;--ui-focus:#c0a3ed;--ui-shadow:0 14px 38px rgba(0,0,0,.18);--ui-shadow-hover:0 22px 54px rgba(0,0,0,.28)}
html,body{min-width:320px;background:var(--ui-bg);color:var(--ui-ink);font-family:var(--gr-font);font-synthesis:none}
body{line-height:1.55;-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}
button,input,select,textarea{font-family:var(--gr-font)}button{touch-action:manipulation}::selection{background:#f4c5dc;color:#42243a}
.app{background:var(--ui-bg)}.side{background:var(--ui-surface);border-right-color:var(--ui-line);box-shadow:3px 0 24px rgba(48,38,56,.025)}.brand .logo{background:linear-gradient(145deg,#f6a4c7,#d94387 58%,#a62565);box-shadow:0 9px 22px rgba(217,67,135,.25)}
.nav button{min-height:46px;border-radius:13px;color:var(--ui-muted);font-weight:650;transition:background .18s,border-color .18s,color .18s,transform .18s}.nav button:hover{background:var(--ui-accent-soft);color:var(--ui-accent)}.nav button.active{background:var(--ui-accent-soft);border-color:rgba(217,67,135,.18);color:var(--ui-accent-hover);box-shadow:inset 3px 0 0 var(--ui-accent)}.nav-icon{color:currentColor}.nav-icon svg{stroke-width:1.8}.app.nav-expanded .side{box-shadow:8px 0 30px rgba(48,38,56,.045)}.nav-collapse-toggle,.nav-mobile-toggle{border-color:var(--ui-line);background:var(--ui-surface);color:var(--ui-muted);box-shadow:0 3px 12px rgba(48,38,56,.035)}.nav-collapse-toggle:hover,.nav-mobile-toggle:hover{border-color:var(--ui-accent);background:var(--ui-accent-soft);color:var(--ui-accent)}.nav-mobile-backdrop{background:rgba(34,24,38,.48);backdrop-filter:blur(5px)}
.main{max-width:1740px;padding:24px clamp(20px,3vw,48px) 64px}.top{min-height:58px;margin-bottom:27px;border-bottom-color:var(--ui-line)}.crumb{color:var(--ui-subtle);font-size:11px;letter-spacing:.08em;text-transform:uppercase}.head{margin-bottom:26px}.head .eyebrow,.eyebrow{color:var(--ui-accent);font-size:10px;font-weight:850;letter-spacing:.16em}.head h1{color:var(--ui-ink);font-size:clamp(28px,2.7vw,38px);letter-spacing:-.045em;line-height:1.12;margin:7px 0 9px}.head p{max-width:850px;color:var(--ui-muted);font-size:13px;line-height:1.65}h1,h2,h3,h4{letter-spacing:-.025em}
.card,.historycard,.calendar-card,.analytics-panel,.media-library-card,.grid-preview-card,.caption-ai-card,.planner-card,.growth-card,.activity-card{border:1px solid var(--ui-line);border-radius:var(--ui-radius);background:var(--ui-surface);box-shadow:var(--ui-shadow)}
.cardhead,.historyhead,.calendar-toolbar,.analytics-panel-head,.grid-preview-toolbar,.planner-card-head,.growth-card-head,.activity-toolbar{background:var(--ui-surface);border-bottom:1px solid var(--ui-line);padding:17px 20px}.cardhead b,.historyhead b,.calendar-toolbar b,.analytics-panel-head b{color:var(--ui-ink);font-size:13px;font-weight:750}.sub,.hint,.field-hint,.caption-ai-hint{color:var(--ui-muted)}.body,.cardbody{padding:20px}
.stats{gap:14px}.stat,.metric-card,.analytics-metric,.growth-metric{border:1px solid var(--ui-line);border-radius:16px;background:var(--ui-surface);box-shadow:0 6px 22px rgba(48,38,56,.035);transition:transform .18s,border-color .18s,box-shadow .18s}.stat:hover,.metric-card:hover,.analytics-metric:hover,.growth-metric:hover{transform:translateY(-2px);border-color:#edc3d7;box-shadow:var(--ui-shadow-hover)}.stat label,.stat .label{color:var(--ui-muted)}.stat strong{color:var(--ui-ink);font-size:26px;letter-spacing:-.045em}.layout{gap:18px}.card{overflow:hidden}
.switch{background:var(--ui-surface-soft);border:1px solid var(--ui-line);border-radius:12px;padding:4px}.switch button{min-height:34px;border-radius:9px;color:var(--ui-muted);transition:background .16s,color .16s}.switch button.active{background:var(--ui-surface);color:var(--ui-accent);box-shadow:0 2px 7px rgba(48,38,56,.08)}
.btn,.button,.primary,.secondary,.ghost,.danger{min-height:40px;border-radius:12px;font-size:12px;font-weight:750;letter-spacing:.005em;transition:transform .17s,box-shadow .17s,background .17s,border-color .17s,color .17s}.btn:hover,.button:hover,.primary:hover,.secondary:hover,.ghost:hover,.danger:hover{transform:translateY(-1px)}.btn:active,.button:active,.primary:active,.secondary:active,.ghost:active,.danger:active{transform:translateY(0) scale(.985)}.primary,.btn.primary{background:linear-gradient(135deg,#e65a9a,#c42f76);border:1px solid #cc367b;color:#fff;box-shadow:0 7px 18px rgba(201,47,120,.17)}.primary:hover,.btn.primary:hover{box-shadow:0 10px 24px rgba(201,47,120,.24)}.secondary,.btn.secondary{background:var(--ui-surface);border:1px solid var(--ui-line-strong);color:var(--ui-ink)}.secondary:hover,.btn.secondary:hover{background:var(--ui-surface-soft);border-color:#e3a9c7;color:var(--ui-accent-hover)}.ghost,.btn.ghost{background:var(--ui-accent-soft);border:1px solid #f2d3e2;color:var(--ui-accent-hover)}.danger,.btn.danger{background:#fff2f3;border:1px solid #f3d1d8;color:#b63b53}html[data-theme="dark"] .danger,html[data-theme="dark"] .btn.danger{background:#4a2933;border-color:#6a3a48;color:#ffc3ce}
.field,input.field,select.field,textarea.field{min-height:42px;border:1px solid var(--ui-line-strong);border-radius:12px;background:var(--ui-surface);color:var(--ui-ink);padding:11px 13px;font-size:12px;transition:border-color .16s,box-shadow .16s,background .16s}.field:focus,input.field:focus,select.field:focus,textarea.field:focus{border-color:var(--ui-accent);box-shadow:0 0 0 4px rgba(217,67,135,.12);outline:none}.field::placeholder{color:var(--ui-subtle)}label,.label{color:var(--ui-ink);font-weight:700}.upload{border:1.5px dashed #e9b4cd;border-radius:17px;background:linear-gradient(145deg,var(--ui-surface),var(--ui-accent-soft))}.upload:hover,.upload.drag{border-color:var(--ui-accent);background:var(--ui-accent-soft)}.schedule,.status,.calendar-day,.media-folder,.media-library-item,.planner-item,.growth-panel,.activity-item{background:var(--ui-surface);border-color:var(--ui-line);border-radius:14px}.status{padding:12px 14px;line-height:1.5;font-size:12px}.status.success{background:#e8f6ef;border-color:#cce8d8;color:#23744f}.status.error{background:#fff0f2;border-color:#f4d6dc;color:#ad384c}.status.busy{background:#fff6e8;border-color:#f1dfbd;color:#93651f}.tag,.badge,.chip{border-radius:999px}.preview{top:18px}.insta{border-radius:17px;box-shadow:0 16px 40px rgba(48,38,56,.09)}
dialog,.app-dialog,.ui-dialog,.modal-panel{border:1px solid var(--ui-line);border-radius:20px;background:var(--ui-surface);color:var(--ui-ink);box-shadow:0 26px 80px rgba(35,24,38,.24)}dialog::backdrop,.app-dialog::backdrop{background:rgba(30,21,34,.56);backdrop-filter:blur(6px)}.app-dialog-head,.app-dialog-header{border-bottom:1px solid var(--ui-line)}.app-dialog-close,.modal-close{border:1px solid var(--ui-line);background:var(--ui-surface-soft);color:var(--ui-muted);border-radius:11px}.app-dialog-field label{color:var(--ui-muted);font-size:11px;font-weight:750}.app-dialog-actions{display:flex;gap:9px;justify-content:flex-end;padding-top:15px;border-top:1px solid var(--ui-line)}
table{border-collapse:separate;border-spacing:0}th{background:var(--ui-surface-soft);color:var(--ui-muted);font-size:10px;font-weight:800;letter-spacing:.05em;text-transform:uppercase}td{color:var(--ui-ink);border-bottom:1px solid var(--ui-line)}tr:hover td{background:var(--ui-surface-soft)}input[type=checkbox],input[type=radio]{accent-color:var(--ui-accent)}select{cursor:pointer}:focus-visible{outline:3px solid var(--ui-focus)!important;outline-offset:2px!important}
/* Instagram Grid */
.instagram-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px;padding:2px}.instagram-grid-card{display:flex;flex-direction:column;min-width:0;overflow:hidden;border:1px solid var(--ui-line);border-radius:17px;background:var(--ui-surface);box-shadow:0 6px 20px rgba(48,38,56,.045);transition:transform .2s,box-shadow .2s,border-color .2s}.instagram-grid-card:hover{transform:translateY(-3px);border-color:#e7b4cc;box-shadow:var(--ui-shadow-hover)}.instagram-grid-card>.instagram-grid-tile{width:100%;height:auto;aspect-ratio:4/5;border-radius:0;flex:0 0 auto}.instagram-grid-tile{position:relative;overflow:hidden;border:0;background:#eee6ec;cursor:pointer}.instagram-grid-tile img,.instagram-grid-tile video{display:block;width:100%;height:100%;object-fit:cover;transition:transform .45s cubic-bezier(.2,.7,.2,1)}.instagram-grid-card:hover .instagram-grid-tile img,.instagram-grid-card:hover .instagram-grid-tile video{transform:scale(1.035)}.instagram-grid-kind{top:12px;left:12px;border:1px solid rgba(255,255,255,.35);border-radius:999px;padding:6px 9px;background:rgba(40,29,42,.72);backdrop-filter:blur(12px);color:#fff;font-size:9px;letter-spacing:.06em}.instagram-grid-kind.trial{background:rgba(190,47,116,.9)}.instagram-grid-overlay{display:flex;flex-direction:column;align-items:flex-start;justify-content:flex-end;gap:7px;padding:13px;opacity:1;background:linear-gradient(180deg,rgba(24,16,25,.18),transparent 34%,rgba(24,16,25,.78))}.instagram-grid-caption{font-size:11px;line-height:1.45;text-shadow:0 2px 8px rgba(0,0,0,.35)}.instagram-grid-metrics{display:flex;flex-wrap:wrap;gap:5px;margin-top:2px;color:#fff;font-size:9px}.instagram-grid-metrics span,.instagram-grid-metric{display:inline-flex;align-items:center;gap:5px;padding:5px 8px;border:1px solid rgba(255,255,255,.25);border-radius:999px;background:rgba(28,20,30,.58);backdrop-filter:blur(9px)}.instagram-grid-actions{position:relative;display:flex;justify-content:flex-end;align-items:center;gap:8px;min-height:44px;padding:6px 10px;border-top:1px solid var(--ui-line);background:var(--ui-surface)}.instagram-grid-delete{position:static;min-height:30px;padding:6px 11px;border:1px solid #f1cbdc;border-radius:10px;background:#fff7fb;color:#a52f68;box-shadow:none;font-size:10px;font-weight:800}.instagram-grid-delete:hover{background:#fde8f2;border-color:#e9a9c8}.instagram-grid-list-meta{padding:13px 15px;border-top:1px solid var(--ui-line);background:var(--ui-surface)}.instagram-grid-placeholder{display:grid;place-content:center;justify-items:center;gap:9px;min-height:150px;padding:25px;text-align:center;background:radial-gradient(circle at 20% 15%,#fff 0,transparent 38%),linear-gradient(145deg,#f8e5ef,#ead8e7 55%,#e7e1ed);color:#99577a;font-size:12px;font-weight:750}.instagram-grid-placeholder::before{content:"✦";display:grid;place-items:center;width:48px;height:48px;border:1px solid rgba(255,255,255,.8);border-radius:16px;background:rgba(255,255,255,.6);font-size:22px}
.instagram-grid-engagement-name{font-size:10px;font-weight:800;line-height:1.2;color:var(--ui-ink)}\n.instagram-grid-engagement-count{font-size:10px;color:var(--ui-muted);font-variant-numeric:tabular-nums}\n/* Reel detail dialog */
.instagram-grid-dialog{width:min(1180px,calc(100vw - 48px));max-width:1180px;height:min(820px,calc(100dvh - 48px));max-height:calc(100dvh - 48px);padding:0;border:1px solid rgba(255,255,255,.18);border-radius:23px;overflow:hidden;background:var(--ui-surface);color:var(--ui-ink);box-shadow:0 36px 120px rgba(18,10,22,.42)}.instagram-grid-dialog::backdrop{background:rgba(25,17,29,.72);backdrop-filter:blur(9px)}.instagram-grid-dialog-head{height:58px;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:0 19px;background:var(--ui-surface);border-bottom:1px solid var(--ui-line)}.instagram-grid-dialog-head strong{font-size:12px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--ui-muted)}.instagram-grid-dialog-close{display:grid;place-items:center;width:36px;height:36px;border:1px solid var(--ui-line);border-radius:11px;background:var(--ui-surface-soft);color:var(--ui-muted);font-size:22px;cursor:pointer}.instagram-grid-dialog-close:hover{background:var(--ui-accent-soft);color:var(--ui-accent)}.instagram-grid-dialog-body{display:grid;grid-template-columns:minmax(0,1.12fr) minmax(380px,.88fr);height:calc(100% - 58px);max-height:none;gap:0;padding:0;overflow:hidden}.instagram-grid-dialog-media{position:relative;display:grid;place-items:center;min-width:0;min-height:0;max-height:none;overflow:hidden;border-radius:0;background:radial-gradient(ellipse at 50% 35%,#4b3a4d 0%,#211923 78%)}.instagram-grid-dialog-media video,.instagram-grid-dialog-media img{display:block;width:100%;height:100%;max-height:none;object-fit:contain;background:transparent}.instagram-grid-dialog-media video{aspect-ratio:9/16}.instagram-grid-dialog-info{display:flex;flex-direction:column;gap:0;min-width:0;min-height:0;padding:0;background:var(--ui-surface);overflow:auto}.instagram-grid-profile{display:flex;align-items:center;gap:11px;padding:18px 20px;border-bottom:1px solid var(--ui-line)}.instagram-grid-profile-copy{display:flex;flex:1;flex-direction:column;gap:2px;min-width:0}.instagram-grid-profile-copy strong{font-size:13px;font-weight:800;color:var(--ui-ink)}.instagram-grid-profile-copy span{font-size:10px;color:var(--ui-muted)}.instagram-grid-detail-caption{padding:17px 20px 13px;font-size:13px;line-height:1.7;white-space:pre-wrap;overflow-wrap:anywhere;color:var(--ui-ink)}.instagram-grid-detail-hashtags{padding:0 20px 15px;color:var(--ui-accent);font-size:11px;line-height:1.6;overflow-wrap:anywhere}.instagram-grid-detail-date{padding:0 20px 16px;color:var(--ui-subtle);font-size:10px}.instagram-grid-detail-section{padding:15px 20px;border-top:1px solid var(--ui-line)}.instagram-grid-detail-section h3{margin:0 0 12px;font-size:12px;font-weight:800;color:var(--ui-ink)}.instagram-grid-detail-stats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}.instagram-grid-stat{padding:11px 12px;border:1px solid var(--ui-line);border-radius:13px;background:var(--ui-surface-soft)}.instagram-grid-stat small{display:block;font-size:10px;color:var(--ui-muted)}.instagram-grid-stat strong{display:block;margin-top:3px;font-size:19px;line-height:1.2;letter-spacing:-.04em;color:var(--ui-ink);font-weight:800}.instagram-grid-engagement{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.instagram-grid-engagement button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;min-height:70px;padding:8px 5px;border:1px solid var(--ui-line);border-radius:13px;background:var(--ui-surface-soft);color:var(--ui-ink);cursor:pointer;transition:background .16s,border-color .16s,transform .16s}.instagram-grid-engagement button:hover{border-color:#e7b4cc;background:var(--ui-accent-soft);transform:translateY(-1px)}.instagram-grid-engagement b{font-size:18px;line-height:1;color:var(--ui-accent)}.instagram-grid-engagement span{font-size:10px;font-weight:750}.instagram-grid-comment-list{display:grid;gap:12px}.instagram-grid-comment{display:flex;gap:9px;align-items:flex-start}.instagram-grid-comment-body{min-width:0;font-size:11px;line-height:1.5;color:var(--ui-muted)}.instagram-grid-comment-body strong{display:block;color:var(--ui-ink);font-size:10px}.instagram-grid-dialog-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:auto;padding:15px 20px;border-top:1px solid var(--ui-line);background:var(--ui-surface)}.instagram-grid-dialog-actions button,.instagram-grid-dialog-actions a{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:40px;padding:0 13px;border:1px solid var(--ui-line-strong);border-radius:11px;background:var(--ui-surface);color:var(--ui-ink);font-size:11px;font-weight:750;text-decoration:none;cursor:pointer;transition:transform .16s,border-color .16s,background .16s}.instagram-grid-dialog-actions .primary{border-color:var(--ui-accent);background:linear-gradient(135deg,#e65a9a,#c42f76);color:#fff}.instagram-grid-dialog-actions button:hover,.instagram-grid-dialog-actions a:hover{transform:translateY(-1px);border-color:var(--ui-accent)}.instagram-grid-audio-toggle{position:absolute;z-index:8;right:18px;bottom:18px;display:flex;align-items:center;gap:8px;min-height:42px;padding:0 13px;border:1px solid rgba(255,255,255,.25);border-radius:999px;background:rgba(26,19,29,.72);backdrop-filter:blur(14px);color:#fff;font-size:11px;font-weight:750;cursor:pointer}.instagram-grid-audio-toggle:hover{background:rgba(26,19,29,.9)}.instagram-grid-viewer-nav{position:absolute;z-index:8;top:50%;display:grid;place-items:center;width:42px;height:42px;border:1px solid rgba(255,255,255,.3);border-radius:50%;background:rgba(26,19,29,.58);color:#fff;font-size:22px;cursor:pointer;transform:translateY(-50%)}.instagram-grid-viewer-nav.prev{left:14px}.instagram-grid-viewer-nav.next{right:14px}.instagram-grid-viewer-nav:disabled{opacity:.25;cursor:default}.instagram-grid-dialog-status{padding:11px 20px;border-top:1px solid var(--ui-line);background:var(--ui-surface-soft);color:var(--ui-muted);font-size:10px;line-height:1.5}
@media(max-width:1050px){.instagram-grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.instagram-grid-dialog{width:min(920px,calc(100vw - 28px))}.instagram-grid-dialog-body{grid-template-columns:minmax(0,1fr) minmax(320px,.9fr)}}
@media(max-width:760px){.main{padding:18px 15px 38px}.head h1{font-size:29px}.stats{grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}.stat{padding:12px}.stat strong{font-size:22px}.layout{grid-template-columns:minmax(0,1fr)}.preview{position:static}.instagram-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;padding:2px}.instagram-grid-card{border-radius:13px}.instagram-grid-actions{min-height:39px;padding:5px 7px}.instagram-grid-dialog{width:calc(100vw - 12px);height:calc(100dvh - 12px);max-height:calc(100dvh - 12px);border-radius:17px}.instagram-grid-dialog-head{height:52px;padding:0 13px}.instagram-grid-dialog-body{grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(250px,48dvh) minmax(0,1fr);height:calc(100% - 52px);overflow:auto}.instagram-grid-dialog-media{min-height:250px;max-height:48dvh}.instagram-grid-dialog-media video,.instagram-grid-dialog-media img{max-height:48dvh}.instagram-grid-audio-toggle{right:12px;bottom:12px;min-height:38px}.instagram-grid-dialog-info{overflow:visible}.instagram-grid-profile{padding:12px 15px}.instagram-grid-detail-caption{padding:12px 15px 8px}.instagram-grid-detail-hashtags{padding:0 15px 10px}.instagram-grid-detail-date{padding:0 15px 12px}.instagram-grid-detail-section{padding:12px 15px}.instagram-grid-dialog-actions{padding:12px 15px}.instagram-grid-dialog-actions>*{flex:1 1 auto}}
@media(max-width:420px){.main{padding:15px 11px 30px}.instagram-grid-dialog-body{grid-template-rows:minmax(220px,43dvh) minmax(0,1fr)}.instagram-grid-dialog-media{min-height:220px;max-height:43dvh}.instagram-grid-dialog-media video,.instagram-grid-dialog-media img{max-height:43dvh}.instagram-grid-dialog-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}.instagram-grid-dialog-actions>*{width:100%;padding:0 8px}.instagram-grid-engagement button{min-height:62px}}
@media(prefers-reduced-motion:reduce){*,*::before,*::after{scroll-behavior:auto!important;animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}.instagram-grid-card:hover{transform:none}}

/* Product screens — shared surfaces and rhythm */
.trial-banner,.planner-notice,.growth-message,.calendar-hint,.grid-preview-note{
  border:1px solid var(--ui-line);border-radius:14px;background:var(--ui-surface-soft);color:var(--ui-muted);
}
.trial-banner{padding:13px 16px;background:linear-gradient(110deg,var(--ui-accent-soft),var(--ui-surface));border-color:#f0d3e2}
.historycard,.calendar-card,.grid-preview-card,.caption-ai-card,.planner-card,.brand-view-card,.activity-card,.analytics-panel,.media-library-card{
  border:1px solid var(--ui-line);border-radius:18px;background:var(--ui-surface);box-shadow:var(--ui-shadow);overflow:hidden
}
.historyhead,.calendar-toolbar,.grid-preview-toolbar,.caption-ai-card-head,.planner-card-head,.growth-card-head,.activity-toolbar,.analytics-panel-head{
  display:flex;align-items:center;justify-content:space-between;gap:12px;background:var(--ui-surface);border-bottom:1px solid var(--ui-line);padding:16px 19px
}
.historytools,.calendar-toolbar-tools,.planner-toolbar-actions,.activity-toolbar-actions,.media-library-toolbar,.analytics-toolbar{
  display:flex;align-items:center;gap:9px;flex-wrap:wrap
}
.historylist,.activity-list,.growth-list{display:grid;gap:10px;padding:15px 18px}
.historylist>.item,.activity-list>.item,.growth-list>.item,.growth-list>article{
  border:1px solid var(--ui-line);border-radius:13px;background:var(--ui-surface);padding:13px 15px;transition:background .16s,border-color .16s
}
.historylist>.item:hover,.activity-list>.item:hover,.growth-list>.item:hover{background:var(--ui-surface-soft);border-color:var(--ui-line-strong)}
.calendar-scroll{overflow:auto;padding:10px 14px 15px}
.calendar-weekdays{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:7px;padding:4px 2px 9px;color:var(--ui-subtle);font-size:10px;font-weight:800;letter-spacing:.08em}
.calendar-grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:7px}
.calendar-grid>*{min-width:0;border:1px solid var(--ui-line);border-radius:12px;background:var(--ui-surface);transition:border-color .15s,background .15s}
.calendar-grid>*:hover{border-color:#e6b2cd;background:var(--ui-accent-soft)}
.calendar-legend{display:flex;align-items:center;gap:14px;flex-wrap:wrap;padding:11px 17px;border-top:1px solid var(--ui-line);color:var(--ui-muted);font-size:10px}
.calendar-legend .dot{width:8px;height:8px;border-radius:50%}
.calendar-legend .dot.scheduled{background:var(--ui-accent)}.calendar-legend .dot.published{background:var(--ui-success,#27966b)}.calendar-legend .dot.failed{background:#d34a5c}
.caption-ai-layout{display:grid;grid-template-columns:minmax(0,1.08fr) minmax(320px,.92fr);gap:18px;align-items:start}
.caption-ai-card{overflow:hidden;min-width:0}
.caption-ai-form{padding:18px}.caption-ai-form .group{margin-bottom:15px}
.caption-ai-form .label,.planner-form .label,.brand-form-grid .label,.growth-field .label{font-size:11px;color:var(--ui-muted);font-weight:800}
.caption-ai-form .field,.planner-form .field,.brand-form-grid .field,.growth-field .field{width:100%;min-width:0}
.caption-ai-card-head{padding:17px 19px}
.caption-ai-result-card{border:1px solid var(--ui-line);border-radius:16px;background:var(--ui-surface);overflow:hidden}
.caption-ai-result{padding:17px;min-height:260px}
.caption-ai-result textarea{width:100%;min-height:225px;border:1px solid var(--ui-line);border-radius:12px;background:var(--ui-surface-soft);color:var(--ui-ink);padding:13px;line-height:1.65;resize:vertical}
.caption-ai-result-actions,.caption-ai-actions{display:flex;gap:9px;flex-wrap:wrap;align-items:center}
.caption-ai-translation-result{background:var(--ui-surface-soft);border:1px solid var(--ui-line);border-radius:14px;overflow:hidden}
.caption-ai-history-card{margin-top:18px}
.caption-ai-history-item{padding:13px 15px;border:1px solid var(--ui-line);border-radius:13px;background:var(--ui-surface)}
.caption-ai-disclaimer{padding:11px 14px;border-radius:11px;background:var(--ui-surface-soft);color:var(--ui-muted);font-size:10px;line-height:1.5}
.planner-toolbar{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:15px}
.planner-card{overflow:hidden}.planner-card-head{padding:17px 19px}
.planner-card-body,.planner-form{padding:18px}
.planner-form-grid,.planner-media-picker,.planner-items-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:13px}
.planner-caption{min-height:130px;resize:vertical;line-height:1.6}
.planner-media-picker{padding:15px;border:1px dashed var(--ui-line-strong);border-radius:14px;background:var(--ui-surface-soft)}
.planner-selected-media{display:flex;gap:10px;flex-wrap:wrap}
.planner-selected-media>*{border:1px solid var(--ui-line);border-radius:11px;background:var(--ui-surface);padding:8px}
.planner-editor-actions{display:flex;justify-content:flex-end;gap:9px;flex-wrap:wrap;padding:14px 18px;border-top:1px solid var(--ui-line)}
.brand-grid,.growth-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:17px;align-items:start}
.growth-card{overflow:hidden;min-width:0}.growth-card-head{padding:16px 19px}.growth-card-body{padding:18px}
.brand-profile-meta{display:flex;align-items:center;gap:12px;padding:15px;background:var(--ui-surface-soft);border:1px solid var(--ui-line);border-radius:14px}
.brand-form-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:13px}
.brand-field-wide{grid-column:1/-1}
.brand-note{padding:12px 14px;border:1px solid var(--ui-line);border-radius:12px;background:var(--ui-surface-soft);color:var(--ui-muted);font-size:10px;line-height:1.6}
.brand-actions{display:flex;gap:9px;justify-content:flex-end;flex-wrap:wrap;padding-top:14px;border-top:1px solid var(--ui-line)}
.brand-history-head{display:flex;justify-content:space-between;align-items:center;padding:13px 17px;border-bottom:1px solid var(--ui-line)}
.growth-field{min-width:0}.growth-inline{display:flex;align-items:center;gap:9px;flex-wrap:wrap}
.growth-two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.growth-selected{border:1px solid var(--ui-line);border-radius:13px;background:var(--ui-accent-soft);padding:12px 14px}
.growth-ai-caption{border:1px solid var(--ui-line);background:var(--ui-surface-soft);border-radius:14px;padding:15px}
.activity-card{overflow:hidden}.activity-toolbar{flex-wrap:wrap}
.activity-message{padding:13px 17px;color:var(--ui-muted);font-size:11px}
.activity-list{padding:15px}
.analytics-toolbar{justify-content:space-between;padding:13px 16px;background:var(--ui-surface);border:1px solid var(--ui-line);border-radius:15px;margin-bottom:16px}
.analytics-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:13px}
.analytics-stat{background:var(--ui-surface);border:1px solid var(--ui-line);border-radius:15px;padding:15px;box-shadow:0 5px 18px rgba(48,38,56,.035)}
.analytics-stat strong{font-size:24px;letter-spacing:-.04em;color:var(--ui-ink)}
.analytics-stat small{color:var(--ui-muted);font-size:10px}
.analytics-panels{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(280px,.7fr);gap:16px;align-items:start;margin-top:17px}
.analytics-panel{min-width:0;overflow:hidden}.analytics-panel-head{padding:15px 18px}
.analytics-chart-wrap{padding:16px;background:var(--ui-surface)}
.analytics-chart{width:100%;min-width:0}
.analytics-chart-legend{display:flex;gap:13px;align-items:center;flex-wrap:wrap;padding:12px 17px;color:var(--ui-muted);font-size:10px}
.analytics-swatch{display:inline-block;width:9px;height:9px;border-radius:3px;margin-right:5px}
.analytics-comparison-panel{margin-top:16px;background:var(--ui-surface);border:1px solid var(--ui-line);border-radius:17px;overflow:hidden}
.analytics-comparison-head{padding:15px 18px;border-bottom:1px solid var(--ui-line);display:flex;align-items:center;justify-content:space-between;gap:12px}
.analytics-comparison-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;padding:15px}
.analytics-comparison-item{padding:12px;border:1px solid var(--ui-line);border-radius:12px;background:var(--ui-surface-soft)}
.analytics-comparison-note{padding:11px 15px;color:var(--ui-muted);font-size:10px;border-top:1px solid var(--ui-line)}
.media-library-card{overflow:hidden}.media-library-toolbar{padding:13px 16px;background:var(--ui-surface);border-bottom:1px solid var(--ui-line)}
.media-folder-chips{display:flex;gap:8px;flex-wrap:wrap;padding:13px 16px;border-bottom:1px solid var(--ui-line)}
.media-folder-chips>*{border:1px solid var(--ui-line);border-radius:999px;background:var(--ui-surface-soft);padding:8px 13px;font-size:10px;font-weight:750;color:var(--ui-muted)}
.media-folder-chips>*.active{border-color:#f0c7da;background:var(--ui-accent-soft);color:var(--ui-accent)}
.media-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:13px;padding:16px}
.media-grid>*{min-width:0;border:1px solid var(--ui-line);border-radius:14px;background:var(--ui-surface);overflow:hidden;transition:transform .17s,box-shadow .17s}
.media-grid>*:hover{transform:translateY(-2px);box-shadow:var(--ui-shadow-hover)}
.media-library-message,.planner-items-message,.grid-preview-message{padding:13px 16px;color:var(--ui-muted);font-size:11px;line-height:1.55}
.media-library-footer{display:flex;justify-content:center;padding:13px;border-top:1px solid var(--ui-line)}
@media(max-width:1100px){
 .analytics-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
 .analytics-panels{grid-template-columns:minmax(0,1fr)}
 .media-grid{grid-template-columns:repeat(3,minmax(0,1fr))}
}
@media(max-width:760px){
 .caption-ai-layout,.brand-grid,.growth-grid,.planner-form-grid,.planner-media-picker,.planner-items-grid,.brand-form-grid,.growth-two{grid-template-columns:minmax(0,1fr)}
 .brand-field-wide{grid-column:auto}
 .analytics-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
 .analytics-stat{padding:12px}.analytics-stat strong{font-size:21px}
 .analytics-comparison-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
 .media-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;padding:11px}
 .media-library-toolbar,.activity-toolbar,.planner-toolbar,.calendar-toolbar{align-items:stretch}
 .historytools,.calendar-toolbar-tools,.planner-toolbar-actions,.activity-toolbar-actions{width:100%}
 .historytools>* ,.calendar-toolbar-tools>* ,.planner-toolbar-actions>* ,.activity-toolbar-actions>*{flex:1 1 auto}
}
@media(max-width:420px){
 .analytics-comparison-grid{grid-template-columns:minmax(0,1fr)}
 .analytics-grid{gap:7px}
 .media-grid{gap:7px;padding:8px}
 .brand-actions>* ,.planner-editor-actions>*{flex:1 1 100%}
}

/* Instagram Grid — action rail stays outside the media surface */
.instagram-grid-card{
  display:flex;
  flex-direction:column;
  min-width:0;
  overflow:hidden;
}
.instagram-grid-card>.instagram-grid-tile{
  position:relative;
  flex:0 0 auto;
  width:100%;
  min-width:0;
}
.instagram-grid-card .instagram-grid-actions{
  position:relative;
  inset:auto;
  top:auto;
  right:auto;
  bottom:auto;
  left:auto;
  z-index:4;
  display:flex;
  align-items:center;
  justify-content:flex-end;
  gap:8px;
  width:100%;
  min-height:44px;
  margin:0;
  padding:7px 10px;
  border:0;
  border-top:1px solid var(--ui-line);
  border-radius:0;
  background:var(--ui-surface);
  box-shadow:none;
  opacity:1;
  transform:none;
  backdrop-filter:none;
  -webkit-backdrop-filter:none;
}
.instagram-grid-card:hover .instagram-grid-actions,
.instagram-grid-card:focus-within .instagram-grid-actions{
  opacity:1;
  transform:none;
}
.instagram-grid-card .instagram-grid-action{
  display:inline-flex;
  align-items:center;
  justify-content:center;
  gap:7px;
  width:auto;
  min-width:38px;
  height:34px;
  min-height:34px;
  padding:0 11px;
  border:1px solid var(--ui-line-strong);
  border-radius:10px;
  background:var(--ui-surface-soft);
  color:var(--ui-ink);
  font-size:10px;
  font-weight:750;
  line-height:1;
  white-space:nowrap;
  box-shadow:none;
  backdrop-filter:none;
  -webkit-backdrop-filter:none;
}
.instagram-grid-card .instagram-grid-action::before{
  flex:0 0 auto;
  font-size:16px;
  line-height:1;
}
.instagram-grid-card .instagram-grid-delete{
  border-color:#f1d5de;
  background:#fff5f7;
  color:#a9325e;
}
.instagram-grid-card .instagram-grid-unlink{
  width:auto;
  min-width:0;
  padding:0 12px;
  border-color:var(--ui-line-strong);
  background:var(--ui-surface-soft);
  color:var(--ui-muted);
  font-size:10px;
}
.instagram-grid-card .instagram-grid-unlink::before{content:none}
html[data-theme="dark"] .instagram-grid-card .instagram-grid-actions{
  border-top-color:var(--ui-line);
  background:var(--ui-surface);
}
html[data-theme="dark"] .instagram-grid-card .instagram-grid-delete{
  border-color:#654052;
  background:#422733;
  color:#ffd3df;
}
html[data-theme="dark"] .instagram-grid-card .instagram-grid-unlink{
  border-color:var(--ui-line-strong);
  background:var(--ui-surface-soft);
  color:var(--ui-muted);
}
@media(max-width:760px){
  .instagram-grid-card .instagram-grid-actions{
    position:relative;
    inset:auto;
    justify-content:flex-end;
    min-height:40px;
    padding:5px 7px;
    gap:6px;
    opacity:1;
    transform:none;
  }
  .instagram-grid-card .instagram-grid-action{
    min-height:32px;
    height:32px;
    padding:0 9px;
    font-size:10px;
  }
}
@media(max-width:420px){
  .instagram-grid-card .instagram-grid-actions{
    min-height:38px;
    padding:4px 6px;
    gap:5px;
  }
  .instagram-grid-card .instagram-grid-action{
    min-height:30px;
    height:30px;
    padding:0 8px;
    border-radius:9px;
    font-size:9px;
  }
}



/* GlowRush Social — immersive vertical Reel viewer */
.instagram-grid-dialog{
  width:min(1100px,calc(100vw - 32px));
  height:min(860px,calc(100dvh - 32px));
  max-width:1100px;
  max-height:calc(100dvh - 32px);
}
.instagram-grid-dialog-body{
  grid-template-columns:minmax(0,1fr) minmax(340px,390px);
  height:calc(100% - 58px);
  max-height:none;
  min-height:0;
  overflow:hidden;
}
.instagram-grid-dialog-media{
  position:relative;
  isolation:isolate;
  min-height:0;
  max-height:none;
  height:100%;
  background:#09070b;
}
.instagram-grid-media-content{
  position:absolute;
  inset:0;
  z-index:1;
  display:grid;
  place-items:center;
  overflow:hidden;
  background:#09070b;
}
.instagram-grid-media-content video,
.instagram-grid-media-content img{
  display:block;
  width:100%;
  height:100%;
  max-width:100%;
  max-height:100%;
  object-fit:contain;
  background:#09070b;
}
.instagram-grid-dialog-media>.instagram-grid-engagement{
  position:absolute;
  z-index:12;
  right:clamp(12px,2vw,22px);
  bottom:clamp(82px,11vh,112px);
  display:flex;
  flex-direction:column;
  align-items:center;
  gap:12px;
  width:62px;
  max-width:62px;
  transform:none;
}
.instagram-grid-dialog-media>.instagram-grid-engagement button{
  display:flex;
  flex-direction:column;
  align-items:center;
  justify-content:center;
  gap:4px;
  width:58px;
  min-width:58px;
  min-height:64px;
  height:auto;
  padding:8px 4px;
  border:1px solid rgba(255,255,255,.22);
  border-radius:17px;
  background:rgba(22,16,25,.62);
  color:#fff;
  box-shadow:0 8px 24px rgba(0,0,0,.22);
  backdrop-filter:blur(14px);
  -webkit-backdrop-filter:blur(14px);
}
.instagram-grid-dialog-media>.instagram-grid-engagement button:hover{
  border-color:rgba(255,255,255,.58);
  background:rgba(22,16,25,.82);
  transform:translateY(-2px);
}
.instagram-grid-dialog-media>.instagram-grid-engagement b{
  font-size:23px;
  color:#fff;
}
.instagram-grid-dialog-media>.instagram-grid-engagement span{
  font-size:10px;
  line-height:1.1;
  text-align:center;
  color:#fff;
}
.instagram-grid-dialog-info{
  min-height:0;
  overflow:auto;
  overscroll-behavior:contain;
}
.instagram-grid-detail-stats strong{font-variant-numeric:tabular-nums}
.instagram-grid-audio-toggle{z-index:13;bottom:14px;right:14px}
.instagram-grid-viewer-nav{z-index:11}
@media(max-width:760px){
  .instagram-grid-dialog{
    width:calc(100vw - 8px);
    height:calc(100dvh - 8px);
    max-height:calc(100dvh - 8px);
    border-radius:18px;
  }
  .instagram-grid-dialog-body{
    grid-template-columns:minmax(0,1fr);
    grid-template-rows:minmax(280px,60dvh) minmax(0,1fr);
    height:calc(100% - 52px);
    overflow:hidden;
  }
  .instagram-grid-dialog-media{
    height:100%;
    min-height:0;
    max-height:none;
    aspect-ratio:auto;
  }
  .instagram-grid-media-content video,
  .instagram-grid-media-content img{max-height:60dvh}
  .instagram-grid-dialog-info{
    min-height:0;
    overflow:auto;
    padding-bottom:18px;
  }
  .instagram-grid-dialog-media>.instagram-grid-engagement{
    right:10px;
    bottom:72px;
    gap:8px;
    width:52px;
    max-width:52px;
  }
  .instagram-grid-dialog-media>.instagram-grid-engagement button{
    width:48px;
    min-width:48px;
    min-height:56px;
    padding:7px 3px;
    border-radius:15px;
  }
  .instagram-grid-dialog-media>.instagram-grid-engagement b{font-size:21px}
  .instagram-grid-dialog-media>.instagram-grid-engagement span{font-size:9px}
  .instagram-grid-audio-toggle{right:10px;bottom:10px;min-height:36px}
  .instagram-grid-dialog-media .instagram-grid-audio-toggle[style*="left"]{left:10px!important}
}
@media(max-width:420px){
  .instagram-grid-dialog{
    width:100vw;
    height:100dvh;
    max-height:100dvh;
    border-radius:0;
  }
  .instagram-grid-dialog-body{
    grid-template-rows:minmax(240px,56dvh) minmax(0,1fr);
  }
  .instagram-grid-media-content video,
  .instagram-grid-media-content img{max-height:56dvh}
  .instagram-grid-dialog-media>.instagram-grid-engagement{
    right:8px;
    bottom:66px;
    gap:7px;
  }
  .instagram-grid-dialog-media>.instagram-grid-engagement button{
    width:44px;
    min-width:44px;
    min-height:52px;
    border-radius:13px;
  }
  .instagram-grid-dialog-media>.instagram-grid-engagement b{font-size:19px}
  .instagram-grid-dialog-media>.instagram-grid-engagement span{font-size:8px}
}


/* Cinema View + Social Workspace */
.instagram-grid-dialog{width:min(1480px,calc(100vw - 24px));height:min(900px,calc(100dvh - 24px));max-width:1480px;max-height:calc(100dvh - 24px)}
.instagram-grid-dialog-head{height:58px;padding:0 19px}
.instagram-grid-dialog-body{display:grid;grid-template-columns:minmax(190px,212px) minmax(0,1fr) minmax(330px,365px);grid-template-rows:minmax(0,1fr);gap:0;padding:0;height:calc(100% - 58px);min-height:0;overflow:hidden}
.instagram-grid-reel-rail{display:flex;flex-direction:column;min-width:0;min-height:0;overflow:hidden;border-right:1px solid var(--ui-line);background:var(--ui-surface-soft)}
.instagram-grid-reel-rail-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:16px 13px 11px;border-bottom:1px solid var(--ui-line)}
.instagram-grid-reel-rail-head strong{font-size:12px;font-weight:850;color:var(--ui-ink)}.instagram-grid-reel-rail-head span{font-size:9px;color:var(--ui-muted);white-space:nowrap}
.instagram-grid-reel-rail-controls{display:grid;gap:7px;padding:11px 10px;border-bottom:1px solid var(--ui-line)}
.instagram-grid-reel-search,.instagram-grid-reel-filter{width:100%;min-width:0;height:36px;padding:0 10px;border:1px solid var(--ui-line);border-radius:10px;background:var(--ui-surface);color:var(--ui-ink);font:600 10px/1.2 inherit;outline:none}
.instagram-grid-reel-search:focus,.instagram-grid-reel-filter:focus{border-color:var(--ui-accent);box-shadow:0 0 0 3px rgba(217,67,135,.11)}
.instagram-grid-reel-list{display:grid;align-content:start;gap:5px;min-height:0;overflow:auto;padding:8px;overscroll-behavior:contain;scrollbar-width:thin}
.instagram-grid-reel-item{display:grid;grid-template-columns:43px minmax(0,1fr);align-items:center;gap:9px;width:100%;min-width:0;padding:7px;border:1px solid transparent;border-radius:11px;background:transparent;color:var(--ui-ink);text-align:left;cursor:pointer;transition:background .16s,border-color .16s,transform .16s}
.instagram-grid-reel-item:hover{background:var(--ui-surface);border-color:var(--ui-line);transform:translateX(1px)}
.instagram-grid-reel-item.active{background:var(--ui-accent-soft);border-color:rgba(217,67,135,.3);box-shadow:inset 3px 0 0 var(--ui-accent)}.instagram-grid-reel-item[hidden]{display:none}
.instagram-grid-reel-thumb{display:grid;place-items:center;width:43px;height:54px;overflow:hidden;border-radius:8px;background:linear-gradient(145deg,#f3dce9,#e6d9ed);color:#a72f69;font-size:15px;font-weight:900}
.instagram-grid-reel-thumb img{display:block;width:100%;height:100%;object-fit:cover}
.instagram-grid-reel-copy{display:grid;gap:5px;min-width:0}
.instagram-grid-reel-copy strong{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;color:var(--ui-ink);font-size:10px;font-weight:780;line-height:1.4;overflow-wrap:anywhere}
.instagram-grid-reel-copy small{color:var(--ui-muted);font-size:8px;line-height:1.3}
.instagram-grid-video-workspace{display:flex;flex-direction:column;min-width:0;min-height:0;overflow:hidden;background:#09070b}
.instagram-grid-dialog-media{position:relative;display:grid;place-items:center;flex:1 1 auto;width:100%;min-width:0;min-height:0;height:auto;max-height:none;overflow:hidden;border:0;border-radius:0;background:#09070b}
.instagram-grid-media-toolbar{flex:0 0 auto;display:flex;align-items:center;justify-content:center;min-height:68px;padding:9px 13px;border-top:1px solid rgba(255,255,255,.1);background:linear-gradient(180deg,#17121a,#100c13)}
.instagram-grid-media-toolbar .instagram-grid-engagement{position:static;display:flex;flex-direction:row;align-items:center;justify-content:space-between;gap:8px;width:100%;max-width:570px;margin:0;padding:0;transform:none}
.instagram-grid-media-toolbar .instagram-grid-engagement button{display:flex;flex:1 1 0;flex-direction:row;align-items:center;justify-content:center;gap:8px;min-width:0;min-height:43px;padding:8px 10px;border:1px solid rgba(255,255,255,.14);border-radius:12px;background:rgba(255,255,255,.06);color:#fff;box-shadow:none;backdrop-filter:blur(10px)}
.instagram-grid-media-toolbar .instagram-grid-engagement button:hover{border-color:rgba(255,255,255,.34);background:rgba(255,255,255,.12);transform:translateY(-1px)}
.instagram-grid-media-toolbar .instagram-grid-engagement b{font-size:19px;color:#fff}.instagram-grid-media-toolbar .instagram-grid-engagement span{font-size:9px;line-height:1.2;color:#f5edf5;text-align:left}
.instagram-grid-dialog-info{display:flex;flex-direction:column;gap:0;min-width:0;min-height:0;overflow:auto;overscroll-behavior:contain;border-left:1px solid var(--ui-line);background:var(--ui-surface)}
.instagram-grid-profile{padding:15px 16px}.instagram-grid-detail-caption{padding:13px 16px 8px;font-size:12px;line-height:1.65}
.instagram-grid-detail-hashtags{padding:0 16px 9px}.instagram-grid-detail-date{padding:0 16px 12px}
.instagram-grid-detail-section{padding:13px 16px}.instagram-grid-detail-section h3{margin-bottom:10px;font-size:11px}
.instagram-grid-detail-stats{gap:7px}.instagram-grid-stat{padding:9px 10px;border-radius:11px}.instagram-grid-stat strong{font-size:17px}.instagram-grid-comment-list{gap:10px}
.instagram-grid-dialog-actions{position:sticky;bottom:0;z-index:5;display:flex;flex-wrap:wrap;gap:7px;margin-top:auto;padding:12px 14px;background:var(--ui-surface);border-top:1px solid var(--ui-line)}
.instagram-grid-dialog-actions button,.instagram-grid-dialog-actions a{flex:1 1 auto;min-height:37px;padding:0 10px;font-size:10px}
.instagram-grid-dialog-media .instagram-grid-audio-toggle{right:14px;bottom:14px;z-index:13;min-height:37px;padding:0 12px;border-radius:999px;font-size:10px}
.instagram-grid-dialog-media .instagram-grid-audio-toggle[style*="left"]{left:14px!important;right:auto}.instagram-grid-viewer-nav{z-index:11}
html[data-theme="dark"] .instagram-grid-reel-rail{background:#1d1722;border-color:#3d3043}html[data-theme="dark"] .instagram-grid-reel-rail-head{border-color:#3d3043}
html[data-theme="dark"] .instagram-grid-reel-rail-head strong,html[data-theme="dark"] .instagram-grid-reel-copy strong{color:#f3e7f2}
html[data-theme="dark"] .instagram-grid-reel-search,html[data-theme="dark"] .instagram-grid-reel-filter{background:#231d28;border-color:#49384d;color:#f5eaf4}
html[data-theme="dark"] .instagram-grid-reel-item.active{background:#4b2b43;border-color:#80516d}
@media(max-width:1050px) and (min-width:761px){
 .instagram-grid-dialog-body{grid-template-columns:minmax(166px,185px) minmax(0,1fr) minmax(295px,325px)}
 .instagram-grid-reel-rail-head{padding:13px 10px 9px}.instagram-grid-reel-rail-controls{padding:9px 8px}.instagram-grid-reel-list{padding:6px}
 .instagram-grid-reel-item{grid-template-columns:37px minmax(0,1fr);gap:7px;padding:6px}.instagram-grid-reel-thumb{width:37px;height:49px}.instagram-grid-reel-copy strong{font-size:9px}
 .instagram-grid-media-toolbar{min-height:62px;padding:8px}.instagram-grid-media-toolbar .instagram-grid-engagement button{min-height:40px;padding:7px}
 .instagram-grid-dialog-info .instagram-grid-profile{padding:12px}.instagram-grid-detail-section{padding:11px 12px}.instagram-grid-detail-caption{padding:11px 12px 7px}.instagram-grid-detail-hashtags{padding:0 12px 8px}.instagram-grid-detail-date{padding:0 12px 10px}
}
@media(max-width:760px){
 .instagram-grid-dialog{width:calc(100vw - 8px);height:calc(100dvh - 8px);max-height:calc(100dvh - 8px);border-radius:17px}.instagram-grid-dialog-head{height:52px;padding:0 13px}
 .instagram-grid-dialog-body{grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(250px,54dvh) minmax(0,1fr);height:calc(100% - 52px);overflow:hidden}
 .instagram-grid-reel-rail{grid-row:1;max-height:145px;min-height:0;border-right:0;border-bottom:1px solid var(--ui-line)}.instagram-grid-reel-rail-head{padding:8px 11px 5px}
 .instagram-grid-reel-rail-controls{grid-template-columns:minmax(0,1fr) minmax(105px,.55fr);gap:6px;padding:6px 9px}.instagram-grid-reel-search,.instagram-grid-reel-filter{height:31px}
 .instagram-grid-reel-list{display:flex;flex-direction:row;align-items:stretch;gap:6px;overflow-x:auto;overflow-y:hidden;padding:6px 9px;scroll-snap-type:x proximity}
 .instagram-grid-reel-item{flex:0 0 168px;grid-template-columns:34px minmax(0,1fr);gap:7px;padding:5px;border:1px solid var(--ui-line);background:var(--ui-surface);scroll-snap-align:start}.instagram-grid-reel-item.active{background:var(--ui-accent-soft)}
 .instagram-grid-reel-thumb{width:34px;height:45px}.instagram-grid-reel-copy strong{font-size:9px}.instagram-grid-reel-copy small{font-size:7px}
 .instagram-grid-video-workspace{grid-row:2;min-height:0}.instagram-grid-dialog-media{min-height:0;max-height:none;height:100%}
 .instagram-grid-media-toolbar{min-height:57px;padding:7px}.instagram-grid-media-toolbar .instagram-grid-engagement{gap:5px}
 .instagram-grid-media-toolbar .instagram-grid-engagement button{min-height:39px;padding:6px 5px;gap:5px}.instagram-grid-media-toolbar .instagram-grid-engagement b{font-size:17px}.instagram-grid-media-toolbar .instagram-grid-engagement span{font-size:8px}
 .instagram-grid-dialog-info{grid-row:3;min-height:0;overflow:auto;border-left:0;border-top:1px solid var(--ui-line)}
 .instagram-grid-profile{padding:11px 13px}.instagram-grid-detail-caption{padding:10px 13px 6px}.instagram-grid-detail-hashtags{padding:0 13px 7px}.instagram-grid-detail-date{padding:0 13px 9px}
 .instagram-grid-detail-section{padding:10px 13px}.instagram-grid-dialog-actions{padding:9px 11px}
}
@media(max-width:420px){
 .instagram-grid-dialog-body{grid-template-rows:auto minmax(230px,51dvh) minmax(0,1fr)}.instagram-grid-reel-rail{max-height:137px}.instagram-grid-reel-item{flex-basis:154px}
 .instagram-grid-detail-stats{grid-template-columns:repeat(2,minmax(0,1fr))}.instagram-grid-media-toolbar .instagram-grid-engagement button{border-radius:10px}
}


/* Full-viewport geometry and fluid breakpoints */
.instagram-grid-dialog{
  position:fixed!important;inset:0!important;
  width:100vw!important;height:100vh!important;height:100dvh!important;
  max-width:none!important;max-height:none!important;
  margin:0!important;padding:0!important;border:0!important;border-radius:0!important;
  overflow:hidden!important;box-sizing:border-box;
}
.instagram-grid-dialog::backdrop{background:rgba(16,10,18,.78);backdrop-filter:blur(5px)}
.instagram-grid-dialog-head{
  display:flex;flex:0 0 54px;align-items:center;
  width:100%;height:54px;min-height:54px;margin:0;padding:0 18px;
  box-sizing:border-box;border:0;border-bottom:1px solid var(--ui-line);border-radius:0;
}
.instagram-grid-dialog-body{
  display:grid;
  grid-template-columns:clamp(168px,18vw,240px) minmax(0,1fr) clamp(280px,29vw,380px);
  grid-template-rows:minmax(0,1fr);
  width:100%;height:calc(100vh - 54px);height:calc(100dvh - 54px);
  max-height:calc(100vh - 54px);max-height:calc(100dvh - 54px);
  min-width:0;min-height:0;margin:0;padding:0!important;gap:0;overflow:hidden;box-sizing:border-box;
}
.instagram-grid-reel-rail,.instagram-grid-video-workspace,.instagram-grid-dialog-info{
  min-width:0;min-height:0;height:100%;max-height:100%;box-sizing:border-box;
}
.instagram-grid-reel-rail{padding:0!important;border-radius:0}
.instagram-grid-reel-rail-head{padding:14px 12px 10px}
.instagram-grid-reel-rail-controls{padding:10px 10px}
.instagram-grid-reel-list{padding:8px}
.instagram-grid-video-workspace{padding:0!important;margin:0!important;border-radius:0}
.instagram-grid-dialog-media{min-width:0;min-height:0;margin:0!important;padding:0!important;border-radius:0}
.instagram-grid-media-toolbar{width:100%;min-width:0;margin:0;padding:9px 12px;box-sizing:border-box}
.instagram-grid-dialog-info{margin:0!important;padding:0!important;border-radius:0;overflow-x:hidden}
.instagram-grid-dialog-actions{margin-top:0}
.instagram-grid-dialog-info>*{min-width:0;max-width:100%;box-sizing:border-box}
@media(max-width:860px){
  .instagram-grid-dialog-head{height:50px;min-height:50px;flex-basis:50px;padding:0 13px}
  .instagram-grid-dialog-body{
    grid-template-columns:minmax(0,1fr);
    grid-template-rows:auto minmax(230px,min(54dvh,520px)) minmax(0,1fr);
    height:calc(100vh - 50px);height:calc(100dvh - 50px);
    max-height:calc(100vh - 50px);max-height:calc(100dvh - 50px);
  }
  .instagram-grid-reel-rail{
    grid-row:1;width:100%;height:auto;max-height:138px;min-height:0;
    border-right:0;border-bottom:1px solid var(--ui-line);overflow:hidden;
  }
  .instagram-grid-reel-rail-head{padding:7px 11px 5px}
  .instagram-grid-reel-rail-controls{
    grid-template-columns:minmax(0,1fr) minmax(104px,.55fr);
    gap:7px;padding:6px 9px;
  }
  .instagram-grid-reel-search,.instagram-grid-reel-filter{height:32px}
  .instagram-grid-reel-list{
    display:flex;flex-direction:row;align-items:stretch;gap:6px;
    width:100%;min-height:0;height:auto;overflow-x:auto;overflow-y:hidden;
    padding:5px 9px 7px;scroll-snap-type:x proximity;
  }
  .instagram-grid-reel-item{
    flex:0 0 164px;width:164px;grid-template-columns:34px minmax(0,1fr);
    gap:7px;padding:5px;border:1px solid var(--ui-line);
    background:var(--ui-surface);scroll-snap-align:start;
  }
  .instagram-grid-reel-thumb{width:34px;height:44px}
  .instagram-grid-video-workspace{grid-row:2;width:100%;height:100%;min-height:0}
  .instagram-grid-dialog-media{width:100%;height:100%;min-height:0;max-height:none}
  .instagram-grid-media-toolbar{min-height:54px;padding:6px 8px}
  .instagram-grid-media-toolbar .instagram-grid-engagement{gap:5px}
  .instagram-grid-media-toolbar .instagram-grid-engagement button{min-height:39px;padding:5px 7px;gap:5px}
  .instagram-grid-dialog-info{
    grid-row:3;width:100%;height:100%;min-height:0;max-height:100%;
    border-left:0;border-top:1px solid var(--ui-line);overflow:auto;
  }
}
@media(max-width:520px){
  .instagram-grid-dialog-head{padding:0 11px}
  .instagram-grid-dialog-body{grid-template-rows:auto minmax(210px,48dvh) minmax(0,1fr)}
  .instagram-grid-reel-rail{max-height:130px}
  .instagram-grid-reel-rail-head{padding:6px 9px 4px}
  .instagram-grid-reel-rail-controls{grid-template-columns:minmax(0,1fr) 112px;gap:5px;padding:5px 7px}
  .instagram-grid-reel-search,.instagram-grid-reel-filter{height:30px;padding:0 8px;font-size:9px}
  .instagram-grid-reel-list{gap:5px;padding:4px 7px 6px}
  .instagram-grid-reel-item{flex-basis:148px;width:148px;grid-template-columns:31px minmax(0,1fr);gap:6px}
  .instagram-grid-reel-thumb{width:31px;height:41px}
  .instagram-grid-media-toolbar{min-height:50px;padding:5px}
  .instagram-grid-media-toolbar .instagram-grid-engagement{gap:4px}
  .instagram-grid-media-toolbar .instagram-grid-engagement button{min-height:37px;padding:4px 3px;border-radius:9px}
  .instagram-grid-media-toolbar .instagram-grid-engagement b{font-size:16px}
  .instagram-grid-media-toolbar .instagram-grid-engagement span{font-size:7px}
  .instagram-grid-dialog-info .instagram-grid-profile{padding:10px 12px}
  .instagram-grid-detail-caption{padding:9px 12px 6px}
  .instagram-grid-detail-hashtags{padding:0 12px 7px}
  .instagram-grid-detail-date{padding:0 12px 8px}
  .instagram-grid-detail-section{padding:10px 12px}
  .instagram-grid-dialog-actions{padding:8px 9px}
}
@media(max-width:360px){
  .instagram-grid-dialog-body{grid-template-rows:auto minmax(190px,44dvh) minmax(0,1fr)}
  .instagram-grid-media-toolbar .instagram-grid-engagement .instagram-grid-engagement-name{display:none}
  .instagram-grid-media-toolbar .instagram-grid-engagement button{justify-content:center}
}


/* Keep the document behind a fullscreen Reel dialog from adding a second page scrollbar. */
html.instagram-grid-viewer-open,
body.instagram-grid-viewer-open{overflow:hidden!important;overscroll-behavior:none!important}


/* Sticky post context + independent comments/insights scroll */
.instagram-grid-dialog-info{display:flex;flex-direction:column;gap:0;min-width:0;min-height:0;height:100%;max-height:100%;overflow:hidden;padding:0!important}
.instagram-grid-post-summary{flex:0 0 auto;min-width:0;max-height:min(42%,280px);overflow:auto;overscroll-behavior:contain;border-bottom:1px solid var(--ui-line);background:var(--ui-surface);scrollbar-width:thin}
.instagram-grid-post-summary .instagram-grid-profile{padding:12px 15px}
.instagram-grid-post-summary .instagram-grid-detail-caption{display:block;margin:0;padding:11px 15px 6px;font-size:12px;line-height:1.55;white-space:pre-wrap;overflow-wrap:anywhere}
.instagram-grid-post-summary .instagram-grid-detail-caption.is-collapsible:not(.expanded){display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:4;max-height:7.2em;overflow:hidden}
.instagram-grid-post-summary .instagram-grid-detail-caption.expanded{display:block;-webkit-line-clamp:unset;max-height:none;overflow:visible}
.instagram-grid-caption-toggle{display:inline-flex;align-items:center;justify-content:center;min-height:27px;margin:2px 15px 7px;padding:0;border:0;background:transparent;color:var(--ui-accent);font-family:inherit;font-size:10px;font-weight:700;line-height:1.3;cursor:pointer}
.instagram-grid-caption-toggle[hidden]{display:none}
.instagram-grid-post-summary .instagram-grid-detail-hashtags{padding:0 15px 7px;font-size:10px;line-height:1.5}
.instagram-grid-post-summary .instagram-grid-detail-date{padding:0 15px 10px;font-size:9px}
.instagram-grid-dialog-info-scroll{flex:1 1 auto;min-width:0;min-height:0;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin}
.instagram-grid-dialog-info-scroll>.instagram-grid-detail-section:first-child{border-top:0}
.instagram-grid-dialog-info-scroll .instagram-grid-detail-section{padding:13px 15px}
.instagram-grid-dialog-info-scroll .instagram-grid-detail-section h3{margin-bottom:9px}
.instagram-grid-dialog-info-scroll .instagram-grid-detail-stats{gap:7px}
.instagram-grid-dialog-info-scroll .instagram-grid-stat{padding:9px 10px}
.instagram-grid-dialog-info-scroll .instagram-grid-stat strong{font-size:17px}
.instagram-grid-dialog-info>.instagram-grid-dialog-actions{flex:0 0 auto;position:relative;bottom:auto;z-index:4;margin:0;padding:10px 12px;background:var(--ui-surface);border-top:1px solid var(--ui-line);box-shadow:0 -8px 18px rgba(25,15,24,.04)}
@media(max-width:860px){
 .instagram-grid-dialog-info{height:100%;max-height:100%;overflow:hidden}
 .instagram-grid-post-summary{max-height:38%}
 .instagram-grid-post-summary .instagram-grid-profile{padding:9px 12px}
 .instagram-grid-post-summary .instagram-grid-detail-caption{padding:8px 12px 5px;font-size:11px}
 .instagram-grid-caption-toggle{margin:1px 12px 5px}
 .instagram-grid-post-summary .instagram-grid-detail-hashtags{padding:0 12px 5px}
 .instagram-grid-post-summary .instagram-grid-detail-date{padding:0 12px 8px}
 .instagram-grid-dialog-info-scroll .instagram-grid-detail-section{padding:10px 12px}
 .instagram-grid-dialog-info>.instagram-grid-dialog-actions{padding:8px 9px}
}
@media(max-width:520px){
 .instagram-grid-post-summary{max-height:34%}
 .instagram-grid-post-summary .instagram-grid-profile{padding:7px 10px}
 .instagram-grid-post-summary .instagram-grid-profile .avatar{width:34px!important;height:34px!important;min-width:34px!important}
 .instagram-grid-post-summary .instagram-grid-detail-caption.is-collapsible:not(.expanded){-webkit-line-clamp:3;max-height:5.1em}
 .instagram-grid-dialog-info-scroll .instagram-grid-detail-stats{grid-template-columns:repeat(2,minmax(0,1fr))}
}


.instagram-grid-dialog-info-scroll .instagram-grid-dialog-status{
  margin:8px 0 0;padding:9px 10px;border:1px solid var(--ui-line);
  border-radius:10px;background:var(--ui-surface-soft);
  color:var(--ui-muted);font-size:10px;line-height:1.5;overflow-wrap:anywhere;
}
.instagram-grid-dialog-info-scroll .instagram-grid-comment-list:empty+.instagram-grid-dialog-status{
  margin-top:0;
}
.instagram-grid-dialog-info-scroll .instagram-grid-comment-list button{
  min-height:34px;border-radius:10px;
}
@media(max-width:520px){
  .instagram-grid-dialog-info-scroll .instagram-grid-dialog-status{padding:8px 9px;font-size:9px}
}


/* Instagram-style paused Reel: native aspect ratio + centered play affordance. */
.instagram-grid-media-content{
  display:flex!important;align-items:center!important;justify-content:center!important;
}
.instagram-grid-media-content video{
  display:block!important;width:auto!important;height:100%!important;
  max-width:100%!important;max-height:100%!important;
  aspect-ratio:auto!important;object-fit:contain!important;
  flex:0 1 auto;background:#09070b;
}
.instagram-grid-play-overlay{
  position:absolute!important;left:50%!important;top:50%!important;
  z-index:14!important;display:grid!important;place-items:center!important;
  width:clamp(72px,8vw,94px)!important;height:clamp(72px,8vw,94px)!important;
  min-width:0!important;min-height:0!important;padding:0 0 0 5px!important;
  border:1px solid rgba(255,255,255,.72)!important;border-radius:50%!important;
  background:rgba(255,255,255,.88)!important;color:#332a34!important;
  font-family:Arial,sans-serif!important;font-size:clamp(27px,3vw,36px)!important;
  line-height:1!important;box-shadow:0 10px 36px rgba(0,0,0,.28)!important;
  backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);
  transform:translate(-50%,-50%)!important;cursor:pointer;
  transition:opacity .18s ease,transform .18s ease,background .18s ease;
}
.instagram-grid-play-overlay[hidden]{display:none!important}
.instagram-grid-play-overlay:hover{
  background:#fff!important;transform:translate(-50%,-50%) scale(1.06)!important;
}
.instagram-grid-play-overlay:focus-visible{
  outline:3px solid rgba(255,255,255,.85);outline-offset:5px;
}
.instagram-grid-media-content video{cursor:pointer}
@media(max-width:520px){
 .instagram-grid-play-overlay{width:68px!important;height:68px!important;font-size:26px!important}
}
@media(prefers-reduced-motion:reduce){
 .instagram-grid-play-overlay{transition:none}
}


/* Light canvas around portrait Reels — match Instagram's clean viewer surface. */
.instagram-grid-video-workspace,
.instagram-grid-dialog-media,
.instagram-grid-media-content{
  background:#fff!important;
}
.instagram-grid-media-content video{
  background:transparent!important;
}
/* Keep the cinema canvas deep only when the dashboard itself is in dark mode. */
html[data-theme="dark"] .instagram-grid-video-workspace,
html[data-theme="dark"] .instagram-grid-dialog-media,
html[data-theme="dark"] .instagram-grid-media-content{
  background:#17121b!important;
}
html[data-theme="dark"] .instagram-grid-media-content video{
  background:transparent!important;
}


/* Reels comments: clear header, refresh, timestamps and safe pagination states. */
.instagram-grid-comments-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:10px}
.instagram-grid-comments-head h3{margin:0!important}
.instagram-grid-comments-refresh{display:inline-grid;place-items:center;width:30px;height:30px;min-width:30px;border:1px solid var(--ui-line);border-radius:9px;background:var(--ui-surface-soft);color:var(--ui-muted);font:700 17px/1 inherit;cursor:pointer;transition:transform .18s,border-color .18s,color .18s}
.instagram-grid-comments-refresh:hover{border-color:var(--ui-accent);color:var(--ui-accent);transform:rotate(35deg)}
.instagram-grid-comments-refresh:disabled{opacity:.5;cursor:wait;transform:none}
.instagram-grid-dialog-info-scroll .instagram-grid-comment-list{display:grid;gap:11px}
.instagram-grid-dialog-info-scroll .instagram-grid-comment{display:grid;grid-template-columns:30px minmax(0,1fr);align-items:start;gap:9px;padding:9px 0;border-bottom:1px solid var(--ui-line)}
.instagram-grid-comment-body{display:grid;gap:4px;min-width:0}
.instagram-grid-comment-body>strong{font-size:10px;font-weight:850;color:var(--ui-ink)}
.instagram-grid-comment-body>span{font-size:11px;line-height:1.5;color:var(--ui-ink);white-space:pre-wrap;overflow-wrap:anywhere}
.instagram-grid-comment-time,.instagram-grid-comment-likes{font-size:8px;line-height:1.35;color:var(--ui-muted)}
.instagram-grid-comment-likes{color:var(--ui-accent)}
.instagram-grid-comments-more{width:100%;min-height:34px;margin:9px 0 2px;padding:7px 10px;border:1px solid var(--ui-line);border-radius:9px;background:var(--ui-surface-soft);color:var(--ui-muted);font:750 9px/1.3 inherit;cursor:pointer}
.instagram-grid-comments-more:hover{border-color:var(--ui-accent);color:var(--ui-accent);background:var(--ui-accent-soft)}
.instagram-grid-comments-more:disabled{opacity:.6;cursor:wait}
.instagram-grid-comments-more[hidden]{display:none}
html[data-theme="dark"] .instagram-grid-comments-refresh,html[data-theme="dark"] .instagram-grid-comments-more{background:#302537;border-color:#514054;color:#e0d2e1}
html[data-theme="dark"] .instagram-grid-comment{border-color:#463849}
@media(max-width:520px){
 .instagram-grid-comments-head{margin-bottom:7px}.instagram-grid-comments-refresh{width:28px;height:28px;min-width:28px}
 .instagram-grid-dialog-info-scroll .instagram-grid-comment{padding:7px 0}.instagram-grid-comment-body>span{font-size:10px}
}


/* Comment moderation and public reply composer. */
.instagram-grid-comment.is-hidden{opacity:.78}
.instagram-grid-comment-hidden{display:inline-flex;align-items:center;width:max-content;padding:3px 6px;border:1px solid #efcfde;border-radius:999px;background:#fff4f8;color:#a52d68;font-size:7px;font-weight:800}
.instagram-grid-comment-author{display:flex;align-items:center;flex-wrap:wrap;gap:7px}
.instagram-grid-comment-tools{display:flex;align-items:center;flex-wrap:wrap;gap:6px;margin-top:5px}
.instagram-grid-comment-action{display:inline-flex;align-items:center;justify-content:center;min-height:26px;padding:4px 8px;border:1px solid var(--ui-line);border-radius:8px;background:var(--ui-surface-soft);color:var(--ui-muted);font:750 8px/1.25 inherit;cursor:pointer}
.instagram-grid-comment-action:hover{border-color:var(--ui-accent);background:var(--ui-accent-soft);color:var(--ui-accent)}
.instagram-grid-comment-action:disabled,.instagram-grid-comment-send:disabled{opacity:.55;cursor:wait}
.instagram-grid-comment-reply-form{display:grid;gap:7px;margin-top:9px;padding:9px;border:1px solid var(--ui-line);border-radius:10px;background:var(--ui-surface-soft)}
.instagram-grid-comment-reply-form[hidden]{display:none}
.instagram-grid-comment-reply-form textarea{width:100%;min-height:54px;resize:vertical;padding:8px 9px;border:1px solid var(--ui-line);border-radius:8px;background:var(--ui-surface);color:var(--ui-ink);font:inherit;font-size:10px;line-height:1.45;outline:none}
.instagram-grid-comment-reply-form textarea:focus{border-color:var(--ui-accent);box-shadow:0 0 0 3px rgba(217,67,135,.1)}
.instagram-grid-comment-reply-footer{display:flex;align-items:center;gap:6px}
.instagram-grid-comment-reply-footer small{margin-right:auto;color:var(--ui-muted);font-size:8px}
.instagram-grid-comment-send{min-height:28px;padding:5px 10px;border:1px solid transparent;border-radius:8px;background:var(--ui-accent);color:#fff;font:800 8px/1.2 inherit;cursor:pointer}
.instagram-grid-comment-action-status,.instagram-grid-comment-replies-status{color:var(--ui-muted);font-size:8px;line-height:1.4}
.instagram-grid-comment-replies{display:grid;gap:7px;margin-top:9px;padding:9px;border-left:2px solid var(--ui-accent);border-radius:0 9px 9px 0;background:var(--ui-surface-soft)}
.instagram-grid-comment-replies[hidden]{display:none}
.instagram-grid-comment-replies-list{display:grid;gap:8px}
.instagram-grid-comment-reply{display:grid;gap:3px;padding:7px 8px;border:1px solid var(--ui-line);border-radius:8px;background:var(--ui-surface)}
.instagram-grid-comment-reply strong{font-size:9px;color:var(--ui-ink)}
.instagram-grid-comment-reply span{font-size:10px;line-height:1.45;color:var(--ui-ink);white-space:pre-wrap;overflow-wrap:anywhere}
html[data-theme="dark"] .instagram-grid-comment-hidden{background:#40283b;border-color:#76506a;color:#ffd5e8}
html[data-theme="dark"] .instagram-grid-comment-reply-form{background:#211a26;border-color:#463849}
html[data-theme="dark"] .instagram-grid-comment-reply-form textarea{background:#19151d;border-color:#49384d;color:#f5eaf4}
html[data-theme="dark"] .instagram-grid-comment-replies{background:#211a26}
html[data-theme="dark"] .instagram-grid-comment-reply{background:#29212f;border-color:#463849}


/* Instagram profile-grid promotion hover treatment. */
.instagram-grid-card.has-reel-promo .instagram-grid-caption{display:none}
.instagram-grid-card.has-reel-promo .instagram-grid-overlay{
  display:block;inset:0;padding:0;opacity:0;background:rgba(13,10,15,.46);transition:opacity .18s ease;
}
.instagram-grid-card.has-reel-promo:hover .instagram-grid-overlay,
.instagram-grid-card.has-reel-promo:focus-within .instagram-grid-overlay{opacity:1}
.instagram-grid-card.has-reel-promo .instagram-grid-hover-engagement{
  position:absolute;left:50%;top:50%;display:flex;align-items:center;justify-content:center;
  gap:clamp(12px,2vw,22px);width:max-content;max-width:92%;padding:7px 12px;
  border:1px solid rgba(255,255,255,.14);border-radius:999px;background:rgba(15,12,18,.28);
  color:#fff;font-size:clamp(12px,1.15vw,16px);font-weight:850;line-height:1;
  transform:translate(-50%,-50%);backdrop-filter:blur(5px);-webkit-backdrop-filter:blur(5px);
}
.instagram-grid-hover-metric{display:inline-flex;align-items:center;gap:6px;text-shadow:0 1px 4px rgba(0,0,0,.45)}
.instagram-grid-hover-metric i{font-style:normal;font-size:1.18em;line-height:1}
.instagram-grid-metric-loading{padding:6px 9px;border-radius:999px;background:rgba(20,15,22,.5);color:#fff;font-size:9px;font-weight:700}
.instagram-grid-promote{
  position:absolute;z-index:11;left:50%;bottom:clamp(15px,5%,24px);
  display:inline-flex;align-items:center;justify-content:center;max-width:calc(100% - 24px);
  min-height:40px;padding:0 17px;border:1px solid rgba(255,255,255,.88);border-radius:999px;
  background:rgba(255,255,255,.97);color:#26212a;font-size:clamp(10px,.9vw,12px);
  font-weight:800;line-height:1.2;text-align:center;text-decoration:none;white-space:nowrap;
  box-shadow:0 7px 22px rgba(0,0,0,.24);opacity:0;visibility:hidden;transform:translate(-50%,8px);
  transition:opacity .18s ease,visibility .18s ease,transform .2s ease,background .18s ease;
}
.instagram-grid-card.has-reel-promo:hover .instagram-grid-promote,
.instagram-grid-card.has-reel-promo:focus-within .instagram-grid-promote{
  opacity:1;visibility:visible;transform:translate(-50%,0);
}
.instagram-grid-promote:hover{background:#fff;box-shadow:0 10px 28px rgba(0,0,0,.3)}
.instagram-grid-promote:focus-visible{outline:3px solid rgba(255,255,255,.88);outline-offset:4px}
@media(hover:none),(pointer:coarse){
  .instagram-grid-card.has-reel-promo .instagram-grid-overlay{opacity:1;background:rgba(13,10,15,.25)}
  .instagram-grid-card.has-reel-promo .instagram-grid-promote{
    opacity:1;visibility:visible;transform:translate(-50%,0);min-height:34px;padding:0 12px;font-size:9px;
  }
  .instagram-grid-card.has-reel-promo .instagram-grid-hover-engagement{
    background:rgba(15,12,18,.22);border-color:transparent;padding:5px 9px;
  }
}
@media(prefers-reduced-motion:reduce){
  .instagram-grid-card.has-reel-promo .instagram-grid-overlay,.instagram-grid-promote{transition:none}
}

`;

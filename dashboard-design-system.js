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
`;

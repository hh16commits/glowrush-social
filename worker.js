import { isSupportedVideoHeader } from "./video-validation.js";
import { normalizeCaptionRequest, buildCaptionMessages, normalizeCaptionModelOutput } from "./caption-assistant.js";
import { normalizeAdminInvite, normalizeCampaign, normalizeCompetitor, normalizeObservation, normalizeHashtagSet, rankScheduleSlots, buildContentIdeasMessages, normalizeContentIdeas, normalizeCatalogProduct } from "./growth-workspace.js";
const DASHBOARD_HTML = "<!doctype html><html lang=\"ru\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1,viewport-fit=cover\"><meta name=\"color-scheme\" content=\"light\"><title>GlowRush Social</title><style>\n:root{--ink:#2b202a;--muted:#8f818d;--pink:#d43d83;--pale:#fbedf3;--line:#eee5eb;--bg:#f7f5f7;--green:#16865b;--red:#bd344b}*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:14px/1.5 Inter,system-ui,-apple-system,\"Segoe UI\",sans-serif}.app{min-height:100vh;display:grid;grid-template-columns:230px 1fr}.side{background:#fff;border-right:1px solid var(--line);padding:25px 17px;display:flex;flex-direction:column;gap:28px;min-height:100vh;position:sticky;top:0;height:100vh}.brand{display:flex;align-items:center;gap:11px;padding:0 5px}.logo{width:40px;height:40px;border-radius:14px;background:linear-gradient(145deg,#f2a5c6,#ca3079);color:white;display:grid;place-items:center;font-weight:900;font-size:22px;box-shadow:0 8px 18px #d43d832a}.brand b{font-size:16px;letter-spacing:-.5px}.brand small{display:block;color:var(--muted);font-size:10px}.navtitle{font-size:10px;letter-spacing:1.5px;color:#aa9eaa;font-weight:800;padding:0 10px;margin-bottom:8px}.nav{display:grid;gap:6px}.nav button{width:100%;border:0;background:transparent;text-align:left;padding:12px;border-radius:11px;color:#786a77;font-weight:750}.nav button.active{background:var(--pale);color:#a62d67}.keycard{margin-top:auto;border:1px solid var(--line);border-radius:15px;padding:13px}.keycard b{font-size:12px}.keycard small{display:block;color:var(--muted);font-size:11px;margin-top:3px}.keyrow{display:flex;gap:5px;margin-top:10px}.keyrow input{min-width:0;width:100%;border:1px solid var(--line);border-radius:9px;padding:9px;font-size:11px}.keyrow button{border:1px solid var(--line);border-radius:9px;background:#fff}.connect{width:100%;border:0;border-radius:9px;background:var(--pale);color:#a62d67;font-weight:800;padding:10px;margin-top:7px}.online{font-size:10px;color:var(--muted);margin-top:9px}.online i{display:inline-block;width:7px;height:7px;border-radius:50%;background:#bbb;margin-right:6px}.online.on i{background:#16a06a}.sidefoot{font-size:10px;color:#a89ca6;padding:0 7px}.main{padding:26px clamp(16px,3vw,42px) 50px;min-width:0}.top{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:28px}.crumb{color:var(--muted);font-size:11px;font-weight:700}.chip{border:1px solid var(--line);background:#fff;border-radius:30px;padding:8px 12px;font-size:11px;font-weight:750;color:#716572}.install-slot button{border-radius:30px!important;padding:8px 12px!important;background:var(--pale)!important;color:#a62d67!important;font-size:11px!important}.head{margin-bottom:20px}.eyebrow{font-size:10px;font-weight:850;letter-spacing:1.6px;color:#bc5e8d}.head h1{font-size:clamp(27px,3vw,35px);line-height:1.15;letter-spacing:-1px;margin:5px 0}.head p{margin:0;color:var(--muted);font-size:13px}.stats{display:grid;grid-template-columns:repeat(3,1fr);gap:11px;margin-bottom:18px}.stat{background:#fff;border:1px solid var(--line);border-radius:14px;padding:14px 16px}.stat label{font-size:11px;color:var(--muted);font-weight:700}.stat strong{display:block;font-size:24px;letter-spacing:-1px;margin-top:3px}.layout{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(275px,.85fr);gap:16px;align-items:start}.card{background:#fff;border:1px solid var(--line);border-radius:18px;overflow:hidden;box-shadow:0 12px 32px #35233308}.cardhead{padding:17px 19px;border-bottom:1px solid #f2edf1;display:flex;align-items:center;justify-content:space-between;gap:10px}.cardhead b{font-size:14px}.sub{font-size:11px;color:var(--muted);margin-top:2px}.body{padding:19px}.switch{display:flex;gap:4px;background:#f7f3f6;padding:4px;border-radius:10px}.switch button{border:0;border-radius:8px;background:transparent;padding:8px 13px;color:#867987;font-size:11px;font-weight:800}.switch button.active{background:white;color:#a62d67;box-shadow:0 2px 6px #3523330c}.label{display:flex;justify-content:space-between;gap:8px;margin-bottom:7px;font-size:11px;font-weight:800}.hint{color:#a195a0;font-size:10px;font-weight:500}.group{margin-bottom:17px}.upload{border:1.5px dashed #e5bfd1;border-radius:14px;background:linear-gradient(145deg,#fffafd,#fdf5f9);min-height:148px;display:grid;place-items:center;text-align:center;padding:16px;cursor:pointer;transition:.15s}.upload.drag{border-color:var(--pink);background:#fff0f6}.upload input{display:none}.upload .ico{width:40px;height:40px;border-radius:13px;background:#f9e4ee;color:#b13972;display:grid;place-items:center;margin:0 auto 8px;font-size:20px}.upload b{font-size:12px}.upload small{display:block;color:#9b8f99;font-size:10px;margin-top:4px}.field{width:100%;border:1px solid #e9e0e7;border-radius:10px;padding:11px 12px;background:#fff;color:var(--ink);outline:none;font:inherit;font-size:12px}.field:focus{border-color:#e58ab6;box-shadow:0 0 0 3px #f8dfeb}.field::placeholder{color:#b5aab4}.caption{min-height:110px;resize:vertical;line-height:1.55}.media{width:100%;max-height:320px;object-fit:contain;background:#f8f5f7;border-radius:11px;margin-top:10px;display:none}.tags{display:flex;flex-wrap:wrap;gap:5px;margin-top:9px}.tag{border:1px solid #f0e6ec;background:#f8f2f6;border-radius:30px;padding:5px 8px;font-size:9px;color:#81747e}.split{display:flex;justify-content:space-between;align-items:center;margin-top:7px}.link{border:0;background:transparent;color:#b13b75;font-size:10px;font-weight:800;padding:0}.counter{font-size:10px;color:#a79ba5}.schedule{padding:12px;background:#faf8fa;border:1px solid #f0e9ee;border-radius:12px}.timezone{font-size:9px;color:#a196a0;margin-top:6px}.actions{display:flex;gap:8px;margin-top:16px}.btn{border:0;border-radius:10px;padding:11px 13px;font-size:11px;font-weight:850}.primary{background:linear-gradient(135deg,#e24d91,#c93279);color:#fff;box-shadow:0 6px 14px #d83d862b}.secondary{background:#fff;border:1px solid var(--line);color:#6d5d6d}.actions .btn{flex:1}.status{display:flex;gap:8px;align-items:flex-start;margin-top:14px;padding:11px 12px;border:1px solid #eee8ed;border-radius:10px;background:#f8f6f8;color:#756976;font-size:11px}.status.success{background:#eef8f3;border-color:#d9eee2;color:#1c754f}.status.error{background:#fff1f2;border-color:#f6dadd;color:#a33249}.status.busy{background:#fff8ed;border-color:#f6e7ca;color:#8a6530}.preview{position:sticky;top:20px}.previewbody{padding:17px;background:linear-gradient(160deg,#faf1f6,#f6f4f6)}.insta{max-width:365px;margin:auto;background:white;border:1px solid #eee7ec;border-radius:15px;overflow:hidden}.instahead{padding:11px;display:flex;align-items:center;gap:9px}.instaavatar{width:30px;height:30px;border-radius:50%;background:linear-gradient(135deg,#f9bd75,#db428b,#8b4ec4);display:grid;place-items:center;color:white;font-weight:900}.instauser{font-size:10px;font-weight:850}.location{font-size:9px;color:#988d97}.dots{margin-left:auto}.instamedia{aspect-ratio:4/4.7;background:#f9edf3;display:grid;place-items:center;overflow:hidden;color:#b28ca2}.instamedia img,.instamedia video{width:100%;height:100%;object-fit:cover;display:none}.placeholder{text-align:center;padding:20px;font-size:10px}.placeholder strong{display:block;font-size:25px;color:#d88ab0}.instaicons{padding:9px 12px 3px;font-size:18px;letter-spacing:9px}.instacaption{padding:4px 12px 13px;min-height:45px;font-size:10px;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere}.instacaption b{margin-right:4px}.previewhint{text-align:center;font-size:9px;color:#a297a0;margin-top:12px}#historyView{display:none}.historycard{background:#fff;border:1px solid var(--line);border-radius:18px;overflow:hidden}.historyhead{padding:17px 19px;border-bottom:1px solid #f2edf1;display:flex;justify-content:space-between;align-items:center;gap:10px}.historylist{padding:16px;display:grid;gap:9px}.post{display:grid;grid-template-columns:42px 1fr auto;align-items:center;gap:11px;border:1px solid #f0e9ef;border-radius:12px;padding:11px}.thumb{width:42px;height:42px;display:grid;place-items:center;border-radius:10px;background:var(--pale);color:#b13972}.posttitle{font-size:11px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.postmeta{font-size:9px;color:#9b8f99;margin-top:3px}.badge{font-size:9px;font-weight:800;padding:5px 8px;border-radius:30px;background:#f2eef1;color:#81747f}.badge.published{background:#e9f7ef;color:#18845b}.badge.scheduled{background:#fff5e5;color:#a66b1c}.badge.failed{background:#fff0f1;color:#ba364b}.empty{text-align:center;padding:35px 12px;color:#9b8f99;font-size:11px}.empty b{display:block;color:#514550;font-size:13px;margin-bottom:4px}.toast{position:fixed;bottom:18px;right:18px;background:#2d222c;color:white;border-radius:12px;padding:12px 15px;font-size:11px;opacity:0;transform:translateY(8px);transition:.2s;pointer-events:none}.toast.show{opacity:1;transform:none}.calendar-card{background:#fff;border:1px solid var(--line);border-radius:18px;overflow:hidden;box-shadow:0 12px 32px #35233308}.calendar-toolbar{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:18px 20px;border-bottom:1px solid var(--line)}.calendar-toolbar b{font-size:16px}.calendar-controls{display:flex;gap:6px}.calendar-controls .btn{padding:8px 11px}.calendar-weekdays,.calendar-grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr))}.calendar-weekdays{padding:10px 12px 0;color:#a195a0;font-size:10px;font-weight:800;text-align:center}.calendar-grid{padding:8px 12px 14px;gap:6px}.calendar-day{min-height:112px;border:1px solid #f0e9ef;border-radius:11px;padding:8px;min-width:0;background:#fff}.calendar-day.muted{background:#faf8fa;color:#b7acb6}.calendar-day.today{border-color:#df79a8;background:#fff8fb}.calendar-day-number{font-size:11px;font-weight:850;margin-bottom:7px}.calendar-event{display:block;width:100%;border:0;border-radius:6px;padding:5px 6px;margin-top:4px;text-align:left;font-size:9px;line-height:1.3;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;background:#fff4e5;color:#966019}.calendar-event.scheduled{background:#fff4e5;color:#966019}.calendar-event.draft{background:#f2eef3;color:#786a79}.calendar-event.publishing{background:#eaf1ff;color:#375c9b}.calendar-event.published{background:#eaf7ef;color:#16794f}.calendar-event.failed{background:#fff0f1;color:#a33249}.calendar-event.unknown{background:#f5edf8;color:#814a92}.calendar-more{font-size:9px;color:#988b96;margin-top:5px}.calendar-legend{display:flex;align-items:center;gap:14px;flex-wrap:wrap;padding:13px 4px;color:var(--muted);font-size:10px}.calendar-legend span{display:flex;align-items:center;gap:5px}.dot{width:7px;height:7px;border-radius:50%;display:inline-block;background:#d6a04b}.dot.published{background:#299b69}.dot.failed{background:#c64d5c}.dot.unknown{background:#9760aa}.dot.draft{background:#9b8b9b}.dot.publishing{background:#5476b5}@media(max-width:720px){.calendar-grid{gap:3px;padding:6px}.calendar-day{min-height:88px;padding:5px 3px;border-radius:8px}.calendar-day-number{font-size:10px}.calendar-event{font-size:8px;padding:4px 3px}.calendar-weekdays{padding:8px 5px 0;font-size:9px}.calendar-toolbar{padding:13px}.calendar-toolbar b{font-size:13px}.calendar-controls{gap:4px}.calendar-controls .btn{padding:7px 8px;font-size:9px}}\n@media(max-width:950px){.app{grid-template-columns:195px 1fr}.layout{grid-template-columns:1fr}.preview{position:static}.previewbody{padding:14px}}@media(max-width:720px){.app{display:block}.side{position:relative;height:auto;min-height:0;padding:12px 14px;display:block;border-right:0;border-bottom:1px solid var(--line)}.brand .logo{width:36px;height:36px}.navtitle,.keycard{display:block;margin-top:12px}.sidefoot{display:none}.nav{display:flex;margin-top:10px;gap:5px}.nav button{flex:1;text-align:center;padding:9px 5px;font-size:10px}.main{padding:18px 13px 30px}.top{margin-bottom:20px}.layout{grid-template-columns:1fr}.stats{gap:7px}.stat{padding:10px}.stat label{font-size:9px}.stat strong{font-size:21px}.cardhead,.body{padding:15px}.actions{flex-direction:column}.actions .btn{width:100%}.post{grid-template-columns:38px 1fr}.thumb{width:38px;height:38px}.badge{grid-column:2;justify-self:start}}@media(max-width:390px){.chip{font-size:9px;padding:7px 9px}.head h1{font-size:26px}.switch button{padding:8px 10px}}\n\n.analytics-toolbar{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:14px;padding:13px 16px;background:#fff;border:1px solid var(--line);border-radius:14px}\n.analytics-ranges{display:flex;gap:5px;background:#f7f3f6;padding:4px;border-radius:10px}\n.analytics-ranges button{border:0;border-radius:8px;background:transparent;padding:8px 12px;color:#867987;font-size:11px;font-weight:800}\n.analytics-ranges button.active{background:#fff;color:#a62d67;box-shadow:0 2px 6px #3523330c}\n.analytics-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-bottom:14px}\n.analytics-stat{background:#fff;border:1px solid var(--line);border-radius:15px;padding:15px}\n.analytics-stat label{display:block;color:var(--muted);font-size:11px;font-weight:750}\n.analytics-stat strong{display:block;font-size:25px;letter-spacing:-1px;margin-top:4px}\n.analytics-stat small{display:block;color:#a195a0;font-size:9px;margin-top:4px}\n.analytics-panels{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(260px,.8fr);gap:14px;align-items:start}\n.analytics-panel{background:#fff;border:1px solid var(--line);border-radius:16px;overflow:hidden;min-width:0}\n.analytics-panel-head{padding:15px 17px;border-bottom:1px solid #f2edf1;display:flex;justify-content:space-between;align-items:center;gap:8px}\n.analytics-panel-head b{font-size:13px}\n.analytics-chart-wrap{padding:16px;overflow-x:auto}\n.analytics-chart{height:190px;display:flex;align-items:stretch;gap:4px;min-width:max-content;border-bottom:1px solid var(--line);padding:0 2px}\n.analytics-day{width:25px;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:4px}\n.analytics-bars{height:158px;display:flex;align-items:flex-end;gap:2px;width:100%}\n.analytics-bar{width:10px;min-height:2px;border-radius:4px 4px 0 0}\n.analytics-bar.views{background:linear-gradient(180deg,#e85a9b,#c9367e)}\n.analytics-bar.reach{background:#8569b6}\n.analytics-day-label{font-size:8px;color:#a195a0;white-space:nowrap}\n.analytics-chart-legend{display:flex;gap:14px;flex-wrap:wrap;margin-top:11px;font-size:10px;color:var(--muted)}\n.analytics-chart-legend span{display:flex;align-items:center;gap:6px}\n.analytics-swatch{width:8px;height:8px;border-radius:3px;display:inline-block}\n.analytics-swatch.views{background:#d94387}.analytics-swatch.reach{background:#8569b6}\n.analytics-content{padding:8px 15px}\n.analytics-post{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;padding:12px 3px;border-bottom:1px solid #f2edf1;align-items:center}\n.analytics-post:last-child{border-bottom:0}\n.analytics-post-title{font-size:11px;font-weight:800;overflow-wrap:anywhere}\n.analytics-post-meta{font-size:9px;color:#9b8f99;margin-top:3px}\n.analytics-post-metrics{text-align:right;font-size:10px;font-weight:800;white-space:nowrap}\n.analytics-post-metrics small{display:block;color:#9b8f99;font-weight:500;font-size:9px;margin-top:3px}\n.analytics-message{padding:14px 16px;color:var(--muted);font-size:11px;line-height:1.5}\n.analytics-error{color:#a33249;background:#fff1f2;border:1px solid #f6dadd;border-radius:10px;padding:10px 12px;font-size:10px;margin:10px 15px}\n.analytics-updated{color:#a195a0;font-size:9px}\n@media(max-width:950px){.analytics-panels{grid-template-columns:1fr}.analytics-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}\n@media(max-width:720px){.analytics-stat{padding:11px}.analytics-stat strong{font-size:22px}.analytics-toolbar{padding:11px}.analytics-ranges button{padding:8px 10px;font-size:10px}}\n\n\n/* Compact responsive GlowRush studio */\n:root{--bg:#f5f3f6;--line:#ebe4eb;--pink:#cf3d83;--pale:#fff0f6;--ink:#2b202a;--muted:#8d818d}\nbody{background:radial-gradient(ellipse at 82% -8%,#fbeaf2 0,transparent 34%),var(--bg)}\n.app{grid-template-columns:218px minmax(0,1fr);min-height:100vh}\n.side{padding:20px 13px;gap:21px;background:rgba(255,255,255,.94);backdrop-filter:blur(16px)}\n.main{width:100%;max-width:1580px;margin:0 auto;padding:20px clamp(16px,2.3vw,34px) 38px}\n.top{position:sticky;top:0;z-index:25;margin:-20px calc(-1 * clamp(16px,2.3vw,34px)) 22px;padding:13px clamp(16px,2.3vw,34px);background:rgba(245,243,246,.9);backdrop-filter:blur(14px);border-bottom:1px solid rgba(235,228,235,.8)}\n.head{margin-bottom:16px}.head h1{font-size:clamp(25px,2.5vw,32px);letter-spacing:-1.1px}\n.stats{gap:9px;margin-bottom:14px}.stat{padding:12px 14px;border-radius:13px;box-shadow:0 4px 16px #35233305}.stat strong{font-size:22px}\n.card,.historycard,.calendar-card,.analytics-panel{border-radius:16px;box-shadow:0 8px 26px #35233308}\n.cardhead{padding:14px 16px}.body{padding:16px}\n.layout{grid-template-columns:minmax(0,1.1fr) minmax(260px,.9fr);gap:13px}.preview{position:sticky;top:76px}\n.upload{min-height:126px}.field{padding:9px 11px;border-radius:9px}\n.actions{gap:8px}.btn{padding:9px 13px;border-radius:10px;font-size:11px}\n.trial-toggle{border:1px solid #efc8da;background:#fff7fb;color:#a52f68;border-radius:999px;padding:8px 12px;font:800 10px/1.2 inherit;white-space:nowrap;cursor:pointer}\n.trial-toggle.active{background:#fff0d6;border-color:#f0d19b;color:#8a5a12}\n.trial-banner{display:flex;align-items:flex-start;gap:10px;border:1px solid #f0d8a9;background:linear-gradient(120deg,#fff8e8,#fffdf8);color:#74521f;border-radius:13px;padding:11px 14px;margin:0 0 14px;font-size:11px;line-height:1.45}\n.trial-banner[hidden]{display:none}.trial-banner b{display:block;margin-bottom:2px;font-size:12px}\n.historycard{overflow:hidden}.historyhead{padding:13px 16px;gap:12px;flex-wrap:wrap}\n.historyhead>div:last-child{display:flex;align-items:center;gap:7px;flex-wrap:wrap}\n.historytools{display:grid;grid-template-columns:minmax(180px,1fr) auto auto;gap:7px;padding:10px 15px;border-bottom:1px solid #f1ebf0;background:#fdfbfd}\n.historytools .field{width:auto;min-width:115px;font-size:11px}\n.historylist{padding:2px 14px}\n.post{grid-template-columns:50px minmax(0,1fr) auto auto;gap:11px;padding:11px 2px;align-items:center}\n.thumb{width:50px;height:50px;border-radius:11px;overflow:hidden;background:#fbf0f5;display:grid;place-items:center;color:#b43e79;font-size:19px}\n.thumb img,.thumb video{display:block;width:100%;height:100%;object-fit:cover}\n.posttitle{font-size:12px;line-height:1.35;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}\n.postmeta{font-size:10px;line-height:1.4;margin-top:4px}\n.post-actions{display:flex;align-items:center;justify-content:flex-end;gap:5px;flex-wrap:wrap}\n.post-actions .btn{padding:6px 9px;font-size:10px;white-space:nowrap}\n.post-actions .btn.danger{color:#a5364d;background:#fff3f4;border-color:#f1d4da}\n.post .badge{white-space:nowrap}.empty{padding:26px 15px}\n#cancelEdit{border-color:#eadde5;color:#806c7b}\n#publish[hidden],#cancelEdit[hidden]{display:none!important}\n@media(max-width:1050px){.app{grid-template-columns:190px minmax(0,1fr)}.layout{grid-template-columns:minmax(0,1fr) minmax(245px,.78fr)}.preview{position:static}.post{grid-template-columns:46px minmax(0,1fr) auto}.post-actions{grid-column:2/-1;justify-content:flex-start}}\n@media(max-width:760px){\n .app{display:block}.side{position:sticky;top:0;z-index:50;height:auto;min-height:0;padding:9px 11px;display:flex;gap:8px;border-right:0;border-bottom:1px solid var(--line)}\n .brand{padding:0 3px}.brand .logo{width:32px;height:32px;border-radius:11px;font-size:18px}.brand b{font-size:13px}.brand small{font-size:9px}\n .side>div:nth-child(2){min-width:0}.navtitle{display:none}.nav{display:flex;margin:0;gap:4px;overflow-x:auto;scrollbar-width:none}\n .nav::-webkit-scrollbar{display:none}.nav button{flex:1 0 auto;width:auto;text-align:center;padding:8px 9px;font-size:10px;white-space:nowrap;border-radius:9px}\n .keycard{display:flex;align-items:center;flex-wrap:wrap;gap:5px;margin:0;padding:7px 9px;border-radius:11px}\n .keycard b{font-size:10px}.keycard small{display:none}.keyrow{margin:0;flex:1;min-width:100px}.keyrow input{padding:7px;font-size:10px}\n .keyrow button{padding:5px}.connect{width:auto;margin:0;padding:8px 10px;font-size:10px}.online{margin:0 0 0 auto;font-size:9px;white-space:nowrap}\n .sidefoot{display:none}.main{padding:12px 11px 28px}\n .top{position:relative;top:auto;margin:0 -11px 16px;padding:9px 11px;gap:7px}.crumb{font-size:10px}.chip{font-size:9px;padding:6px 9px}\n .trial-toggle{font-size:9px;padding:7px 9px}.head{margin-bottom:13px}.head h1{font-size:25px}.head p{font-size:11px}\n .stats{gap:6px;margin-bottom:10px}.stat{padding:9px 8px;border-radius:11px}.stat label{font-size:9px}.stat strong{font-size:19px}\n .layout{grid-template-columns:1fr;gap:10px}.cardhead,.body{padding:13px}.preview{position:static}\n .actions{display:grid;grid-template-columns:1fr 1fr}.actions .btn{width:100%;padding:10px 8px;font-size:10px}\n .historyhead{padding:11px 12px}.historytools{grid-template-columns:minmax(0,1fr) auto;padding:8px 10px}#historySearch{grid-column:1/-1}\n .historytools .field{font-size:10px;padding:8px}.historylist{padding:2px 10px}\n .post{grid-template-columns:42px minmax(0,1fr) auto;gap:8px;padding:10px 0}.thumb{width:42px;height:42px}\n .posttitle{font-size:11px}.postmeta{font-size:9px}.post .badge{grid-column:3;grid-row:1;justify-self:end;font-size:9px;padding:5px 7px}\n .post-actions{grid-column:2/-1;gap:5px}.post-actions .btn{padding:6px 8px;font-size:9px}\n .calendar-grid{gap:3px;padding:6px}.analytics-grid{grid-template-columns:repeat(2,minmax(0,1fr))}\n .analytics-stat{padding:10px}.analytics-stat strong{font-size:20px}\n}\n@media(max-width:420px){\n .side{gap:6px;padding:8px}.keycard{gap:4px}.keyrow{min-width:90px}.keyrow input{max-width:128px}\n .connect{font-size:9px;padding:7px 8px}.online{font-size:8px}\n .main{padding-left:9px;padding-right:9px}.top{margin-left:-9px;margin-right:-9px;padding-left:9px;padding-right:9px}\n .head h1{font-size:23px}.historytools{grid-template-columns:1fr}.historytools>*{width:100%!important}\n .post{grid-template-columns:38px minmax(0,1fr)}.thumb{width:38px;height:38px}\n .post .badge{grid-column:2;grid-row:2;justify-self:start}.post-actions{grid-column:2}\n .actions{grid-template-columns:1fr}\n}\n\n\n/* Calendar 2.0: compact views and safe drag-and-drop */\n.calendar-toolbar{flex-wrap:wrap}\n.calendar-toolbar-tools{display:flex;align-items:center;justify-content:flex-end;gap:9px;flex-wrap:wrap}\n.calendar-view-switch{display:flex;gap:3px;padding:3px;border:1px solid var(--line);border-radius:10px;background:#faf7fa}\n.calendar-view-switch button{border:0;border-radius:7px;background:transparent;padding:7px 10px;color:#847684;font-size:10px;font-weight:850;cursor:pointer}\n.calendar-view-switch button.active{background:#fff;color:#a62d67;box-shadow:0 2px 7px #35233312}\n#calendarWeekdays[hidden]{display:none!important}\n.calendar-scroll{max-width:100%;overflow-x:auto;overscroll-behavior-x:contain}\n.calendar-grid.calendar-time-grid{display:grid;gap:2px;padding:10px;align-items:stretch}\n.calendar-time-grid.calendar-week-grid{grid-template-columns:46px repeat(7,minmax(105px,1fr));min-width:820px}\n.calendar-time-grid.calendar-day-grid{grid-template-columns:48px minmax(220px,1fr);min-width:300px}\n.calendar-time-head{position:sticky;top:0;z-index:2;background:#fff7fb;border:1px solid #f0e3eb;border-radius:8px;padding:8px 5px;text-align:center;font-size:10px;font-weight:850;color:#71586c}\n.calendar-time-corner{background:transparent;border:0}\n.calendar-time-label{display:flex;align-items:flex-start;justify-content:center;padding:7px 2px;color:#9b8e99;font-size:9px;font-weight:750}\n.calendar-time-slot{min-width:0;min-height:58px;border:1px solid #f0e9ef;border-radius:8px;background:#fff;padding:4px;display:flex;flex-direction:column;gap:3px;transition:background .12s,border-color .12s}\n.calendar-time-slot.drag-over,.calendar-day.drag-over{border-color:#d94387;background:#fff2f8;box-shadow:inset 0 0 0 1px #d9438733}\n.calendar-time-event{min-width:0;border:0;border-radius:6px;padding:5px 6px;text-align:left;font-size:9px;line-height:1.3;font-weight:750;overflow-wrap:anywhere;cursor:pointer}\n.calendar-time-event.scheduled{background:#fff3df;color:#8c5d17}\n.calendar-time-event.draft{background:#f1edf2;color:#746775}\n.calendar-time-event.publishing{background:#eaf1ff;color:#375c9b}\n.calendar-time-event.published{background:#eaf7ef;color:#16794f}\n.calendar-time-event.failed{background:#fff0f1;color:#a33249}\n.calendar-time-event.unknown{background:#f5edf8;color:#814a92}\n.calendar-event[draggable=true],.calendar-time-event[draggable=true]{cursor:grab}\n.calendar-event[draggable=true]:active,.calendar-time-event[draggable=true]:active{cursor:grabbing}\n.calendar-hint{padding:0 4px 13px;color:#a095a0;font-size:10px;line-height:1.45}\n@media(max-width:760px){\n .calendar-toolbar-tools{width:100%;justify-content:space-between}\n .calendar-view-switch{flex:1}\n .calendar-view-switch button{flex:1;padding:8px 7px}\n .calendar-controls{flex-shrink:0}\n .calendar-grid.calendar-time-grid{padding:7px}\n .calendar-time-grid.calendar-day-grid{min-width:0;grid-template-columns:42px minmax(0,1fr)}\n .calendar-day-grid .calendar-time-slot{min-height:52px}\n}\n\n/* Media Library */\n.media-library-card{background:#fff;border:1px solid var(--line);border-radius:17px;overflow:hidden;box-shadow:0 8px 26px #35233308}\n.media-library-toolbar{display:grid;grid-template-columns:minmax(180px,1.5fr) minmax(125px,.7fr) minmax(135px,.8fr) auto auto auto;gap:8px;padding:14px;border-bottom:1px solid #f1ebf0;align-items:center}\n.media-library-toolbar .field{min-width:0;font-size:11px;padding:9px 10px}\n.media-favorite-filter{display:flex;gap:6px;align-items:center;color:#806f7e;font-size:10px;font-weight:750;white-space:nowrap}\n.media-favorite-filter input{accent-color:#d94387}\n.media-folder-chips{display:flex;gap:7px;flex-wrap:wrap;padding:12px 14px;border-bottom:1px solid #f5eff4}\n.media-folder-chip{display:inline-flex;align-items:center;gap:5px;background:#fbf4f8;border:1px solid #f0e2eb;border-radius:9px;padding:5px 7px;color:#87677b;font-size:10px}\n.media-folder-chip button{border:0;background:transparent;color:#a33870;font-weight:850;padding:1px 3px;cursor:pointer}\n.media-library-message{padding:18px 15px 4px;color:#9b8f99;font-size:11px}\n.media-library-message:empty{display:none}\n.media-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px;padding:14px}\n.media-card{min-width:0;border:1px solid #f0e8ee;border-radius:13px;overflow:hidden;background:#fff;display:flex;flex-direction:column}\n.media-card-preview{aspect-ratio:1.2;background:#faf5f8;display:grid;place-items:center;overflow:hidden;color:#b27b99}\n.media-card-preview img,.media-card-preview video{width:100%;height:100%;object-fit:cover;display:block}\n.media-card-body{padding:10px;display:grid;gap:7px;min-width:0}\n.media-card-name{font-size:11px;font-weight:850;overflow-wrap:anywhere;line-height:1.35}\n.media-card-meta{color:#9b8f99;font-size:9px;line-height:1.45}\n.media-card-tags{display:flex;flex-wrap:wrap;gap:4px}\n.media-card-tag{border:1px solid #f0e5ec;background:#fbf5f8;color:#896a7d;border-radius:20px;padding:3px 6px;font-size:8px}\n.media-card-actions{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}\n.media-card-actions button{border:1px solid #eee4eb;border-radius:8px;background:#fff;color:#7a6878;padding:6px 4px;font-size:9px;font-weight:800;min-width:0}\n.media-card-actions button.primary-action{background:#fff0f6;border-color:#f3d6e4;color:#a52f68}\n.media-card-actions button.danger-action{color:#a63a4c}\n.media-card-actions button:disabled{opacity:.45;cursor:not-allowed}\n.media-card-folder{width:100%;font-size:10px;padding:7px 8px}\n.media-more-wrap{display:flex;justify-content:center;padding:0 14px 14px}\n.media-library-footer{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 15px;border-top:1px solid #f1ebf0;color:#9b8f99;font-size:9px;line-height:1.45}\n.media-library-footer .link{font-size:10px;white-space:nowrap}\n.media-library-footer[hidden],.media-more-wrap[hidden]{display:none!important}\n@media(max-width:1100px){.media-library-toolbar{grid-template-columns:repeat(3,minmax(0,1fr))}.media-favorite-filter{padding:6px}}\n@media(max-width:720px){\n .media-library-toolbar{grid-template-columns:1fr 1fr;padding:10px}\n .media-library-toolbar #mediaSearch{grid-column:1/-1}\n .media-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;padding:9px}\n .media-card-preview{aspect-ratio:1}\n .media-card-body{padding:8px;gap:6px}\n .media-card-actions{grid-template-columns:repeat(2,minmax(0,1fr))}\n .media-library-footer{align-items:flex-start;flex-direction:column}\n}\n@media(max-width:360px){.media-grid{grid-template-columns:1fr}}\n\n/* Instagram Grid Preview */\n.grid-preview-card{background:#fff;border:1px solid var(--line);border-radius:17px;overflow:hidden;box-shadow:0 8px 26px #35233308}\n.grid-preview-toolbar{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;padding:13px 15px;border-bottom:1px solid #f1ebf0}\n.grid-preview-modes{display:flex;gap:4px;padding:3px;border:1px solid var(--line);border-radius:10px;background:#faf7fa}\n.grid-preview-modes button{border:0;border-radius:7px;background:transparent;padding:8px 11px;color:#806f7e;font-size:10px;font-weight:850;cursor:pointer}\n.grid-preview-modes button.active{background:#fff;color:#a62d67;box-shadow:0 2px 7px #35233312}\n.grid-draft-toggle{display:flex;gap:7px;align-items:center;color:#8b7988;font-size:10px;font-weight:750}\n.grid-draft-toggle input{accent-color:#d94387}\n.grid-preview-summary{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:13px 15px}\n.grid-preview-summary b{display:block;font-size:12px}\n.grid-preview-summary span{display:block;color:#9b8f99;font-size:9px;margin-top:2px}\n.grid-preview-summary>span{white-space:nowrap;font-weight:800;color:#a63b76}\n.grid-preview-message{padding:5px 15px 12px;color:#9b8f99;font-size:10px;line-height:1.5}\n.grid-preview-message:empty{display:none}\n.instagram-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:3px;padding:3px}\n.instagram-grid-tile{position:relative;display:block;width:100%;min-width:0;aspect-ratio:1;border:0;padding:0;overflow:hidden;background:#f9eff5;text-align:left;cursor:pointer}\n.instagram-grid-tile img,.instagram-grid-tile video{width:100%;height:100%;display:block;object-fit:cover}\n.instagram-grid-placeholder{width:100%;height:100%;display:grid;place-items:center;background:linear-gradient(145deg,#fcecf3,#f6dce8);color:#b5678c;font-size:20px}\n.instagram-grid-overlay{position:absolute;inset:0;display:flex;align-items:flex-end;justify-content:space-between;gap:4px;padding:6px;background:linear-gradient(180deg,#21101a4a,transparent 28%,transparent 65%,#21101a94);opacity:0;transition:opacity .14s}\n.instagram-grid-tile:hover .instagram-grid-overlay,.instagram-grid-tile:focus-visible .instagram-grid-overlay{opacity:1}\n.instagram-grid-caption{color:#fff;font-size:9px;line-height:1.3;max-height:3.9em;overflow:hidden;overflow-wrap:anywhere}\n.instagram-grid-type{position:absolute;right:7px;top:7px;color:#fff;font-size:12px;text-shadow:0 1px 4px #0008}\n.instagram-grid-status{position:absolute;left:6px;top:6px;padding:4px 6px;border-radius:5px;background:#fff;color:#a52f68;font-size:8px;line-height:1;font-weight:900}\n.instagram-grid-status.draft{background:#fff8dd;color:#916a1f}\n.instagram-grid-status.scheduled{background:#fff;color:#a52f68}\n.instagram-grid-empty{grid-column:1/-1;padding:28px 16px;text-align:center;color:#9b8f99;font-size:11px;line-height:1.5}\n.grid-preview-note{padding:11px 15px;border-top:1px solid #f1ebf0;color:#9b8f99;font-size:9px;line-height:1.5}\n@media(max-width:720px){\n .grid-preview-toolbar{padding:10px}\n .grid-preview-modes{flex:1}\n .grid-preview-modes button{flex:1;padding:8px 7px}\n .grid-preview-toolbar>.btn{font-size:10px;padding:8px}\n .instagram-grid{gap:2px;padding:2px}\n .instagram-grid-overlay{opacity:1;background:linear-gradient(180deg,#21101a45,transparent 34%,transparent 70%,#21101a55);padding:5px}\n .instagram-grid-caption{font-size:8px;max-height:2.6em}\n .instagram-grid-status{font-size:7px;padding:3px 4px;left:4px;top:4px}\n .instagram-grid-type{font-size:10px;right:5px;top:5px}\n}\n\n/* AI Caption Assistant */\n.caption-ai-layout{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(290px,.9fr);gap:15px;align-items:start}\n.caption-ai-card{background:#fff;border:1px solid var(--line);border-radius:17px;overflow:hidden;box-shadow:0 8px 26px #35233308;min-width:0}\n.caption-ai-card-head{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:16px 18px;border-bottom:1px solid #f1ebf0}\n.caption-ai-card-head b{font-size:13px}\n.caption-ai-mark{background:#fff0f6;color:#a52f68;border:1px solid #f4dce8;padding:6px 9px;border-radius:20px;font-size:9px;font-weight:900}\n.caption-ai-sparkle{color:#d94387;font-size:23px}\n.caption-ai-form{padding:17px}\n.caption-ai-form .group{margin-bottom:14px}\n.caption-ai-form .field{font-size:12px}\n.ai-details{min-height:125px;resize:vertical}\n.caption-ai-options{display:grid;grid-template-columns:1fr 1fr;gap:0 12px}\n.caption-ai-options .group{min-width:0}\n.caption-ai-actions{display:flex;align-items:center;gap:12px;flex-wrap:wrap}\n.caption-ai-actions .btn{min-width:175px}\n.caption-ai-hint{color:#a095a0;font-size:9px;line-height:1.4}\n.caption-ai-message{padding-top:11px;color:#9b8f99;font-size:10px;line-height:1.5}\n.caption-ai-result{padding:17px;min-height:330px}\n.caption-ai-result textarea{width:100%;min-height:245px;resize:vertical;line-height:1.6;white-space:pre-wrap}\n.caption-ai-result .field{font-size:12px}\n.caption-ai-placeholder{min-height:285px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;color:#a798a4;font-size:11px;text-align:center}\n.caption-ai-placeholder strong{display:grid;place-items:center;width:55px;height:55px;border-radius:18px;background:#fff0f6;color:#d94387;font-size:28px}\n.caption-ai-story{margin-top:11px;padding:10px 12px;border-radius:10px;background:#fff6fa;color:#8e4b70;font-size:10px;line-height:1.5}\n.caption-ai-tags{display:flex;gap:6px;flex-wrap:wrap;margin-top:12px}\n.caption-ai-tag{padding:5px 8px;border-radius:20px;background:#fbf2f7;border:1px solid #f1e1eb;color:#8e5a78;font-size:9px}\n.caption-ai-result-actions{display:flex;gap:8px;padding:0 17px 16px}\n.caption-ai-result-actions[hidden]{display:none!important}\n.caption-ai-disclaimer{border-top:1px solid #f1ebf0;padding:12px 16px;color:#a095a0;font-size:9px;line-height:1.55}\n@media(max-width:900px){.caption-ai-layout{grid-template-columns:1fr}}\n@media(max-width:600px){\n .caption-ai-form{padding:13px}\n .caption-ai-options{grid-template-columns:1fr 1fr;gap:0 8px}\n .caption-ai-card-head{padding:13px}\n .caption-ai-result{padding:13px;min-height:240px}\n .caption-ai-result textarea{min-height:190px}\n .caption-ai-placeholder{min-height:195px}\n .caption-ai-result-actions{padding:0 13px 13px}\n .caption-ai-result-actions .btn{flex:1;padding:10px 8px;font-size:10px}\n}\n\n/* Carousel & Stories Planner */\n.planner-notice{border:1px solid #f2dce8;border-radius:12px;background:#fff7fb;padding:12px 15px;color:#896477;font-size:10px;line-height:1.55;margin-bottom:15px}\n.planner-notice b{color:#a52f68}\n.planner-toolbar{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px}\n.planner-toolbar b{font-size:13px}\n.planner-toolbar-actions{display:flex;gap:8px;flex-wrap:wrap}\n.planner-card{background:#fff;border:1px solid var(--line);border-radius:17px;overflow:hidden;box-shadow:0 8px 26px #35233308;margin-bottom:16px}\n.planner-card[hidden]{display:none!important}\n.planner-card-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:15px 17px;border-bottom:1px solid #f1ebf0}\n.planner-card-head b{font-size:13px}\n.planner-form{padding:16px}\n.planner-form-grid{display:grid;grid-template-columns:1fr 1.5fr 1.1fr;gap:12px}\n.planner-form-grid .group{min-width:0}\n.planner-caption{min-height:85px;resize:vertical}\n.planner-media-heading,.planner-selected-heading{display:flex;justify-content:space-between;align-items:center;gap:12px;margin:10px 0}\n.planner-media-heading b,.planner-selected-heading b{font-size:11px}\n.planner-media-heading .sub{font-size:9px}\n.planner-media-picker{display:grid;grid-template-columns:repeat(auto-fill,minmax(125px,1fr));gap:8px;padding:10px;background:#fcf8fb;border:1px solid #f2eaf0;border-radius:12px;max-height:340px;overflow:auto}\n.planner-media-option{border:1px solid #eee4eb;border-radius:10px;overflow:hidden;background:#fff;min-width:0}\n.planner-media-option img,.planner-media-option video{width:100%;height:105px;object-fit:cover;display:block;background:#faf4f8}\n.planner-media-option button{width:100%;border:0;border-top:1px solid #f1e9ef;padding:7px 5px;background:#fff;color:#806f7e;font-size:9px;font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}\n.planner-media-option button.selected{background:#fff0f6;color:#a52f68}\n.planner-media-option button:disabled{opacity:.4}\n.planner-media-empty{grid-column:1/-1;padding:20px;text-align:center;color:#9b8f99;font-size:10px}\n.planner-selected-media{display:grid;gap:7px}\n.planner-selected-row{display:grid;grid-template-columns:30px 54px minmax(0,1fr) auto;gap:9px;align-items:center;border:1px solid #f0e8ee;border-radius:10px;padding:6px 8px}\n.planner-selected-row img,.planner-selected-row video{width:54px;height:46px;object-fit:cover;border-radius:7px;background:#faf4f8}\n.planner-selected-index{font-size:11px;font-weight:900;color:#aa5a83;text-align:center}\n.planner-selected-name{font-size:10px;white-space:nowrap;text-overflow:ellipsis;overflow:hidden}\n.planner-selected-controls{display:flex;gap:4px}\n.planner-selected-controls button{border:1px solid #eee4eb;background:#fff;border-radius:7px;padding:5px 7px;color:#806f7e;font-size:10px}\n.planner-selected-controls button:disabled{opacity:.35}\n.planner-editor-actions{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-top:15px}\n.planner-editor-actions .sub{font-size:9px}\n.planner-items-message{color:#9b8f99;font-size:10px;margin:12px 0}\n.planner-items-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(255px,1fr));gap:12px}\n.planner-item-card{background:#fff;border:1px solid var(--line);border-radius:14px;overflow:hidden;min-width:0}\n.planner-item-strip{display:grid;grid-template-columns:repeat(3,1fr);gap:2px;aspect-ratio:3/1;background:#faf4f8}\n.planner-item-strip img,.planner-item-strip video{width:100%;height:100%;object-fit:cover;display:block}\n.planner-item-body{padding:12px;display:grid;gap:7px}\n.planner-item-title{font-size:12px;font-weight:850}\n.planner-item-meta{color:#9b8f99;font-size:9px}\n.planner-item-caption{font-size:10px;color:#796d78;line-height:1.5;max-height:4.5em;overflow:hidden;white-space:pre-wrap}\n.planner-item-actions{display:flex;gap:6px}\n.planner-item-actions button{flex:1;border:1px solid #eee4eb;border-radius:8px;background:#fff;color:#806f7e;padding:7px 6px;font-size:9px;font-weight:800}\n.planner-item-actions button.danger{color:#ad4151}\n@media(max-width:760px){\n .planner-toolbar{align-items:flex-start;flex-direction:column}\n .planner-toolbar-actions{width:100%}\n .planner-toolbar-actions .btn{flex:1}\n .planner-form{padding:12px}\n .planner-form-grid{grid-template-columns:1fr 1fr}\n .planner-form-grid .group:nth-child(2){grid-column:1/-1}\n .planner-media-picker{grid-template-columns:repeat(3,minmax(0,1fr))}\n .planner-selected-row{grid-template-columns:22px 48px minmax(0,1fr) auto;gap:6px}\n .planner-selected-row img,.planner-selected-row video{width:48px;height:42px}\n .planner-selected-controls{flex-direction:column}\n}\n\n/* Activity log and notification inbox */\n.notification-wrap{position:relative;flex:0 0 auto}\n.notification-toggle{position:relative;width:37px;height:37px;border:1px solid var(--line);border-radius:12px;background:#fff;color:#806f7e;font-size:17px;font-weight:850}\n.notification-toggle:hover{border-color:#e9c7d8;background:#fff7fb}\n.notification-toggle span{position:absolute;right:-5px;top:-5px;min-width:17px;height:17px;padding:0 4px;display:grid;place-items:center;border:2px solid #fff;border-radius:20px;background:#d94387;color:#fff;font-size:8px;font-weight:900}\n.notification-toggle span[hidden]{display:none}\n.notification-panel{position:absolute;right:0;top:calc(100% + 9px);width:min(370px,calc(100vw - 34px));max-height:min(520px,75vh);display:flex;flex-direction:column;overflow:hidden;background:#fff;border:1px solid var(--line);border-radius:15px;box-shadow:0 18px 50px #35233320;z-index:40}\n.notification-panel[hidden]{display:none!important}\n.notification-panel-head{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:13px 14px;border-bottom:1px solid #f1ebf0}\n.notification-panel-head b{font-size:12px}\n.notification-panel-head .sub{font-size:9px}\n.notification-panel-head .link,.notification-panel-foot .link{font-size:9px;white-space:nowrap}\n.notification-list{overflow:auto;padding:5px 10px}\n.notification-row{position:relative;padding:10px 6px;border-bottom:1px solid #f5eff3;display:grid;gap:5px}\n.notification-row.unread:before{content:\"\";position:absolute;left:-5px;top:15px;width:6px;height:6px;border-radius:50%;background:#d94387}\n.notification-row b{font-size:10px}\n.notification-row p{margin:0;color:#806f7e;font-size:9px;line-height:1.45}\n.notification-row small{font-size:8px;color:#a095a0}\n.notification-row button{justify-self:start;border:0;background:transparent;padding:2px 0;color:#a52f68;font-size:9px;font-weight:800}\n.notification-empty{padding:24px 10px;text-align:center;color:#9b8f99;font-size:10px}\n.notification-panel-foot{padding:10px 14px;border-top:1px solid #f1ebf0}\n.activity-card{background:#fff;border:1px solid var(--line);border-radius:17px;overflow:hidden;box-shadow:0 8px 26px #35233308}\n.activity-toolbar{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:15px 17px;border-bottom:1px solid #f1ebf0}\n.activity-toolbar b{font-size:13px}\n.activity-toolbar .sub{font-size:9px;max-width:540px}\n.activity-toolbar-actions{display:flex;gap:7px;flex-shrink:0}\n.activity-toolbar-actions [hidden]{display:none!important}\n.activity-message{padding:12px 16px;color:#9b8f99;font-size:10px}\n.activity-list{padding:4px 16px 12px}\n.activity-row{display:grid;grid-template-columns:34px minmax(0,1fr) auto;gap:10px;align-items:start;padding:12px 2px;border-bottom:1px solid #f4eef2}\n.activity-icon{width:30px;height:30px;border-radius:10px;background:#fff0f6;color:#a52f68;display:grid;place-items:center;font-size:12px;font-weight:900}\n.activity-title{font-size:10px;font-weight:850}\n.activity-summary{margin-top:3px;color:#766b76;font-size:9px;line-height:1.45}\n.activity-meta{margin-top:4px;color:#a095a0;font-size:8px}\n.activity-time{color:#9b8f99;font-size:8px;white-space:nowrap;text-align:right}\n.activity-empty{padding:26px;text-align:center;color:#9b8f99;font-size:10px}\n@media(max-width:720px){\n .notification-toggle{width:34px;height:34px}\n .notification-panel{right:-82px}\n .activity-toolbar{align-items:flex-start;flex-direction:column}\n .activity-toolbar-actions{width:100%}\n .activity-toolbar-actions .btn{flex:1}\n .activity-row{grid-template-columns:29px minmax(0,1fr);gap:8px}\n .activity-time{grid-column:2;text-align:left}\n}\n\n.analytics-history-message{padding:0 17px 13px;color:#9b8f99;font-size:9px;line-height:1.5}\n.analytics-grid{grid-template-columns:repeat(3,minmax(0,1fr))}\n@media(max-width:980px){.analytics-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}\n@media(max-width:560px){.analytics-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}.analytics-stat{padding:11px}.analytics-stat strong{font-size:21px}}\n\n.growth-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:13px;align-items:start}\n.growth-card{background:#fff;border:1px solid var(--line);border-radius:16px;overflow:hidden;box-shadow:0 8px 26px #35233308;min-width:0}\n.growth-card-head{display:flex;align-items:center;justify-content:space-between;gap:9px;padding:14px 16px;border-bottom:1px solid #f2edf1}\n.growth-card-head b{font-size:13px}\n.growth-card-body{padding:14px 16px;min-width:0}\n.growth-field{margin-bottom:11px;min-width:0}\n.growth-field .label{display:block;margin-bottom:6px}\n.growth-inline{display:flex;gap:7px}\n.growth-inline .field{min-width:0}\n.growth-two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}\n.growth-message,.growth-muted{font-size:11px;line-height:1.5;color:var(--muted);margin:0 0 10px}\n.growth-list{display:grid;gap:8px;margin-top:10px;min-width:0}\n.growth-row{display:flex;align-items:flex-start;justify-content:space-between;gap:9px;padding:10px;border:1px solid #f0e8ef;border-radius:11px;min-width:0}\n.growth-row-main{min-width:0;flex:1}\n.growth-row-title{font-size:11px;font-weight:850;overflow-wrap:anywhere}\n.growth-row-text{font-size:10px;color:var(--muted);margin-top:3px;line-height:1.45;overflow-wrap:anywhere;white-space:pre-wrap}\n.growth-row-actions{display:flex;gap:5px;align-items:center;flex-wrap:wrap;justify-content:flex-end}\n.growth-row-actions .btn{padding:6px 8px;font-size:9px;white-space:nowrap}\n.growth-empty{padding:13px;border:1px dashed #e9dfe7;border-radius:10px;color:var(--muted);font-size:10px;text-align:center}\n.growth-selected{padding:9px 11px;border:1px solid #e8cfdb;background:#fff6fa;border-radius:10px;margin-bottom:11px;font-size:10px}\n.growth-secret{margin-top:10px;padding:11px;border:1px solid #eed3df;background:#fff8fb;border-radius:11px;font-size:10px;overflow-wrap:anywhere}\n.growth-secret code{display:block;margin:7px 0;padding:8px;background:#fff;border:1px solid #eee;border-radius:8px;user-select:all}\n.growth-badge{display:inline-block;padding:3px 7px;border-radius:999px;background:#f4eff3;color:#786b78;font-size:9px;font-weight:800;margin-top:4px}\n.growth-badge.good{background:#eaf7ef;color:#18794f}.growth-badge.warn{background:#fff4e5;color:#976319}\n.growth-result-idea{padding:11px;border:1px solid #f0e8ef;border-radius:11px}\n.growth-result-idea b{font-size:11px}.growth-result-idea p{font-size:10px;color:#786b78;margin:5px 0 0;line-height:1.5}\n.growth-message.error{color:#a33249}.growth-message.success{color:#18794f}\n@media(max-width:900px){.growth-grid{grid-template-columns:1fr}}\n@media(max-width:520px){.growth-card-head,.growth-card-body{padding:12px}.growth-two{grid-template-columns:1fr}.growth-row{display:block}.growth-row-actions{justify-content:flex-start;margin-top:8px}.growth-inline .btn{padding:8px 10px}}\n\n</style></head><body>\n<div class=\"app\"><aside class=\"side\">\n<div class=\"brand\"><div class=\"logo\">G</div><div><b>GlowRush Social</b><small>Content studio</small></div></div>\n<div><div class=\"navtitle\">РАБОЧЕЕ ПРОСТРАНСТВО</div><nav class=\"nav\"><button id=\"navCreate\" class=\"active\">✦ &nbsp;Создать публикацию</button><button id=\"navHistory\">▤ &nbsp;Контент-план</button><button id=\"navCalendar\">▦ &nbsp;Календарь</button><button id=\"navMedia\">▧ &nbsp;Медиатека</button><button id=\"navCaptionAI\">✧ &nbsp;AI Caption</button><button id=\"navGrid\">▦ &nbsp;Instagram Grid</button><button id=\"navPlanner\">▤ &nbsp;Carousel & Stories</button><button id=\"navActivity\">▣ &nbsp;Журнал действий</button><button id=\"navAnalytics\">▥ &nbsp;Аналитика</button><button id=\"navGrowth\">✦ &nbsp;Growth Hub</button></nav></div>\n<div class=\"keycard\"><b>Instagram · @glowrush.uz</b><small>Подключение администратора</small><div class=\"keyrow\"><input id=\"key\" type=\"password\" autocomplete=\"off\" placeholder=\"Ключ администратора\"><button id=\"revealKey\" type=\"button\">◉</button></div><button class=\"connect\" id=\"connect\" type=\"button\">Подключить аккаунт</button><div class=\"online\" id=\"connectText\"><i id=\"connectDot\"></i>Не подключено</div></div>\n<div class=\"sidefoot\">GlowRush · Ташкент (UTC+5)</div>\n</aside><main class=\"main\">\n<div class=\"top\"><div class=\"crumb\">GlowRush / <span id=\"crumb\">Студия публикаций</span></div>\n<div class=\"notification-wrap\">\n  <button id=\"notificationToggle\" class=\"notification-toggle\" type=\"button\" aria-label=\"Уведомления\" aria-expanded=\"false\">🔔<span id=\"notificationBadge\" hidden>0</span></button>\n  <div id=\"notificationPanel\" class=\"notification-panel\" hidden>\n    <div class=\"notification-panel-head\"><div><b>Уведомления</b><div id=\"notificationCountText\" class=\"sub\">Нет новых событий</div></div><button id=\"notificationMarkAll\" class=\"link\" type=\"button\">Прочитать все</button></div>\n    <div id=\"notificationList\" class=\"notification-list\"><div class=\"notification-empty\">Уведомлений пока нет.</div></div>\n    <div class=\"notification-panel-foot\"><button id=\"notificationViewActivity\" class=\"link\" type=\"button\">Открыть журнал действий →</button></div>\n  </div>\n</div>\n<span class=\"chip\">Instagram · @glowrush.uz</span><button id=\"trialToggle\" class=\"trial-toggle\" type=\"button\">▷ Пробный режим</button><span class=\"install-slot\"></span></div>\n<section id=\"createView\">\n<div class=\"head\"><div class=\"eyebrow\">SOCIAL WORKSPACE</div><h1>Студия публикаций</h1><p>Планируйте, редактируйте и проверяйте контент GlowRush в одном месте.</p></div><div id=\"trialBanner\" class=\"trial-banner\" hidden><span>✦</span><div><b>Пробный режим включён</b>Все действия выполняются только в этом браузере. Фото и видео не загружаются в Cloudflare, публикации не отправляются в Instagram. Данные демо очищаются при выходе или перезагрузке.</div></div>\n<div class=\"stats\"><div class=\"stat\"><label>Всего публикаций</label><strong id=\"metricTotal\">—</strong></div><div class=\"stat\"><label>Опубликовано</label><strong id=\"metricPublished\">—</strong></div><div class=\"stat\"><label>Запланировано</label><strong id=\"metricScheduled\">—</strong></div></div>\n<div class=\"layout\"><section class=\"card\"><div class=\"cardhead\"><div><b id=\"editorTitle\">Новая публикация</b><div class=\"sub\">Фото, Reels, подпись и расписание</div></div><div class=\"switch\"><button id=\"photoTab\" class=\"active\" type=\"button\">Фото</button><button id=\"reelTab\" type=\"button\">Reels</button></div></div>\n<div class=\"body\">\n<div class=\"group\"><div class=\"label\"><span id=\"mediaLabel\">Изображение</span><span class=\"hint\" id=\"mediaLimit\">JPEG · PNG · WEBP · до 50 МБ</span></div>\n<label class=\"upload\" id=\"dropZone\" for=\"imageFile\"><div><div class=\"ico\" id=\"uploadIcon\">↑</div><b id=\"uploadTitle\">Перетащите фото сюда</b><small id=\"uploadNote\">или нажмите, чтобы выбрать файл с устройства</small></div><input id=\"imageFile\" type=\"file\" accept=\"image/jpeg,image/png,image/webp,image/avif\"></label>\n<input id=\"videoFile\" type=\"file\" accept=\"video/mp4,video/quicktime,.mp4,.mov\" hidden>\n<img id=\"imagePreview\" class=\"media\" alt=\"Предпросмотр фото\"><video id=\"videoPreview\" class=\"media\" controls playsinline></video><div id=\"mediaInfo\" class=\"tags\"></div><div id=\"progressWrap\" hidden style=\"margin-top:10px\"><progress id=\"progress\" max=\"100\" value=\"0\" style=\"width:100%;accent-color:#d43d83\"></progress><div id=\"progressText\" class=\"hint\"></div></div>\n</div>\n<div class=\"group\"><div class=\"label\"><label for=\"caption\">Текст публикации</label><span class=\"hint\">До 2 200 символов</span></div><textarea id=\"caption\" class=\"field caption\" maxlength=\"2200\" placeholder=\"Расскажите о продукте, его преимуществах и особенностях…\"></textarea><div class=\"split\"><button id=\"addHashtags\" class=\"link\" type=\"button\">＋ Хештеги GlowRush</button><span class=\"counter\"><span id=\"count\">0</span>/2200</span></div></div>\n<div class=\"schedule\"><div class=\"group\" style=\"margin:0\"><div class=\"label\"><label for=\"when\">Запланировать публикацию</label><span class=\"hint\">необязательно</span></div><input id=\"when\" class=\"field\" type=\"datetime-local\"><div class=\"timezone\">Время по Ташкенту (UTC+5). Оставьте пустым, чтобы сохранить черновик.</div></div></div>\n<div class=\"actions\"><button id=\"publish\" class=\"btn primary\" type=\"button\">↗ &nbsp;Опубликовать сейчас</button><button id=\"save\" class=\"btn secondary\" type=\"button\">Сохранить / запланировать</button><button id=\"cancelEdit\" class=\"btn secondary\" type=\"button\" hidden>Отменить редактирование</button></div>\n<div id=\"status\" class=\"status\"><b>i</b><span>Сначала подключите аккаунт, затем выберите файл.</span></div>\n</div></section>\n<section class=\"card preview\"><div class=\"cardhead\"><div><b>Предпросмотр</b><div class=\"sub\">Вид публикации в Instagram</div></div><span class=\"hint\">LIVE PREVIEW</span></div><div class=\"previewbody\"><div class=\"insta\"><div class=\"instahead\"><div class=\"instaavatar\">G</div><div><div class=\"instauser\">glowrush.uz</div><div class=\"location\">GlowRush Beauty</div></div><div class=\"dots\">•••</div></div><div class=\"instamedia\"><img id=\"feedImage\" alt=\"\"><video id=\"feedVideo\" muted playsinline></video><div class=\"placeholder\" id=\"emptyPreview\"><strong>✧</strong>Ваше фото или видео появится здесь</div></div><div class=\"instaicons\">♡ ◯ ➤</div><div class=\"instacaption\"><b>glowrush.uz</b><span id=\"previewCaption\">Текст публикации будет отображаться здесь…</span></div></div><div class=\"previewhint\">Предпросмотр приблизительный. Итоговый вид зависит от формата медиа.</div></div></section></div>\n</section>\n<section id=\"historyView\"><div class=\"head\"><div class=\"eyebrow\">PUBLISHING ACTIVITY</div><h1>Контент-план</h1><p>Черновики, запланированные и опубликованные материалы.</p></div><div class=\"historycard\"><div class=\"historyhead\"><div><b>Управление публикациями</b><div class=\"sub\">Редактируйте расписание, дублируйте материалы или удаляйте черновики и запланированные посты.</div></div><div><button id=\"refreshHistory\" class=\"btn secondary\" type=\"button\">↻ Обновить</button></div></div><div class=\"historytools\"><input id=\"historySearch\" class=\"field\" type=\"search\" placeholder=\"Поиск по подписи…\"><select id=\"historyFilter\" class=\"field\"><option value=\"all\">Все статусы</option><option value=\"scheduled\">Запланировано</option><option value=\"draft\">Черновики</option><option value=\"publishing\">Публикуется</option><option value=\"published\">Опубликовано</option><option value=\"failed\">Ошибки</option></select><select id=\"historyType\" class=\"field\"><option value=\"all\">Фото и Reels</option><option value=\"image\">Только фото</option><option value=\"reel\">Только Reels</option></select></div><div id=\"historyList\" class=\"historylist\"><div class=\"empty\"><b>История пока не загружена</b>Подключите аккаунт и обновите список.</div></div></div></section>\n<section id=\"calendarView\" style=\"display:none\"><div class=\"head\"><div class=\"eyebrow\">GLOWRUSH CONTENT PLANNER</div><h1>Календарь публикаций</h1><p>Планируйте контент по дням. Все даты отображаются по времени Ташкента (UTC+5).</p></div><div class=\"calendar-card\"><div class=\"calendar-toolbar\"><div><b id=\"calendarMonth\">—</b><div class=\"sub\">Публикации и запланированные материалы · Ташкент (UTC+5)</div></div><div class=\"calendar-toolbar-tools\"><div class=\"calendar-view-switch\" role=\"group\" aria-label=\"Режим календаря\"><button id=\"calendarMonthMode\" class=\"active\" type=\"button\">Месяц</button><button id=\"calendarWeekMode\" type=\"button\">Неделя</button><button id=\"calendarDayMode\" type=\"button\">День</button></div><div class=\"calendar-controls\"><button id=\"calendarPrev\" class=\"btn secondary\" type=\"button\" aria-label=\"Предыдущий период\">←</button><button id=\"calendarToday\" class=\"btn secondary\" type=\"button\">Сегодня</button><button id=\"calendarNext\" class=\"btn secondary\" type=\"button\" aria-label=\"Следующий период\">→</button></div></div></div><div id=\"calendarWeekdays\" class=\"calendar-weekdays\"><span>Пн</span><span>Вт</span><span>Ср</span><span>Чт</span><span>Пт</span><span>Сб</span><span>Вс</span></div><div class=\"calendar-scroll\"><div id=\"calendarGrid\" class=\"calendar-grid\"></div></div></div><div class=\"calendar-legend\"><span><i class=\"dot draft\"></i>Черновик</span><span><i class=\"dot scheduled\"></i>Запланировано</span><span><i class=\"dot publishing\"></i>Публикуется</span><span><i class=\"dot published\"></i>Опубликовано</span><span><i class=\"dot failed\"></i>Ошибка</span><span><i class=\"dot unknown\"></i>Нужна проверка</span><span id=\"calendarCount\"></span></div><div class=\"calendar-hint\">На компьютере перетащите черновик или запланированную публикацию на нужную дату или час. На телефоне откройте материал, чтобы изменить расписание.</div></section>\n\n\n<section id=\"gridView\" style=\"display:none\">\n  <div class=\"head\"><div class=\"eyebrow\">GLOWRUSH PROFILE PREVIEW</div><h1>Instagram Grid Preview</h1><p>Сравните текущую сетку @glowrush.uz с прогнозом после выхода запланированных публикаций.</p></div>\n  <div class=\"grid-preview-card\">\n    <div class=\"grid-preview-toolbar\">\n      <div class=\"grid-preview-modes\" role=\"group\" aria-label=\"Режим сетки\">\n        <button id=\"gridCurrentMode\" class=\"active\" type=\"button\">Текущий профиль</button>\n        <button id=\"gridPlannedMode\" type=\"button\">Будущий профиль</button>\n      </div>\n      <label id=\"gridDraftToggleWrap\" class=\"grid-draft-toggle\"><input id=\"gridIncludeDrafts\" type=\"checkbox\"> Включить черновики</label>\n      <button id=\"gridRefresh\" class=\"btn secondary\" type=\"button\">↻ Обновить</button>\n    </div>\n    <div class=\"grid-preview-summary\"><div><b id=\"gridPreviewTitle\">Текущая сетка</b><span id=\"gridPreviewDescription\">Последние публикации Instagram</span></div><span id=\"gridPreviewCount\">—</span></div>\n    <div id=\"gridPreviewMessage\" class=\"grid-preview-message\">Подключите аккаунт администратора, чтобы загрузить сетку профиля.</div>\n    <div id=\"instagramGrid\" class=\"instagram-grid\"></div>\n    <div id=\"gridPreviewNote\" class=\"grid-preview-note\">Предпросмотр планируемой последовательности. Закреплённые публикации Instagram могут менять фактический порядок отображения.</div>\n  </div>\n</section>\n\n\n<section id=\"captionAiView\" style=\"display:none\">\n  <div class=\"head\"><div class=\"eyebrow\">GLOWRUSH COPY STUDIO</div><h1>AI Caption Assistant</h1><p>Создавайте подписи и хештеги для Instagram на узбекском, русском и английском.</p></div>\n  <div class=\"caption-ai-layout\">\n    <section class=\"caption-ai-card\">\n      <div class=\"caption-ai-card-head\"><div><b>Информация о продукте</b><div class=\"sub\">AI использует только факты, которые Вы укажете ниже.</div></div><span class=\"caption-ai-mark\">✧ AI</span></div>\n      <div class=\"caption-ai-form\">\n        <div class=\"group\"><div class=\"label\"><label for=\"aiProductName\">Название продукта</label><span class=\"hint\">до 120 символов</span></div><input id=\"aiProductName\" class=\"field\" maxlength=\"120\" placeholder=\"Например, Medicube Collagen Night Wrapping Mask\"></div>\n        <div class=\"group\"><div class=\"label\"><label for=\"aiProductDetails\">Описание и подтверждённые особенности</label><span class=\"hint\">до 1 500 символов</span></div><textarea id=\"aiProductDetails\" class=\"field ai-details\" maxlength=\"1500\" placeholder=\"Для чего продукт, его текстура, состав или особенности — только известная информация.\"></textarea></div>\n        <div class=\"caption-ai-options\">\n          <div class=\"group\"><div class=\"label\"><label for=\"aiLanguage\">Язык</label></div><select id=\"aiLanguage\" class=\"field\"><option value=\"uz\">O‘zbekcha (lotin)</option><option value=\"ru\" selected>Русский</option><option value=\"en\">English</option></select></div>\n          <div class=\"group\"><div class=\"label\"><label for=\"aiFormat\">Формат Instagram</label></div><select id=\"aiFormat\" class=\"field\"><option value=\"feed\">Пост в ленте</option><option value=\"reel\">Reels</option><option value=\"story\">Story</option></select></div>\n          <div class=\"group\"><div class=\"label\"><label for=\"aiTone\">Стиль текста</label></div><select id=\"aiTone\" class=\"field\"><option value=\"warm\">Дружелюбный</option><option value=\"premium\">Премиальный</option><option value=\"expert\">Экспертный</option><option value=\"playful\">Лёгкий и живой</option><option value=\"minimal\">Минималистичный</option></select></div>\n          <div class=\"group\"><div class=\"label\"><label for=\"aiAudience\">Целевая аудитория</label><span class=\"hint\">необязательно</span></div><input id=\"aiAudience\" class=\"field\" maxlength=\"200\" placeholder=\"Например, любители корейского ухода\"></div>\n        </div>\n        <div class=\"group\"><div class=\"label\"><label for=\"aiCallToAction\">Призыв к действию</label><span class=\"hint\">необязательно</span></div><input id=\"aiCallToAction\" class=\"field\" maxlength=\"160\" placeholder=\"Например, Напишите нам в Direct\"></div>\n        <div class=\"caption-ai-actions\"><button id=\"aiGenerateCaption\" class=\"btn primary\" type=\"button\">✧ Создать подпись</button><span class=\"caption-ai-hint\">Генерация выполняется на сервере через Workers AI.</span></div>\n        <div id=\"aiCaptionMessage\" class=\"caption-ai-message\">Укажите продукт и факты о нём, затем создайте подпись.</div>\n      </div>\n    </section>\n    <section class=\"caption-ai-card caption-ai-result-card\">\n      <div class=\"caption-ai-card-head\"><div><b>Результат</b><div class=\"sub\">Текст можно отредактировать перед использованием.</div></div><span class=\"caption-ai-sparkle\">✧</span></div>\n      <div class=\"caption-ai-result\" id=\"aiCaptionResultPanel\">\n        <div class=\"caption-ai-placeholder\"><strong>✧</strong><span>Здесь появятся подпись и подходящие хештеги.</span></div>\n      </div>\n      <div class=\"caption-ai-result-actions\" id=\"aiCaptionActions\" hidden>\n        <button id=\"aiCopyCaption\" class=\"btn secondary\" type=\"button\">Копировать</button>\n        <button id=\"aiInsertCaption\" class=\"btn primary\" type=\"button\">Вставить в редактор</button>\n      </div>\n      <div class=\"caption-ai-disclaimer\">Проверяйте состав, характеристики и любые рекламные утверждения по карточке товара. AI не подтверждает медицинские или клинические свойства косметики.</div>\n    </section>\n  </div>\n</section>\n\n\n<section id=\"plannerView\" style=\"display:none\">\n  <div class=\"head\"><div class=\"eyebrow\">GLOWRUSH CONTENT PLANNING</div><h1>Carousel & Stories Planner</h1><p>Собирайте слайды из медиатеки, меняйте порядок и задавайте плановую дату.</p></div>\n  <div class=\"planner-notice\"><b>Планирование, не автопубликация.</b> Карусели и Stories сохраняются отдельно. Пока для публикации откройте план и выполните её вручную в Instagram. Автоматическая отправка этих форматов отключена.</div>\n  <div class=\"planner-toolbar\">\n    <div><b>Ваши планы</b><div class=\"sub\">Карусель: 2–10 фотографий · Story: одно фото или видео</div></div>\n    <div class=\"planner-toolbar-actions\"><button id=\"plannerNewCarousel\" class=\"btn primary\" type=\"button\">＋ Карусель</button><button id=\"plannerNewStory\" class=\"btn secondary\" type=\"button\">＋ Story</button></div>\n  </div>\n  <section id=\"plannerEditor\" class=\"planner-card\" hidden>\n    <div class=\"planner-card-head\"><div><b id=\"plannerEditorTitle\">Новая карусель</b><div class=\"sub\">Выберите медиафайлы и расположите их в нужной последовательности.</div></div><button id=\"plannerCancel\" class=\"btn secondary\" type=\"button\">Закрыть</button></div>\n    <div class=\"planner-form\">\n      <div class=\"planner-form-grid\">\n        <div class=\"group\"><div class=\"label\"><label for=\"plannerType\">Тип материала</label></div><select id=\"plannerType\" class=\"field\"><option value=\"carousel\">Карусель</option><option value=\"story\">Story</option></select></div>\n        <div class=\"group\"><div class=\"label\"><label for=\"plannerTitle\">Название плана</label></div><input id=\"plannerTitle\" class=\"field\" maxlength=\"120\" placeholder=\"Например, 5 преимуществ сыворотки\"></div>\n        <div class=\"group\"><div class=\"label\"><label for=\"plannerDate\">Плановая дата</label><span class=\"hint\">необязательно</span></div><input id=\"plannerDate\" class=\"field\" type=\"datetime-local\"></div>\n      </div>\n      <div class=\"group\"><div class=\"label\"><label for=\"plannerCaption\">Подпись / текст Story</label><span class=\"hint\">до 2 200 символов</span></div><textarea id=\"plannerCaption\" class=\"field planner-caption\" maxlength=\"2200\" placeholder=\"Подпись для карусели или текстовый сценарий Story…\"></textarea></div>\n      <div class=\"planner-media-heading\"><div><b>Медиатека</b><div class=\"sub\" id=\"plannerMediaHint\">Выберите от 2 до 10 фотографий.</div></div><button id=\"plannerRefreshMedia\" class=\"link\" type=\"button\">↻ Обновить файлы</button></div>\n      <div id=\"plannerMediaPicker\" class=\"planner-media-picker\"></div>\n      <div class=\"planner-selected-heading\"><b>Выбранный порядок</b><span id=\"plannerSelectedCount\" class=\"sub\">0 файлов</span></div>\n      <div id=\"plannerSelectedMedia\" class=\"planner-selected-media\"></div>\n      <div class=\"planner-editor-actions\"><button id=\"plannerSave\" class=\"btn primary\" type=\"button\">Сохранить план</button><span id=\"plannerEditorMessage\" class=\"sub\">Файлы остаются в медиатеке; здесь сохраняются только ссылки на них.</span></div>\n    </div>\n  </section>\n  <div id=\"plannerItemsMessage\" class=\"planner-items-message\">Подключите аккаунт администратора, чтобы открыть планировщик.</div>\n  <div id=\"plannerItemsList\" class=\"planner-items-grid\"></div>\n</section>\n\n<section id=\"activityView\" style=\"display:none\">\n  <div class=\"head\"><div class=\"eyebrow\">ADMIN ACTIVITY</div><h1>Журнал действий</h1><p>История ключевых операций. Общий административный ключ не позволяет достоверно определить конкретного администратора.</p></div>\n  <div class=\"activity-card\">\n    <div class=\"activity-toolbar\"><div><b>Последние события</b><div class=\"sub\">Сохраняются тип операции и технические метаданные без текста подписей и секретов.</div></div><div class=\"activity-toolbar-actions\"><button id=\"refreshActivity\" class=\"btn secondary\" type=\"button\">↻ Обновить</button><button id=\"activityLoadMore\" class=\"btn secondary\" type=\"button\" hidden>Загрузить ещё</button></div></div>\n    <div id=\"activityMessage\" class=\"activity-message\">Подключите аккаунт администратора, чтобы открыть журнал.</div>\n    <div id=\"activityList\" class=\"activity-list\"></div>\n  </div>\n</section>\n<section id=\"analyticsView\" style=\"display:none\">\n  <div class=\"head\"><div class=\"eyebrow\">GLOWRUSH PERFORMANCE</div><h1>Instagram Analytics</h1><p>Охват, просмотры и эффективность контента аккаунта @glowrush.uz.</p></div>\n  <div class=\"analytics-toolbar\">\n    <div><div class=\"label\" style=\"margin-bottom:5px\">Период отчёта</div><div class=\"analytics-ranges\"><button type=\"button\" data-analytics-days=\"7\">7 дней</button><button type=\"button\" data-analytics-days=\"30\" class=\"active\">30 дней</button><button type=\"button\" data-analytics-days=\"90\">90 дней</button></div></div>\n    <div style=\"display:flex;align-items:center;gap:10px\"><span class=\"analytics-updated\" id=\"analyticsUpdated\">Данные ещё не загружены</span><button class=\"btn secondary\" id=\"refreshAnalytics\" type=\"button\">↻ Обновить</button></div>\n  </div>\n  <div class=\"analytics-grid\">\n    <div class=\"analytics-stat\"><label>Охват аккаунта</label><strong id=\"analyticsReach\">—</strong><small>Уникальные аккаунты за период</small></div>\n    <div class=\"analytics-stat\"><label>Просмотры</label><strong id=\"analyticsViews\">—</strong><small>Все воспроизведения и показы</small></div>\n    <div class=\"analytics-stat\"><label>Вовлечённые аккаунты</label><strong id=\"analyticsEngaged\">—</strong><small>Аккаунты, взаимодействовавшие с контентом</small></div>\n    <div class=\"analytics-stat\"><label>Взаимодействия</label><strong id=\"analyticsInteractions\">—</strong><small>Лайки, комментарии и другие действия</small></div>\n    <div class=\"analytics-stat\"><label>Подписчики</label><strong id=\"analyticsFollowers\">—</strong><small>Текущее число подписчиков профиля</small></div>\n    <div class=\"analytics-stat\"><label>Публикации в профиле</label><strong id=\"analyticsMediaCount\">—</strong><small>Текущий объём контента</small></div>\n    <div class=\"analytics-stat\"><label>Просмотры профиля</label><strong id=\"analyticsProfileViews\">—</strong><small>За выбранный период</small></div>\n    <div class=\"analytics-stat\"><label>Переходы на сайт</label><strong id=\"analyticsWebsiteClicks\">—</strong><small>За выбранный период</small></div>\n    <div class=\"analytics-stat\"><label>Переходы по ссылкам</label><strong id=\"analyticsProfileLinks\">—</strong><small>За выбранный период</small></div>\n  </div>\n  <div class=\"analytics-panels\">\n    <section class=\"analytics-panel\">\n      <div class=\"analytics-panel-head\"><b>Динамика за период</b><span class=\"sub\">По дням · Ташкент</span></div>\n      <div class=\"analytics-chart-wrap\"><div id=\"analyticsTrend\" class=\"analytics-chart\"></div><div class=\"analytics-chart-legend\"><span><i class=\"analytics-swatch views\"></i>Просмотры</span><span><i class=\"analytics-swatch reach\"></i>Охват</span></div></div>\n      <div id=\"analyticsAccountMessage\" class=\"analytics-message\">Подключите аккаунт администратора, чтобы загрузить Insights.</div>\n      <div id=\"analyticsHistoryStatus\" class=\"analytics-history-message\"></div>\n    </section>\n    <section class=\"analytics-panel\">\n      <div class=\"analytics-panel-head\"><b>Лучшие публикации</b><span class=\"sub\">По взаимодействиям</span></div>\n      <div id=\"analyticsTopPosts\" class=\"analytics-content\"><div class=\"analytics-message\">Данные ещё не загружены.</div></div>\n    </section>\n  </div>\n  <div id=\"analyticsContentError\"></div>\n</section>\n\n\n<section id=\"mediaView\" style=\"display:none\">\n  <div class=\"head\"><div class=\"eyebrow\">GLOWRUSH ASSET LIBRARY</div><h1>Медиатека</h1><p>Фотографии и видео из R2. Файлы, используемые публикациями, защищены от удаления.</p></div>\n  <div class=\"media-library-card\">\n    <div class=\"media-library-toolbar\">\n      <input id=\"mediaSearch\" class=\"field\" type=\"search\" placeholder=\"Поиск по названию и тегам…\">\n      <select id=\"mediaTypeFilter\" class=\"field\"><option value=\"all\">Все файлы</option><option value=\"image\">Фотографии</option><option value=\"video\">Видео</option></select>\n      <select id=\"mediaFolderFilter\" class=\"field\"><option value=\"all\">Все папки</option><option value=\"unfiled\">Без папки</option></select>\n      <label class=\"media-favorite-filter\"><input id=\"mediaFavoritesOnly\" type=\"checkbox\"> Только избранное</label>\n      <button id=\"mediaRefresh\" class=\"btn secondary\" type=\"button\">↻ Обновить</button>\n      <button id=\"mediaCreateFolder\" class=\"btn primary\" type=\"button\">＋ Папка</button>\n    </div>\n    <div id=\"mediaFolderChips\" class=\"media-folder-chips\"></div>\n    <div id=\"mediaLibraryMessage\" class=\"media-library-message\">Подключите аккаунт администратора, чтобы открыть медиатеку.</div>\n    <div id=\"mediaGrid\" class=\"media-grid\"></div>\n    <div id=\"mediaMoreWrap\" class=\"media-more-wrap\" hidden><button id=\"mediaMore\" class=\"btn secondary\" type=\"button\">Загрузить ещё</button></div>\n    <div class=\"media-library-footer\"><span>Новые фотографии и Reels автоматически появляются здесь после загрузки через редактор публикаций.</span><button id=\"mediaOpenComposer\" class=\"link\" type=\"button\">Добавить фото / видео через редактор →</button></div>\n  </div>\n</section>\n\n\n<section id=\"growthView\" style=\"display:none\">\n  <div class=\"head\"><div class=\"eyebrow\">GLOWRUSH GROWTH WORKSPACE</div><h1>Growth Hub</h1><p>Команда, согласование, AI-контент, кампании и аналитика расписания — внутри GlowRush Social.</p></div>\n  <div id=\"growthMessage\" class=\"growth-message\">Подключите администратора, чтобы загрузить Growth Hub.</div>\n  <div class=\"growth-grid\">\n    <section class=\"growth-card\">\n      <div class=\"growth-card-head\"><div><b>AI Content Studio</b><div class=\"sub\">Идеи для постов, Reels и Stories на основе реального каталога GlowRush.</div></div></div>\n      <div class=\"growth-card-body\">\n        <div class=\"growth-field\"><label class=\"label\" for=\"growthCatalogSearch\">Найти товар в каталоге GlowRush</label><div class=\"growth-inline\"><input id=\"growthCatalogSearch\" class=\"field\" type=\"search\" placeholder=\"Название товара, бренд…\"><button id=\"growthCatalogSearchBtn\" class=\"btn secondary\" type=\"button\">Найти</button></div><div id=\"growthCatalogResults\" class=\"growth-list\"></div></div>\n        <div id=\"growthSelectedProduct\" class=\"growth-selected\" hidden></div>\n        <div class=\"growth-field\"><label class=\"label\" for=\"growthIdeaLanguage\">Язык</label><select id=\"growthIdeaLanguage\" class=\"field\"><option value=\"ru\">Русский</option><option value=\"uz\">O‘zbekcha</option><option value=\"en\">English</option></select></div>\n        <div class=\"growth-field\"><label class=\"label\" for=\"growthAudience\">Целевая аудитория</label><input id=\"growthAudience\" class=\"field\" maxlength=\"200\" placeholder=\"Например, уход для чувствительной кожи\"></div>\n        <div class=\"growth-field\"><label class=\"label\" for=\"growthGoal\">Цель кампании</label><input id=\"growthGoal\" class=\"field\" maxlength=\"200\" placeholder=\"Например, познакомить с новой сывороткой\"></div>\n        <div class=\"growth-field\"><label class=\"label\" for=\"growthSeason\">Сезонный контекст</label><input id=\"growthSeason\" class=\"field\" maxlength=\"200\" placeholder=\"Например, зимний уход\"></div>\n        <button id=\"growthGenerateIdeas\" class=\"btn primary\" type=\"button\">✧ Создать 6 идей</button>\n        <div id=\"growthIdeasMessage\" class=\"growth-muted\">Выберите товар из каталога или укажите название и факты.</div>\n        <div id=\"growthIdeasList\" class=\"growth-list\"></div>\n        <div class=\"growth-ai-caption\">\n          <div class=\"growth-card-head\" style=\"padding:12px 0 8px;border-bottom:0\"><div><b>Готовая подпись для публикации</b><div class=\"sub\">На основе выбранной карточки товара из каталога GlowRush.</div></div></div>\n          <div class=\"growth-two\">\n            <div class=\"growth-field\"><label class=\"label\" for=\"growthCaptionFormat\">Формат</label><select id=\"growthCaptionFormat\" class=\"field\"><option value=\"feed\">Instagram Feed</option><option value=\"reel\">Reels</option><option value=\"story\">Stories</option></select></div>\n            <div class=\"growth-field\"><label class=\"label\" for=\"growthCaptionTone\">Тон</label><select id=\"growthCaptionTone\" class=\"field\"><option value=\"warm\">Тёплый</option><option value=\"premium\">Premium</option><option value=\"expert\">Экспертный</option><option value=\"playful\">Игривый</option><option value=\"minimal\">Минималистичный</option></select></div>\n          </div>\n          <div class=\"growth-field\"><label class=\"label\" for=\"growthCaptionDetails\">Дополнительные подтверждённые факты (необязательно)</label><textarea id=\"growthCaptionDetails\" class=\"field\" rows=\"2\" maxlength=\"1000\" placeholder=\"Добавляйте только факты, которые Вы можете подтвердить.\"></textarea></div>\n          <div class=\"growth-field\"><label class=\"label\" for=\"growthCaptionCTA\">Призыв к действию (необязательно)</label><input id=\"growthCaptionCTA\" class=\"field\" maxlength=\"160\" placeholder=\"Например, посмотрите товар в каталоге\"></div>\n          <button id=\"growthGenerateCaption\" class=\"btn primary\" type=\"button\">✧ Создать готовую подпись</button>\n          <div id=\"growthCaptionMessage\" class=\"growth-muted\">Сначала выберите товар в каталоге. AI использует его актуальное публичное описание.</div>\n          <div id=\"growthCaptionResult\" class=\"growth-list\"></div>\n        </div>\n      </div>\n    </section>\n\n    <section class=\"growth-card\">\n      <div class=\"growth-card-head\"><div><b>Команда и доступы</b><div class=\"sub\">Индивидуальные ключи, роли и отзыв доступа.</div></div><button id=\"growthRefreshTeam\" class=\"btn secondary\" type=\"button\">↻</button></div>\n      <div class=\"growth-card-body\">\n        <div class=\"growth-field\"><label class=\"label\" for=\"growthMemberName\">Имя сотрудника</label><input id=\"growthMemberName\" class=\"field\" maxlength=\"80\" placeholder=\"Имя\"></div>\n        <div class=\"growth-field\"><label class=\"label\" for=\"growthMemberEmail\">Email (необязательно)</label><input id=\"growthMemberEmail\" class=\"field\" type=\"email\" maxlength=\"160\" placeholder=\"name@example.com\"></div>\n        <div class=\"growth-field\"><label class=\"label\" for=\"growthMemberRole\">Роль</label><select id=\"growthMemberRole\" class=\"field\"><option value=\"editor\">Контент-менеджер — создаёт материалы</option><option value=\"approver\">Согласующий — одобряет публикации</option><option value=\"admin\">Администратор — управляет студией</option><option value=\"viewer\">Наблюдатель — только просмотр</option></select></div>\n        <button id=\"growthCreateMember\" class=\"btn primary\" type=\"button\">＋ Добавить сотрудника</button>\n        <div id=\"growthMemberSecret\" class=\"growth-secret\" hidden></div>\n        <div id=\"growthTeamList\" class=\"growth-list\"></div>\n      </div>\n    </section>\n\n    <section class=\"growth-card\">\n      <div class=\"growth-card-head\"><div><b>Согласование публикаций</b><div class=\"sub\">Материалы сотрудников до одобрения не попадут в Cron-публикацию.</div></div><button id=\"growthRefreshApprovals\" class=\"btn secondary\" type=\"button\">↻</button></div>\n      <div class=\"growth-card-body\"><div id=\"growthApprovalList\" class=\"growth-list\"></div></div>\n    </section>\n\n    <section class=\"growth-card\">\n      <div class=\"growth-card-head\"><div><b>Campaign Manager</b><div class=\"sub\">Кампании и привязка существующих публикаций.</div></div><button id=\"growthRefreshCampaigns\" class=\"btn secondary\" type=\"button\">↻</button></div>\n      <div class=\"growth-card-body\">\n        <div class=\"growth-field\"><label class=\"label\" for=\"growthCampaignName\">Название кампании</label><input id=\"growthCampaignName\" class=\"field\" maxlength=\"120\" placeholder=\"Например, Winter Skin Routine\"></div>\n        <div class=\"growth-field\"><label class=\"label\" for=\"growthCampaignGoal\">Цель</label><input id=\"growthCampaignGoal\" class=\"field\" maxlength=\"500\" placeholder=\"Запуск новинки, узнаваемость бренда…\"></div>\n        <div class=\"growth-two\">\n          <div class=\"growth-field\"><label class=\"label\" for=\"growthCampaignStart\">Начало</label><input id=\"growthCampaignStart\" class=\"field\" type=\"datetime-local\"></div>\n          <div class=\"growth-field\"><label class=\"label\" for=\"growthCampaignEnd\">Окончание</label><input id=\"growthCampaignEnd\" class=\"field\" type=\"datetime-local\"></div>\n        </div>\n        <div class=\"growth-field\"><label class=\"label\" for=\"growthCampaignBudget\">Бюджет, UZS</label><input id=\"growthCampaignBudget\" class=\"field\" type=\"number\" min=\"0\" step=\"1\" placeholder=\"Необязательно\"></div>\n        <button id=\"growthCreateCampaign\" class=\"btn primary\" type=\"button\">＋ Создать кампанию</button>\n        <div id=\"growthCampaignList\" class=\"growth-list\"></div>\n      </div>\n    </section>\n\n    <section class=\"growth-card\">\n      <div class=\"growth-card-head\"><div><b>Hashtag Library</b><div class=\"sub\">Сохраняйте тематические наборы и копируйте их для контента.</div></div><button id=\"growthRefreshHashtags\" class=\"btn secondary\" type=\"button\">↻</button></div>\n      <div class=\"growth-card-body\">\n        <div class=\"growth-field\"><label class=\"label\" for=\"growthHashtagName\">Название набора</label><input id=\"growthHashtagName\" class=\"field\" maxlength=\"100\" placeholder=\"K-Beauty / Hydration\"></div>\n        <div class=\"growth-field\"><label class=\"label\" for=\"growthHashtagCategory\">Категория</label><input id=\"growthHashtagCategory\" class=\"field\" maxlength=\"80\" placeholder=\"Уход за кожей\"></div>\n        <div class=\"growth-field\"><label class=\"label\" for=\"growthHashtagTags\">Хештеги</label><textarea id=\"growthHashtagTags\" class=\"field\" rows=\"3\" placeholder=\"#GlowRush #KBeauty #Skincare\"></textarea></div>\n        <button id=\"growthCreateHashtags\" class=\"btn primary\" type=\"button\">Сохранить набор</button>\n        <div id=\"growthHashtagList\" class=\"growth-list\"></div>\n      </div>\n    </section>\n\n    <section class=\"growth-card\">\n      <div class=\"growth-card-head\"><div><b>Competitor Tracker</b><div class=\"sub\">Ручные наблюдения за публичными профилями и постами. Без скрытого сбора данных.</div></div><button id=\"growthRefreshCompetitors\" class=\"btn secondary\" type=\"button\">↻</button></div>\n      <div class=\"growth-card-body\">\n        <div class=\"growth-two\">\n          <div class=\"growth-field\"><label class=\"label\" for=\"growthCompetitorPlatform\">Платформа</label><select id=\"growthCompetitorPlatform\" class=\"field\"><option value=\"instagram\">Instagram</option><option value=\"facebook\">Facebook</option><option value=\"threads\">Threads</option></select></div>\n          <div class=\"growth-field\"><label class=\"label\" for=\"growthCompetitorHandle\">Публичный профиль</label><input id=\"growthCompetitorHandle\" class=\"field\" maxlength=\"50\" placeholder=\"@brand\"></div>\n        </div>\n        <div class=\"growth-field\"><label class=\"label\" for=\"growthCompetitorUrl\">Ссылка на профиль</label><input id=\"growthCompetitorUrl\" class=\"field\" type=\"url\" placeholder=\"https://…\"></div>\n        <div class=\"growth-field\"><label class=\"label\" for=\"growthCompetitorNotes\">Заметки</label><input id=\"growthCompetitorNotes\" class=\"field\" maxlength=\"1000\" placeholder=\"Позиционирование, визуальный стиль…\"></div>\n        <button id=\"growthCreateCompetitor\" class=\"btn primary\" type=\"button\">＋ Добавить профиль</button>\n        <div id=\"growthCompetitorList\" class=\"growth-list\"></div>\n      </div>\n    </section>\n\n    <section class=\"growth-card\">\n      <div class=\"growth-card-head\"><div><b>Smart Scheduling</b><div class=\"sub\">Время на основе фактической истории публикаций GlowRush.</div></div><button id=\"growthRefreshSchedule\" class=\"btn secondary\" type=\"button\">↻</button></div>\n      <div class=\"growth-card-body\"><div id=\"growthScheduleSummary\" class=\"growth-muted\">Недостаточно данных для оценки.</div><div id=\"growthScheduleList\" class=\"growth-list\"></div></div>\n    </section>\n\n    <section class=\"growth-card\">\n      <div class=\"growth-card-head\"><div><b>Content Recycling</b><div class=\"sub\">Создание нового черновика на основе успешной публикации. Исходный пост не меняется.</div></div><button id=\"growthRefreshRecycling\" class=\"btn secondary\" type=\"button\">↻</button></div>\n      <div class=\"growth-card-body\"><div id=\"growthRecycleList\" class=\"growth-list\"></div></div>\n    </section>\n\n    <section class=\"growth-card\">\n      <div class=\"growth-card-head\"><div><b>Интеграции и платформы</b><div class=\"sub\">Статус подключений и проверка доступности Telegram.</div></div><button id=\"growthRefreshIntegrations\" class=\"btn secondary\" type=\"button\">↻</button></div>\n      <div class=\"growth-card-body\"><div id=\"growthIntegrationSummary\" class=\"growth-muted\">Проверяем интеграции…</div><div id=\"growthChannelList\" class=\"growth-list\"></div><button id=\"growthTestTelegram\" class=\"btn secondary\" type=\"button\">Отправить тест в Telegram</button></div>\n    </section>\n  </div>\n</section>\n\n</main></div><div id=\"toast\" class=\"toast\"></div>\n<script>\nconst $=id=>document.getElementById(id),IMAGE_MAX=50*1024*1024,IMAGE_FINAL=7.5*1024*1024,REEL_MAX=1024*1024*1024,CHUNK=16*1024*1024;let mode=\"image\",imageBlob=null,imageURL=null,videoFile=null,videoURL=null,posts=[],connected=false,timer,calendarOffset=0,calendarViewMode=\"month\",mediaItems=[],mediaFolders=[],mediaOffset=0,mediaHasMore=false,gridCurrent=[],gridScheduled=[],gridDrafts=[],gridMode=\"current\",gridIncludeDrafts=false,gridLoadedAt=null,aiCaptionLast=null,aiCaptionBusy=false,plannerItems=[],plannerMedia=[],plannerSelectedIds=[],plannerEditingId=null,activityEntries=[],activityOffset=0,activityHasMore=false,notificationItems=[],notificationUnreadCount=0,analyticsDays=30,analyticsData=null,trialMode=false,demoPosts=[],demoUrls=[],editingPost=null,selectedMediaId=null,selectedMediaType=null;\nfunction notify(t){$(\"toast\").textContent=t;$(\"toast\").classList.add(\"show\");clearTimeout(timer);timer=setTimeout(()=>$(\"toast\").classList.remove(\"show\"),3000)}\nfunction say(t,type){$(\"status\").className=\"status\"+(type?\" \"+type:\"\");$(\"status\").lastElementChild.textContent=t;$(\"status\").firstElementChild.textContent=type===\"success\"?\"✓\":type===\"error\"?\"!\":type===\"busy\"?\"◌\":\"i\"}\nfunction mb(n){return (n/1048576).toFixed(2)+\" МБ\"}function headers(){return {Authorization:\"Bearer \"+$(\"key\").value.trim()}}\nasync function api(path,opt){const r=await fetch(path,opt),d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.message||d.error||(\"HTTP \"+r.status));return d}\nfunction setConnected(v,msg){connected=v;$(\"connectDot\").style.background=v?\"#16a06a\":\"#bbb\";$(\"connectText\").innerHTML=\"\";const i=document.createElement(\"i\");i.id=\"connectDot\";i.style.background=v?\"#16a06a\":\"#bbb\";$(\"connectText\").append(i,document.createTextNode(msg||(v?\"Подключено\":\"Не подключено\")));$(\"connect\").textContent=v?\"Обновить подключение\":\"Подключить аккаунт\"}\nasync function connect(){if(!$(\"key\").value.trim())return notify(\"Введите ключ администратора\");$(\"connect\").disabled=true;$(\"connect\").textContent=\"Проверяем…\";try{const d=await api(\"/admin/posts\",{headers:headers()});posts=d.posts||[];setConnected(true,\"Подключено · @glowrush.uz\");renderStats();renderHistory();renderCalendar();await loadNotifications();if($(\"growthView\")&&$(\"growthView\").style.display!==\"none\")await loadGrowthWorkspace();say(\"Подключение подтверждено. Можно работать с публикациями.\",\"success\");notify(\"Аккаунт подключён\")}catch(e){setConnected(false,e.message===\"unauthorized\"?\"Неверный ключ\":\"Не подключено\");say(e.message===\"unauthorized\"?\"Ключ администратора неверный. Проверьте его.\":e.message,\"error\")}finally{$(\"connect\").disabled=false}}\n$(\"connect\").onclick=connect;$(\"revealKey\").onclick=()=>{$(\"key\").type=$(\"key\").type===\"password\"?\"text\":\"password\"};\nfunction view(v){\n  $(\"createView\").style.display=v===\"create\"?\"block\":\"none\";\n  $(\"historyView\").style.display=v===\"history\"?\"block\":\"none\";\n  $(\"calendarView\").style.display=v===\"calendar\"?\"block\":\"none\";\n  $(\"mediaView\").style.display=v===\"media\"?\"block\":\"none\";\n  $(\"gridView\").style.display=v===\"grid\"?\"block\":\"none\";\n  $(\"plannerView\").style.display=v===\"planner\"?\"block\":\"none\";\n  $(\"activityView\").style.display=v===\"activity\"?\"block\":\"none\";\n  $(\"captionAiView\").style.display=v===\"captionAI\"?\"block\":\"none\";\n  $(\"analyticsView\").style.display=v===\"analytics\"?\"block\":\"none\";\n  $(\"growthView\").style.display=v===\"growth\"?\"block\":\"none\";\n  $(\"navCreate\").classList.toggle(\"active\",v===\"create\");\n  $(\"navHistory\").classList.toggle(\"active\",v===\"history\");\n  $(\"navCalendar\").classList.toggle(\"active\",v===\"calendar\");\n  $(\"navMedia\").classList.toggle(\"active\",v===\"media\");\n  $(\"navGrid\").classList.toggle(\"active\",v===\"grid\");\n  $(\"navPlanner\").classList.toggle(\"active\",v===\"planner\");\n  $(\"navActivity\").classList.toggle(\"active\",v===\"activity\");\n  $(\"navCaptionAI\").classList.toggle(\"active\",v===\"captionAI\");\n  $(\"navAnalytics\").classList.toggle(\"active\",v===\"analytics\");\n  $(\"navGrowth\").classList.toggle(\"active\",v===\"growth\");\n  $(\"crumb\").textContent=v===\"create\"?\"Студия публикаций\":v===\"calendar\"?\"Календарь публикаций\":v===\"media\"?\"Медиатека\":v===\"grid\"?\"Instagram Grid\":v===\"captionAI\"?\"AI Caption\":v===\"planner\"?\"Carousel & Stories\":v===\"activity\"?\"Журнал действий\":v===\"analytics\"?\"Аналитика\":v===\"growth\"?\"Growth Hub\":\"Контент-план\";\n  if((v===\"history\"||v===\"calendar\")&&!trialMode&&connected)loadHistory();\n  if(v===\"history\"||v===\"calendar\"){renderHistory();renderCalendar()}\n  if(v===\"media\"){\n    if(trialMode){$(\"mediaLibraryMessage\").textContent=\"Медиатека отключена в пробном режиме: реальные файлы и API не загружаются.\";$(\"mediaGrid\").replaceChildren();$(\"mediaFolderChips\").replaceChildren()}\n    else if(connected)loadMedia(true);\n    else $(\"mediaLibraryMessage\").textContent=\"Подключите аккаунт администратора, чтобы открыть медиатеку.\";\n  }\n  if(v===\"grid\"){\n    if(trialMode){\n      gridCurrent=[];\n      gridScheduled=demoPosts.filter(post=>post.status===\"scheduled\").map(post=>({...post,postType:post.post_type,scheduledAt:post.scheduled_at,editable:true}));\n      gridDrafts=demoPosts.filter(post=>post.status===\"draft\").map(post=>({...post,postType:post.post_type,createdAt:post.created_at,editable:true}));\n      $(\"gridPreviewMessage\").textContent=\"Пробный режим: показаны только локальные демо-материалы. Запросов к Instagram нет.\";\n      renderInstagramGrid();\n    }else if(connected)loadInstagramGrid();\n    else $(\"gridPreviewMessage\").textContent=\"Подключите аккаунт администратора, чтобы загрузить сетку профиля.\";\n  }\n  if(v===\"planner\"){\n    if(trialMode){\n      $(\"plannerItemsMessage\").textContent=\"Пробный режим: сохранённые планы и загрузки не обращаются к серверу.\";\n      $(\"plannerItemsList\").replaceChildren();\n    }else if(connected)loadPlanner();\n    else $(\"plannerItemsMessage\").textContent=\"Подключите аккаунт администратора, чтобы открыть планировщик.\";\n  }\n  if(v===\"activity\"){\n    if(trialMode){$(\"activityMessage\").textContent=\"В пробном режиме журнал сервера не запрашивается.\";$(\"activityList\").replaceChildren()}\n    else if(connected)loadActivity(true);\n    else $(\"activityMessage\").textContent=\"Подключите аккаунт администратора, чтобы открыть журнал.\";\n  }\n  if(v===\"growth\"){\n    if(trialMode){$(\"growthMessage\").textContent=\"Growth Hub недоступен в пробном режиме.\"}\n    else if(connected)loadGrowthWorkspace();\n    else $(\"growthMessage\").textContent=\"Подключите аккаунт администратора, чтобы открыть Growth Hub.\";\n  }\n  if(v===\"analytics\"&&trialMode){\n    $(\"analyticsAccountMessage\").textContent=\"В пробном режиме реальные данные Instagram не запрашиваются.\";\n    $(\"analyticsTopPosts\").textContent=\"Выйдите из пробного режима, чтобы открыть Insights.\";\n  }else if(v===\"analytics\"&&connected)loadAnalytics();\n}\n$(\"navCreate\").onclick=()=>view(\"create\");$(\"navHistory\").onclick=()=>view(\"history\");$(\"navCalendar\").onclick=()=>view(\"calendar\");$(\"navMedia\").onclick=()=>view(\"media\");$(\"navCaptionAI\").onclick=()=>view(\"captionAI\");$(\"navGrid\").onclick=()=>view(\"grid\");$(\"navPlanner\").onclick=()=>view(\"planner\");$(\"navActivity\").onclick=()=>view(\"activity\");$(\"navAnalytics\").onclick=()=>view(\"analytics\");$(\"navGrowth\").onclick=()=>view(\"growth\");\n\nfunction setMode(m){\n  mode=m;\n  const im=m===\"image\";\n  $(\"photoTab\").classList.toggle(\"active\",im);\n  $(\"reelTab\").classList.toggle(\"active\",!im);\n  $(\"mediaLabel\").textContent=im?\"Изображение\":\"Видео для Reels\";\n  $(\"mediaLimit\").textContent=im?\"JPEG · PNG · WEBP · до 50 МБ\":\"MP4 / MOV · до 1 ГБ · 3 сек. – 15 мин.\";\n  $(\"uploadTitle\").textContent=im?\"Перетащите фото сюда\":\"Нажмите, чтобы выбрать видео\";\n  $(\"uploadNote\").textContent=im?\"или выберите файл с устройства\":\"MP4 или MOV · без перекодирования\";\n  $(\"dropZone\").htmlFor=im?\"imageFile\":\"videoFile\";\n  $(\"uploadIcon\").textContent=im?\"↑\":\"▶\";\n  $(\"imageFile\").disabled=!im;\n  $(\"imageFile\").accept=im?\"image/jpeg,image/png,image/webp,image/avif\":\"\";\n  const localFile=im?!!imageBlob:!!videoFile;\n  const reusable=editingPost?editingPost.post_type===m&&!!editingPost.media_id:selectedMediaType===m&&!!selectedMediaId;\n  const demoSource=editingPost?.isDemo&&editingPost.demoPreview?editingPost.demoPreview:\"\";\n  const source=localFile?(im?imageURL:videoURL):(demoSource|| (reusable?\"/media/\"+(editingPost?editingPost.media_id:selectedMediaId):\"\"));\n  const show=!!source;\n  if(im){\n    $(\"imagePreview\").src=source;\n    $(\"feedImage\").src=source;\n    $(\"imagePreview\").style.display=$(\"feedImage\").style.display=show?\"block\":\"none\";\n    $(\"videoPreview\").style.display=$(\"feedVideo\").style.display=\"none\";\n  }else{\n    $(\"videoPreview\").src=source;\n    $(\"feedVideo\").src=source;\n    $(\"videoPreview\").style.display=$(\"feedVideo\").style.display=show?\"block\":\"none\";\n    $(\"imagePreview\").style.display=$(\"feedImage\").style.display=\"none\";\n  }\n  $(\"emptyPreview\").style.display=show?\"none\":\"block\";\n  if(!show)say(im?\"Выберите изображение для публикации.\":\"Выберите видео MP4 или MOV для Reels.\");\n}\n$(\"photoTab\").onclick=()=>setMode(\"image\");$(\"reelTab\").onclick=()=>setMode(\"reel\");\nasync function toJpeg(c,q){return new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(Error(\"Ошибка обработки фото\")),\"image/jpeg\",q))}\nasync function prep(f){if(f.size>IMAGE_MAX)throw Error(\"Фото больше 50 МБ.\");const b=await createImageBitmap(f,{imageOrientation:\"from-image\"});try{const ratio=b.width/b.height;if(ratio<.8||ratio>1.91)throw Error(\"Для ленты подходят пропорции 4:5–1.91:1.\");let w=Math.min(b.width,1440),h=Math.round(b.height*w/b.width),q=.92,blob,c=document.createElement(\"canvas\"),ctx=c.getContext(\"2d\",{alpha:false});for(let i=0;i<16;i++){c.width=w;c.height=h;ctx.fillStyle=\"#fff\";ctx.fillRect(0,0,w,h);ctx.drawImage(b,0,0,w,h);blob=await toJpeg(c,q);if(blob.size<=IMAGE_FINAL)break;if(q>.64)q-=.07;else{w=Math.max(320,Math.round(w*.9));h=Math.round(b.height*w/b.width)}}if(blob.size>IMAGE_FINAL)throw Error(\"Не удалось сжать фото до 7,5 МБ.\");return {blob,w,h}}finally{b.close&&b.close()}}\nfunction pills(a){$(\"mediaInfo\").replaceChildren();a.forEach(t=>{const s=document.createElement(\"span\");s.className=\"tag\";s.textContent=t;$(\"mediaInfo\").append(s)})}\nasync function photo(f){\n  if(!f)return;\n  setMode(\"image\");\n  selectedMediaId=null;selectedMediaType=null;imageBlob=null;\n  say(\"Подготавливаем фото…\",\"busy\");\n  try{\n    const p=await prep(f);\n    imageBlob=p.blob;\n    if(imageURL)URL.revokeObjectURL(imageURL);\n    imageURL=URL.createObjectURL(imageBlob);\n    $(\"imagePreview\").src=imageURL;$(\"feedImage\").src=imageURL;\n    $(\"imagePreview\").style.display=$(\"feedImage\").style.display=\"block\";\n    $(\"feedVideo\").style.display=\"none\";$(\"emptyPreview\").style.display=\"none\";\n    $(\"uploadTitle\").textContent=f.name;\n    pills([\"Исходник \"+mb(f.size),\"Для Instagram \"+mb(imageBlob.size),p.w+\" × \"+p.h,\"JPEG\"]);\n    say(\"Фото готово к публикации.\",\"success\");\n  }catch(error){say(error.message,\"error\")}\n}\n$(\"imageFile\").onchange=()=>photo($(\"imageFile\").files[0]);\nfunction video(f){\n  if(!f)return;\n  setMode(\"reel\");\n  selectedMediaId=null;selectedMediaType=null;videoFile=null;\n  const ext=f.name.split(\".\").pop().toLowerCase();\n  if(f.size>REEL_MAX)return say(\"Видео превышает лимит 1 ГБ.\",\"error\");\n  if(![\"mp4\",\"mov\"].includes(ext))return say(\"Нужен файл MP4 или MOV.\",\"error\");\n  if(videoURL)URL.revokeObjectURL(videoURL);\n  videoURL=URL.createObjectURL(f);\n  $(\"videoPreview\").src=videoURL;$(\"feedVideo\").src=videoURL;\n  $(\"videoPreview\").style.display=$(\"feedVideo\").style.display=\"block\";\n  $(\"feedImage\").style.display=\"none\";$(\"emptyPreview\").style.display=\"none\";\n  $(\"videoPreview\").onloadedmetadata=()=>{\n    const v=$(\"videoPreview\");\n    if(v.duration<3||v.duration>900){videoFile=null;return say(\"Длительность должна быть от 3 секунд до 15 минут.\",\"error\")}\n    if(v.videoWidth>1920){videoFile=null;return say(\"Ширина видео \"+v.videoWidth+\" px превышает предел 1920 px.\",\"error\")}\n    videoFile=f;$(\"uploadTitle\").textContent=f.name;\n    pills([\"Оригинал \"+mb(f.size),v.videoWidth+\" × \"+v.videoHeight,Math.round(v.duration)+\" сек.\",\"Без перекодирования\"]);\n    say(\"Видео готово. Оригинал будет загружен без перекодирования.\",\"success\");\n  };\n}\n$(\"videoFile\").onchange=()=>video($(\"videoFile\").files[0]);$(\"dropZone\").ondragover=e=>{e.preventDefault();$(\"dropZone\").classList.add(\"drag\")};$(\"dropZone\").ondragleave=()=>$(\"dropZone\").classList.remove(\"drag\");$(\"dropZone\").ondrop=e=>{e.preventDefault();$(\"dropZone\").classList.remove(\"drag\");mode===\"image\"?photo(e.dataTransfer.files[0]):video(e.dataTransfer.files[0])};\n$(\"caption\").oninput=()=>{$(\"count\").textContent=$(\"caption\").value.length;$(\"previewCaption\").textContent=$(\"caption\").value||\"Текст публикации будет отображаться здесь…\"};\n$(\"addHashtags\").onclick=()=>{$(\"caption\").value=($(\"caption\").value.trimEnd()+\"\\n\\n#GlowRush #УходЗаКожей #KoreanBeauty\").trim();$(\"caption\").dispatchEvent(new Event(\"input\"))};\nfunction localNow(){return new Date(Date.now()+18000000).toISOString().slice(0,16)}$(\"when\").min=localNow();\nasync function uploadReel(f){const x=await api(\"/admin/video/start\",{method:\"POST\",headers:{...headers(),\"Content-Type\":\"application/json\"},body:JSON.stringify({fileName:f.name,size:f.size})});const count=Math.ceil(f.size/CHUNK);$(\"progressWrap\").hidden=false;try{for(let i=0;i<count;i++){const a=i*CHUNK,b=Math.min(a+CHUNK,f.size);let lastError;for(let attempt=0;attempt<3;attempt++){try{await api(\"/admin/video/\"+x.upload.id+\"/part/\"+(i+1),{method:\"PUT\",headers:{...headers(),\"Content-Type\":\"application/octet-stream\"},body:f.slice(a,b)});lastError=null;break}catch(err){lastError=err;if(attempt<2)await new Promise(ok=>setTimeout(ok,700*(attempt+1)))}}if(lastError)throw lastError;$(\"progress\").value=Math.round(b/f.size*100);$(\"progressText\").textContent=\"Загрузка \"+$(\"progress\").value+\"% · \"+mb(b)+\" / \"+mb(f.size)}const done=await api(\"/admin/video/\"+x.upload.id+\"/complete\",{method:\"POST\",headers:headers()});return done.media.id}catch(err){try{await api(\"/admin/video/\"+x.upload.id+\"/abort\",{method:\"POST\",headers:headers()})}catch{}throw err}}\nasync function publishPoll(id){for(let i=0;i<20;i++){const r=await fetch(\"/admin/posts/\"+id+\"/publish\",{method:\"POST\",headers:headers()}),d=await r.json().catch(()=>({}));if(r.status===202&&d.processing){say(\"Instagram обрабатывает Reels… \"+(i+1)+\"/20\",\"busy\");await new Promise(ok=>setTimeout(ok,6000));continue}if(!r.ok)throw Error(d.message||d.error);return d}throw Error(\"Instagram обрабатывает видео дольше обычного. Проверьте контент-план позже.\")}\nasync function submit(now){\n  if(trialMode){\n    if(now)return say(\"Пробный режим не отправляет публикации в Instagram.\",\"error\");\n    const scheduledAt=$(\"when\").value?new Date($(\"when\").value+\":00+05:00\").toISOString():null;\n    if($(\"when\").value&&(!Number.isFinite(Date.parse(scheduledAt))||Date.parse(scheduledAt)<=Date.now()))return say(\"Укажите будущее время по Ташкенту.\",\"error\");\n    const localPreviewBlob=mode===\"image\"?imageBlob:videoFile;\n    let demoPreview=editingPost?.demoPreview||null;\n    if(localPreviewBlob){demoPreview=URL.createObjectURL(localPreviewBlob);demoUrls.push(demoPreview)}\n    const record={\n      id:editingPost?.isDemo?editingPost.id:\"demo-\"+Date.now(),\n      caption:$(\"caption\").value.trim(),post_type:mode,status:scheduledAt?\"scheduled\":\"draft\",target_status:\"pending\",\n      scheduled_at:scheduledAt,created_at:editingPost?.created_at||new Date().toISOString(),isDemo:true,\n      demoPreview\n    };\n    if(editingPost?.isDemo)demoPosts=demoPosts.map(item=>item.id===record.id?record:item);\n    else demoPosts.unshift(record);\n    resetEditor();renderStats();renderHistory();renderCalendar();\n    say(\"Демо-материал сохранён локально. Ничего не отправлено.\",\"success\");notify(\"Демо сохранено\");return;\n  }\n  if(!connected)return say(\"Сначала подключите аккаунт администратора.\",\"error\");\n  if(now&&editingPost)return say(\"Сначала сохраните изменения расписания. Для публикации используйте отдельное действие.\",\"error\");\n  const when=$(\"when\").value;\n  if(when&&!now){\n    const scheduled=new Date(when+\":00+05:00\");\n    if(!Number.isFinite(scheduled.getTime())||scheduled.getTime()<Date.now()+60000)return say(\"Укажите время минимум на минуту вперёд по Ташкенту.\",\"error\");\n  }\n  if(now&&when&&!confirm(\"Опубликовать немедленно? Время планирования будет проигнорировано.\"))return;\n  const localMedia=mode===\"image\"?imageBlob:videoFile;\n  const reusableMedia=editingPost?editingPost.post_type===mode&&editingPost.media_id:selectedMediaType===mode&&selectedMediaId;\n  if(!localMedia&&!reusableMedia)return say(mode===\"image\"?\"Выберите фото.\":\"Выберите видео для Reels.\",\"error\");\n  $(\"publish\").disabled=$(\"save\").disabled=true;\n  try{\n    let mediaId;\n    if(localMedia){\n      if(mode===\"image\"){\n        say(\"Загружаем фото…\",\"busy\");\n        mediaId=(await api(\"/admin/media\",{method:\"POST\",headers:{...headers(),\"Content-Type\":\"image/jpeg\",\"X-Filename\":\"glowrush-photo.jpg\"},body:imageBlob})).media.id;\n      }else{\n        say(\"Загружаем Reels в хранилище…\",\"busy\");mediaId=await uploadReel(videoFile);\n      }\n    }else mediaId=editingPost?editingPost.media_id:selectedMediaId;\n    if(editingPost){\n      say(\"Сохраняем изменения и проверяем, что публикация ещё не запущена…\",\"busy\");\n      await api(\"/admin/posts/\"+editingPost.id,{method:\"PUT\",headers:{...headers(),\"Content-Type\":\"application/json\"},body:JSON.stringify({\n        caption:$(\"caption\").value,mediaId,postType:mode,scheduledAt:when?new Date(when+\":00+05:00\").toISOString():null\n      })});\n      say(\"Изменения сохранены. Материал не отправлялся в Instagram.\",\"success\");notify(\"Публикация обновлена\");\n      resetEditor();await loadHistory();return;\n    }\n    const payload={caption:$(\"caption\").value,mediaId,postType:mode===\"reel\"?\"reel\":\"image\"};\n    if(when&&!now)payload.scheduledAt=new Date(when+\":00+05:00\").toISOString();\n    say(\"Сохраняем публикацию…\",\"busy\");\n    const result=await api(\"/admin/posts\",{method:\"POST\",headers:{...headers(),\"Content-Type\":\"application/json\"},body:JSON.stringify(payload)});\n    if(now){\n      say(\"Отправляем публикацию в Instagram…\",\"busy\");await publishPoll(result.post.id);\n      say(\"Публикация отправлена в Instagram.\",\"success\");notify(\"Опубликовано\");await loadNotifications();\n    }else{\n      say(result.post.status===\"scheduled\"?\"Публикация добавлена в расписание.\":\"Черновик сохранён.\",\"success\");\n      notify(result.post.status===\"scheduled\"?\"Запланировано\":\"Черновик сохранён\");\n    }\n    resetEditor();await loadHistory();\n  }catch(error){say(error.message||\"Не удалось сохранить публикацию.\",\"error\")}\n  finally{$(\"publish\").disabled=trialMode;$(\"save\").disabled=false}\n}\n$(\"publish\").onclick=()=>submit(true);$(\"save\").onclick=()=>submit(false);\nfunction date(s){if(!s)return \"—\";const d=new Date(s);return Number.isNaN(d.getTime())?\"—\":new Intl.DateTimeFormat(\"ru-RU\",{timeZone:\"Asia/Tashkent\",day:\"2-digit\",month:\"short\",year:\"numeric\",hour:\"2-digit\",minute:\"2-digit\"}).format(d)}\nfunction state(p){const s=effectivePostStatus(p);return {text:({published:\"Опубликовано\",scheduled:\"Запланировано\",publishing:\"Публикуется\",publish_unknown:\"Нужна ручная проверка · не повторять\",failed:\"Ошибка\",draft:\"Черновик\"})[s]||s,class:s===\"publish_unknown\"?\"failed\":(s||\"\")}}function renderStats(){\n  const items=activePosts();\n  $(\"metricTotal\").textContent=items.length;\n  $(\"metricPublished\").textContent=items.filter(post=>effectivePostStatus(post)===\"published\").length;\n  $(\"metricScheduled\").textContent=items.filter(post=>effectivePostStatus(post)===\"scheduled\").length;\n}\nfunction effectivePostStatus(post){\n  const targetStatus=post.target_status;\n  if([\"published\",\"failed\",\"publishing\",\"publish_unknown\"].includes(targetStatus))return targetStatus;\n  return post.status||targetStatus||\"draft\";\n}\nfunction activePosts(){return trialMode?demoPosts:posts}\nfunction canManagePost(post){\n  if(trialMode&&post?.isDemo)return true;\n  return !!post&&[\"draft\",\"scheduled\"].includes(post.status)&&[\"pending\",\"failed\"].includes(post.target_status)&&!post.external_post_id&&!post.publish_lock_token&&!post.publish_lock_expires_at;\n}\nfunction tashkentInput(value){\n  if(!value)return \"\";\n  const date=new Date(new Date(value).getTime()+5*60*60*1000);\n  return Number.isNaN(date.getTime())?\"\":date.toISOString().slice(0,16);\n}\nfunction resetEditor(){\n  editingPost=null;selectedMediaId=null;selectedMediaType=null;imageBlob=null;videoFile=null;\n  if(imageURL)URL.revokeObjectURL(imageURL);if(videoURL)URL.revokeObjectURL(videoURL);\n  imageURL=null;videoURL=null;$(\"imageFile\").value=\"\";$(\"videoFile\").value=\"\";\n  $(\"caption\").value=\"\";$(\"count\").textContent=\"0\";$(\"previewCaption\").textContent=\"Текст публикации будет отображаться здесь…\";\n  $(\"when\").value=\"\";$(\"mediaInfo\").replaceChildren();\n  $(\"imagePreview\").removeAttribute(\"src\");$(\"videoPreview\").removeAttribute(\"src\");\n  $(\"feedImage\").removeAttribute(\"src\");$(\"feedVideo\").removeAttribute(\"src\");\n  $(\"imagePreview\").style.display=$(\"videoPreview\").style.display=\"none\";\n  $(\"feedImage\").style.display=$(\"feedVideo\").style.display=\"none\";$(\"emptyPreview\").style.display=\"grid\";\n  $(\"editorTitle\").textContent=\"Новая публикация\";\n  $(\"publish\").hidden=trialMode;$(\"publish\").disabled=trialMode;\n  $(\"save\").textContent=trialMode?\"Сохранить в пробном режиме\":\"Сохранить / запланировать\";\n  $(\"cancelEdit\").hidden=true;setMode(\"image\");\n}\nfunction beginEdit(post){\n  if(!canManagePost(post))return say(\"Этот материал уже нельзя безопасно редактировать. Опубликованные и выполняющиеся публикации защищены.\",\"error\");\n  editingPost=post;selectedMediaId=null;selectedMediaType=null;imageBlob=null;videoFile=null;\n  if(imageURL)URL.revokeObjectURL(imageURL);if(videoURL)URL.revokeObjectURL(videoURL);\n  imageURL=null;videoURL=null;$(\"imageFile\").value=\"\";$(\"videoFile\").value=\"\";\n  setMode(post.post_type===\"reel\"?\"reel\":\"image\");\n  $(\"caption\").value=post.caption||\"\";$(\"caption\").dispatchEvent(new Event(\"input\"));\n  $(\"when\").value=tashkentInput(post.scheduled_at);\n  $(\"editorTitle\").textContent=post.isDemo?\"Редактировать демо-публикацию\":\"Редактировать публикацию\";\n  $(\"publish\").hidden=true;$(\"publish\").disabled=true;\n  $(\"save\").textContent=trialMode?\"Сохранить в пробном режиме\":\"Сохранить изменения\";\n  $(\"cancelEdit\").hidden=false;view(\"create\");\n  say(\"Измените подпись, время или замените фото / видео.\",\"success\");\n  window.scrollTo({top:0,behavior:\"smooth\"});\n}\nfunction duplicatePost(post){\n  editingPost=null;selectedMediaId=post.isDemo?null:(post.media_id||null);selectedMediaType=post.post_type||null;\n  imageBlob=null;videoFile=null;\n  if(imageURL)URL.revokeObjectURL(imageURL);if(videoURL)URL.revokeObjectURL(videoURL);\n  imageURL=null;videoURL=null;$(\"imageFile\").value=\"\";$(\"videoFile\").value=\"\";\n  $(\"caption\").value=(post.caption||\"\")+(post.caption?\"\\n\\n\":\"\");$(\"caption\").dispatchEvent(new Event(\"input\"));\n  $(\"when\").value=\"\";$(\"editorTitle\").textContent=\"Новая публикация · копия\";\n  $(\"publish\").hidden=trialMode;$(\"publish\").disabled=trialMode;\n  $(\"save\").textContent=trialMode?\"Сохранить в пробном режиме\":\"Сохранить / запланировать\";\n  $(\"cancelEdit\").hidden=false;setMode(post.post_type===\"reel\"?\"reel\":\"image\");view(\"create\");\n  say(\"Создана копия для нового черновика. Исходный материал не изменён.\",\"success\");\n  window.scrollTo({top:0,behavior:\"smooth\"});\n}\nasync function removePost(post){\n  if(trialMode&&post.isDemo){\n    demoPosts=demoPosts.filter(item=>item.id!==post.id);\n    if(editingPost?.id===post.id)resetEditor();\n    renderStats();renderHistory();renderCalendar();notify(\"Демо-материал удалён\");return;\n  }\n  if(!canManagePost(post))return say(\"Удалять можно только черновики и публикации, ещё не отправленные в Instagram.\",\"error\");\n  if(!confirm(\"Удалить этот материал из контент-плана?\\n\\nФайл в медиахранилище останется сохранённым. Instagram не затрагивается.\"))return;\n  try{\n    await api(\"/admin/posts/\"+post.id,{method:\"DELETE\",headers:headers()});\n    if(editingPost?.id===post.id)resetEditor();\n    await loadHistory();notify(\"Материал удалён из контент-плана\");\n  }catch(error){say(error.message||\"Не удалось удалить материал.\",\"error\")}\n}\nfunction toggleTrialMode(){\n  trialMode=!trialMode;\n  $(\"trialToggle\").classList.toggle(\"active\",trialMode);\n  $(\"trialToggle\").textContent=trialMode?\"✓ Пробный режим включён\":\"▷ Пробный режим\";\n  $(\"trialBanner\").hidden=!trialMode;\n  if(trialMode){\n    demoUrls=[];\n    const now=new Date();\n    demoPosts=[\n      {id:\"demo-reel-1\",caption:\"Новый уходовый ритуал GlowRush ✨\\n#GlowRush #KBeauty\",post_type:\"reel\",status:\"scheduled\",target_status:\"pending\",scheduled_at:new Date(now.getTime()+24*60*60*1000).toISOString(),created_at:now.toISOString(),isDemo:true},\n      {id:\"demo-photo-1\",caption:\"Нежный уход каждый день 🌸\",post_type:\"image\",status:\"draft\",target_status:\"pending\",scheduled_at:null,created_at:now.toISOString(),isDemo:true}\n    ];\n    if($(\"analyticsView\").style.display!==\"none\"||$(\"mediaView\").style.display!==\"none\"||$(\"gridView\").style.display!==\"none\"||$(\"captionAiView\").style.display!==\"none\"||$(\"plannerView\").style.display!==\"none\"||$(\"activityView\").style.display!==\"none\"||$(\"growthView\").style.display!==\"none\")view(\"history\");\n    resetEditor();say(\"Пробный режим: изменения не отправляются на сервер.\",\"success\");notify(\"Пробный режим включён\");\n  }else{\n    resetEditor();demoUrls.forEach(url=>URL.revokeObjectURL(url));demoUrls=[];demoPosts=[];say(\"Пробный режим выключен. Вернулись к реальным данным.\",\"success\");notify(\"Пробный режим выключен\");\n    if(connected){loadHistory();loadNotifications()}else{renderStats();renderHistory();renderCalendar()}\n  }\n  renderStats();renderHistory();renderCalendar();\n}\n$(\"trialToggle\").onclick=toggleTrialMode;\n$(\"cancelEdit\").onclick=()=>{resetEditor();say(\"Редактирование отменено.\",\"success\")};\n$(\"historySearch\").oninput=renderHistory;\n$(\"historyType\").onchange=renderHistory;\n\n\nfunction calendarTashkentIso(dayKey,hour,minute){\n  const pieces=String(dayKey||\"\").split(\"-\").map(Number);\n  if(pieces.length!==3||pieces.some(value=>!Number.isInteger(value))||pieces[0]<2000||pieces[1]<1||pieces[1]>12||pieces[2]<1||pieces[2]>31)return null;\n  if(!Number.isInteger(hour)||hour<0||hour>23||!Number.isInteger(minute)||minute<0||minute>59)return null;\n  const stamp=Date.UTC(pieces[0],pieces[1]-1,pieces[2],hour-5,minute,0);\n  const date=new Date(stamp);\n  return Number.isNaN(date.getTime())?null:date.toISOString();\n}\nconst calendarMoveIds=new Set();\nasync function calendarMovePost(postId,targetDate,targetHour){\n  const post=activePosts().find(item=>item.id===postId);\n  if(!post||!canManagePost(post))return say(\"Этот материал нельзя безопасно перенести: публикация уже выполняется или завершена.\",\"error\");\n  if(calendarMoveIds.has(postId))return;\n  if(!trialMode&&(!connected||!post.media_id||![\"image\",\"reel\"].includes(post.post_type)))return say(\"Для переноса нужна подключённая студия и сохранённый файл публикации.\",\"error\");\n\n  let hour=12,minute=0;\n  if(Number.isInteger(targetHour)){hour=targetHour}\n  else if(post.scheduled_at){\n    const timeParts=new Intl.DateTimeFormat(\"en-GB\",{timeZone:\"Asia/Tashkent\",hour:\"2-digit\",minute:\"2-digit\",hourCycle:\"h23\"}).formatToParts(new Date(post.scheduled_at));\n    const time=Object.fromEntries(timeParts.map(part=>[part.type,part.value]));\n    hour=Number(time.hour);minute=Number(time.minute);\n  }\n  const scheduledAt=calendarTashkentIso(targetDate,hour,minute);\n  if(!scheduledAt||Date.parse(scheduledAt)<Date.now()+60000)return say(\"Нельзя перенести публикацию в прошлое. Выберите время минимум на минуту позже текущего.\",\"error\");\n\n  calendarMoveIds.add(postId);\n  try{\n    if(trialMode&&post.isDemo){\n      demoPosts=demoPosts.map(item=>item.id===postId?{...item,status:\"scheduled\",target_status:\"pending\",scheduled_at:scheduledAt}:item);\n      renderStats();renderHistory();renderCalendar();notify(\"Демо-расписание обновлено\");return;\n    }\n    await api(\"/admin/posts/\"+encodeURIComponent(postId),{\n      method:\"PUT\",\n      headers:{...headers(),\"Content-Type\":\"application/json\"},\n      body:JSON.stringify({caption:post.caption||\"\",postType:post.post_type,scheduledAt,mediaId:post.media_id})\n    });\n    await loadHistory();\n    say(\"Новое время публикации сохранено.\",\"success\");\n    notify(\"Расписание обновлено\");\n  }catch(error){\n    say(\"Не удалось перенести публикацию: \"+error.message,\"error\");\n    renderCalendar();\n  }finally{\n    calendarMoveIds.delete(postId);\n  }\n}\nfunction setCalendarMode(nextMode){\n  if(![\"month\",\"week\",\"day\"].includes(nextMode))return;\n  calendarViewMode=nextMode;calendarOffset=0;\n  $(\"calendarMonthMode\").classList.toggle(\"active\",nextMode===\"month\");\n  $(\"calendarWeekMode\").classList.toggle(\"active\",nextMode===\"week\");\n  $(\"calendarDayMode\").classList.toggle(\"active\",nextMode===\"day\");\n  renderCalendar();\n}\nfunction renderCalendar(){\n  const grid=$(\"calendarGrid\");\n  if(!grid)return;\n  const selectedMode=typeof calendarViewMode===\"string\"?calendarViewMode:\"month\";\n  const now=new Date();\n  const todayParts=new Intl.DateTimeFormat(\"en-CA\",{timeZone:\"Asia/Tashkent\",year:\"numeric\",month:\"2-digit\",day:\"2-digit\"}).formatToParts(now);\n  const todayFields=Object.fromEntries(todayParts.map(part=>[part.type,part.value]));\n  const todayDate=new Date(Date.UTC(Number(todayFields.year),Number(todayFields.month)-1,Number(todayFields.day),12));\n  const offsetDays=selectedMode===\"week\"?calendarOffset*7:selectedMode===\"day\"?calendarOffset:0;\n  const focusDate=new Date(todayDate.getTime()+offsetDays*86400000);\n  const monthDate=new Date(Date.UTC(Number(todayFields.year),Number(todayFields.month)-1+calendarOffset,1,12));\n  const year=selectedMode===\"month\"?monthDate.getUTCFullYear():focusDate.getUTCFullYear();\n  const monthIndex=selectedMode===\"month\"?monthDate.getUTCMonth():focusDate.getUTCMonth();\n\n  const dateKey=date=>{\n    const values=new Intl.DateTimeFormat(\"en-CA\",{timeZone:\"Asia/Tashkent\",year:\"numeric\",month:\"2-digit\",day:\"2-digit\"}).formatToParts(date);\n    const fields=Object.fromEntries(values.map(part=>[part.type,part.value]));\n    return fields.year+\"-\"+fields.month+\"-\"+fields.day;\n  };\n  const keyForUtcDay=day=>day.getUTCFullYear()+\"-\"+String(day.getUTCMonth()+1).padStart(2,\"0\")+\"-\"+String(day.getUTCDate()).padStart(2,\"0\");\n  const dateLabel=day=>new Intl.DateTimeFormat(\"ru-RU\",{timeZone:\"UTC\",day:\"2-digit\",month:\"short\"}).format(day);\n  const timeHour=post=>{\n    const raw=post.scheduled_at||post.published_at||post.created_at;\n    if(!raw)return 12;\n    const parts=new Intl.DateTimeFormat(\"en-GB\",{timeZone:\"Asia/Tashkent\",hour:\"2-digit\",hourCycle:\"h23\"}).formatToParts(new Date(raw));\n    const values=Object.fromEntries(parts.map(part=>[part.type,part.value]));\n    return Math.min(23,Math.max(0,Number(values.hour)||0));\n  };\n  const buckets=new Map();\n  const calendarPosts=typeof activePosts===\"function\"?activePosts():posts;\n  calendarPosts.forEach(post=>{\n    const status=effectivePostStatus(post);\n    const raw=status===\"published\"?post.published_at||post.scheduled_at||post.created_at:status===\"draft\"?post.created_at||post.scheduled_at||post.published_at:post.scheduled_at||post.published_at||post.created_at;\n    if(!raw)return;\n    const key=dateKey(new Date(raw));\n    if(!buckets.has(key))buckets.set(key,[]);\n    buckets.get(key).push(post);\n  });\n  for(const values of buckets.values())values.sort((a,b)=>new Date(a.scheduled_at||a.published_at||a.created_at||0)-new Date(b.scheduled_at||b.published_at||b.created_at||0));\n\n  const today=dateKey(now);\n  const weekdayHeader=$(\"calendarWeekdays\");\n  if(weekdayHeader)weekdayHeader.hidden=selectedMode!==\"month\";\n  const makeEvent=post=>{\n    const status=effectivePostStatus(post);\n    const statusClass=status===\"published\"?\" published\":status===\"failed\"?\" failed\":status===\"publish_unknown\"?\" unknown\":status===\"draft\"?\" draft\":status===\"publishing\"?\" publishing\":\" scheduled\";\n    const kind=post.post_type===\"reel\"?\"▶ Reels · \":post.post_type===\"carousel\"?\"▤ Карусель · \":post.post_type===\"story\"?\"◉ Story · \":\"▧ Фото · \";\n    const event=document.createElement(selectedMode===\"month\"?\"div\":\"button\");\n    event.className=(selectedMode===\"month\"?\"calendar-event\":\"calendar-time-event\")+statusClass;\n    event.textContent=kind+(post.caption||\"Без подписи\");\n    event.title=event.textContent;\n    event.type=\"button\";\n    event.draggable=typeof canManagePost===\"function\"&&canManagePost(post);\n    event.setAttribute?.(\"aria-label\",event.textContent);\n    event.onclick=()=>{if(typeof beginEdit===\"function\")beginEdit(post)};\n    if(event.draggable){\n      event.ondragstart=eventObject=>{\n        if(!eventObject.dataTransfer)return;\n        eventObject.dataTransfer.effectAllowed=\"move\";\n        eventObject.dataTransfer.setData(\"text/plain\",post.id);\n      };\n    }\n    return event;\n  };\n  const wireDrop=(slot,key,hour)=>{\n    slot.ondragover=event=>{event.preventDefault();if(slot.classList)slot.classList.add(\"drag-over\")};\n    slot.ondragleave=()=>{if(slot.classList)slot.classList.remove(\"drag-over\")};\n    slot.ondrop=event=>{\n      event.preventDefault();\n      if(slot.classList)slot.classList.remove(\"drag-over\");\n      const id=event.dataTransfer?.getData(\"text/plain\");\n      if(id)calendarMovePost(id,key,hour);\n    };\n  };\n\n  grid.replaceChildren();\n  let shown=0;\n  if(selectedMode===\"month\"){\n    grid.className=\"calendar-grid calendar-month-grid\";\n    const monthLabel=new Intl.DateTimeFormat(\"ru-RU\",{month:\"long\",year:\"numeric\",timeZone:\"UTC\"}).format(monthDate);\n    $(\"calendarMonth\").textContent=monthLabel.charAt(0).toLocaleUpperCase(\"ru-RU\")+monthLabel.slice(1);\n    const firstWeekday=new Date(Date.UTC(year,monthIndex,1)).getUTCDay();\n    const gridStart=Date.UTC(year,monthIndex,1-((firstWeekday+6)%7),12);\n    for(let index=0;index<42;index++){\n      const day=new Date(gridStart+index*86400000);\n      const dayMonth=day.getUTCMonth(),dayNumber=day.getUTCDate(),key=keyForUtcDay(day);\n      const items=buckets.get(key)||[];\n      const cell=document.createElement(\"div\");\n      cell.className=\"calendar-day\"+(dayMonth!==monthIndex?\" muted\":\"\")+(key===today?\" today\":\"\");\n      wireDrop(cell,key,null);\n      const number=document.createElement(\"div\");\n      number.className=\"calendar-day-number\";number.textContent=String(dayNumber);cell.append(number);\n      items.slice(0,3).forEach(post=>cell.append(makeEvent(post)));\n      if(items.length>3){\n        const more=document.createElement(\"div\");more.className=\"calendar-more\";more.textContent=\"+ ещё \"+(items.length-3);cell.append(more);\n      }\n      if(dayMonth===monthIndex)shown+=items.length;\n      grid.append(cell);\n    }\n    $(\"calendarCount\").textContent=shown+\" материалов в этом месяце\";\n  }else{\n    let firstDay;\n    if(selectedMode===\"week\"){\n      const mondayOffset=(focusDate.getUTCDay()+6)%7;\n      firstDay=new Date(focusDate.getTime()-mondayOffset*86400000);\n    }else firstDay=new Date(focusDate.getTime());\n    const days=selectedMode===\"week\"?7:1;\n    const lastDay=new Date(firstDay.getTime()+(days-1)*86400000);\n    $(\"calendarMonth\").textContent=selectedMode===\"week\"?dateLabel(firstDay)+\" — \"+dateLabel(lastDay)+\" · \"+lastDay.getUTCFullYear():new Intl.DateTimeFormat(\"ru-RU\",{weekday:\"long\",day:\"2-digit\",month:\"long\",year:\"numeric\",timeZone:\"UTC\"}).format(firstDay);\n    grid.className=\"calendar-grid calendar-time-grid \"+(selectedMode===\"week\"?\"calendar-week-grid\":\"calendar-day-grid\");\n    const corner=document.createElement(\"div\");corner.className=\"calendar-time-head calendar-time-corner\";corner.textContent=\"UTC+5\";grid.append(corner);\n    for(let dayIndex=0;dayIndex<days;dayIndex++){\n      const day=new Date(firstDay.getTime()+dayIndex*86400000);\n      const head=document.createElement(\"div\");head.className=\"calendar-time-head\";\n      head.textContent=new Intl.DateTimeFormat(\"ru-RU\",{weekday:\"short\",day:\"2-digit\",month:\"short\",timeZone:\"UTC\"}).format(day);\n      grid.append(head);\n    }\n    for(let hour=0;hour<24;hour++){\n      const label=document.createElement(\"div\");label.className=\"calendar-time-label\";label.textContent=String(hour).padStart(2,\"0\")+\":00\";grid.append(label);\n      for(let dayIndex=0;dayIndex<days;dayIndex++){\n        const day=new Date(firstDay.getTime()+dayIndex*86400000);\n        const key=keyForUtcDay(day);\n        const slot=document.createElement(\"div\");slot.className=\"calendar-time-slot\";\n        wireDrop(slot,key,hour);\n        (buckets.get(key)||[]).filter(post=>timeHour(post)===hour).forEach(post=>slot.append(makeEvent(post)));\n        grid.append(slot);\n        shown+=(buckets.get(key)||[]).filter(post=>timeHour(post)===hour).length;\n      }\n    }\n    $(\"calendarCount\").textContent=shown+\" материалов за \"+(selectedMode===\"week\"?\"неделю\":\"день\");\n  }\n}\n$(\"calendarMonthMode\").onclick=()=>setCalendarMode(\"month\");\n$(\"calendarWeekMode\").onclick=()=>setCalendarMode(\"week\");\n$(\"calendarDayMode\").onclick=()=>setCalendarMode(\"day\");\n$(\"calendarPrev\").onclick=()=>{calendarOffset--;renderCalendar()};\n$(\"calendarNext\").onclick=()=>{calendarOffset++;renderCalendar()};\n$(\"calendarToday\").onclick=()=>{calendarOffset=0;renderCalendar()};\n\nfunction renderHistory(){\n  const list=$(\"historyList\"),filter=$(\"historyFilter\").value,type=$(\"historyType\").value;\n  const query=$(\"historySearch\").value.trim().toLocaleLowerCase(\"ru-RU\");\n  const items=activePosts().filter(post=>(filter===\"all\"||effectivePostStatus(post)===filter)&&(type===\"all\"||post.post_type===type)&&(!query||String(post.caption||\"\").toLocaleLowerCase(\"ru-RU\").includes(query)));\n  list.replaceChildren();\n  if(!items.length){\n    const empty=document.createElement(\"div\");empty.className=\"empty\";\n    const title=document.createElement(\"b\");title.textContent=trialMode?\"В пробном режиме пока пусто\":\"Материалы не найдены\";\n    empty.append(title,document.createTextNode(trialMode?\"Создайте тестовую публикацию или измените пример выше.\":\"Измените фильтр или создайте новую публикацию.\"));\n    list.append(empty);return;\n  }\n  items.forEach(post=>{\n    const row=document.createElement(\"div\");row.className=\"post\";\n    const thumb=document.createElement(\"div\");thumb.className=\"thumb\";\n    if(post.isDemo&&post.demoPreview){\n      const preview=post.post_type===\"reel\"?document.createElement(\"video\"):document.createElement(\"img\");\n      preview.src=post.demoPreview;\n      if(post.post_type===\"reel\"){preview.muted=true;preview.playsInline=true;preview.preload=\"metadata\"}else preview.alt=\"Демо-фото\";\n      thumb.append(preview);\n    }else if(post.isDemo){thumb.textContent=post.post_type===\"reel\"?\"▶\":\"▧\"}\n    else if(post.media_id){\n      if(post.post_type===\"reel\"){\n        const video=document.createElement(\"video\");video.src=\"/media/\"+encodeURIComponent(post.media_id);\n        video.muted=true;video.playsInline=true;video.preload=\"metadata\";thumb.append(video);\n      }else{\n        const image=document.createElement(\"img\");image.src=\"/media/\"+encodeURIComponent(post.media_id);\n        image.alt=\"Фото публикации\";image.loading=\"lazy\";thumb.append(image);\n      }\n    }else thumb.textContent=post.post_type===\"reel\"?\"▶\":\"▧\";\n    const content=document.createElement(\"div\"),title=document.createElement(\"div\"),meta=document.createElement(\"div\");\n    title.className=\"posttitle\";title.textContent=post.caption||\"Без подписи\";\n    meta.className=\"postmeta\";\n    const shownDate=effectivePostStatus(post)===\"published\"?post.published_at||post.created_at:post.scheduled_at||post.created_at;\n    meta.textContent=(post.post_type===\"reel\"?\"Reels\":\"Фото\")+\" · \"+date(shownDate)+(post.isDemo?\" · Локальное демо\":\"\");\n    content.append(title,meta);\n    const status=state(post),badge=document.createElement(\"span\");badge.className=\"badge \"+status.class;badge.textContent=status.text;\n    row.append(thumb,content,badge);\n    const actions=document.createElement(\"div\");actions.className=\"post-actions\";\n    if(canManagePost(post)){\n      const edit=document.createElement(\"button\");edit.type=\"button\";edit.className=\"btn secondary\";edit.textContent=\"Редактировать\";edit.onclick=()=>beginEdit(post);\n      const duplicate=document.createElement(\"button\");duplicate.type=\"button\";duplicate.className=\"btn secondary\";duplicate.textContent=\"Дублировать\";duplicate.onclick=()=>duplicatePost(post);\n      const remove=document.createElement(\"button\");remove.type=\"button\";remove.className=\"btn danger\";remove.textContent=\"Удалить\";remove.onclick=()=>removePost(post);\n      actions.append(edit,duplicate,remove);\n    }\n    if(status.class===\"failed\"&&(post.target_status||post.status)===\"publish_unknown\"){\n      const reconcile=document.createElement(\"button\");reconcile.type=\"button\";reconcile.className=\"btn secondary\";reconcile.textContent=\"Сверить Instagram\";\n      reconcile.onclick=async()=>{\n        reconcile.disabled=true;\n        try{\n          const data=await api(\"/admin/posts/\"+post.id+\"/reconcile\",{headers:headers()});\n          const matches=(data.candidates||[]).filter(item=>item.matches);\n          if(!matches.length){alert(\"Подходящая публикация не найдена. Статус оставлен без изменений.\");return}\n          const menu=matches.map((item,index)=>(index+1)+\". \"+item.timestamp+\" · \"+item.mediaType+\" · \"+(item.permalink||item.id)).join(\"\\n\");\n          const answer=prompt(\"Найдены совпадения. Сначала откройте ссылку и убедитесь, что это нужная публикация.\\n\"+menu+\"\\n\\nВведите номер проверенной публикации:\");\n          const chosen=matches[Number(answer)-1];if(!chosen)return;\n          if(!confirm(\"Подтверждаете, что это именно публикация GlowRush?\\n\"+(chosen.permalink||chosen.id)))return;\n          await api(\"/admin/posts/\"+post.id+\"/reconcile\",{method:\"POST\",headers:{...headers(),\"Content-Type\":\"application/json\"},body:JSON.stringify({mediaId:chosen.id})});\n          alert(\"Публикация подтверждена и отмечена в контент-плане.\");await loadHistory();\n        }catch(error){alert(error.message||\"Не удалось сверить публикацию.\")}\n        finally{reconcile.disabled=false}\n      };\n      actions.append(reconcile);\n    }\n    if(actions.childElementCount)row.append(actions);\n    list.append(row);\n  });\n}\nasync function loadHistory(){\n  if(trialMode){renderStats();renderHistory();renderCalendar();return;}\n  if(!connected)return;\n  try{\n    const data=await api(\"/admin/posts\",{headers:headers()});\n    posts=data.posts||[];\n    renderStats();renderHistory();renderCalendar();\n  }catch(error){say(error.message,\"error\")}\n}\n$(\"historyFilter\").onchange=renderHistory;$(\"refreshHistory\").onclick=loadHistory;\n\nfunction mediaBytes(value){\n  const bytes=Number(value||0);\n  if(bytes<1024)return bytes+\" Б\";\n  if(bytes<1024*1024)return (bytes/1024).toLocaleString(\"ru-RU\",{maximumFractionDigits:1})+\" КБ\";\n  if(bytes<1024*1024*1024)return (bytes/1024/1024).toLocaleString(\"ru-RU\",{maximumFractionDigits:1})+\" МБ\";\n  return (bytes/1024/1024/1024).toLocaleString(\"ru-RU\",{maximumFractionDigits:2})+\" ГБ\";\n}\nfunction mediaDate(value){\n  const date=new Date(value);\n  return Number.isNaN(date.getTime())?\"Дата неизвестна\":new Intl.DateTimeFormat(\"ru-RU\",{timeZone:\"Asia/Tashkent\",day:\"2-digit\",month:\"short\",year:\"numeric\"}).format(date);\n}\nfunction mediaQueryString(){\n  const params=new URLSearchParams();\n  const q=$(\"mediaSearch\").value.trim();\n  if(q)params.set(\"q\",q);\n  params.set(\"type\",$(\"mediaTypeFilter\").value);\n  params.set(\"folderId\",$(\"mediaFolderFilter\").value);\n  if($(\"mediaFavoritesOnly\").checked)params.set(\"favorite\",\"1\");\n  params.set(\"limit\",\"60\");params.set(\"offset\",String(mediaOffset));\n  return params.toString();\n}\nfunction renderMediaFolders(){\n  const select=$(\"mediaFolderFilter\"),current=select.value||\"all\";\n  select.replaceChildren();\n  [[\"all\",\"Все папки\"],[\"unfiled\",\"Без папки\"]].forEach(([value,label])=>{\n    const option=document.createElement(\"option\");option.value=value;option.textContent=label;select.append(option);\n  });\n  mediaFolders.forEach(folder=>{\n    const option=document.createElement(\"option\");option.value=folder.id;option.textContent=folder.name+\" (\"+folder.media_count+\")\";select.append(option);\n  });\n  select.value=[...select.options].some(option=>option.value===current)?current:\"all\";\n  const chips=$(\"mediaFolderChips\");chips.replaceChildren();\n  if(!mediaFolders.length){\n    const hint=document.createElement(\"span\");hint.className=\"media-card-meta\";hint.textContent=\"Создайте папки, чтобы упорядочить файлы.\";chips.append(hint);return;\n  }\n  mediaFolders.forEach(folder=>{\n    const chip=document.createElement(\"span\");chip.className=\"media-folder-chip\";\n    const choose=document.createElement(\"button\");choose.type=\"button\";choose.textContent=folder.name+\" · \"+folder.media_count;\n    choose.onclick=()=>{$(\"mediaFolderFilter\").value=folder.id;loadMedia(true)};\n    const rename=document.createElement(\"button\");rename.type=\"button\";rename.title=\"Переименовать папку\";rename.textContent=\"✎\";\n    rename.onclick=()=>renameMediaFolder(folder);\n    const remove=document.createElement(\"button\");remove.type=\"button\";remove.title=\"Удалить папку\";remove.textContent=\"×\";\n    remove.onclick=()=>removeMediaFolder(folder);\n    chip.append(choose,rename,remove);chips.append(chip);\n  });\n}\nfunction renderMedia(){\n  renderMediaFolders();\n  const grid=$(\"mediaGrid\");grid.replaceChildren();\n  if(!mediaItems.length){\n    const empty=document.createElement(\"div\");empty.className=\"empty\";\n    const title=document.createElement(\"b\");title.textContent=\"Файлы не найдены\";\n    empty.append(title,document.createTextNode(\"Загрузите фотографию или видео через редактор публикаций либо измените фильтры.\"));\n    grid.append(empty);\n  }\n  mediaItems.forEach(item=>{\n    const card=document.createElement(\"article\");card.className=\"media-card\";\n    const preview=document.createElement(\"div\");preview.className=\"media-card-preview\";\n    if(String(item.mime_type||\"\").startsWith(\"image/\")){\n      const image=document.createElement(\"img\");image.src=\"/media/\"+encodeURIComponent(item.id);image.alt=item.alt_text||item.original_filename||\"GlowRush media\";image.loading=\"lazy\";preview.append(image);\n    }else if(String(item.mime_type||\"\").startsWith(\"video/\")){\n      const video=document.createElement(\"video\");video.src=\"/media/\"+encodeURIComponent(item.id);video.muted=true;video.playsInline=true;video.preload=\"metadata\";video.controls=true;preview.append(video);\n    }else preview.textContent=\"Файл\";\n    const body=document.createElement(\"div\");body.className=\"media-card-body\";\n    const name=document.createElement(\"div\");name.className=\"media-card-name\";name.textContent=item.original_filename||\"Без названия\";name.title=item.original_filename||\"\";\n    const meta=document.createElement(\"div\");meta.className=\"media-card-meta\";\n    const kind=String(item.mime_type||\"\").startsWith(\"image/\")?\"Фото\":\"Видео\";\n    meta.textContent=kind+\" · \"+mediaBytes(item.byte_size)+\" · \"+mediaDate(item.created_at)+\" · Используется: \"+Number(item.usage_count||0);\n    const folder=document.createElement(\"select\");folder.className=\"field media-card-folder\";folder.setAttribute(\"aria-label\",\"Папка файла\");\n    const noFolder=document.createElement(\"option\");noFolder.value=\"\";noFolder.textContent=\"Без папки\";folder.append(noFolder);\n    mediaFolders.forEach(folderInfo=>{const option=document.createElement(\"option\");option.value=folderInfo.id;option.textContent=folderInfo.name;folder.append(option)});\n    folder.value=item.folder_id||\"\";\n    folder.onchange=()=>saveMediaItem(item.id,{folderId:folder.value||null});\n    const tags=document.createElement(\"div\");tags.className=\"media-card-tags\";\n    (Array.isArray(item.tags)?item.tags:[]).forEach(tagName=>{const tag=document.createElement(\"span\");tag.className=\"media-card-tag\";tag.textContent=\"#\"+tagName;tags.append(tag)});\n    if(!item.tags?.length){const noTags=document.createElement(\"span\");noTags.className=\"media-card-meta\";noTags.textContent=\"Нет тегов\";tags.append(noTags)}\n    const actions=document.createElement(\"div\");actions.className=\"media-card-actions\";\n    const favorite=document.createElement(\"button\");favorite.type=\"button\";favorite.className=item.is_favorite?\"primary-action\":\"\";favorite.textContent=item.is_favorite?\"★ Избранное\":\"☆ В избранное\";favorite.onclick=()=>saveMediaItem(item.id,{isFavorite:!item.is_favorite});\n    const tagButton=document.createElement(\"button\");tagButton.type=\"button\";tagButton.textContent=\"Теги\";tagButton.onclick=()=>editMediaTags(item);\n    const use=document.createElement(\"button\");use.type=\"button\";use.className=\"primary-action\";use.textContent=\"В редактор\";use.onclick=()=>useMediaInComposer(item);\n    const remove=document.createElement(\"button\");remove.type=\"button\";remove.className=\"danger-action\";remove.textContent=Number(item.usage_count||0)>0?\"Используется\":\"Удалить\";\n    remove.disabled=Number(item.usage_count||0)>0;remove.title=remove.disabled?\"Файл используется в публикации и защищён от удаления\":\"Удалить файл из медиатеки и R2\";\n    remove.onclick=()=>deleteMediaAsset(item);\n    actions.append(favorite,tagButton,use,remove);\n    body.append(name,meta,folder,tags,actions);card.append(preview,body);grid.append(card);\n  });\n  $(\"mediaMoreWrap\").hidden=!mediaHasMore;\n  $(\"mediaLibraryMessage\").textContent=mediaItems.length?\"Найдено файлов: \"+mediaItems.length+(mediaHasMore?\" · можно загрузить ещё\":\"\"):\"\";\n}\nasync function loadMedia(reset=true){\n  if(trialMode){$(\"mediaLibraryMessage\").textContent=\"В пробном режиме реальная медиатека недоступна.\";$(\"mediaGrid\").replaceChildren();return}\n  if(!connected){$(\"mediaLibraryMessage\").textContent=\"Сначала подключите аккаунт администратора.\";$(\"mediaGrid\").replaceChildren();return}\n  if(reset){mediaOffset=0;mediaItems=[]}\n  $(\"mediaLibraryMessage\").textContent=\"Загружаем медиатеку…\";\n  $(\"mediaRefresh\").disabled=true;$(\"mediaMore\").disabled=true;\n  try{\n    const data=await api(\"/admin/media?\"+mediaQueryString(),{headers:headers()});\n    mediaFolders=data.folders||[];\n    const next=data.media||[];\n    mediaItems=reset?next:mediaItems.concat(next);\n    mediaOffset=Number(data.offset||0)+next.length;\n    mediaHasMore=Boolean(data.hasMore);\n    renderMedia();\n  }catch(error){\n    $(\"mediaLibraryMessage\").textContent=\"Не удалось загрузить медиатеку: \"+error.message;\n    if(reset)$(\"mediaGrid\").replaceChildren();\n  }finally{$(\"mediaRefresh\").disabled=false;$(\"mediaMore\").disabled=false}\n}\nasync function saveMediaItem(mediaId,changes){\n  try{\n    await api(\"/admin/media/\"+encodeURIComponent(mediaId),{method:\"PUT\",headers:{...headers(),\"Content-Type\":\"application/json\"},body:JSON.stringify(changes)});\n    await loadMedia(true);notify(\"Изменения медиа сохранены\");\n  }catch(error){say(\"Не удалось обновить файл: \"+error.message,\"error\");await loadMedia(true)}\n}\nasync function editMediaTags(item){\n  const existing=Array.isArray(item.tags)?item.tags.join(\", \"):\"\";\n  const value=window.prompt(\"Теги через запятую (до 12 тегов):\",existing);\n  if(value===null)return;\n  const tags=value.split(\",\").map(tag=>tag.trim()).filter(Boolean);\n  try{\n    await api(\"/admin/media/\"+encodeURIComponent(item.id)+\"/tags\",{method:\"POST\",headers:{...headers(),\"Content-Type\":\"application/json\"},body:JSON.stringify({tags})});\n    await loadMedia(true);notify(\"Теги обновлены\");\n  }catch(error){say(\"Не удалось сохранить теги: \"+error.message,\"error\")}\n}\nasync function createMediaFolder(){\n  const name=window.prompt(\"Название новой папки:\");\n  if(name===null)return;\n  try{\n    await api(\"/admin/media/folders\",{method:\"POST\",headers:{...headers(),\"Content-Type\":\"application/json\"},body:JSON.stringify({name})});\n    await loadMedia(true);notify(\"Папка создана\");\n  }catch(error){say(\"Не удалось создать папку: \"+error.message,\"error\")}\n}\nasync function renameMediaFolder(folder){\n  const name=window.prompt(\"Новое название папки:\",folder.name);\n  if(name===null)return;\n  try{\n    await api(\"/admin/media/folders/\"+encodeURIComponent(folder.id),{method:\"PUT\",headers:{...headers(),\"Content-Type\":\"application/json\"},body:JSON.stringify({name})});\n    await loadMedia(true);notify(\"Папка переименована\");\n  }catch(error){say(\"Не удалось переименовать папку: \"+error.message,\"error\")}\n}\nasync function removeMediaFolder(folder){\n  if(!confirm(\"Удалить папку «\"+folder.name+\"»? Файлы останутся в медиатеке и перейдут в «Без папки».\"))return;\n  try{\n    await api(\"/admin/media/folders/\"+encodeURIComponent(folder.id),{method:\"DELETE\",headers:headers()});\n    await loadMedia(true);notify(\"Папка удалена\");\n  }catch(error){say(\"Не удалось удалить папку: \"+error.message,\"error\")}\n}\nasync function deleteMediaAsset(item){\n  if(Number(item.usage_count||0)>0)return say(\"Этот файл используется публикацией и защищён от удаления.\",\"error\");\n  if(!confirm(\"Удалить файл «\"+(item.original_filename||\"Без названия\")+\"» из медиатеки и R2? Это действие необратимо.\"))return;\n  try{\n    await api(\"/admin/media/\"+encodeURIComponent(item.id),{method:\"DELETE\",headers:headers()});\n    await loadMedia(true);notify(\"Файл удалён\");\n  }catch(error){say(\"Файл не удалён: \"+error.message,\"error\");await loadMedia(true)}\n}\nfunction useMediaInComposer(item){\n  if(editingPost&&!confirm(\"Открыть файл как новую публикацию? Несохранённые изменения текущей публикации будут потеряны.\"))return;\n  resetEditor();\n  selectedMediaId=item.id;\n  selectedMediaType=String(item.mime_type||\"\").startsWith(\"video/\")?\"reel\":\"image\";\n  setMode(selectedMediaType);\n  view(\"create\");\n  say(\"Файл выбран. Добавьте подпись и сохраните черновик или расписание.\",\"success\");\n}\n$(\"mediaRefresh\").onclick=()=>loadMedia(true);\n$(\"mediaCreateFolder\").onclick=createMediaFolder;\n$(\"mediaMore\").onclick=()=>loadMedia(false);\n$(\"mediaOpenComposer\").onclick=()=>view(\"create\");\n$(\"mediaTypeFilter\").onchange=()=>loadMedia(true);\n$(\"mediaFolderFilter\").onchange=()=>loadMedia(true);\n$(\"mediaFavoritesOnly\").onchange=()=>loadMedia(true);\n$(\"mediaSearch\").onkeydown=event=>{if(event.key===\"Enter\")loadMedia(true)};\n\nfunction gridSafeUrl(value){\n  if(typeof value!==\"string\")return null;\n  try{const url=new URL(value);return url.protocol===\"https:\"?url.href:null}catch{return null}\n}\nfunction gridTypeLabel(item){\n  const type=String(item.mediaType||item.media_type||item.postType||item.post_type||\"\").toUpperCase();\n  if(type===\"VIDEO\"||type===\"REEL\"||type===\"REELS\")return \"▶\";\n  if(type===\"CAROUSEL_ALBUM\"||type===\"CAROUSEL\")return \"▤\";\n  return \"\";\n}\nfunction renderInstagramGrid(){\n  const grid=$(\"instagramGrid\");\n  if(!grid)return;\n  const planned=gridMode===\"planned\";\n  $(\"gridCurrentMode\").classList.toggle(\"active\",!planned);\n  $(\"gridPlannedMode\").classList.toggle(\"active\",planned);\n  $(\"gridDraftToggleWrap\").style.display=planned?\"flex\":\"none\";\n  $(\"gridPreviewTitle\").textContent=planned?\"Будущий профиль\":\"Текущий профиль\";\n  $(\"gridPreviewDescription\").textContent=planned?\"Запланированные материалы добавлены перед текущей сеткой Instagram.\":\"Последние публикации, полученные из Instagram Graph API.\";\n  let items=[];\n  if(planned){\n    const scheduled=[...gridScheduled].sort((a,b)=>new Date(b.scheduledAt||b.scheduled_at||0)-new Date(a.scheduledAt||a.scheduled_at||0));\n    const drafts=gridIncludeDrafts?[...gridDrafts].sort((a,b)=>new Date(b.createdAt||b.created_at||0)-new Date(a.createdAt||a.created_at||0)):[];\n    items=[...drafts,...scheduled,...gridCurrent];\n  }else items=[...gridCurrent];\n  $(\"gridPreviewCount\").textContent=items.length+\" материалов\";\n  grid.replaceChildren();\n  if(!items.length){\n    const empty=document.createElement(\"div\");empty.className=\"instagram-grid-empty\";\n    empty.textContent=planned?\"Нет запланированных публикаций. Создайте материал в студии или контент-плане.\":\"Instagram не вернул публикации для текущей сетки.\";\n    grid.append(empty);return;\n  }\n  items.forEach(item=>{\n    const isLocal=Boolean(item.editable||item.isDemo);\n    const tile=document.createElement(isLocal?\"button\":\"a\");\n    if(isLocal){tile.type=\"button\";tile.onclick=()=>openGridLocalPost(item)}\n    else{\n      const permalink=gridSafeUrl(item.permalink);\n      if(permalink){tile.href=permalink;tile.target=\"_blank\";tile.rel=\"noopener noreferrer\"}\n      else{tile.href=\"#\";tile.onclick=event=>event.preventDefault()}\n    }\n    tile.className=\"instagram-grid-tile\";\n    tile.setAttribute(\"aria-label\",(item.caption||\"Публикация\")+\" · \"+(item.postType||item.post_type||item.mediaType||\"Instagram\"));\n    const source=isLocal?(item.demoPreview||(item.mediaId?\"/media/\"+encodeURIComponent(item.mediaId):null)):gridSafeUrl(item.thumbnailUrl);\n    const type=gridTypeLabel(item);\n    if(source){\n      const safeSource=isLocal&&source.startsWith(\"/\")?source:gridSafeUrl(source);\n      if(safeSource){\n        const video=isLocal&&String(item.mimeType||\"\").startsWith(\"video/\");\n        const media=video?document.createElement(\"video\"):document.createElement(\"img\");\n        media.src=safeSource;\n        if(video){media.muted=true;media.playsInline=true;media.preload=\"metadata\"}else{media.alt=item.caption||\"Instagram media\";media.loading=\"lazy\"}\n        tile.append(media);\n      }\n    }\n    if(!tile.children.length){\n      const placeholder=document.createElement(\"div\");placeholder.className=\"instagram-grid-placeholder\";\n      placeholder.textContent=type||\"✦\";tile.append(placeholder);\n    }\n    if(type){const icon=document.createElement(\"span\");icon.className=\"instagram-grid-type\";icon.textContent=type;tile.append(icon)}\n    if(isLocal){\n      const status=document.createElement(\"span\");status.className=\"instagram-grid-status \"+(item.status===\"draft\"?\"draft\":\"scheduled\");\n      status.textContent=item.status===\"draft\"?\"ЧЕРНОВИК\":\"ЗАПЛАНИРОВАНО\";tile.append(status);\n    }\n    const overlay=document.createElement(\"span\");overlay.className=\"instagram-grid-overlay\";\n    const caption=document.createElement(\"span\");caption.className=\"instagram-grid-caption\";caption.textContent=(item.caption||\"Без подписи\").slice(0,150);\n    overlay.append(caption);tile.append(overlay);grid.append(tile);\n  });\n}\nfunction openGridLocalPost(item){\n  if(item.isDemo){\n    beginEdit({\n      id:item.id,caption:item.caption||\"\",post_type:item.postType||item.post_type||\"image\",\n      status:item.status||\"draft\",target_status:\"pending\",scheduled_at:item.scheduledAt||item.scheduled_at||null,\n      created_at:item.createdAt||item.created_at||new Date().toISOString(),isDemo:true,demoPreview:item.demoPreview\n    });\n    return;\n  }\n  beginEdit({\n    id:item.id,caption:item.caption||\"\",post_type:item.postType||\"image\",\n    status:item.status||\"scheduled\",target_status:item.targetStatus||\"pending\",\n    scheduled_at:item.scheduledAt||null,created_at:item.createdAt||new Date().toISOString(),\n    media_id:item.mediaId||null,mime_type:item.mimeType||null,original_filename:item.filename||null\n  });\n}\nasync function loadInstagramGrid(){\n  if(trialMode){renderInstagramGrid();return}\n  if(!connected){$(\"gridPreviewMessage\").textContent=\"Сначала подключите аккаунт администратора.\";$(\"instagramGrid\").replaceChildren();return}\n  $(\"gridPreviewMessage\").textContent=\"Загружаем сетку Instagram и будущие публикации…\";\n  $(\"gridRefresh\").disabled=true;\n  try{\n    const data=await api(\"/admin/grid\",{headers:headers()});\n    gridCurrent=Array.isArray(data.current)?data.current:[];\n    gridScheduled=Array.isArray(data.scheduled)?data.scheduled:[];\n    gridDrafts=Array.isArray(data.drafts)?data.drafts:[];\n    gridLoadedAt=data.generatedAt||null;\n    $(\"gridPreviewMessage\").textContent=data.liveError?\"Meta: \"+data.liveError:(data.partialNote||(gridLoadedAt?\"Обновлено \"+new Intl.DateTimeFormat(\"ru-RU\",{timeZone:\"Asia/Tashkent\",hour:\"2-digit\",minute:\"2-digit\",day:\"2-digit\",month:\"short\"}).format(new Date(gridLoadedAt)):\"\"));\n    renderInstagramGrid();\n  }catch(error){\n    $(\"gridPreviewMessage\").textContent=\"Не удалось загрузить Instagram Grid: \"+error.message;\n    if(!gridCurrent.length)$(\"instagramGrid\").replaceChildren();\n  }finally{$(\"gridRefresh\").disabled=false}\n}\n$(\"gridCurrentMode\").onclick=()=>{gridMode=\"current\";renderInstagramGrid()};\n$(\"gridPlannedMode\").onclick=()=>{gridMode=\"planned\";renderInstagramGrid()};\n$(\"gridIncludeDrafts\").onchange=event=>{gridIncludeDrafts=event.target.checked;renderInstagramGrid()};\n$(\"gridRefresh\").onclick=loadInstagramGrid;\n\nfunction aiCaptionFormInput(){\n  return {\n    productName:$(\"aiProductName\").value,\n    details:$(\"aiProductDetails\").value,\n    language:$(\"aiLanguage\").value,\n    format:$(\"aiFormat\").value,\n    tone:$(\"aiTone\").value,\n    audience:$(\"aiAudience\").value,\n    callToAction:$(\"aiCallToAction\").value\n  };\n}\nfunction renderAiCaption(data){\n  aiCaptionLast=data;\n  const panel=$(\"aiCaptionResultPanel\");panel.replaceChildren();\n  const caption=document.createElement(\"textarea\");caption.id=\"aiCaptionEditable\";caption.className=\"field\";caption.value=data.caption||\"\";\n  caption.setAttribute(\"aria-label\",\"Сгенерированная подпись\");\n  panel.append(caption);\n  if(data.storyOverlay){\n    const overlay=document.createElement(\"div\");overlay.className=\"caption-ai-story\";\n    const label=document.createElement(\"b\");label.textContent=\"Текст для Story overlay: \";\n    overlay.append(label,document.createTextNode(data.storyOverlay));panel.append(overlay);\n  }\n  if(Array.isArray(data.hashtags)&&data.hashtags.length){\n    const tags=document.createElement(\"div\");tags.className=\"caption-ai-tags\";\n    data.hashtags.forEach(value=>{const tag=document.createElement(\"span\");tag.className=\"caption-ai-tag\";tag.textContent=value;tags.append(tag)});\n    panel.append(tags);\n  }\n  $(\"aiCaptionActions\").hidden=false;\n}\nasync function generateAiCaption(){\n  if(aiCaptionBusy)return;\n  if(trialMode){\n    $(\"aiCaptionMessage\").textContent=\"AI-генерация отключена в пробном режиме: демо-режим не обращается к внешним сервисам.\";\n    return;\n  }\n  if(!connected){\n    $(\"aiCaptionMessage\").textContent=\"Сначала подключите аккаунт администратора.\";\n    return;\n  }\n  const input=aiCaptionFormInput();\n  if(!input.productName.trim()||!input.details.trim()){\n    $(\"aiCaptionMessage\").textContent=\"Укажите название продукта и подтверждённые факты о нём.\";\n    return;\n  }\n  aiCaptionBusy=true;\n  $(\"aiGenerateCaption\").disabled=true;\n  $(\"aiGenerateCaption\").textContent=\"Создаём текст…\";\n  $(\"aiCaptionMessage\").textContent=\"AI подбирает формулировки и хештеги…\";\n  try{\n    const data=await api(\"/admin/ai/caption\",{method:\"POST\",headers:{...headers(),\"Content-Type\":\"application/json\"},body:JSON.stringify(input)});\n    renderAiCaption(data);\n    $(\"aiCaptionMessage\").textContent=\"Готово. Проверьте факты и при необходимости отредактируйте текст перед публикацией.\";\n  }catch(error){\n    $(\"aiCaptionMessage\").textContent=\"Не удалось создать подпись: \"+error.message;\n  }finally{\n    aiCaptionBusy=false;\n    $(\"aiGenerateCaption\").disabled=false;\n    $(\"aiGenerateCaption\").textContent=\"✧ Создать подпись\";\n  }\n}\nasync function copyAiCaption(){\n  const text=$(\"aiCaptionEditable\")?.value||\"\";\n  if(!text)return;\n  try{\n    await navigator.clipboard.writeText(text);\n    $(\"aiCaptionMessage\").textContent=\"Подпись скопирована.\";\n  }catch{\n    $(\"aiCaptionEditable\").focus();$(\"aiCaptionEditable\").select();\n    $(\"aiCaptionMessage\").textContent=\"Выделите текст и скопируйте его вручную.\";\n  }\n}\nfunction insertAiCaption(){\n  const text=$(\"aiCaptionEditable\")?.value||\"\";\n  if(!text)return;\n  $(\"caption\").value=text;\n  $(\"caption\").dispatchEvent(new Event(\"input\"));\n  view(\"create\");\n  say(\"AI-подпись добавлена в редактор. Проверьте текст перед сохранением.\",\"success\");\n}\n$(\"aiGenerateCaption\").onclick=generateAiCaption;\n$(\"aiCopyCaption\").onclick=copyAiCaption;\n$(\"aiInsertCaption\").onclick=insertAiCaption;\n\nfunction plannerDateInput(value){\n  if(!value)return \"\";\n  const timestamp=Date.parse(value);\n  if(!Number.isFinite(timestamp))return \"\";\n  return new Date(timestamp+5*60*60*1000).toISOString().slice(0,16);\n}\nfunction plannerDateValue(value){\n  return value?new Date(value+\":00+05:00\").toISOString():null;\n}\nfunction plannerType(){return $(\"plannerType\").value}\nfunction plannerEligibleMedia(item){\n  return plannerType()===\"carousel\"?item.mime_type===\"image/jpeg\":[\"image/jpeg\",\"video/mp4\",\"video/quicktime\"].includes(item.mime_type);\n}\nfunction plannerFilePreview(item){\n  const video=String(item.mime_type||item.mimeType||\"\").startsWith(\"video/\");\n  const element=document.createElement(video?\"video\":\"img\");\n  element.src=\"/media/\"+encodeURIComponent(item.id);\n  if(video){element.muted=true;element.playsInline=true;element.preload=\"metadata\"}else{element.alt=item.original_filename||item.filename||\"Planner media\";element.loading=\"lazy\"}\n  return element;\n}\nfunction renderPlannerPicker(){\n  const host=$(\"plannerMediaPicker\");host.replaceChildren();\n  const eligible=plannerMedia.filter(plannerEligibleMedia);\n  const max=plannerType()===\"carousel\"?10:1;\n  $(\"plannerMediaHint\").textContent=plannerType()===\"carousel\"?\"Выберите от 2 до 10 фотографий JPEG. Порядок слайдов можно изменить ниже.\":\"Выберите одно фото или видео для Story.\";\n  if(!eligible.length){\n    const empty=document.createElement(\"div\");empty.className=\"planner-media-empty\";empty.textContent=\"Подходящих файлов пока нет. Сначала загрузите медиа в редактор публикаций.\";host.append(empty);return;\n  }\n  eligible.forEach(item=>{\n    const card=document.createElement(\"div\");card.className=\"planner-media-option\";\n    card.append(plannerFilePreview(item));\n    const button=document.createElement(\"button\");button.type=\"button\";\n    const selected=plannerSelectedIds.includes(item.id);\n    button.className=selected?\"selected\":\"\";\n    button.textContent=selected?\"✓ Добавлено\":(plannerType()===\"carousel\"?\"＋ Добавить слайд\":\"Выбрать\");\n    button.title=item.original_filename||\"\";\n    button.disabled=!selected&&plannerSelectedIds.length>=max;\n    button.onclick=()=>togglePlannerMedia(item.id);\n    card.append(button);host.append(card);\n  });\n}\nfunction renderPlannerSelected(){\n  const host=$(\"plannerSelectedMedia\");host.replaceChildren();\n  $(\"plannerSelectedCount\").textContent=plannerSelectedIds.length+\" файлов\";\n  if(!plannerSelectedIds.length){\n    const empty=document.createElement(\"div\");empty.className=\"planner-media-empty\";empty.textContent=\"Пока ничего не выбрано.\";host.append(empty);return;\n  }\n  plannerSelectedIds.forEach((id,index)=>{\n    const item=plannerMedia.find(media=>media.id===id);\n    if(!item)return;\n    const row=document.createElement(\"div\");row.className=\"planner-selected-row\";\n    const number=document.createElement(\"span\");number.className=\"planner-selected-index\";number.textContent=String(index+1);\n    row.append(number,plannerFilePreview(item));\n    const name=document.createElement(\"span\");name.className=\"planner-selected-name\";name.textContent=item.original_filename||\"Медиафайл\";name.title=name.textContent;row.append(name);\n    const controls=document.createElement(\"div\");controls.className=\"planner-selected-controls\";\n    const up=document.createElement(\"button\");up.type=\"button\";up.textContent=\"↑\";up.disabled=index===0;up.title=\"Переместить выше\";up.onclick=()=>movePlannerMedia(index,-1);\n    const down=document.createElement(\"button\");down.type=\"button\";down.textContent=\"↓\";down.disabled=index===plannerSelectedIds.length-1;down.title=\"Переместить ниже\";down.onclick=()=>movePlannerMedia(index,1);\n    const remove=document.createElement(\"button\");remove.type=\"button\";remove.textContent=\"×\";remove.title=\"Убрать из плана\";remove.onclick=()=>togglePlannerMedia(id);\n    controls.append(up,down,remove);row.append(controls);host.append(row);\n  });\n}\nfunction renderPlannerItems(){\n  const host=$(\"plannerItemsList\");host.replaceChildren();\n  if(!plannerItems.length){\n    const empty=document.createElement(\"div\");empty.className=\"empty\";\n    const title=document.createElement(\"b\");title.textContent=\"Пока нет планов\";\n    empty.append(title,document.createTextNode(\"Создайте карусель или Story из файлов медиатеки.\"));\n    host.append(empty);return;\n  }\n  plannerItems.forEach(item=>{\n    const card=document.createElement(\"article\");card.className=\"planner-item-card\";\n    const strip=document.createElement(\"div\");strip.className=\"planner-item-strip\";\n    (item.media||[]).slice(0,3).forEach(media=>strip.append(plannerFilePreview({\n      id:media.id,mime_type:media.mimeType,original_filename:media.filename\n    })));\n    while(strip.children.length<3){\n      const blank=document.createElement(\"div\");blank.className=\"planner-media-empty\";blank.textContent=\"✧\";strip.append(blank);\n    }\n    const body=document.createElement(\"div\");body.className=\"planner-item-body\";\n    const title=document.createElement(\"div\");title.className=\"planner-item-title\";title.textContent=item.title;\n    const meta=document.createElement(\"div\");meta.className=\"planner-item-meta\";\n    meta.textContent=(item.item_type===\"carousel\"?\"Карусель\":\"Story\")+\" · \"+(item.status===\"planned\"?\"План: \"+date(item.planned_at):\"Черновик\")+\" · \"+(item.media||[]).length+\" файл(а)\";\n    const caption=document.createElement(\"div\");caption.className=\"planner-item-caption\";caption.textContent=item.caption||\"Без текста\";\n    const actions=document.createElement(\"div\");actions.className=\"planner-item-actions\";\n    const edit=document.createElement(\"button\");edit.type=\"button\";edit.textContent=\"Редактировать\";edit.onclick=()=>openPlannerEditor(item.item_type,item);\n    const remove=document.createElement(\"button\");remove.type=\"button\";remove.className=\"danger\";remove.textContent=\"Удалить\";remove.onclick=()=>removePlannerItem(item);\n    actions.append(edit,remove);body.append(title,meta,caption,actions);card.append(strip,body);host.append(card);\n  });\n}\nasync function loadPlanner(){\n  if(trialMode)return;\n  if(!connected){$(\"plannerItemsMessage\").textContent=\"Сначала подключите аккаунт администратора.\";return}\n  $(\"plannerItemsMessage\").textContent=\"Загружаем планы…\";\n  try{\n    const [plans,media]=await Promise.all([\n      api(\"/admin/planner\",{headers:headers()}),\n      api(\"/admin/media?limit=100&type=all&offset=0\",{headers:headers()})\n    ]);\n    plannerItems=plans.items||[];\n    plannerMedia=media.media||[];\n    renderPlannerItems();\n    $(\"plannerItemsMessage\").textContent=\"Планы хранят ссылки на файлы медиатеки и не запускаются автоматическим издателем.\";\n  }catch(error){$(\"plannerItemsMessage\").textContent=\"Не удалось загрузить планировщик: \"+error.message}\n}\nfunction openPlannerEditor(type,item=null){\n  plannerEditingId=item?.id||null;\n  plannerSelectedIds=(item?.media||[]).map(media=>media.id);\n  $(\"plannerType\").value=type;\n  $(\"plannerTitle\").value=item?.title||\"\";\n  $(\"plannerCaption\").value=item?.caption||\"\";\n  $(\"plannerDate\").value=plannerDateInput(item?.planned_at);\n  $(\"plannerEditorTitle\").textContent=plannerEditingId?(type===\"carousel\"?\"Редактирование карусели\":\"Редактирование Story\"):(type===\"carousel\"?\"Новая карусель\":\"Новая Story\");\n  $(\"plannerEditorMessage\").textContent=\"\";\n  $(\"plannerEditor\").hidden=false;\n  renderPlannerPicker();renderPlannerSelected();\n  $(\"plannerEditor\").scrollIntoView({behavior:\"smooth\",block:\"start\"});\n}\nfunction togglePlannerMedia(id){\n  const index=plannerSelectedIds.indexOf(id);\n  if(index>=0)plannerSelectedIds.splice(index,1);\n  else{\n    const max=plannerType()===\"carousel\"?10:1;\n    if(plannerSelectedIds.length>=max)return;\n    plannerSelectedIds.push(id);\n  }\n  renderPlannerPicker();renderPlannerSelected();\n}\nfunction movePlannerMedia(index,direction){\n  const target=index+direction;\n  if(target<0||target>=plannerSelectedIds.length)return;\n  const next=[...plannerSelectedIds];[next[index],next[target]]=[next[target],next[index]];\n  plannerSelectedIds=next;renderPlannerPicker();renderPlannerSelected();\n}\nasync function savePlannerItem(){\n  if(trialMode||!connected)return;\n  const type=plannerType(),minimum=type===\"carousel\"?2:1,maximum=type===\"carousel\"?10:1;\n  if(plannerSelectedIds.length<minimum||plannerSelectedIds.length>maximum){\n    $(\"plannerEditorMessage\").textContent=type===\"carousel\"?\"Для карусели выберите от 2 до 10 фото.\":\"Для Story выберите один файл.\";\n    return;\n  }\n  const title=$(\"plannerTitle\").value.trim();\n  if(!title){$(\"plannerEditorMessage\").textContent=\"Введите название плана.\";return}\n  const plannedAt=plannerDateValue($(\"plannerDate\").value);\n  if($(\"plannerDate\").value&&(!plannedAt||Date.parse(plannedAt)<Date.now()+60000)){\n    $(\"plannerEditorMessage\").textContent=\"Плановая дата должна быть минимум на минуту позже текущего времени по Ташкенту.\";\n    return;\n  }\n  $(\"plannerSave\").disabled=true;$(\"plannerSave\").textContent=\"Сохраняем…\";\n  $(\"plannerEditorMessage\").textContent=\"Проверяем выбранные файлы и сохраняем последовательность…\";\n  try{\n    const payload={itemType:type,title,caption:$(\"plannerCaption\").value,plannedAt,mediaIds:plannerSelectedIds};\n    const url=plannerEditingId?\"/admin/planner/\"+encodeURIComponent(plannerEditingId):\"/admin/planner\";\n    await api(url,{method:plannerEditingId?\"PUT\":\"POST\",headers:{...headers(),\"Content-Type\":\"application/json\"},body:JSON.stringify(payload)});\n    $(\"plannerEditor\").hidden=true;plannerEditingId=null;plannerSelectedIds=[];\n    await loadPlanner();notify(\"План сохранён\");\n  }catch(error){$(\"plannerEditorMessage\").textContent=\"Не удалось сохранить план: \"+error.message}\n  finally{$(\"plannerSave\").disabled=false;$(\"plannerSave\").textContent=\"Сохранить план\"}\n}\nasync function removePlannerItem(item){\n  if(!confirm(\"Удалить план «\"+item.title+\"»? Файлы останутся в медиатеке.\"))return;\n  try{\n    await api(\"/admin/planner/\"+encodeURIComponent(item.id),{method:\"DELETE\",headers:headers()});\n    await loadPlanner();notify(\"План удалён\");\n  }catch(error){$(\"plannerItemsMessage\").textContent=\"Не удалось удалить план: \"+error.message}\n}\nfunction closePlannerEditor(){\n  plannerEditingId=null;plannerSelectedIds=[];$(\"plannerEditor\").hidden=true;\n}\n$(\"plannerNewCarousel\").onclick=()=>openPlannerEditor(\"carousel\");\n$(\"plannerNewStory\").onclick=()=>openPlannerEditor(\"story\");\n$(\"plannerCancel\").onclick=closePlannerEditor;\n$(\"plannerType\").onchange=()=>{plannerSelectedIds=[];renderPlannerPicker();renderPlannerSelected()};\n$(\"plannerRefreshMedia\").onclick=async()=>{\n  try{const data=await api(\"/admin/media?limit=100&type=all&offset=0\",{headers:headers()});plannerMedia=data.media||[];renderPlannerPicker();renderPlannerSelected()}\n  catch(error){$(\"plannerEditorMessage\").textContent=\"Не удалось обновить медиатеку: \"+error.message}\n};\n$(\"plannerSave\").onclick=savePlannerItem;\n\nfunction activityLabel(action){\n  const labels={\n    \"media.uploaded\":\"Загружен медиафайл\",\"media.folder.created\":\"Создана папка\",\n    \"media.folder.renamed\":\"Переименована папка\",\"media.folder.deleted\":\"Удалена папка\",\n    \"media.updated\":\"Обновлены настройки медиа\",\"media.tags.updated\":\"Обновлены теги\",\n    \"media.deleted\":\"Удалён медиафайл\",\"post.created\":\"Создана публикация\",\n    \"post.updated\":\"Изменена публикация\",\"post.deleted\":\"Удалена публикация\",\n    \"post.published\":\"Публикация отправлена в Instagram\",\"post.publish_failed\":\"Ошибка публикации\",\n    \"post.publish_unknown\":\"Требуется сверка публикации\",\"planner.created\":\"Создан план\",\n    \"planner.updated\":\"Обновлён план\",\"planner.deleted\":\"Удалён план\",\"ai.caption.generated\":\"Создана AI-подпись\"\n  };\n  return labels[action]||String(action||\"Событие\");\n}\nfunction activityIcon(action){\n  if(String(action).startsWith(\"post.published\"))return \"✓\";\n  if(String(action).includes(\"failed\")||String(action).includes(\"unknown\"))return \"!\";\n  if(String(action).startsWith(\"ai.\"))return \"✧\";\n  if(String(action).startsWith(\"media.\"))return \"▧\";\n  if(String(action).startsWith(\"planner.\"))return \"▤\";\n  if(String(action).startsWith(\"post.\"))return \"▣\";\n  return \"·\";\n}\nfunction renderActivity(){\n  const host=$(\"activityList\");host.replaceChildren();\n  if(!activityEntries.length){\n    const empty=document.createElement(\"div\");empty.className=\"activity-empty\";empty.textContent=\"Событий пока нет.\";host.append(empty);\n  }\n  activityEntries.forEach(entry=>{\n    const row=document.createElement(\"article\");row.className=\"activity-row\";\n    const icon=document.createElement(\"span\");icon.className=\"activity-icon\";icon.textContent=activityIcon(entry.action);\n    const content=document.createElement(\"div\");\n    const title=document.createElement(\"div\");title.className=\"activity-title\";title.textContent=activityLabel(entry.action);\n    const summary=document.createElement(\"div\");summary.className=\"activity-summary\";summary.textContent=entry.summary||\"\";\n    const metadata=document.createElement(\"div\");metadata.className=\"activity-meta\";\n    const details=[];\n    if(entry.entity_type)details.push(entry.entity_type);\n    if(entry.actor)details.push(entry.actor===\"admin_api\"?\"Общий ключ администратора\":entry.actor);\n    if(entry.metadata&&entry.metadata.postType)details.push(entry.metadata.postType===\"reel\"?\"Reels\":entry.metadata.postType);\n    if(entry.metadata&&entry.metadata.language)details.push(entry.metadata.language.toUpperCase());\n    if(entry.metadata&&entry.metadata.format)details.push(entry.metadata.format);\n    metadata.textContent=details.join(\" · \");\n    content.append(title,summary,metadata);\n    const time=document.createElement(\"time\");time.className=\"activity-time\";time.textContent=date(entry.created_at);\n    row.append(icon,content,time);host.append(row);\n  });\n  $(\"activityLoadMore\").hidden=!activityHasMore;\n}\nasync function loadActivity(reset=true){\n  if(trialMode||!connected)return;\n  if(reset){activityOffset=0;activityEntries=[]}\n  $(\"activityMessage\").textContent=\"Загружаем журнал…\";\n  $(\"refreshActivity\").disabled=true;$(\"activityLoadMore\").disabled=true;\n  try{\n    const data=await api(\"/admin/activity?limit=50&offset=\"+activityOffset,{headers:headers()});\n    const next=data.entries||[];\n    activityEntries=reset?next:activityEntries.concat(next);\n    activityOffset=Number(data.offset||0)+next.length;\n    activityHasMore=Boolean(data.hasMore);\n    renderActivity();\n    $(\"activityMessage\").textContent=activityEntries.length?\"Всего загружено: \"+activityEntries.length:\"\";\n  }catch(error){$(\"activityMessage\").textContent=\"Не удалось загрузить журнал: \"+error.message}\n  finally{$(\"refreshActivity\").disabled=false;$(\"activityLoadMore\").disabled=false}\n}\nfunction renderNotifications(){\n  const host=$(\"notificationList\");host.replaceChildren();\n  $(\"notificationBadge\").hidden=notificationUnreadCount<=0;\n  $(\"notificationBadge\").textContent=notificationUnreadCount>99?\"99+\":String(notificationUnreadCount);\n  $(\"notificationCountText\").textContent=notificationUnreadCount?notificationUnreadCount+\" непрочитанных\":\"Все уведомления прочитаны\";\n  $(\"notificationMarkAll\").disabled=notificationUnreadCount===0;\n  if(!notificationItems.length){\n    const empty=document.createElement(\"div\");empty.className=\"notification-empty\";empty.textContent=\"Уведомлений пока нет.\";host.append(empty);return;\n  }\n  notificationItems.forEach(item=>{\n    const row=document.createElement(\"article\");row.className=\"notification-row\"+(item.unread?\" unread\":\"\");\n    const title=document.createElement(\"b\");title.textContent=item.title||\"Уведомление\";\n    const message=document.createElement(\"p\");message.textContent=item.message||\"\";\n    const time=document.createElement(\"small\");time.textContent=date(item.created_at);\n    row.append(title,message,time);\n    if(item.unread){\n      const read=document.createElement(\"button\");read.type=\"button\";read.textContent=\"Отметить прочитанным\";\n      read.onclick=()=>markOneNotificationRead(item.id);row.append(read);\n    }\n    host.append(row);\n  });\n}\nasync function loadNotifications(){\n  if(trialMode||!connected)return;\n  try{\n    const data=await api(\"/admin/notifications?limit=30\",{headers:headers()});\n    notificationItems=data.notifications||[];\n    notificationUnreadCount=Number(data.unreadCount||0);\n    renderNotifications();\n  }catch(_error){}\n}\nasync function markOneNotificationRead(id){\n  try{\n    await api(\"/admin/notifications/\"+encodeURIComponent(id)+\"/read\",{method:\"PUT\",headers:headers()});\n    await loadNotifications();\n  }catch(error){notify(\"Не удалось обновить уведомление: \"+error.message)}\n}\nasync function markAllNotificationsRead(){\n  if(!notificationUnreadCount)return;\n  try{\n    await api(\"/admin/notifications/read-all\",{method:\"POST\",headers:headers()});\n    await loadNotifications();\n  }catch(error){notify(\"Не удалось отметить уведомления: \"+error.message)}\n}\n$(\"notificationToggle\").onclick=async()=>{\n  const panel=$(\"notificationPanel\"),open=panel.hidden;\n  panel.hidden=!open;$(\"notificationToggle\").setAttribute(\"aria-expanded\",String(open));\n  if(open)await loadNotifications();\n};\n$(\"notificationMarkAll\").onclick=markAllNotificationsRead;\n$(\"notificationViewActivity\").onclick=()=>{\n  $(\"notificationPanel\").hidden=true;\n  $(\"notificationToggle\").setAttribute(\"aria-expanded\",\"false\");\n  view(\"activity\");\n};\n$(\"refreshActivity\").onclick=()=>loadActivity(true);\n$(\"activityLoadMore\").onclick=()=>loadActivity(false);\n\nfunction analyticsFormat(value){return Number.isFinite(value)?new Intl.NumberFormat(\"ru-RU\",{maximumFractionDigits:0}).format(value):\"—\"}\nfunction analyticsDate(value){const date=new Date(value);return Number.isNaN(date.getTime())?value:new Intl.DateTimeFormat(\"ru-RU\",{timeZone:\"Asia/Tashkent\",day:\"2-digit\",month:\"short\"}).format(date)}\nfunction analyticsMetric(value){return value===undefined||value===null?\"—\":analyticsFormat(value)}\nfunction renderAnalytics(data){\n  const metrics=data.account?.metrics||{};\n  $(\"analyticsReach\").textContent=analyticsMetric(metrics.reach);\n  $(\"analyticsViews\").textContent=analyticsMetric(metrics.views);\n  $(\"analyticsEngaged\").textContent=analyticsMetric(metrics.accounts_engaged);\n  $(\"analyticsInteractions\").textContent=analyticsMetric(metrics.total_interactions);\n  const profile=data.account?.profile||{};\n  const profileMetrics=data.account?.profileMetrics||{};\n  $(\"analyticsFollowers\").textContent=analyticsMetric(profile.followersCount);\n  $(\"analyticsMediaCount\").textContent=analyticsMetric(profile.mediaCount);\n  $(\"analyticsProfileViews\").textContent=analyticsMetric(profileMetrics.profile_views);\n  $(\"analyticsWebsiteClicks\").textContent=analyticsMetric(profileMetrics.website_clicks);\n  $(\"analyticsProfileLinks\").textContent=analyticsMetric(profileMetrics.profile_links_taps);\n  $(\"analyticsUpdated\").textContent=data.generatedAt?\"Обновлено \"+new Intl.DateTimeFormat(\"ru-RU\",{timeZone:\"Asia/Tashkent\",hour:\"2-digit\",minute:\"2-digit\",day:\"2-digit\",month:\"short\"}).format(new Date(data.generatedAt)):\"\";\n  const trend=$(\"analyticsTrend\");trend.replaceChildren();\n  const points=Array.isArray(data.account?.trend)?data.account.trend:[];\n  const max=Math.max(1,...points.flatMap(point=>[point.views||0,point.reach||0]));\n  if(!points.length){\n    const empty=document.createElement(\"div\");empty.className=\"analytics-message\";empty.textContent=\"Meta не вернула дневные данные для этого периода.\";trend.append(empty);\n  }else{\n    points.forEach((point,index)=>{\n      const day=document.createElement(\"div\");day.className=\"analytics-day\";\n      const bars=document.createElement(\"div\");bars.className=\"analytics-bars\";\n      for(const name of [\"views\",\"reach\"]){\n        const bar=document.createElement(\"div\");bar.className=\"analytics-bar \"+name;\n        const value=Number(point[name]||0);bar.style.height=Math.max(2,Math.round(value/max*150))+\"px\";\n        bar.title=(name===\"views\"?\"Просмотры\":\"Охват\")+\": \"+analyticsFormat(value)+\" · \"+point.date;\n        bars.append(bar);\n      }\n      const label=document.createElement(\"div\");label.className=\"analytics-day-label\";\n      label.textContent=(index===0||index===points.length-1||index%Math.max(1,Math.ceil(points.length/10))===0)?point.date.slice(8,10):\"\";\n      day.append(bars,label);trend.append(day);\n    });\n  }\n  const messages=[];\n  if(data.account?.summaryError)messages.push(\"Итоговые метрики: \"+data.account.summaryError);\n  if(data.account?.trendError)messages.push(\"Динамика: \"+data.account.trendError);\n  if(data.account?.metrics?.reach===undefined)messages.push(data.notes?.reach||\"Охват за период недоступен.\");\n  if(data.account?.profileError)messages.push(\"Профиль: \"+data.account.profileError);\n  if(data.account?.profileMetricsError)messages.push(\"Дополнительные Insights: \"+data.account.profileMetricsError);\n  $(\"analyticsAccountMessage\").textContent=messages.length?messages.join(\" \"):\"Показатели загружены из Instagram Insights.\";\n  const history=data.history||{};\n  const historyMessages=[];\n  if(history.source===\"saved_snapshots\")historyMessages.push(\"Meta временно не вернула дневную динамику. Показаны ранее сохранённые значения (\"+Number(history.storedDays||0)+\" дней).\");\n  else if(history.source===\"merged\")historyMessages.push(\"Динамика объединяет актуальные данные Meta и сохранённые точки.\");\n  else if(history.source===\"live\")historyMessages.push(\"Получена актуальная дневная динамика из Meta. История сохраняется для последующих сравнений.\");\n  else historyMessages.push(\"История дневных значений пока не накоплена.\");\n  if(history.sampledAt)historyMessages.push(\"Последний снимок: \"+date(history.sampledAt));\n  if(history.snapshotError)historyMessages.push(\"Не удалось сохранить текущие точки истории.\");\n  $(\"analyticsHistoryStatus\").textContent=historyMessages.join(\" \");\n  const list=$(\"analyticsTopPosts\");list.replaceChildren();\n  const items=Array.isArray(data.content?.items)?data.content.items:[];\n  if(!items.length){\n    const empty=document.createElement(\"div\");empty.className=\"analytics-message\";empty.textContent=data.content?.error||\"Meta не вернула публикации за выбранный период.\";list.append(empty);\n  }else{\n    items.forEach((item,index)=>{\n      const row=document.createElement(\"div\");row.className=\"analytics-post\";\n      const left=document.createElement(\"div\"),title=document.createElement(\"div\"),meta=document.createElement(\"div\");\n      title.className=\"analytics-post-title\";title.textContent=(index+1)+\". \"+(item.caption||\"Без подписи\").slice(0,100);\n      meta.className=\"analytics-post-meta\";\n      meta.textContent=(item.productType||item.mediaType||\"Публикация\")+\" · \"+(item.timestamp?analyticsDate(item.timestamp):\"Дата неизвестна\");\n      if(item.permalink){const link=document.createElement(\"a\");link.href=item.permalink;link.target=\"_blank\";link.rel=\"noopener noreferrer\";link.textContent=\"Открыть в Instagram\";link.style.cssText=\"display:inline-block;margin-top:4px;color:#b13b75;font-size:9px;font-weight:800\";meta.append(document.createTextNode(\" · \"),link);}\n      left.append(title,meta);\n      const right=document.createElement(\"div\");right.className=\"analytics-post-metrics\";\n      right.textContent=analyticsFormat(item.metrics?.total_interactions);\n      const small=document.createElement(\"small\");\n      small.textContent=\"Взаимодействия · \"+(item.engagementRate===null||item.engagementRate===undefined?\"ER —\":\"ER \"+item.engagementRate.toLocaleString(\"ru-RU\")+\"%\");\n      right.append(small);row.append(left,right);list.append(row);\n      if(item.insightsError){const note=document.createElement(\"div\");note.className=\"analytics-post-meta\";note.textContent=\"Insights: \"+item.insightsError;left.append(note);}\n    });\n  }\n  const errors=[];\n  if(data.content?.error)errors.push(data.content.error);\n  $(\"analyticsContentError\").replaceChildren();\n  if(errors.length){const box=document.createElement(\"div\");box.className=\"analytics-error\";box.textContent=errors.join(\" \");$(\"analyticsContentError\").append(box);}\n}\nasync function loadAnalytics(force=false){\n  if(trialMode){\n    $(\"analyticsAccountMessage\").textContent=\"В пробном режиме Instagram Insights отключён. Тестовые действия не обращаются к Meta.\";\n    $(\"analyticsTopPosts\").textContent=\"Завершите пробный режим, чтобы загрузить реальные данные.\";return;\n  }\n  if(!connected)return;\n  $(\"analyticsAccountMessage\").textContent=\"Загружаем данные Instagram Insights…\";\n  if(!force&&analyticsData&&analyticsData.range?.days===analyticsDays){renderAnalytics(analyticsData);return;}\n  $(\"refreshAnalytics\").disabled=true;\n  try{\n    const data=await api(\"/admin/analytics?days=\"+analyticsDays,{headers:headers()});analyticsData=data;renderAnalytics(data);\n  }catch(error){\n    $(\"analyticsAccountMessage\").textContent=error.message||\"Не удалось загрузить аналитику.\";\n    $(\"analyticsTopPosts\").textContent=\"Нет данных.\";\n  }finally{$(\"refreshAnalytics\").disabled=false}\n}\ndocument.querySelectorAll(\"[data-analytics-days]\").forEach(button=>button.onclick=()=>{\n  analyticsDays=Number(button.dataset.analyticsDays);\n  document.querySelectorAll(\"[data-analytics-days]\").forEach(item=>item.classList.toggle(\"active\",Number(item.dataset.analyticsDays)===analyticsDays));\n  analyticsData=null;loadAnalytics();\n});\n$(\"refreshAnalytics\").onclick=()=>{analyticsData=null;loadAnalytics(true)};\n\n\nlet growthIdentity=null,growthSelectedProduct=null,growthPosts=[],growthCampaignCache=[];\nfunction growthSetMessage(message,type){\n  const node=$(\"growthMessage\");if(!node)return;\n  node.textContent=message||\"\";node.className=\"growth-message\"+(type?\" \"+type:\"\");\n}\nfunction growthElement(tag,className,text){\n  const node=document.createElement(tag);if(className)node.className=className;if(text!==undefined)node.textContent=String(text);return node;\n}\nfunction growthEmpty(host,message){\n  host.replaceChildren(growthElement(\"div\",\"growth-empty\",message));\n}\nfunction growthBtn(label,action,variant=\"secondary\"){\n  const button=growthElement(\"button\",\"btn \"+variant,label);button.type=\"button\";button.onclick=action;return button;\n}\nasync function growthLoadData(){\n  if(!connected||trialMode)return;\n  growthSetMessage(\"Загружаем данные Growth Hub…\");\n  const jobs=[\n    ...([\"owner\",\"admin\"].includes(growthIdentity?.role)?[[\"team\",()=>api(\"/admin/team\",{headers:headers()})]]:[]),\n    [\"approvals\",()=>api(\"/admin/approvals\",{headers:headers()})],\n    [\"campaigns\",()=>api(\"/admin/campaigns\",{headers:headers()})],\n    [\"hashtags\",()=>api(\"/admin/hashtags\",{headers:headers()})],\n    [\"competitors\",()=>api(\"/admin/competitors\",{headers:headers()})],\n    [\"schedule\",()=>api(\"/admin/schedule-insights\",{headers:headers()})],\n    [\"integrations\",()=>api(\"/admin/integrations\",{headers:headers()})],\n    [\"posts\",()=>api(\"/admin/posts\",{headers:headers()})]\n  ];\n  const results=await Promise.all(jobs.map(async([key,fn])=>{try{return[key,await fn(),null]}catch(error){return[key,null,error]}}));\n  const data=Object.fromEntries(results.map(([key,value,error])=>[key,{value,error}]));\n  renderGrowthTeam(data.team?.value,data.team?.error);\n  renderGrowthApprovals(data.approvals.value,data.approvals.error);\n  renderGrowthCampaigns(data.campaigns.value,data.campaigns.error,data.posts.value?.posts||[]);\n  renderGrowthHashtags(data.hashtags.value,data.hashtags.error);\n  renderGrowthCompetitors(data.competitors.value,data.competitors.error);\n  renderGrowthSchedule(data.schedule.value,data.schedule.error);\n  renderGrowthIntegrations(data.integrations.value,data.integrations.error);\n  renderGrowthRecycling(data.posts.value?.posts||[],data.posts.error);\n  const errors=results.filter(row=>row[2]).map(row=>row[0]+\": \"+row[2].message);\n  growthSetMessage(errors.length?\"Часть разделов недоступна: \"+errors.join(\" · \"):\"Все разделы Growth Hub загружены.\",errors.length?\"error\":\"success\");\n}\nasync function loadGrowthWorkspace(){\n  if(!connected||trialMode)return;\n  try{const session=await api(\"/admin/session\",{headers:headers()});growthIdentity=session.user||null;}\n  catch(error){growthSetMessage(\"Не удалось определить роль аккаунта: \"+error.message,\"error\");return}\n  const role=growthIdentity?.role||\"viewer\",owner=role===\"owner\",admin=role===\"admin\",editor=role===\"editor\";\n  const canManageTeam=owner||admin,canCreate=owner||admin||editor,canApprove=owner||admin||role===\"approver\";\n  [\"growthMemberName\",\"growthMemberEmail\",\"growthMemberRole\"].forEach(id=>{const node=$(id);if(node?.parentElement)node.parentElement.hidden=!owner});\n  $(\"growthCreateMember\").hidden=!owner;\n  $(\"growthTeamList\").hidden=!canManageTeam;\n  $(\"growthCreateCampaign\").hidden=!canCreate;\n  [\"growthCampaignName\",\"growthCampaignGoal\",\"growthCampaignStart\",\"growthCampaignEnd\",\"growthCampaignBudget\"].forEach(id=>{const node=$(id);if(node?.parentElement)node.parentElement.hidden=!canCreate});\n  $(\"growthCreateCompetitor\").hidden=!canCreate;\n  [\"growthCompetitorPlatform\",\"growthCompetitorHandle\",\"growthCompetitorUrl\",\"growthCompetitorNotes\"].forEach(id=>{const node=$(id);if(node?.parentElement)node.parentElement.hidden=!canCreate});\n  $(\"growthCreateHashtags\").hidden=!canCreate;\n  [\"growthHashtagName\",\"growthHashtagCategory\",\"growthHashtagTags\"].forEach(id=>{const node=$(id);if(node?.parentElement)node.parentElement.hidden=!canCreate});\n  $(\"growthGenerateIdeas\").hidden=!canCreate;\n  $(\"growthGenerateCaption\").hidden=!canCreate;\n  $(\"growthTestTelegram\").hidden=!(owner||admin);\n  growthSetMessage(\"Вы вошли как \"+(growthIdentity?.name||role)+\" · роль \"+role+\".\");\n  await growthLoadData();\n}\nfunction renderGrowthTeam(data,error){\n  const host=$(\"growthTeamList\");host.replaceChildren();\n  if(![\"owner\",\"admin\"].includes(growthIdentity?.role)){growthEmpty(host,\"Состав команды доступен владельцу и администраторам.\");return}\n  if(error){growthEmpty(host,error.message);return}\n  const members=Array.isArray(data?.members)?data.members:[];\n  if(!members.length){growthEmpty(host,\"Пока нет дополнительных участников команды.\");return}\n  members.forEach(member=>{\n    const row=growthElement(\"div\",\"growth-row\"),main=growthElement(\"div\",\"growth-row-main\");\n    main.append(growthElement(\"div\",\"growth-row-title\",member.name||\"Сотрудник\"));\n    main.append(growthElement(\"div\",\"growth-row-text\",(member.email||\"Без email\")+\" · \"+member.role+\" · \"+(member.revoked_at?\"Доступ отозван\":\"Активен\")));\n    if(member.key_prefix)main.append(growthElement(\"div\",\"growth-badge\", \"Ключ · \"+member.key_prefix+\"…\"));\n    row.append(main);\n    if(growthIdentity?.role===\"owner\"&&!member.revoked_at)row.append(growthBtn(\"Отозвать\",async()=>{\n      if(!confirm(\"Отозвать доступ для \"+member.name+\"?\"))return;\n      try{await api(\"/admin/team/\"+encodeURIComponent(member.id),{method:\"DELETE\",headers:headers()});notify(\"Доступ отозван\");await growthLoadData()}\n      catch(error){notify(\"Не удалось отозвать доступ: \"+error.message)}\n    }));\n    host.append(row);\n  });\n}\nfunction renderGrowthApprovals(data,error){\n  const host=$(\"growthApprovalList\");host.replaceChildren();\n  if(error){growthEmpty(host,error.message);return}\n  const items=Array.isArray(data?.items)?data.items:[];\n  if(!items.length){growthEmpty(host,\"Новых публикаций на согласование нет.\");return}\n  items.forEach(item=>{\n    const row=growthElement(\"article\",\"growth-row\"),main=growthElement(\"div\",\"growth-row-main\");\n    main.append(growthElement(\"div\",\"growth-row-title\",(item.post_type===\"reel\"?\"Reels\":\"Фото\")+\" · \"+(item.caption||\"Без подписи\").slice(0,100)));\n    main.append(growthElement(\"div\",\"growth-row-text\",\"Запрос: \"+date(item.requested_at)+\" · Автор: \"+(item.requested_by||\"не указан\")));\n    const actions=growthElement(\"div\",\"growth-row-actions\");\n    if([\"owner\",\"admin\",\"approver\"].includes(growthIdentity?.role)){\n      actions.append(growthBtn(\"Одобрить\",()=>growthReviewApproval(item.request_id,\"approved\"),\"primary\"));\n      actions.append(growthBtn(\"Вернуть\",()=>growthReviewApproval(item.request_id,\"rejected\")));\n      row.append(main,actions);\n    }else row.append(main);\n    host.append(row);\n  });\n}\nasync function growthReviewApproval(id,status){\n  const note=prompt(status===\"approved\"?\"Комментарий к одобрению (необязательно):\":\"Что нужно исправить? (необязательно):\",\"\")||\"\";\n  try{await api(\"/admin/approvals/\"+encodeURIComponent(id),{method:\"POST\",headers:{...headers(),\"Content-Type\":\"application/json\"},body:JSON.stringify({status,note})});notify(status===\"approved\"?\"Публикация одобрена\":\"Материал возвращён\");await growthLoadData()}\n  catch(error){notify(\"Не удалось обработать согласование: \"+error.message)}\n}\nfunction renderGrowthCampaigns(data,error,posts){\n  const host=$(\"growthCampaignList\");host.replaceChildren();growthCampaignCache=Array.isArray(data?.campaigns)?data.campaigns:[];\n  if(error){growthEmpty(host,error.message);return}\n  if(!growthCampaignCache.length){growthEmpty(host,\"Кампаний пока нет.\");return}\n  const choices=(Array.isArray(posts)?posts:[]).slice(0,50);\n  growthCampaignCache.forEach(campaign=>{\n    const row=growthElement(\"div\",\"growth-row\"),main=growthElement(\"div\",\"growth-row-main\");\n    main.append(growthElement(\"div\",\"growth-row-title\",campaign.name));\n    main.append(growthElement(\"div\",\"growth-row-text\",(campaign.goal||\"Без описания\")+\" · \"+campaign.status+\" · Публикаций: \"+Number(campaign.post_count||0)+(campaign.budget_uzs?\" · Бюджет: \"+analyticsFormat(campaign.budget_uzs)+\" UZS\":\"\")));\n    const actions=growthElement(\"div\",\"growth-row-actions\");\n    if(choices.length&&[\"owner\",\"admin\",\"editor\"].includes(growthIdentity?.role)){\n      const select=growthElement(\"select\",\"field\");select.style.maxWidth=\"190px\";\n      select.append(new Option(\"Привязать публикацию…\",\"\"));\n      choices.forEach(post=>select.append(new Option((post.caption||post.id).slice(0,45)+\" · \"+post.status,post.id)));\n      actions.append(select,growthBtn(\"Связать\",async()=>{\n        if(!select.value)return notify(\"Выберите публикацию\");\n        try{await api(\"/admin/campaigns/\"+encodeURIComponent(campaign.id)+\"/posts\",{method:\"POST\",headers:{...headers(),\"Content-Type\":\"application/json\"},body:JSON.stringify({postId:select.value})});notify(\"Публикация привязана к кампании\");await growthLoadData()}\n        catch(error){notify(\"Не удалось связать: \"+error.message)}\n      }));\n    }\n    if([\"owner\",\"admin\"].includes(growthIdentity?.role)){\n      actions.append(growthBtn(\"Изменить цель\",async()=>{\n        const goal=prompt(\"Цель кампании:\",campaign.goal||\"\");if(goal===null)return;\n        try{await api(\"/admin/campaigns/\"+encodeURIComponent(campaign.id),{method:\"PUT\",headers:{...headers(),\"Content-Type\":\"application/json\"},body:JSON.stringify({goal})});notify(\"Кампания обновлена\");await growthLoadData()}\n        catch(error){notify(\"Не удалось обновить кампанию: \"+error.message)}\n      }));\n      if(campaign.status!==\"archived\")actions.append(growthBtn(\"Архивировать\",async()=>{\n        if(!confirm(\"Архивировать кампанию «\"+campaign.name+\"»?\"))return;\n        try{await api(\"/admin/campaigns/\"+encodeURIComponent(campaign.id),{method:\"DELETE\",headers:headers()});notify(\"Кампания архивирована\");await growthLoadData()}\n        catch(error){notify(\"Не удалось архивировать: \"+error.message)}\n      }));\n    }\n    row.append(main,actions);host.append(row);\n  });\n}\nfunction renderGrowthHashtags(data,error){\n  const host=$(\"growthHashtagList\");host.replaceChildren();\n  if(error){growthEmpty(host,error.message);return}\n  const sets=Array.isArray(data?.sets)?data.sets:[];\n  if(!sets.length){growthEmpty(host,\"Сохранённых наборов пока нет.\");return}\n  sets.forEach(set=>{\n    const row=growthElement(\"div\",\"growth-row\"),main=growthElement(\"div\",\"growth-row-main\");\n    main.append(growthElement(\"div\",\"growth-row-title\",set.name+\" · \"+(set.category||\"Без категории\")));\n    main.append(growthElement(\"div\",\"growth-row-text\",(set.tags||[]).join(\" \")));\n    main.append(growthElement(\"div\",\"growth-badge\",\"Использований: \"+Number(set.uses_count||0)));\n    const actions=growthElement(\"div\",\"growth-row-actions\");\n    if([\"owner\",\"admin\",\"editor\"].includes(growthIdentity?.role))actions.append(growthBtn(\"Скопировать\",async()=>{\n      try{const data=await api(\"/admin/hashtags/\"+encodeURIComponent(set.id)+\"/use\",{method:\"POST\",headers:headers()});const value=(data.tags||[]).join(\" \");if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(value);else{const box=growthElement(\"textarea\",\"\");box.value=value;document.body.append(box);box.select();document.execCommand(\"copy\");box.remove()}notify(\"Хештеги скопированы\")}\n      catch(error){notify(\"Не удалось использовать набор: \"+error.message)}\n    }));\n    if([\"owner\",\"admin\",\"editor\"].includes(growthIdentity?.role))    actions.append(growthBtn(\"Изменить\",async()=>{\n      const name=prompt(\"Название набора:\",set.name);if(name===null)return;\n      const tags=prompt(\"Хештеги через пробел:\",(set.tags||[]).join(\" \"));if(tags===null)return;\n      try{await api(\"/admin/hashtags/\"+encodeURIComponent(set.id),{method:\"PUT\",headers:{...headers(),\"Content-Type\":\"application/json\"},body:JSON.stringify({name,tags})});notify(\"Набор обновлён\");await growthLoadData()}\n      catch(error){notify(\"Не удалось обновить набор: \"+error.message)}\n    }));\n    if([\"owner\",\"admin\"].includes(growthIdentity?.role))    actions.append(growthBtn(\"Удалить\",async()=>{\n      if(!confirm(\"Удалить набор «\"+set.name+\"»?\"))return;\n      try{await api(\"/admin/hashtags/\"+encodeURIComponent(set.id),{method:\"DELETE\",headers:headers()});await growthLoadData()}\n      catch(error){notify(\"Не удалось удалить набор: \"+error.message)}\n    }));\n    row.append(main,actions);host.append(row);\n  });\n}\nfunction renderGrowthCompetitors(data,error){\n  const host=$(\"growthCompetitorList\");host.replaceChildren();\n  if(error){growthEmpty(host,error.message);return}\n  const items=Array.isArray(data?.competitors)?data.competitors:[];\n  if(!items.length){growthEmpty(host,\"Профили конкурентов не добавлены.\");return}\n  items.forEach(item=>{\n    const row=growthElement(\"div\",\"growth-row\"),main=growthElement(\"div\",\"growth-row-main\");\n    main.append(growthElement(\"div\",\"growth-row-title\",\"@\"+item.handle+\" · \"+item.platform));\n    main.append(growthElement(\"div\",\"growth-row-text\",(item.notes||\"Без заметок\")+\" · Наблюдений: \"+Number(item.observation_count||0)));\n    const actions=growthElement(\"div\",\"growth-row-actions\");\n    if([\"owner\",\"admin\",\"editor\"].includes(growthIdentity?.role))actions.append(growthBtn(\"Добавить наблюдение\",async()=>{\n      const note=prompt(\"Краткая заметка о публичном посте или активности:\",\"\");if(note===null)return;\n      const likes=prompt(\"Публичные лайки (необязательно):\",\"\");if(likes===null)return;\n      const comments=prompt(\"Публичные комментарии (необязательно):\",\"\");if(comments===null)return;\n      const contentUrl=prompt(\"Ссылка на публичный пост (https://, необязательно):\",\"\")||\"\";\n      try{await api(\"/admin/competitors/\"+encodeURIComponent(item.id)+\"/observations\",{method:\"POST\",headers:{...headers(),\"Content-Type\":\"application/json\"},body:JSON.stringify({note,likes,comments,contentUrl})});notify(\"Наблюдение сохранено\");await growthLoadData()}\n      catch(error){notify(\"Не удалось сохранить наблюдение: \"+error.message)}\n    }));\n    if([\"owner\",\"admin\",\"editor\"].includes(growthIdentity?.role))    actions.append(growthBtn(\"Изменить заметки\",async()=>{\n      const notes=prompt(\"Заметки о профиле:\",item.notes||\"\");if(notes===null)return;\n      try{await api(\"/admin/competitors/\"+encodeURIComponent(item.id),{method:\"PUT\",headers:{...headers(),\"Content-Type\":\"application/json\"},body:JSON.stringify({notes})});notify(\"Профиль обновлён\");await growthLoadData()}\n      catch(error){notify(\"Не удалось обновить профиль: \"+error.message)}\n    }));\n    if([\"owner\",\"admin\"].includes(growthIdentity?.role))    actions.append(growthBtn(\"Удалить\",async()=>{\n      if(!confirm(\"Удалить профиль @\"+item.handle+\" и его заметки?\"))return;\n      try{await api(\"/admin/competitors/\"+encodeURIComponent(item.id),{method:\"DELETE\",headers:headers()});await growthLoadData()}\n      catch(error){notify(\"Не удалось удалить профиль: \"+error.message)}\n    }));\n    row.append(main,actions);host.append(row);\n  });\n}\nfunction renderGrowthSchedule(data,error){\n  const summary=$(\"growthScheduleSummary\"),host=$(\"growthScheduleList\");host.replaceChildren();\n  if(error){summary.textContent=error.message;return}\n  if(!data){summary.textContent=\"Нет данных.\";return}\n  summary.textContent=\"Проанализировано опубликованных постов: \"+Number(data.samplePosts||0)+\". Уверенность: \"+({low:\"низкая\",medium:\"средняя\",high:\"высокая\"}[data.confidence]||\"недостаточно данных\")+\". Ранжирование по частоте публикаций, не по фактическому охвату.\";\n  (data.slots||[]).forEach(slot=>{\n    const row=growthElement(\"div\",\"growth-row\"),main=growthElement(\"div\",\"growth-row-main\");\n    main.append(growthElement(\"div\",\"growth-row-title\",[\"Вс\",\"Пн\",\"Вт\",\"Ср\",\"Чт\",\"Пт\",\"Сб\"][slot.weekday]+\" · \"+slot.time));\n    main.append(growthElement(\"div\",\"growth-row-text\",\"Публикаций в этой временной ячейке: \"+slot.posts));\n    row.append(main,growthElement(\"span\",\"growth-badge\",slot.posts+\" пост.\"));\n    host.append(row);\n  });\n  if(!(data.slots||[]).length)growthEmpty(host,\"Пока недостаточно опубликованных материалов.\");\n}\nfunction renderGrowthIntegrations(data,error){\n  const summary=$(\"growthIntegrationSummary\"),host=$(\"growthChannelList\");host.replaceChildren();\n  if(error){summary.textContent=error.message;return}\n  summary.textContent=\"Каталог GlowRush: \"+(data?.catalog?.configured?\"подключён\":\"не проверен\")+\" · Meta API: \"+(data?.meta?.configured?\"токен настроен\":\"токен не настроен\")+\" · Telegram: \"+(data?.telegram?.configured?\"настроен\":\"не настроен\");\n  (data?.channels||[]).forEach(channel=>{\n    const row=growthElement(\"div\",\"growth-row\"),main=growthElement(\"div\",\"growth-row-main\");\n    main.append(growthElement(\"div\",\"growth-row-title\",String(channel.platform||\"\").toUpperCase()+\" · \"+(channel.username?\"@\"+channel.username:channel.page_name||\"Аккаунт\")));\n    main.append(growthElement(\"div\",\"growth-row-text\",channel.status+\" · \"+(channel.note||\"\")));\n    row.append(main,growthElement(\"span\",\"growth-badge \"+(channel.publishingSupported?\"good\":\"warn\"),channel.publishingSupported?\"Публикация доступна\":\"Требуется отдельная проверка\"));\n    host.append(row);\n  });\n  if(!(data?.channels||[]).length)growthEmpty(host,\"Социальные аккаунты не подключены.\");\n  $(\"growthTestTelegram\").disabled=!data?.telegram?.configured||![\"owner\",\"admin\"].includes(growthIdentity?.role);\n}\nfunction renderGrowthRecycling(posts,error){\n  const host=$(\"growthRecycleList\");host.replaceChildren();\n  if(error){growthEmpty(host,error.message);return}\n  growthPosts=(Array.isArray(posts)?posts:[]).filter(post=>post.status===\"published\"&&post.target_status===\"published\").slice(0,12);\n  if(!growthPosts.length){growthEmpty(host,\"Нет опубликованных материалов с доступной историей для повторного использования.\");return}\n  growthPosts.forEach(post=>{\n    const row=growthElement(\"div\",\"growth-row\"),main=growthElement(\"div\",\"growth-row-main\");\n    main.append(growthElement(\"div\",\"growth-row-title\",(post.post_type===\"reel\"?\"Reels\":\"Фото\")+\" · \"+(post.caption||\"Без подписи\").slice(0,90)));\n    main.append(growthElement(\"div\",\"growth-row-text\",\"Опубликовано: \"+(post.published_at?date(post.published_at):\"Дата неизвестна\")));\n    row.append(main);\n    if([\"owner\",\"admin\",\"editor\"].includes(growthIdentity?.role))row.append(growthBtn(\"Создать повтор\",async()=>{\n      const caption=prompt(\"Текст нового материала (можно изменить):\",post.caption||\"\");if(caption===null)return;\n      try{const result=await api(\"/admin/posts/\"+encodeURIComponent(post.id)+\"/recycle\",{method:\"POST\",headers:{...headers(),\"Content-Type\":\"application/json\"},body:JSON.stringify({caption})});notify(result.post?.approvalStatus===\"pending\"?\"Повтор отправлен на согласование\":\"Новый черновик создан\");await growthLoadData()}\n      catch(error){notify(\"Не удалось создать повтор: \"+error.message)}\n    },\"primary\"));\n    host.append(row);\n  });\n}\nasync function growthSearchCatalog(){\n  const q=$(\"growthCatalogSearch\").value.trim(),host=$(\"growthCatalogResults\");host.replaceChildren();growthSelectedProduct=null;$(\"growthSelectedProduct\").hidden=true;\n  if(q.length<2)return growthEmpty(host,\"Введите не менее двух символов.\");\n  host.append(growthElement(\"div\",\"growth-muted\",\"Ищем товары в каталоге GlowRush…\"));\n  try{\n    const data=await api(\"/admin/catalog/search?q=\"+encodeURIComponent(q)+\"&locale=\"+encodeURIComponent($(\"growthIdeaLanguage\").value),{headers:headers()});\n    host.replaceChildren();\n    if(!data.items?.length)return growthEmpty(host,\"Товаров не найдено.\");\n    data.items.forEach(item=>{\n      const row=growthElement(\"div\",\"growth-row\"),main=growthElement(\"div\",\"growth-row-main\");\n      main.append(growthElement(\"div\",\"growth-row-title\",(item.brand?item.brand+\" \":\"\")+item.name));\n      main.append(growthElement(\"div\",\"growth-row-text\",item.shortDescription||\"Описание в каталоге отсутствует.\"));\n      row.append(main,growthBtn(\"Выбрать\",()=>growthSelectProduct(item),\"primary\"));host.append(row);\n    });\n  }catch(error){growthEmpty(host,error.message)}\n}\nfunction growthSelectProduct(item){\n  growthSelectedProduct=item;$(\"growthSelectedProduct\").hidden=false;\n  $(\"growthSelectedProduct\").textContent=\"Выбрано: \"+(item.brand?item.brand+\" \":\"\")+item.name+\" · факты будут взяты из каталога GlowRush.\";\n  $(\"growthCatalogResults\").replaceChildren();\n}\nasync function growthCreateIdeas(){\n  const message=$(\"growthIdeasMessage\"),host=$(\"growthIdeasList\");host.replaceChildren();\n  const payload={language:$(\"growthIdeaLanguage\").value,audience:$(\"growthAudience\").value,campaignGoal:$(\"growthGoal\").value,seasonalContext:$(\"growthSeason\").value};\n  if(growthSelectedProduct)payload.productId=growthSelectedProduct.id;\n  else payload.productName=$(\"growthCatalogSearch\").value.trim();\n  if(!payload.productId&&!payload.productName)return message.textContent=\"Выберите товар или укажите его название.\";\n  message.textContent=\"Workers AI готовит идеи…\";$(\"growthGenerateIdeas\").disabled=true;\n  try{\n    const data=await api(\"/admin/ai/ideas\",{method:\"POST\",headers:{...headers(),\"Content-Type\":\"application/json\"},body:JSON.stringify(payload)});\n    message.textContent=\"Подготовлено идей: \"+data.ideas.length+\". Проверяйте характеристики и рекламные утверждения перед использованием.\";\n    (data.ideas||[]).forEach((idea,index)=>{\n      const card=growthElement(\"article\",\"growth-result-idea\");\n      card.append(growthElement(\"b\",\"\",String(index+1)+\". \"+idea.title+\" · \"+idea.format.toUpperCase()));\n      card.append(growthElement(\"p\",\"\", \"Hook: \"+idea.hook));\n      card.append(growthElement(\"p\",\"\", \"Идея: \"+idea.angle));\n      card.append(growthElement(\"p\",\"\", \"CTA: \"+idea.cta));\n      host.append(card);\n    });\n  }catch(error){message.textContent=\"Не удалось создать идеи: \"+error.message}\n  finally{$(\"growthGenerateIdeas\").disabled=false}\n}\nasync function growthCreateCaption(){\n  const message=$(\"growthCaptionMessage\"),host=$(\"growthCaptionResult\");host.replaceChildren();\n  if(!growthSelectedProduct){message.textContent=\"Сначала найдите и выберите товар из каталога GlowRush.\";return}\n  const payload={\n    productId:growthSelectedProduct.id,\n    language:$(\"growthIdeaLanguage\").value,\n    format:$(\"growthCaptionFormat\").value,\n    tone:$(\"growthCaptionTone\").value,\n    details:$(\"growthCaptionDetails\").value.trim(),\n    audience:$(\"growthAudience\").value.trim(),\n    callToAction:$(\"growthCaptionCTA\").value.trim()\n  };\n  message.textContent=\"Workers AI создаёт подпись по проверенным данным товара…\";\n  $(\"growthGenerateCaption\").disabled=true;\n  try{\n    const data=await api(\"/admin/ai/caption\",{method:\"POST\",headers:{...headers(),\"Content-Type\":\"application/json\"},body:JSON.stringify(payload)});\n    const card=growthElement(\"article\",\"growth-result-idea\");\n    card.append(growthElement(\"b\",\"\",\"Готовая подпись · \"+data.format.toUpperCase()));\n    const caption=growthElement(\"textarea\",\"field\");caption.rows=6;caption.readOnly=true;caption.value=data.caption;card.append(caption);\n    const tags=growthElement(\"p\",\"\");tags.textContent=(data.hashtags||[]).join(\" \");card.append(tags);\n    if(data.storyOverlay){const overlay=growthElement(\"p\",\"\");overlay.textContent=\"Текст для Stories: \"+data.storyOverlay;card.append(overlay)}\n    const actions=growthElement(\"div\",\"growth-row-actions\");\n    actions.append(growthBtn(\"Копировать всё\",async()=>{\n      const text=[data.caption,(data.hashtags||[]).join(\" \"),data.storyOverlay].filter(Boolean).join(\"\\n\\n\");\n      try{await navigator.clipboard.writeText(text);notify(\"Подпись скопирована\")}\n      catch{caption.focus();caption.select();notify(\"Выделите текст и скопируйте вручную\")}\n    },\"primary\"));\n    if(data.catalogProduct?.productUrl&&data.catalogProduct.productUrl.startsWith(\"https://glowrush.uz/\")){\n      const link=growthElement(\"a\",\"growth-badge\",\"Открыть товар\");link.href=data.catalogProduct.productUrl;link.target=\"_blank\";link.rel=\"noopener noreferrer\";actions.append(link);\n    }\n    card.append(actions);host.append(card);\n    message.textContent=\"Подпись готова. Проверьте текст перед публикацией: AI не заменяет проверку фактов.\";\n  }catch(error){message.textContent=\"Не удалось создать подпись: \"+error.message}\n  finally{$(\"growthGenerateCaption\").disabled=false}\n}\n\nasync function growthCreateMember(){\n  const payload={name:$(\"growthMemberName\").value,email:$(\"growthMemberEmail\").value,role:$(\"growthMemberRole\").value};\n  try{\n    const data=await api(\"/admin/team\",{method:\"POST\",headers:{...headers(),\"Content-Type\":\"application/json\"},body:JSON.stringify(payload)});\n    const host=$(\"growthMemberSecret\");host.hidden=false;host.replaceChildren();\n    host.append(growthElement(\"b\",\"\", \"Одноразовый ключ для \"+data.member.name));\n    host.append(growthElement(\"div\",\"growth-row-text\",data.warning||\"Скопируйте ключ сейчас.\"));\n    const code=growthElement(\"code\",\"\",data.token);host.append(code);\n    const copy=growthBtn(\"Копировать ключ\",async()=>{try{await navigator.clipboard.writeText(data.token);notify(\"Ключ скопирован\")}catch{notify(\"Выделите ключ и скопируйте вручную\")}},\"primary\");\n    const use=growthBtn(\"Войти этим ключом\",()=>{$(\"key\").value=data.token;notify(\"Нажмите «Подключить аккаунт» для входа\")});\n    host.append(copy,use);$(\"growthMemberName\").value=\"\";$(\"growthMemberEmail\").value=\"\";\n    await growthLoadData();\n  }catch(error){notify(\"Не удалось добавить сотрудника: \"+error.message)}\n}\nasync function growthCreateCampaign(){\n  const budget=$(\"growthCampaignBudget\").value;\n  const payload={name:$(\"growthCampaignName\").value,goal:$(\"growthCampaignGoal\").value,startsAt:$(\"growthCampaignStart\").value||null,endsAt:$(\"growthCampaignEnd\").value||null,budgetUZS:budget===\"\"?null:Number(budget)};\n  try{await api(\"/admin/campaigns\",{method:\"POST\",headers:{...headers(),\"Content-Type\":\"application/json\"},body:JSON.stringify(payload)});$(\"growthCampaignName\").value=\"\";notify(\"Кампания создана\");await growthLoadData()}\n  catch(error){notify(\"Не удалось создать кампанию: \"+error.message)}\n}\nasync function growthCreateHashtags(){\n  const payload={name:$(\"growthHashtagName\").value,category:$(\"growthHashtagCategory\").value,tags:$(\"growthHashtagTags\").value};\n  try{await api(\"/admin/hashtags\",{method:\"POST\",headers:{...headers(),\"Content-Type\":\"application/json\"},body:JSON.stringify(payload)});$(\"growthHashtagName\").value=\"\";$(\"growthHashtagTags\").value=\"\";notify(\"Набор хештегов сохранён\");await growthLoadData()}\n  catch(error){notify(\"Не удалось сохранить хештеги: \"+error.message)}\n}\nasync function growthCreateCompetitor(){\n  const payload={platform:$(\"growthCompetitorPlatform\").value,handle:$(\"growthCompetitorHandle\").value,url:$(\"growthCompetitorUrl\").value,notes:$(\"growthCompetitorNotes\").value};\n  try{await api(\"/admin/competitors\",{method:\"POST\",headers:{...headers(),\"Content-Type\":\"application/json\"},body:JSON.stringify(payload)});$(\"growthCompetitorHandle\").value=\"\";$(\"growthCompetitorUrl\").value=\"\";$(\"growthCompetitorNotes\").value=\"\";notify(\"Профиль добавлен\");await growthLoadData()}\n  catch(error){notify(\"Не удалось добавить профиль: \"+error.message)}\n}\nasync function growthTestTelegram(){\n  try{await api(\"/admin/integrations/telegram/test\",{method:\"POST\",headers:headers()});notify(\"Тестовое уведомление отправлено\")}\n  catch(error){notify(\"Telegram: \"+error.message)}\n}\n$(\"growthRefreshTeam\").onclick=growthLoadData;\n$(\"growthRefreshApprovals\").onclick=growthLoadData;\n$(\"growthRefreshCampaigns\").onclick=growthLoadData;\n$(\"growthRefreshHashtags\").onclick=growthLoadData;\n$(\"growthRefreshCompetitors\").onclick=growthLoadData;\n$(\"growthRefreshSchedule\").onclick=growthLoadData;\n$(\"growthRefreshRecycling\").onclick=growthLoadData;\n$(\"growthRefreshIntegrations\").onclick=growthLoadData;\n$(\"growthCreateMember\").onclick=growthCreateMember;\n$(\"growthCreateCampaign\").onclick=growthCreateCampaign;\n$(\"growthCreateHashtags\").onclick=growthCreateHashtags;\n$(\"growthCreateCompetitor\").onclick=growthCreateCompetitor;\n$(\"growthCatalogSearchBtn\").onclick=growthSearchCatalog;\n$(\"growthCatalogSearch\").addEventListener(\"keydown\",event=>{if(event.key===\"Enter\")growthSearchCatalog()});\n$(\"growthGenerateIdeas\").onclick=growthCreateIdeas;\n$(\"growthGenerateCaption\").onclick=growthCreateCaption;\n$(\"growthTestTelegram\").onclick=growthTestTelegram;\n\n</script></body></html>";
const PWA_MANIFEST = "{\"id\":\"/\",\"name\":\"GlowRush Social\",\"short_name\":\"GlowRush\",\"description\":\"Планирование и автопубликация контента GlowRush в Instagram\",\"start_url\":\"/\",\"scope\":\"/\",\"display\":\"standalone\",\"display_override\":[\"standalone\",\"minimal-ui\"],\"orientation\":\"portrait\",\"background_color\":\"#fff6fa\",\"theme_color\":\"#d94387\",\"categories\":[\"business\",\"productivity\",\"social\"],\"icons\":[{\"src\":\"/icon.svg\",\"sizes\":\"any\",\"type\":\"image/svg+xml\",\"purpose\":\"any\"},{\"src\":\"/icon.svg\",\"sizes\":\"192x192\",\"type\":\"image/svg+xml\",\"purpose\":\"maskable\"},{\"src\":\"/icon.svg\",\"sizes\":\"512x512\",\"type\":\"image/svg+xml\",\"purpose\":\"maskable\"}]}";
const PWA_SERVICE_WORKER = "const CACHE=\"glowrush-social-shell-v2\";\nconst SHELL=[\"/\",\"/manifest.webmanifest\",\"/icon.svg\"];\nself.addEventListener(\"install\",e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting())));\nself.addEventListener(\"activate\",e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(\"glowrush-social-\")&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));\nself.addEventListener(\"fetch\",e=>{const r=e.request,u=new URL(r.url);if(r.method!==\"GET\"||u.origin!==self.location.origin)return;if(u.pathname.startsWith(\"/admin/\")||u.pathname.startsWith(\"/media/\")||u.pathname===\"/health\")return;if(SHELL.includes(u.pathname)){e.respondWith(fetch(r).then(x=>{caches.open(CACHE).then(c=>c.put(r,x.clone()));return x;}).catch(()=>caches.match(r).then(x=>x||caches.match(\"/\"))));}});";
const PWA_ICON = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 512 512\"><defs><linearGradient id=\"g\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop stop-color=\"#f78fbd\"/><stop offset=\"1\" stop-color=\"#cf287d\"/></linearGradient></defs><rect width=\"512\" height=\"512\" rx=\"116\" fill=\"url(#g)\"/><circle cx=\"256\" cy=\"256\" r=\"174\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".25\" stroke-width=\"12\"/><path d=\"M346 176c-24-25-55-38-92-38-76 0-132 54-132 130 0 77 57 131 134 131 39 0 70-11 96-35v-91H248v54h44v12c-10 8-23 12-39 12-43 0-72-33-72-83 0-49 29-82 72-82 23 0 42 8 58 24z\" fill=\"#fff\"/><path d=\"M366 110l10 30 30 10-30 10-10 30-10-30-30-10 30-10z\" fill=\"#fff\"/></svg>";

const META_API_VERSION = "v27.0";
const INSTAGRAM_ACCOUNT_ID = "17841473206961066";
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const MAX_REEL_BYTES = 1024 * 1024 * 1024;
const VIDEO_CHUNK_SIZE = 16 * 1024 * 1024;
const PUBLIC_ORIGIN = "https://glowrush-social.hh1676443.workers.dev";
const ADMIN_CONTEXT = new WeakMap();

function json(data, status = 200) {
  return Response.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store, max-age=0",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
      "Access-Control-Allow-Origin": "*"
    }
  });
}

function uuid() {
  return crypto.randomUUID();
}

async function digestAdminKey(value) {
  const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,"0")).join("");
}
function adminContext(request) {
  return ADMIN_CONTEXT.get(request)||{id:"legacy_admin",name:"Administrator",role:"owner",actor:"admin_api"};
}
async function isAuthorized(request, env) {
  const auth=request.headers.get("Authorization")||"";
  if(!auth.startsWith("Bearer "))return false;
  const supplied=auth.slice(7);
  if(!supplied||supplied.length>512)return false;
  const expected=env.SOCIAL_ADMIN_API_KEY||env.SOCIAL_ADMIN_TOKEN;
  if(expected){
    const [a,b]=await Promise.all([
      crypto.subtle.digest("SHA-256",new TextEncoder().encode(expected)),
      crypto.subtle.digest("SHA-256",new TextEncoder().encode(supplied))
    ]);
    const aa=new Uint8Array(a),bb=new Uint8Array(b);
    let diff=aa.length^bb.length;
    for(let i=0;i<Math.max(aa.length,bb.length);i++)diff|=(aa[i]||0)^(bb[i]||0);
    if(diff===0){ADMIN_CONTEXT.set(request,{id:"owner",name:"Owner",role:"owner",actor:"owner"});return true;}
  }
  if(!env.DB)return false;
  try{
    const hash=await digestAdminKey(supplied);
    const member=await env.DB.prepare("SELECT id,name,email,role FROM social_admin_users WHERE key_hash=? AND revoked_at IS NULL LIMIT 1").bind(hash).first();
    if(!member)return false;
    ADMIN_CONTEXT.set(request,{id:member.id,name:member.name,role:member.role,actor:member.name});
    await env.DB.prepare("UPDATE social_admin_users SET last_used_at=CURRENT_TIMESTAMP WHERE id=?").bind(member.id).run().catch(()=>{});
    return true;
  }catch(_error){return false;}
}
function authorizeAdminRoute(request,url) {
  const identity=adminContext(request),role=identity.role,method=request.method,path=url.pathname;
  if(role==="owner")return null;
  if(path.startsWith("/admin/team")){
    if(method==="GET"&&role==="admin")return null;
    return json({ok:false,error:"forbidden",message:"Team access is visible only to the owner and administrators; only the owner can change it."},403);
  }
  if(path.startsWith("/admin/approvals")){
    if(method==="GET"||(["admin","approver"].includes(role)&&method==="POST"))return null;
    return json({ok:false,error:"forbidden",message:"Approval requires an approver or owner."},403);
  }
  if(role==="admin")return null;
  if(role==="viewer")return method==="GET"?null:json({ok:false,error:"forbidden",message:"This account has read-only access."},403);
  if(role==="approver")return method==="GET"?null:json({ok:false,error:"forbidden",message:"Approver accounts can only review approval requests."},403);
  if(role==="editor"){
    if(method==="GET")return null;
    if(method==="POST"&&(
      path==="/admin/posts"||path==="/admin/media"||path==="/admin/video/start"||
      path==="/admin/planner"||path==="/admin/ai/caption"||path==="/admin/ai/ideas"||
      path==="/admin/campaigns"||path==="/admin/competitors"||path==="/admin/hashtags"||
      /^\/admin\/competitors\/[0-9a-f-]{36}\/observations$/i.test(path)||
      /^\/admin\/hashtags\/[0-9a-f-]{36}\/use$/i.test(path)||
      /^\/admin\/campaigns\/[0-9a-f-]{36}\/posts$/i.test(path)||
      /^\/admin\/posts\/[0-9a-f-]{36}\/recycle$/i.test(path)
    ))return null;
    if(method==="PUT"&&/^\/admin\/video\/[0-9a-f-]{36}\/part\/\d+$/i.test(path))return null;
    if(method==="POST"&&/^\/admin\/video\/[0-9a-f-]{36}\/(complete|abort)$/i.test(path))return null;
    if(method==="PUT"&&/^\/admin\/posts\/[0-9a-f-]{36}$/i.test(path))return null;
    if(method==="PUT"&&(/^\/admin\/competitors\/[0-9a-f-]{36}$/i.test(path)||/^\/admin\/hashtags\/[0-9a-f-]{36}$/i.test(path)))return null;
    return json({ok:false,error:"forbidden",message:"Editors can create content and submit it for approval, but cannot publish, approve, or delete."},403);
  }
  return json({ok:false,error:"forbidden"},403);
}
async function graphGet(path, token) {
  const url = new URL("https://graph.facebook.com/" + META_API_VERSION + path);
  url.searchParams.set("access_token", token);
  const response = await fetch(url.toString(), { headers: { accept: "application/json" } });
  const body = await response.json().catch(() => ({}));
  if (!response.ok || body.error) {
    const err = body.error || {};
    throw new Error(
      "Meta Graph API request failed" +
      (err.code ? " (code " + err.code + ")" : "") +
      (err.error_subcode ? " / subcode " + err.error_subcode : "") +
      (err.message ? ": " + err.message : "")
    );
  }
  return body;
}


function insightNumber(value) {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "" && Number.isFinite(Number(value))) return Number(value);
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return insightNumber(value.value);
  }
  return null;
}

function mapInsightTotals(data) {
  const totals = {};
  for (const metric of Array.isArray(data) ? data : []) {
    if (!metric || typeof metric.name !== "string") continue;
    const direct = insightNumber(metric.total_value);
    const first = Array.isArray(metric.values) && metric.values.length === 1
      ? insightNumber(metric.values[0]?.value)
      : null;
    if (direct !== null) totals[metric.name] = direct;
    else if (first !== null) totals[metric.name] = first;
  }
  return totals;
}

function mapInsightTrend(data) {
  const points = new Map();
  for (const metric of Array.isArray(data) ? data : []) {
    if (!metric || typeof metric.name !== "string" || !Array.isArray(metric.values)) continue;
    for (const entry of metric.values) {
      const value = insightNumber(entry?.value);
      const rawDate = entry?.end_time || entry?.timestamp;
      if (value === null || !rawDate) continue;
      const date = new Date(rawDate);
      if (Number.isNaN(date.getTime())) continue;
      const key = date.toISOString().slice(0, 10);
      if (!points.has(key)) points.set(key, { date: key });
      points.get(key)[metric.name] = value;
    }
  }
  return [...points.values()].sort((a, b) => a.date.localeCompare(b.date));
}

function calculateEngagementRate(interactions, reach) {
  if (!Number.isFinite(interactions) || !Number.isFinite(reach) || reach <= 0) return null;
  return Math.round((interactions / reach) * 10000) / 100;
}

function insightsErrorMessage(error) {
  const message = error instanceof Error ? error.message : String(error || "Unknown Meta error");
  if (message.includes("(code 200)") || message.toLowerCase().includes("permission")) {
    return "Meta не разрешила читать Insights. Проверьте доступ instagram_manage_insights или instagram_business_manage_insights для способа авторизации приложения.";
  }
  if (message.includes("(code 80002)") || message.includes("(code 80001)")) {
    return "Meta временно ограничила частоту запросов. Подождите и обновите аналитику позже.";
  }
  return message;
}

async function persistAnalyticsSnapshots(env,instagramUserId,points){
  if(!env?.DB||!instagramUserId||!Array.isArray(points)||!points.length)return {saved:0,error:null};
  const valid=points.filter(point=>/^\d{4}-\d{2}-\d{2}$/.test(String(point.date||"")));
  let saved=0;
  try{
    for(let offset=0;offset<valid.length;offset+=25){
      const batch=valid.slice(offset,offset+25).map(point=>env.DB.prepare(
        "INSERT INTO social_analytics_daily_snapshots(instagram_user_id,snapshot_date,reach,views,accounts_engaged,total_interactions) VALUES(?,?,?,?,?,?) "+
        "ON CONFLICT(instagram_user_id,snapshot_date) DO UPDATE SET "+
        "reach=COALESCE(excluded.reach,social_analytics_daily_snapshots.reach),"+
        "views=COALESCE(excluded.views,social_analytics_daily_snapshots.views),"+
        "accounts_engaged=COALESCE(excluded.accounts_engaged,social_analytics_daily_snapshots.accounts_engaged),"+
        "total_interactions=COALESCE(excluded.total_interactions,social_analytics_daily_snapshots.total_interactions),"+
        "sampled_at=CURRENT_TIMESTAMP WHERE social_analytics_daily_snapshots.sampled_at<datetime('now','-1 hour')"
      ).bind(
        instagramUserId,point.date,
        Number.isFinite(point.reach)?Math.round(point.reach):null,
        Number.isFinite(point.views)?Math.round(point.views):null,
        Number.isFinite(point.accounts_engaged)?Math.round(point.accounts_engaged):null,
        Number.isFinite(point.total_interactions)?Math.round(point.total_interactions):null
      ));
      const results=await env.DB.batch(batch);
      saved+=(results||[]).reduce((sum,row)=>sum+Number(row.meta?.changes||0),0);
    }
    return {saved,error:null};
  }catch(_error){return {saved,error:"snapshot_write_failed"}}
}
async function readAnalyticsSnapshots(env,instagramUserId,days){
  if(!env?.DB||!instagramUserId)return [];
  try{
    const result=await env.DB.prepare(
      "SELECT snapshot_date AS date,reach,views,accounts_engaged,total_interactions,sampled_at "+
      "FROM social_analytics_daily_snapshots WHERE instagram_user_id=? "+
      "AND snapshot_date>=date('now',?) ORDER BY snapshot_date ASC"
    ).bind(instagramUserId,"-"+days+" days").all();
    return result.results||[];
  }catch(_error){return []}
}

async function getInstagramAnalytics(url, env) {
  if (!env.META_SYSTEM_USER_ACCESS_TOKEN) {
    return json({ ok: false, error: "meta_token_missing", message: "Не настроен META_SYSTEM_USER_ACCESS_TOKEN." }, 503);
  }

  const days = Number(url.searchParams.get("days") || 30);
  if (![7, 30, 90].includes(days)) {
    return json({ ok: false, error: "invalid_analytics_range", message: "Допустимые периоды: 7, 30 или 90 дней." }, 400);
  }

  const now = Math.floor(Date.now() / 1000);
  const since = now - days * 86400;
  const until = now;
  const token = env.META_SYSTEM_USER_ACCESS_TOKEN;
  const metrics = ["reach", "views", "accounts_engaged", "total_interactions"];
  const baseQuery = new URLSearchParams({
    metric: metrics.join(","),
    since: String(since),
    until: String(until)
  });

  let summary = {};
  let trend = [];
  let summaryError = null;
  let trendError = null;

  const summaryQuery = new URLSearchParams(baseQuery);
  summaryQuery.set("period", "total_over_range");
  const trendQuery = new URLSearchParams(baseQuery);
  trendQuery.set("period", "day");

  const [summaryResult, trendResult] = await Promise.allSettled([
    graphGet("/" + encodeURIComponent(INSTAGRAM_ACCOUNT_ID) + "/insights?" + summaryQuery.toString(), token),
    graphGet("/" + encodeURIComponent(INSTAGRAM_ACCOUNT_ID) + "/insights?" + trendQuery.toString(), token)
  ]);

  if (summaryResult.status === "fulfilled") {
    summary = mapInsightTotals(summaryResult.value.data);
  } else {
    summaryError = insightsErrorMessage(summaryResult.reason);
  }

  if (trendResult.status === "fulfilled") {
    trend = mapInsightTrend(trendResult.value.data);
  } else {
    trendError = insightsErrorMessage(trendResult.reason);
  }

  // Persist daily observations independently. Daily reach stays daily and is never
  // summed into a range-level unique reach value.
  const snapshotWrite=await persistAnalyticsSnapshots(env,INSTAGRAM_ACCOUNT_ID,trend);
  const storedTrend=await readAnalyticsSnapshots(env,INSTAGRAM_ACCOUNT_ID,days);
  const trendByDate=new Map(storedTrend.map(point=>[point.date,{
    date:point.date,
    reach:Number.isFinite(point.reach)?Number(point.reach):undefined,
    views:Number.isFinite(point.views)?Number(point.views):undefined,
    accounts_engaged:Number.isFinite(point.accounts_engaged)?Number(point.accounts_engaged):undefined,
    total_interactions:Number.isFinite(point.total_interactions)?Number(point.total_interactions):undefined
  }]));
  for(const point of trend){
    const previous=trendByDate.get(point.date)||{date:point.date};
    for(const key of ["reach","views","accounts_engaged","total_interactions"]){
      if(Number.isFinite(point[key]))previous[key]=point[key];
    }
    trendByDate.set(point.date,previous);
  }
  const liveTrendCount=trend.length;
  trend=[...trendByDate.values()].sort((a,b)=>a.date.localeCompare(b.date));
  const historySource=liveTrendCount&&storedTrend.length?"merged":liveTrendCount?"live":storedTrend.length?"saved_snapshots":"unavailable";
  const historySampledAt=storedTrend.reduce((latest,point)=>!latest||String(point.sampled_at)>latest?String(point.sampled_at):latest,null);

  // Supplemental profile and interaction metrics are isolated from the core request,
  // so one unsupported optional metric cannot blank the existing analytics dashboard.
  let profile=null,profileError=null,profileMetrics={},profileMetricsError=null;
  const [profileResult,profileInsightsResult]=await Promise.allSettled([
    graphGet("/"+encodeURIComponent(INSTAGRAM_ACCOUNT_ID)+"?fields=id,username,followers_count,media_count",token),
    graphGet("/"+encodeURIComponent(INSTAGRAM_ACCOUNT_ID)+"/insights?"+new URLSearchParams({
      metric:["profile_views","website_clicks","profile_links_taps","likes","comments","shares","saves"].join(","),
      period:"total_over_range",since:String(since),until:String(until)
    }).toString(),token)
  ]);
  if(profileResult.status==="fulfilled"){
    const value=profileResult.value||{};
    profile={username:value.username||null,followersCount:Number.isFinite(Number(value.followers_count))?Number(value.followers_count):null,mediaCount:Number.isFinite(Number(value.media_count))?Number(value.media_count):null};
  }else profileError=insightsErrorMessage(profileResult.reason);
  if(profileInsightsResult.status==="fulfilled"){
    profileMetrics=mapInsightTotals(profileInsightsResult.value.data);
  }else profileMetricsError=insightsErrorMessage(profileInsightsResult.reason);

  // If total_over_range is unavailable, derive additive totals from the daily series.
  // Daily reach is deliberately not summed because the same account can be reached on
  // multiple days; without a range-level value that would overstate unique reach.
  if (trend.length) {
    for (const name of ["views", "accounts_engaged", "total_interactions"]) {
      if (summary[name] === undefined) {
        const values = trend.map(point => point[name]).filter(Number.isFinite);
        if (values.length) summary[name] = values.reduce((total, value) => total + value, 0);
      }
    }
  }

  let mediaItems = [];
  let mediaError = null;
  try {
    const media = await graphGet(
      "/" + encodeURIComponent(INSTAGRAM_ACCOUNT_ID) +
      "/media?fields=id,caption,media_type,media_product_type,timestamp,permalink&limit=8",
      token
    );

    const rawItems = Array.isArray(media.data) ? media.data : [];
    for (let index = 0; index < rawItems.length; index += 4) {
      const batch = rawItems.slice(index, index + 4);
      const results = await Promise.all(batch.map(async item => {
        const base = {
          id: String(item.id || ""),
          caption: String(item.caption || ""),
          mediaType: item.media_type || "UNKNOWN",
          productType: item.media_product_type || null,
          timestamp: item.timestamp || null,
          permalink: item.permalink || null,
          metrics: {},
          insightsError: null
        };
        if (!base.id) return base;

        const metricNames = "views,reach,total_interactions,likes,comments,saved,shares";
        const path = "/" + encodeURIComponent(base.id) + "/insights?metric=" + encodeURIComponent(metricNames);
        try {
          const insights = await graphGet(path, token);
          base.metrics = mapInsightTotals(insights.data);
        } catch (firstError) {
          // Keep a useful partial result when a placement does not expose every optional metric.
          try {
            const fallback = await graphGet(
              "/" + encodeURIComponent(base.id) + "/insights?metric=" + encodeURIComponent("views,reach,total_interactions"),
              token
            );
            base.metrics = mapInsightTotals(fallback.data);
            base.insightsError = insightsErrorMessage(firstError);
          } catch (fallbackError) {
            base.insightsError = insightsErrorMessage(fallbackError);
          }
        }

        base.engagementRate = calculateEngagementRate(
          base.metrics.total_interactions,
          base.metrics.reach
        );
        return base;
      }));
      mediaItems.push(...results);
    }
    mediaItems.sort((a, b) =>
      (b.metrics.total_interactions ?? -1) - (a.metrics.total_interactions ?? -1)
    );
  } catch (error) {
    mediaError = insightsErrorMessage(error);
  }

  return json({
    ok: true,
    generatedAt: new Date().toISOString(),
    range: { days, since, until },
    account: {
      metrics: summary,
      profile,
      profileMetrics,
      profileError,
      profileMetricsError,
      trend,
      summaryError,
      trendError
    },
    history: {
      source: historySource,
      storedDays: storedTrend.length,
      sampledAt: historySampledAt,
      snapshotsSaved: snapshotWrite.saved,
      snapshotError: snapshotWrite.error
    },
    content: {
      items: mediaItems,
      error: mediaError
    },
    notes: {
      reach: summary.reach === undefined
        ? "Суммарный уникальный охват не предоставлен Meta для выбранного периода."
        : "Охват — уникальные аккаунты за выбранный период.",
      engagementRate: "Взаимодействия / охват × 100; рассчитано по total_interactions."
    }
  });
}

function gridMediaPreview(item){
  const children=Array.isArray(item?.children?.data)?item.children.data:[];
  const firstChild=children.find(child=>child&&typeof child==="object"&&typeof (child.media_url||child.thumbnail_url)==="string");
  const isVideo=item?.media_type==="VIDEO"||item?.media_product_type==="REELS";
  const thumbnail=isVideo?(item.thumbnail_url||firstChild?.thumbnail_url||firstChild?.media_url):(item.media_url||firstChild?.media_url||firstChild?.thumbnail_url);
  return {
    id:String(item?.id||""),
    caption:String(item?.caption||""),
    mediaType:String(item?.media_type||"UNKNOWN"),
    productType:item?.media_product_type||null,
    timestamp:item?.timestamp||null,
    permalink:item?.permalink||null,
    thumbnailUrl:typeof thumbnail==="string"&&thumbnail.startsWith("https://")?thumbnail:null,
    childCount:children.length
  };
}
async function recordActivity(env,event){
  if(!env?.DB)return;
  const action=String(event?.action||"unknown").slice(0,80);
  const entityType=String(event?.entityType||"system").slice(0,40);
  const entityId=event?.entityId?String(event.entityId).slice(0,80):null;
  const summary=String(event?.summary||"").slice(0,240);
  const actor=String(event?.actor||"admin_api").slice(0,80);
  let metadata="{}";
  try{
    const raw=JSON.stringify(event?.metadata&&typeof event.metadata==="object"?event.metadata:{});
    if(raw&&raw.length<=1800)metadata=raw;
  }catch{}
  try{
    await env.DB.prepare(
      "INSERT INTO social_activity_log(id,actor,action,entity_type,entity_id,summary,metadata_json) VALUES(?,?,?,?,?,?,?)"
    ).bind(uuid(),actor,action,entityType,entityId,summary,metadata).run();
  }catch(_error){}
}
async function sendTelegramMessage(env,message){
  const token=env?.TELEGRAM_BOT_TOKEN,chatId=env?.TELEGRAM_CHAT_ID;
  if(!token||!chatId)return {sent:false,reason:"not_configured"};
  try{
    const response=await fetch("https://api.telegram.org/bot"+token+"/sendMessage",{
      method:"POST",headers:{"content-type":"application/json"},
      body:JSON.stringify({chat_id:chatId,text:String(message||"").slice(0,3500),disable_web_page_preview:true})
    });
    const body=await response.json().catch(()=>({}));
    return response.ok&&body.ok?{sent:true}:{sent:false,reason:"telegram_rejected"};
  }catch(_error){return {sent:false,reason:"telegram_unavailable"};}
}
async function createAdminNotification(env,notification){
  if(!env?.DB)return;
  const type=String(notification?.type||"info").slice(0,60);
  const title=String(notification?.title||"GlowRush Social").slice(0,120);
  const message=String(notification?.message||"").slice(0,320);
  const entityType=notification?.entityType?String(notification.entityType).slice(0,40):null;
  const entityId=notification?.entityId?String(notification.entityId).slice(0,80):null;
  let metadata="{}";
  try{
    const raw=JSON.stringify(notification?.metadata&&typeof notification.metadata==="object"?notification.metadata:{});
    if(raw&&raw.length<=1200)metadata=raw;
  }catch{}
  try{
    await env.DB.prepare(
      "INSERT INTO social_notifications(id,notification_type,title,message,entity_type,entity_id,metadata_json) VALUES(?,?,?,?,?,?,?)"
    ).bind(uuid(),type,title,message,entityType,entityId,metadata).run();
    if(["post.published","post.publish_failed","post.publish_unknown"].includes(type))await sendTelegramMessage(env,"GlowRush Social · "+title+"\n"+message);
  }catch(_error){}
}
async function listActivity(url,env){
  const limit=Math.min(100,Math.max(1,Number(url.searchParams.get("limit")||50)||50));
  const offset=Math.min(5000,Math.max(0,Number(url.searchParams.get("offset")||0)||0));
  const result=await env.DB.prepare(
    "SELECT id,actor,action,entity_type,entity_id,summary,metadata_json,created_at FROM social_activity_log ORDER BY created_at DESC,id DESC LIMIT ? OFFSET ?"
  ).bind(limit,offset).all();
  const entries=(result.results||[]).map(row=>{
    let metadata={};try{metadata=JSON.parse(row.metadata_json||"{}")}catch{}
    return {...row,metadata};
  });
  return json({ok:true,entries,limit,offset,hasMore:entries.length===limit});
}
async function listAdminNotifications(url,env){
  const limit=Math.min(100,Math.max(1,Number(url.searchParams.get("limit")||30)||30));
  const offset=Math.min(5000,Math.max(0,Number(url.searchParams.get("offset")||0)||0));
  const unreadOnly=url.searchParams.get("unread")==="1";
  const where=unreadOnly?"WHERE read_at IS NULL":"";
  const [items,count]=await Promise.all([
    env.DB.prepare(
      "SELECT id,notification_type,title,message,entity_type,entity_id,metadata_json,read_at,created_at FROM social_notifications "+
      where+" ORDER BY created_at DESC,id DESC LIMIT ? OFFSET ?"
    ).bind(limit,offset).all(),
    env.DB.prepare("SELECT COUNT(*) AS unread_count FROM social_notifications WHERE read_at IS NULL").first()
  ]);
  const notifications=(items.results||[]).map(row=>{
    let metadata={};try{metadata=JSON.parse(row.metadata_json||"{}")}catch{}
    return {...row,metadata,unread:!row.read_at};
  });
  return json({ok:true,notifications,unreadCount:Number(count?.unread_count||0),limit,offset,hasMore:notifications.length===limit});
}
async function markNotificationRead(notificationId,env){
  const result=await env.DB.prepare(
    "UPDATE social_notifications SET read_at=COALESCE(read_at,CURRENT_TIMESTAMP) WHERE id=?"
  ).bind(notificationId).run();
  if(Number(result.meta?.changes||0)!==1)return json({ok:false,error:"notification_not_found"},404);
  const count=await env.DB.prepare("SELECT COUNT(*) AS unread_count FROM social_notifications WHERE read_at IS NULL").first();
  return json({ok:true,read:true,unreadCount:Number(count?.unread_count||0)});
}
async function markAllNotificationsRead(env){
  const result=await env.DB.prepare("UPDATE social_notifications SET read_at=CURRENT_TIMESTAMP WHERE read_at IS NULL").run();
  return json({ok:true,updated:Number(result.meta?.changes||0),unreadCount:0});
}

async function searchGlowRushCatalog(url){
  const q=String(url.searchParams.get("q")||"").trim().slice(0,60);
  const locale=["ru","uz","en"].includes(url.searchParams.get("locale"))?url.searchParams.get("locale"):"ru";
  if(q.length<2)return json({ok:true,items:[]});
  try{
    const endpoint=new URL("https://glowrush.uz/api/search/suggest");
    endpoint.searchParams.set("q",q);endpoint.searchParams.set("locale",locale);
    const response=await fetch(endpoint.toString(),{headers:{accept:"application/json"}});
    const body=await response.json().catch(()=>({}));
    if(!response.ok||body.success!==true)return json({ok:false,error:"catalog_unavailable",message:"Каталог GlowRush временно недоступен."},502);
    const products=Array.isArray(body.data?.products)?body.data.products:[];
    return json({ok:true,items:products.slice(0,8).map(normalizeCatalogProduct).filter(Boolean)});
  }catch(_error){return json({ok:false,error:"catalog_unavailable",message:"Не удалось связаться с каталогом GlowRush."},502);}
}
async function getGlowRushProduct(productId,locale="ru"){
  if(typeof productId!=="string"||!/^[A-Za-z0-9_-]{1,40}$/.test(productId))return null;
  try{
    const endpoint=new URL("https://glowrush.uz/api/products/by-ids");
    endpoint.searchParams.set("ids",productId);
    endpoint.searchParams.set("locale",["ru","uz","en"].includes(locale)?locale:"ru");
    const response=await fetch(endpoint.toString(),{headers:{accept:"application/json"}});
    const body=await response.json().catch(()=>({}));
    if(!response.ok||body.success!==true||!Array.isArray(body.data))return null;
    return normalizeCatalogProduct(body.data[0]);
  }catch(_error){return null;}
}

async function generateCaption(request,env){
  let input;
  try{input=await request.json()}catch{return json({ok:false,error:"invalid_json"},400)}
  let catalogProduct=null;
  if(input&&typeof input.productId==="string"){
    catalogProduct=await getGlowRushProduct(input.productId,input.language||"ru");
    if(!catalogProduct)return json({ok:false,error:"catalog_product_not_found",message:"Товар не найден в актуальном каталоге GlowRush."},404);
    input={...input,productName:catalogProduct.brand?catalogProduct.brand+" "+catalogProduct.name:catalogProduct.name,
      details:[catalogProduct.shortDescription,String(input.details||"").trim()].filter(Boolean).join("\n").slice(0,1500)};
  }
  const normalized=normalizeCaptionRequest(input);
  if(!normalized.ok){
    const messages={
      product_name_required:"Укажите название продукта.",
      product_name_too_long:"Название продукта слишком длинное.",
      product_details_required:"Добавьте факты о продукте: назначение, текстуру или особенности из описания производителя.",
      product_details_too_long:"Описание продукта слишком длинное (максимум 1 500 символов).",
      audience_too_long:"Описание аудитории слишком длинное.",
      cta_too_long:"Призыв к действию слишком длинный."
    };
    return json({ok:false,error:normalized.error,message:messages[normalized.error]||"Проверьте данные продукта."},400);
  }
  if(!env.AI||typeof env.AI.run!=="function"){
    return json({ok:false,error:"ai_binding_missing",message:"Workers AI не подключён к этой среде."},503);
  }
  try{
    const result=await env.AI.run("@cf/zai-org/glm-4.7-flash",{
      messages:buildCaptionMessages(normalized.value),
      max_completion_tokens:700,
      temperature:0.65,
      stream:false
    });
    const parsed=normalizeCaptionModelOutput(result,normalized.value.format);
    if(!parsed.ok)return json({ok:false,error:"ai_response_invalid",message:"Модель вернула пустой или некорректный текст. Попробуйте ещё раз."},502);
    await recordActivity(env,{action:"ai.caption.generated",entityType:"ai_caption",summary:"Создана подпись с помощью AI",metadata:{language:normalized.value.language,format:normalized.value.format,tone:normalized.value.tone,model:"@cf/zai-org/glm-4.7-flash",productId:catalogProduct?.id||null}});
    return json({
      ok:true,
      model:"@cf/zai-org/glm-4.7-flash",
      language:normalized.value.language,
      format:normalized.value.format,
      generatedAt:new Date().toISOString(),
      caption:parsed.value.caption,
      hashtags:parsed.value.hashtags,
      storyOverlay:parsed.value.storyOverlay,
      catalogProduct:catalogProduct?{id:catalogProduct.id,name:catalogProduct.name,brand:catalogProduct.brand,productUrl:catalogProduct.productUrl}:null
    });
  }catch(_error){
    return json({ok:false,error:"ai_generation_failed",message:"Не удалось создать подпись. Проверьте доступность Workers AI и повторите попытку."},502);
  }
}

async function getInstagramGrid(env){
  const token=env.META_SYSTEM_USER_ACCESS_TOKEN;
  if(!token)return json({ok:false,error:"meta_token_missing",message:"Не настроен META_SYSTEM_USER_ACCESS_TOKEN."},503);
  const channel=await env.DB.prepare(
    "SELECT external_account_id,username FROM social_channels WHERE platform='instagram' AND status='connected' ORDER BY created_at ASC LIMIT 1"
  ).first();
  if(!channel?.external_account_id)return json({ok:false,error:"instagram_channel_not_connected",message:"Сначала подключите Instagram-аккаунт."},409);

  const local=await env.DB.prepare(
    "SELECT p.id,p.caption,p.post_type,p.status,p.scheduled_at,p.created_at,"+
    "t.status AS target_status,t.external_post_id,t.publish_lock_token,t.publish_lock_expires_at,"+
    "json_extract(t.media_ids_json,'$[0]') AS media_id,m.mime_type,m.original_filename "+
    "FROM social_posts p LEFT JOIN social_post_targets t ON t.post_id=p.id "+
    "LEFT JOIN social_media m ON m.id=json_extract(t.media_ids_json,'$[0]') "+
    "WHERE p.status IN ('draft','scheduled') AND p.post_type!='story' "+
    "AND COALESCE(t.status,'pending') IN ('pending','failed') "+
    "AND t.external_post_id IS NULL AND t.publish_lock_token IS NULL AND t.publish_lock_expires_at IS NULL "+
    "ORDER BY CASE WHEN p.status='scheduled' THEN 0 ELSE 1 END,p.scheduled_at ASC,p.created_at ASC LIMIT 100"
  ).all();
  const localItems=(local.results||[]).map(item=>({
    id:item.id,
    caption:item.caption||"",
    postType:item.post_type,
    status:item.status,
    scheduledAt:item.scheduled_at||null,
    createdAt:item.created_at,
    targetStatus:item.target_status||"pending",
    mediaId:item.media_id||null,
    mimeType:item.mime_type||null,
    filename:item.original_filename||null,
    editable:true
  }));
  const scheduled=localItems.filter(item=>item.status==="scheduled");
  const drafts=localItems.filter(item=>item.status==="draft");

  let current=[];
  let liveError=null;
  let partialNote=null;
  try{
    const edge="/"+encodeURIComponent(channel.external_account_id)+
      "/media?fields=id,caption,media_type,media_product_type,timestamp,permalink,media_url,thumbnail_url,children{media_type,media_url,thumbnail_url}&limit=60";
    let response;
    try{
      response=await graphGet(edge,token);
    }catch(firstError){
      // Some account/media combinations do not expose nested children on the edge.
      // Keep the main feed usable and resolve album thumbnails individually below.
      response=await graphGet(
        "/"+encodeURIComponent(channel.external_account_id)+
        "/media?fields=id,caption,media_type,media_product_type,timestamp,permalink,media_url,thumbnail_url&limit=60",
        token
      );
      partialNote="Meta не вернула вложенные миниатюры каруселей; элементы альбомов запрашиваются отдельно.";
    }
    const raw=Array.isArray(response.data)?response.data:[];
    const carouselItems=raw.filter(item=>item?.media_type==="CAROUSEL_ALBUM"&&(!Array.isArray(item.children?.data)||!item.children.data.length));
    for(let offset=0;offset<carouselItems.length;offset+=4){
      const batch=carouselItems.slice(offset,offset+4);
      const results=await Promise.allSettled(batch.map(item=>graphGet(
        "/"+encodeURIComponent(String(item.id))+"/children?fields=id,media_type,media_url,thumbnail_url&limit=10",
        token
      )));
      results.forEach((result,index)=>{
        if(result.status==="fulfilled")batch[index].children=result.value;
        else partialNote="Некоторые миниатюры каруселей не удалось загрузить.";
      });
    }
    current=raw.filter(item=>item&&item.id).map(gridMediaPreview);
    current.sort((a,b)=>new Date(b.timestamp||0)-new Date(a.timestamp||0));
  }catch(error){
    liveError=error instanceof Error?error.message:"Не удалось получить текущую сетку Instagram.";
  }
  return json({
    ok:true,
    generatedAt:new Date().toISOString(),
    account:{id:channel.external_account_id,username:channel.username||null},
    current,
    scheduled,
    drafts,
    liveError,
    partialNote,
    notes:{
      current:"Текущая сетка получена из Instagram Graph API.",
      planned:"В прогнозе запланированные публикации располагаются перед текущей сеткой в порядке будущего профиля.",
      pinned:"Закреплённые в Instagram публикации и ручное изменение сетки не моделируются."
    }
  });
}

async function graphPost(path, token, params) {
  const body = new URLSearchParams(params);
  body.set("access_token", token);
  const response = await fetch("https://graph.facebook.com/" + META_API_VERSION + path, {
    method: "POST",
    headers: {
      "accept": "application/json",
      "content-type": "application/x-www-form-urlencoded"
    },
    body
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.error) {
    const err = data.error || {};
    throw new Error(
      "Meta Graph API request failed" +
      (err.code ? " (code " + err.code + ")" : "") +
      (err.error_subcode ? " / subcode " + err.error_subcode : "") +
      (err.message ? ": " + err.message : "")
    );
  }
  return data;
}

async function listTeamMembers(env){
  const result=await env.DB.prepare("SELECT id,name,email,role,key_prefix,created_by,created_at,last_used_at,revoked_at FROM social_admin_users ORDER BY CASE WHEN revoked_at IS NULL THEN 0 ELSE 1 END,created_at DESC").all();
  return json({ok:true,members:result.results||[]});
}
async function createTeamMember(request,env){
  let input;try{input=await request.json()}catch{return json({ok:false,error:"invalid_json"},400)}
  const normalized=normalizeAdminInvite(input);if(!normalized.ok)return json({ok:false,error:normalized.error},400);
  const identity=adminContext(request),bytes=new Uint8Array(32);crypto.getRandomValues(bytes);
  const token=Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("");
  const id=uuid(),hash=await digestAdminKey(token),prefix=token.slice(0,10),v=normalized.value;
  try{
    await env.DB.prepare("INSERT INTO social_admin_users(id,name,email,role,key_hash,key_prefix,created_by) VALUES(?,?,?,?,?,?,?)")
      .bind(id,v.name,v.email,v.role,hash,prefix,identity.name||identity.actor).run();
  }catch(error){
    if(String(error?.message||"").toLowerCase().includes("unique"))return json({ok:false,error:"admin_email_exists",message:"Этот адрес уже используется."},409);
    throw error;
  }
  await recordActivity(env,{actor:identity.name||identity.actor,action:"team.member.created",entityType:"admin",entityId:id,summary:"Добавлен участник команды",metadata:{role:v.role}});
  return json({ok:true,member:{id,name:v.name,email:v.email,role:v.role,keyPrefix:prefix},token,warning:"Ключ показывается только один раз. Скопируйте его сейчас."},201);
}
async function revokeTeamMember(memberId,request,env){
  const identity=adminContext(request);
  const result=await env.DB.prepare("UPDATE social_admin_users SET revoked_at=COALESCE(revoked_at,CURRENT_TIMESTAMP) WHERE id=? AND revoked_at IS NULL").bind(memberId).run();
  if(Number(result.meta?.changes||0)!==1)return json({ok:false,error:"team_member_not_found"},404);
  await recordActivity(env,{actor:identity.name||identity.actor,action:"team.member.revoked",entityType:"admin",entityId:memberId,summary:"Отозван доступ участника команды"});
  return json({ok:true,revoked:true});
}

async function listApprovals(env){
  const result=await env.DB.prepare(
    "SELECT r.id AS request_id,r.requested_by,r.created_at AS requested_at,p.id AS post_id,p.caption,p.post_type,p.scheduled_at,p.created_at,"+
    "json_extract(t.media_ids_json,'$[0]') AS media_id,m.mime_type,m.original_filename "+
    "FROM social_approval_requests r JOIN social_posts p ON p.id=r.post_id "+
    "LEFT JOIN social_post_targets t ON t.post_id=p.id LEFT JOIN social_media m ON m.id=json_extract(t.media_ids_json,'$[0]') "+
    "WHERE r.status='pending' ORDER BY r.created_at ASC LIMIT 100"
  ).all();
  return json({ok:true,items:result.results||[]});
}
async function reviewApproval(request,requestId,env){
  let input;try{input=await request.json()}catch{return json({ok:false,error:"invalid_json"},400)}
  const decision=input.status==="approved"?"approved":input.status==="rejected"?"rejected":"";
  if(!decision)return json({ok:false,error:"invalid_approval_decision"},400);
  const note=typeof input.note==="string"?input.note.trim().slice(0,500):"";
  const identity=adminContext(request);
  const pending=await env.DB.prepare("SELECT id,post_id FROM social_approval_requests WHERE id=? AND status='pending'").bind(requestId).first();
  if(!pending)return json({ok:false,error:"approval_not_pending"},409);
  const result=await env.DB.batch([
    env.DB.prepare("UPDATE social_approval_requests SET status=?,reviewed_by=?,note=?,reviewed_at=CURRENT_TIMESTAMP WHERE id=? AND status='pending'")
      .bind(decision,identity.name||identity.actor,note,requestId),
    env.DB.prepare("UPDATE social_posts SET approval_status=?,status=CASE WHEN ?='approved' AND scheduled_at IS NOT NULL AND datetime(scheduled_at)>datetime('now') THEN 'scheduled' ELSE 'draft' END,updated_at=CURRENT_TIMESTAMP WHERE id=?")
      .bind(decision,decision,pending.post_id)
  ]);
  if(Number(result?.[0]?.meta?.changes||0)!==1)return json({ok:false,error:"approval_conflict"},409);
  await recordActivity(env,{actor:identity.name||identity.actor,action:"post.approval."+decision,entityType:"post",entityId:pending.post_id,summary:decision==="approved"?"Публикация одобрена":"Публикация возвращена на доработку",metadata:{note}});
  await createAdminNotification(env,{type:"post.approval."+decision,title:decision==="approved"?"Публикация одобрена":"Публикация отклонена",message:note||"Статус согласования обновлён.",entityType:"post",entityId:pending.post_id});
  return json({ok:true,decision,postId:pending.post_id});
}

async function listCampaigns(env){
  const result=await env.DB.prepare(
    "SELECT c.*,COUNT(cp.post_id) AS post_count FROM social_campaigns c LEFT JOIN social_campaign_posts cp ON cp.campaign_id=c.id GROUP BY c.id ORDER BY CASE c.status WHEN 'active' THEN 0 WHEN 'planned' THEN 1 ELSE 2 END,c.created_at DESC LIMIT 100"
  ).all();
  return json({ok:true,campaigns:result.results||[]});
}
async function createCampaign(request,env){
  let input;try{input=await request.json()}catch{return json({ok:false,error:"invalid_json"},400)}
  const n=normalizeCampaign(input);if(!n.ok)return json({ok:false,error:n.error},400);
  const id=uuid(),identity=adminContext(request),v=n.value;
  await env.DB.prepare("INSERT INTO social_campaigns(id,name,goal,starts_at,ends_at,budget_uzs,status,created_by) VALUES(?,?,?,?,?,?,?,?)")
    .bind(id,v.name,v.goal,v.startsAt,v.endsAt,v.budgetUZS,v.status,identity.name||identity.actor).run();
  await recordActivity(env,{actor:identity.name||identity.actor,action:"campaign.created",entityType:"campaign",entityId:id,summary:"Создана кампания",metadata:{status:v.status}});
  return json({ok:true,campaign:{id,...v}},201);
}
async function updateCampaign(request,campaignId,env){
  let input;try{input=await request.json()}catch{return json({ok:false,error:"invalid_json"},400)}
  const current=await env.DB.prepare("SELECT * FROM social_campaigns WHERE id=?").bind(campaignId).first();
  if(!current)return json({ok:false,error:"campaign_not_found"},404);
  const normalized=normalizeCampaign({
    name:input.name===undefined?current.name:input.name,
    goal:input.goal===undefined?current.goal:input.goal,
    startsAt:input.startsAt===undefined?current.starts_at:input.startsAt,
    endsAt:input.endsAt===undefined?current.ends_at:input.endsAt,
    budgetUZS:input.budgetUZS===undefined?current.budget_uzs:input.budgetUZS,
    status:input.status===undefined?current.status:input.status
  });
  if(!normalized.ok)return json({ok:false,error:normalized.error},400);
  const v=normalized.value;
  await env.DB.prepare("UPDATE social_campaigns SET name=?,goal=?,starts_at=?,ends_at=?,budget_uzs=?,status=?,updated_at=CURRENT_TIMESTAMP WHERE id=?")
    .bind(v.name,v.goal,v.startsAt,v.endsAt,v.budgetUZS,v.status,campaignId).run();
  const identity=adminContext(request);
  await recordActivity(env,{actor:identity.name||identity.actor,action:"campaign.updated",entityType:"campaign",entityId:campaignId,summary:"Обновлена кампания",metadata:{status:v.status}});
  return json({ok:true,campaign:{id:campaignId,...v}});
}
async function archiveCampaign(campaignId,request,env){
  const result=await env.DB.prepare("UPDATE social_campaigns SET status='archived',updated_at=CURRENT_TIMESTAMP WHERE id=? AND status!='archived'").bind(campaignId).run();
  if(Number(result.meta?.changes||0)!==1)return json({ok:false,error:"campaign_not_found_or_archived"},404);
  const identity=adminContext(request);
  await recordActivity(env,{actor:identity.name||identity.actor,action:"campaign.archived",entityType:"campaign",entityId:campaignId,summary:"Кампания архивирована"});
  return json({ok:true,archived:true});
}
async function linkCampaignPost(request,campaignId,env){
  let input;try{input=await request.json()}catch{return json({ok:false,error:"invalid_json"},400)}
  const postId=typeof input.postId==="string"?input.postId:"";
  if(!/^[0-9a-f-]{36}$/i.test(postId))return json({ok:false,error:"invalid_post_id"},400);
  const campaign=await env.DB.prepare("SELECT id FROM social_campaigns WHERE id=? AND status!='archived'").bind(campaignId).first();
  if(!campaign)return json({ok:false,error:"campaign_not_found"},404);
  const post=await env.DB.prepare("SELECT id FROM social_posts WHERE id=?").bind(postId).first();
  if(!post)return json({ok:false,error:"post_not_found"},404);
  await env.DB.prepare("INSERT OR IGNORE INTO social_campaign_posts(campaign_id,post_id) VALUES(?,?)").bind(campaignId,postId).run();
  return json({ok:true,linked:true});
}
async function unlinkCampaignPost(campaignId,postId,env){
  await env.DB.prepare("DELETE FROM social_campaign_posts WHERE campaign_id=? AND post_id=?").bind(campaignId,postId).run();
  return json({ok:true,unlinked:true});
}

async function listCompetitors(env){
  const result=await env.DB.prepare(
    "SELECT c.*,COUNT(o.id) AS observation_count,MAX(o.observed_at) AS last_observed_at FROM social_competitors c LEFT JOIN social_competitor_observations o ON o.competitor_id=c.id GROUP BY c.id ORDER BY c.created_at DESC LIMIT 100"
  ).all();
  return json({ok:true,competitors:result.results||[]});
}
async function createCompetitor(request,env){
  let input;try{input=await request.json()}catch{return json({ok:false,error:"invalid_json"},400)}
  const n=normalizeCompetitor(input);if(!n.ok)return json({ok:false,error:n.error},400);
  const v=n.value,id=uuid(),identity=adminContext(request);
  try{
    await env.DB.prepare("INSERT INTO social_competitors(id,platform,handle,profile_url,notes,created_by) VALUES(?,?,?,?,?,?)")
      .bind(id,v.platform,v.handle,v.url,v.notes,identity.name||identity.actor).run();
  }catch(error){if(String(error?.message||"").toLowerCase().includes("unique"))return json({ok:false,error:"competitor_exists"},409);throw error;}
  await recordActivity(env,{actor:identity.name||identity.actor,action:"competitor.created",entityType:"competitor",entityId:id,summary:"Добавлен профиль для ручного мониторинга",metadata:{platform:v.platform}});
  return json({ok:true,competitor:{id,...v}},201);
}
async function addCompetitorObservation(request,competitorId,env){
  let input;try{input=await request.json()}catch{return json({ok:false,error:"invalid_json"},400)}
  const n=normalizeObservation(input);if(!n.ok)return json({ok:false,error:n.error},400);
  const exists=await env.DB.prepare("SELECT id FROM social_competitors WHERE id=?").bind(competitorId).first();
  if(!exists)return json({ok:false,error:"competitor_not_found"},404);
  const v=n.value,id=uuid(),identity=adminContext(request);
  await env.DB.prepare("INSERT INTO social_competitor_observations(id,competitor_id,content_url,note,public_likes,public_comments,public_views,created_by) VALUES(?,?,?,?,?,?,?,?)")
    .bind(id,competitorId,v.contentUrl,v.note,v.likes,v.comments,v.views,identity.name||identity.actor).run();
  return json({ok:true,observation:{id,...v}},201);
}
async function updateCompetitor(request,competitorId,env){
  let input;try{input=await request.json()}catch{return json({ok:false,error:"invalid_json"},400)}
  const current=await env.DB.prepare("SELECT * FROM social_competitors WHERE id=?").bind(competitorId).first();
  if(!current)return json({ok:false,error:"competitor_not_found"},404);
  const normalized=normalizeCompetitor({
    platform:input.platform===undefined?current.platform:input.platform,
    handle:input.handle===undefined?current.handle:input.handle,
    url:input.url===undefined?current.profile_url:input.url,
    notes:input.notes===undefined?current.notes:input.notes
  });
  if(!normalized.ok)return json({ok:false,error:normalized.error},400);
  const v=normalized.value;
  try{
    await env.DB.prepare("UPDATE social_competitors SET platform=?,handle=?,profile_url=?,notes=?,updated_at=CURRENT_TIMESTAMP WHERE id=?")
      .bind(v.platform,v.handle,v.url,v.notes,competitorId).run();
  }catch(error){if(String(error?.message||error).toLowerCase().includes("unique"))return json({ok:false,error:"competitor_exists"},409);throw error;}
  const identity=adminContext(request);
  await recordActivity(env,{actor:identity.name||identity.actor,action:"competitor.updated",entityType:"competitor",entityId:competitorId,summary:"Обновлён профиль конкурента"});
  return json({ok:true,competitor:{id:competitorId,...v}});
}
async function deleteCompetitor(competitorId,env){
  const result=await env.DB.prepare("DELETE FROM social_competitors WHERE id=?").bind(competitorId).run();
  if(Number(result.meta?.changes||0)!==1)return json({ok:false,error:"competitor_not_found"},404);
  return json({ok:true,deleted:true});
}

async function listHashtagSets(env){
  const result=await env.DB.prepare("SELECT id,name,category,tags_json,uses_count,created_at,updated_at FROM social_hashtag_sets ORDER BY category,name LIMIT 200").all();
  return json({ok:true,sets:(result.results||[]).map(row=>({...row,tags:JSON.parse(row.tags_json||"[]")}))});
}
async function createHashtagSet(request,env){
  let input;try{input=await request.json()}catch{return json({ok:false,error:"invalid_json"},400)}
  const n=normalizeHashtagSet(input);if(!n.ok)return json({ok:false,error:n.error},400);
  const v=n.value,id=uuid(),identity=adminContext(request);
  await env.DB.prepare("INSERT INTO social_hashtag_sets(id,name,category,tags_json,created_by) VALUES(?,?,?,?,?)")
    .bind(id,v.name,v.category,JSON.stringify(v.tags),identity.name||identity.actor).run();
  await recordActivity(env,{actor:identity.name||identity.actor,action:"hashtags.created",entityType:"hashtag_set",entityId:id,summary:"Создан набор хештегов",metadata:{tagCount:v.tags.length}});
  return json({ok:true,set:{id,...v,uses_count:0}},201);
}
async function updateHashtagSet(request,setId,env){
  let input;try{input=await request.json()}catch{return json({ok:false,error:"invalid_json"},400)}
  const current=await env.DB.prepare("SELECT * FROM social_hashtag_sets WHERE id=?").bind(setId).first();
  if(!current)return json({ok:false,error:"hashtag_set_not_found"},404);
  let currentTags=[];try{currentTags=JSON.parse(current.tags_json||"[]")}catch{}
  const normalized=normalizeHashtagSet({
    name:input.name===undefined?current.name:input.name,
    category:input.category===undefined?current.category:input.category,
    tags:input.tags===undefined?currentTags:input.tags
  });
  if(!normalized.ok)return json({ok:false,error:normalized.error},400);
  const v=normalized.value;
  await env.DB.prepare("UPDATE social_hashtag_sets SET name=?,category=?,tags_json=?,updated_at=CURRENT_TIMESTAMP WHERE id=?")
    .bind(v.name,v.category,JSON.stringify(v.tags),setId).run();
  const identity=adminContext(request);
  await recordActivity(env,{actor:identity.name||identity.actor,action:"hashtags.updated",entityType:"hashtag_set",entityId:setId,summary:"Обновлён набор хештегов"});
  return json({ok:true,set:{id:setId,...v}});
}
async function useHashtagSet(setId,env){
  const result=await env.DB.prepare("UPDATE social_hashtag_sets SET uses_count=uses_count+1,updated_at=CURRENT_TIMESTAMP WHERE id=?").bind(setId).run();
  if(Number(result.meta?.changes||0)!==1)return json({ok:false,error:"hashtag_set_not_found"},404);
  const row=await env.DB.prepare("SELECT tags_json FROM social_hashtag_sets WHERE id=?").bind(setId).first();
  return json({ok:true,tags:JSON.parse(row?.tags_json||"[]")});
}
async function deleteHashtagSet(setId,env){
  const result=await env.DB.prepare("DELETE FROM social_hashtag_sets WHERE id=?").bind(setId).run();
  if(Number(result.meta?.changes||0)!==1)return json({ok:false,error:"hashtag_set_not_found"},404);
  return json({ok:true,deleted:true});
}

async function scheduleInsights(env){
  const result=await env.DB.prepare(
    "SELECT CAST(strftime('%w',datetime(published_at,'+5 hours')) AS INTEGER) AS weekday,CAST(strftime('%H',datetime(published_at,'+5 hours')) AS INTEGER) AS hour,COUNT(*) AS posts FROM social_posts WHERE status='published' AND published_at IS NOT NULL GROUP BY weekday,hour ORDER BY posts DESC LIMIT 50"
  ).all();
  return json({ok:true,...rankScheduleSlots(result.results||[]),timezone:"Asia/Tashkent",
    note:"Оценка основана на количестве уже опубликованных постов по времени, а не на гарантии охвата или вовлечённости."});
}

async function recyclePost(request,sourcePostId,env){
  let input={};try{input=await request.json()}catch{}
  const source=await env.DB.prepare(
    "SELECT p.id,p.caption,p.post_type,p.status,t.channel_id,t.media_ids_json,json_extract(t.media_ids_json,'$[0]') AS media_id FROM social_posts p JOIN social_post_targets t ON t.post_id=p.id WHERE p.id=? AND p.status='published' AND t.status='published' LIMIT 1"
  ).bind(sourcePostId).first();
  if(!source)return json({ok:false,error:"recycle_source_not_found"},404);
  const media=await env.DB.prepare("SELECT id FROM social_media WHERE id=? AND is_deleting=0").bind(source.media_id).first();
  if(!media)return json({ok:false,error:"recycle_media_unavailable",message:"Исходный медиафайл удалён или недоступен."},409);
  const schedule=validateSchedule(input.scheduledAt);if(!schedule.ok)return json({ok:false,error:schedule.error},400);
  const identity=adminContext(request),needsApproval=identity.role==="editor",postId=uuid(),targetId=uuid();
  const caption=typeof input.caption==="string"?input.caption.trim():source.caption;
  if(caption.length>2200)return json({ok:false,error:"caption_too_long"},400);
  const status=needsApproval?"draft":schedule.status,approvalStatus=needsApproval?"pending":"approved";
  const results=await env.DB.batch([
    env.DB.prepare("INSERT INTO social_posts(id,caption,post_type,status,scheduled_at,approval_status) VALUES(?,?,?,?,?,?)")
      .bind(postId,caption,source.post_type,status,schedule.scheduledAt,approvalStatus),
    env.DB.prepare("INSERT INTO social_post_targets(id,post_id,channel_id,media_ids_json,status) VALUES(?,?,?,?,'pending')")
      .bind(targetId,postId,source.channel_id,source.media_ids_json),
    env.DB.prepare("INSERT INTO social_post_recycling(id,source_post_id,recycled_post_id,requested_by) VALUES(?,?,?,?)")
      .bind(uuid(),sourcePostId,postId,identity.name||identity.actor),
    env.DB.prepare("INSERT INTO social_approval_requests(id,post_id,requested_by,status) SELECT ?,?,?,'pending' WHERE ?=1")
      .bind(uuid(),postId,identity.name||identity.actor,needsApproval?1:0)
  ]);
  if(Number(results?.[0]?.meta?.changes||0)!==1)return json({ok:false,error:"recycle_failed"},409);
  await recordActivity(env,{actor:identity.name||identity.actor,action:"post.recycled",entityType:"post",entityId:postId,summary:"Создан новый материал из опубликованного",metadata:{sourcePostId,approvalStatus}});
  return json({ok:true,post:{id:postId,sourcePostId,status,approvalStatus,caption,scheduledAt:schedule.scheduledAt}},201);
}

async function generateContentIdeas(request,env){
  let input;try{input=await request.json()}catch{return json({ok:false,error:"invalid_json"},400)}
  const language=["ru","uz","en"].includes(input.language)?input.language:"ru";
  let product=null;
  if(input.productId){product=await getGlowRushProduct(input.productId,language);if(!product)return json({ok:false,error:"catalog_product_not_found"},404);}
  const productName=String(product?(product.brand?product.brand+" "+product.name:product.name):(input.productName||"")).trim().slice(0,160);
  const productFacts=String(product?.shortDescription||input.productFacts||"").trim().slice(0,1000);
  const audience=String(input.audience||"").trim().slice(0,200);
  const campaignGoal=String(input.campaignGoal||"").trim().slice(0,200);
  const seasonalContext=String(input.seasonalContext||"").trim().slice(0,200);
  if(!productName)return json({ok:false,error:"product_name_required"},400);
  if(!env.AI||typeof env.AI.run!=="function")return json({ok:false,error:"ai_binding_missing"},503);
  try{
    const output=await env.AI.run("@cf/zai-org/glm-4.7-flash",{messages:buildContentIdeasMessages({productName,productFacts,audience,campaignGoal,seasonalContext,language}),max_completion_tokens:1200,temperature:0.7,stream:false});
    const parsed=normalizeContentIdeas(output);if(!parsed.ok)return json({ok:false,error:parsed.error},502);
    const identity=adminContext(request);
    await recordActivity(env,{actor:identity.name||identity.actor,action:"ai.content_ideas.generated",entityType:"ai_ideas",summary:"Созданы идеи контента с AI",metadata:{language,productId:product?.id||null,count:parsed.value.length}});
    return json({ok:true,ideas:parsed.value,product:product?{id:product.id,name:product.name,brand:product.brand,productUrl:product.productUrl}:null,generatedAt:new Date().toISOString()});
  }catch(_error){return json({ok:false,error:"ai_generation_failed",message:"Не удалось создать идеи. Проверьте Workers AI и повторите попытку."},502);}
}
async function integrationStatus(env){
  const result=await env.DB.prepare("SELECT id,platform,username,page_name,status,updated_at FROM social_channels ORDER BY platform,created_at").all();
  return json({ok:true,telegram:{configured:Boolean(env.TELEGRAM_BOT_TOKEN&&env.TELEGRAM_CHAT_ID)},
    catalog:{configured:true,origin:"https://glowrush.uz"},
    channels:(result.results||[]).map(channel=>({...channel,
      publishingSupported:channel.platform==="instagram"&&channel.status==="connected",
      note:channel.platform==="instagram"?"Публикация фото и Reels включена.":channel.platform==="facebook"?"Подключение есть в схеме, но публикация в Facebook ещё не включена.":"Подключение есть в схеме, но публикация в Threads ещё не включена."
    }))});
}
async function testTelegram(request,env){
  const identity=adminContext(request);
  if(!env.TELEGRAM_BOT_TOKEN||!env.TELEGRAM_CHAT_ID)return json({ok:false,error:"telegram_not_configured",message:"Добавьте TELEGRAM_BOT_TOKEN и TELEGRAM_CHAT_ID как Worker Secrets."},503);
  const result=await sendTelegramMessage(env,"GlowRush Social · тестовое уведомление\nПроверка Telegram-интеграции: "+(identity.name||identity.actor)+".");
  if(!result.sent)return json({ok:false,error:"telegram_delivery_failed",message:"Telegram Bot API не подтвердил отправку."},502);
  return json({ok:true,sent:true});
}

async function requireAdmin(request, env) {
  if (!(env.SOCIAL_ADMIN_API_KEY || env.SOCIAL_ADMIN_TOKEN)) {
    return json({
      ok: false,
      error: "admin_secret_missing",
      message: "Add SOCIAL_ADMIN_API_KEY as a Worker Secret before using admin endpoints."
    }, 503);
  }
  if (!await isAuthorized(request, env)) {
    return json({ ok: false, error: "unauthorized" }, 401);
  }
  return null;
}

async function serveMedia(id, env, method) {
  const row = await env.DB.prepare(
    "SELECT r2_key, mime_type, byte_size FROM social_media WHERE id = ? AND is_deleting=0 LIMIT 1"
  ).bind(id).first();
  if (!row) return json({ ok: false, error: "media_not_found" }, 404);
  const object = await env.MEDIA.get(row.r2_key);
  if (!object) return json({ ok: false, error: "media_object_missing" }, 404);
  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("Content-Type", row.mime_type);
  headers.set("Content-Length", String(row.byte_size));
  headers.set("Cache-Control", "public, max-age=3600, s-maxage=3600");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Access-Control-Allow-Origin", "*");
  if (object.httpEtag) headers.set("ETag", object.httpEtag);
  return new Response(method === "HEAD" ? null : object.body, { status: 200, headers });
}

async function startVideoUpload(request, env) {
  let input; try { input = await request.json(); } catch { return json({ok:false,error:"invalid_json"},400); }
  const size = Number(input.size);
  const filename = String(input.fileName || "glowrush-reel.mp4").replace(/[\r\n"]/g,"").slice(0,180);
  const ext = filename.split(".").pop().toLowerCase();
  const mime = ext === "mov" ? "video/quicktime" : (ext === "mp4" ? "video/mp4" : "");
  if (!mime) return json({ok:false,error:"mp4_or_mov_required"},415);
  if (!Number.isSafeInteger(size) || size < 10000 || size > MAX_REEL_BYTES) return json({ok:false,error:"reel_size_invalid",maxBytes:MAX_REEL_BYTES},413);
  const id = uuid(), key = "instagram/reels/" + id + (ext === "mov" ? ".mov" : ".mp4");
  const chunkSize = VIDEO_CHUNK_SIZE, expectedParts = Math.ceil(size/chunkSize);
  const mpu = await env.MEDIA.createMultipartUpload(key,{httpMetadata:{contentType:mime,cacheControl:"public,max-age=3600"},customMetadata:{mediaId:id,mediaType:"reel"}});
  await env.DB.prepare("INSERT INTO social_upload_sessions(id,upload_id,r2_key,mime_type,expected_size,original_filename,chunk_size,expected_parts) VALUES(?,?,?,?,?,?,?,?)").bind(id,mpu.uploadId,key,mime,size,filename,chunkSize,expectedParts).run();
  return json({ok:true,upload:{id,chunkSize,expectedParts}},201);
}
async function uploadVideoPart(request,env,id,n) {
  const s=await env.DB.prepare("SELECT * FROM social_upload_sessions WHERE id=?").bind(id).first();
  if(!s) return json({ok:false,error:"upload_not_found"},404);
  if(!Number.isInteger(n)||n<1||n>s.expected_parts) return json({ok:false,error:"invalid_part_number"},400);
  const bytes=await request.arrayBuffer();
  const expected=n===s.expected_parts?s.expected_size-s.chunk_size*(s.expected_parts-1):s.chunk_size;
  if(bytes.byteLength!==expected) return json({ok:false,error:"invalid_part_size",expected,received:bytes.byteLength},400);
  if(n===1 && !isSupportedVideoHeader(new Uint8Array(bytes),s.mime_type)) return json({ok:false,error:"invalid_video_container",message:"File signature does not match MP4/MOV container."},415);
  const part=await env.MEDIA.resumeMultipartUpload(s.r2_key,s.upload_id).uploadPart(n,bytes);
  await env.DB.prepare("INSERT INTO social_upload_parts(session_id,part_number,etag,byte_size) VALUES(?,?,?,?) ON CONFLICT(session_id,part_number) DO UPDATE SET etag=excluded.etag,byte_size=excluded.byte_size").bind(id,n,part.etag,bytes.byteLength).run();
  return json({ok:true,partNumber:n,etag:part.etag});
}
async function completeVideoUpload(env,id) {
  const s=await env.DB.prepare("SELECT * FROM social_upload_sessions WHERE id=?").bind(id).first();
  if(!s) return json({ok:false,error:"upload_not_found"},404);
  const q=await env.DB.prepare("SELECT part_number,etag,byte_size FROM social_upload_parts WHERE session_id=? ORDER BY part_number").bind(id).all();
  const parts=q.results||[],total=parts.reduce((a,p)=>a+Number(p.byte_size),0);
  if(parts.length!==s.expected_parts||total!==s.expected_size) return json({ok:false,error:"upload_incomplete",expectedParts:s.expected_parts,receivedParts:parts.length},409);
  const done=await env.MEDIA.resumeMultipartUpload(s.r2_key,s.upload_id).complete(parts.map(p=>({partNumber:Number(p.part_number),etag:p.etag})));
  await env.DB.prepare("INSERT INTO social_media(id,r2_key,mime_type,byte_size,original_filename) VALUES(?,?,?,?,?)").bind(id,s.r2_key,s.mime_type,s.expected_size,s.original_filename).run();
  await env.DB.prepare("DELETE FROM social_upload_parts WHERE session_id=?").bind(id).run();
  await env.DB.prepare("DELETE FROM social_upload_sessions WHERE id=?").bind(id).run();
  await recordActivity(env,{action:"media.uploaded",entityType:"media",entityId:id,summary:"Загружено видео в медиатеку",metadata:{mimeType:s.mime_type,sizeBytes:s.expected_size}});
  return json({ok:true,media:{id,type:s.mime_type,sizeBytes:s.expected_size,filename:s.original_filename,etag:done.httpEtag}},201);
}
async function abortVideoUpload(env,id) {
  const s=await env.DB.prepare("SELECT * FROM social_upload_sessions WHERE id=?").bind(id).first();
  if(!s) return json({ok:true,aborted:false});
  try { await env.MEDIA.resumeMultipartUpload(s.r2_key,s.upload_id).abort(); } catch (_) {}
  await env.DB.prepare("DELETE FROM social_upload_parts WHERE session_id=?").bind(id).run();
  await env.DB.prepare("DELETE FROM social_upload_sessions WHERE id=?").bind(id).run();
  return json({ok:true,aborted:true});
}
async function uploadMedia(request, env) {
  const contentType = (request.headers.get("Content-Type") || "").split(";")[0].trim().toLowerCase();
  if (contentType !== "image/jpeg") {
    return json({ ok: false, error: "jpeg_required", message: "The first publishing release accepts one JPEG image." }, 415);
  }
  const declaredLength = Number(request.headers.get("Content-Length") || 0);
  if (declaredLength > MAX_IMAGE_BYTES) {
    return json({ ok: false, error: "image_too_large", maxBytes: MAX_IMAGE_BYTES }, 413);
  }
  const bytes = await request.arrayBuffer();
  if (bytes.byteLength < 4 || bytes.byteLength > MAX_IMAGE_BYTES) {
    return json({ ok: false, error: "invalid_image_size", maxBytes: MAX_IMAGE_BYTES }, 413);
  }
  const sig = new Uint8Array(bytes.slice(0, 3));
  if (sig[0] !== 0xff || sig[1] !== 0xd8 || sig[2] !== 0xff) {
    return json({ ok: false, error: "invalid_jpeg_signature" }, 415);
  }

  const id = uuid();
  const key = "instagram/" + id + ".jpg";
  const filename = (request.headers.get("X-Filename") || "glowrush-image.jpg").replace(/[\\r\\n"]/g, "").slice(0, 180);
  const altText = (request.headers.get("X-Alt-Text") || "").slice(0, 1000);

  await env.MEDIA.put(key, bytes, {
    httpMetadata: { contentType: "image/jpeg", cacheControl: "public, max-age=3600" },
    customMetadata: { mediaId: id }
  });

  await env.DB.prepare(
    "INSERT INTO social_media (id, r2_key, mime_type, byte_size, original_filename, alt_text) VALUES (?, ?, 'image/jpeg', ?, ?, ?)"
  ).bind(id, key, bytes.byteLength, filename, altText || null).run();
  await recordActivity(env,{action:"media.uploaded",entityType:"media",entityId:id,summary:"Загружено фото в медиатеку",metadata:{mimeType:"image/jpeg",sizeBytes:bytes.byteLength}});

  const publicUrl = PUBLIC_ORIGIN + "/media/" + id;
  return json({
    ok: true,
    media: { id, type: "image/jpeg", sizeBytes: bytes.byteLength, filename, publicUrl }
  }, 201);
}

function normalizeMediaFolderName(value){
  const name=typeof value==="string"?value.replace(/\s+/g," ").trim():"";
  if(!name||name.length>60||/[\u0000-\u001f/\\]/.test(name))return {ok:false,error:"invalid_folder_name"};
  return {ok:true,name};
}
function normalizeMediaTags(value){
  if(!Array.isArray(value)||value.length>12)return {ok:false,error:"invalid_tags"};
  const tags=[],seen=new Set();
  for(const raw of value){
    if(typeof raw!=="string")return {ok:false,error:"invalid_tag"};
    const name=raw.replace(/\s+/g," ").trim();
    if(!name)continue;
    if(name.length>32)return {ok:false,error:"tag_too_long"};
    const key=name.toLocaleLowerCase("en-US");
    if(!seen.has(key)){seen.add(key);tags.push(name)}
  }
  if(tags.length>12)return {ok:false,error:"too_many_tags"};
  return {ok:true,tags};
}
function canDeleteMedia(usageCount,isDeleting){
  return !isDeleting&&Number(usageCount||0)===0;
}
function normalizePlannerRequest(input){
  if(!input||typeof input!=="object"||Array.isArray(input))return {ok:false,error:"invalid_planner_input"};
  const itemType=input.itemType==="story"?"story":input.itemType==="carousel"?"carousel":null;
  const title=typeof input.title==="string"?input.title.trim():"";
  const caption=typeof input.caption==="string"?input.caption.trim():"";
  const rawIds=Array.isArray(input.mediaIds)?input.mediaIds:[];
  const mediaIds=[],seen=new Set();
  for(const value of rawIds){
    if(typeof value!=="string"||!/^[0-9a-f-]{36}$/i.test(value))return {ok:false,error:"invalid_media_id"};
    if(!seen.has(value)){seen.add(value);mediaIds.push(value)}
  }
  if(!itemType)return {ok:false,error:"invalid_planner_type"};
  if(!title||title.length>120)return {ok:false,error:"invalid_planner_title"};
  if(caption.length>2200)return {ok:false,error:"planner_caption_too_long"};
  if(itemType==="carousel"&&(mediaIds.length<2||mediaIds.length>10))return {ok:false,error:"carousel_media_count_invalid"};
  if(itemType==="story"&&mediaIds.length!==1)return {ok:false,error:"story_media_count_invalid"};
  let plannedAt=null,status="draft";
  if(input.plannedAt!==undefined&&input.plannedAt!==null&&input.plannedAt!==""){
    const parsed=new Date(input.plannedAt);
    if(Number.isNaN(parsed.getTime()))return {ok:false,error:"invalid_planned_at"};
    if(parsed.getTime()<Date.now()+60_000)return {ok:false,error:"planned_at_must_be_at_least_1_minute_in_future"};
    plannedAt=parsed.toISOString();status="planned";
  }
  return {ok:true,value:{itemType,title,caption,mediaIds,plannedAt,status}};
}
function plannerMediaFilterSql(ids){
  return "SELECT COUNT(*) FROM social_media WHERE is_deleting=0 AND id IN ("+ids.map(()=>"?").join(",")+")";
}
async function validatePlannerMedia(env,itemType,mediaIds){
  const result=await env.DB.prepare(
    "SELECT id,mime_type,is_deleting FROM social_media WHERE id IN ("+mediaIds.map(()=>"?").join(",")+")"
  ).bind(...mediaIds).all();
  const rows=result.results||[];
  if(rows.length!==mediaIds.length)return {ok:false,error:"planner_media_not_found"};
  const byId=new Map(rows.map(row=>[row.id,row]));
  for(const id of mediaIds){
    const row=byId.get(id);
    if(!row||Number(row.is_deleting)===1)return {ok:false,error:"planner_media_unavailable"};
    if(itemType==="carousel"&&row.mime_type!=="image/jpeg")return {ok:false,error:"carousel_images_only"};
    if(itemType==="story"&&!["image/jpeg","video/mp4","video/quicktime"].includes(row.mime_type))return {ok:false,error:"story_media_type_unsupported"};
  }
  return {ok:true,rows};
}
function plannerMediaExistsClause(ids){
  return "("+plannerMediaFilterSql(ids)+") = "+ids.length;
}
async function listPlannerItems(env){
  const [itemsResult,mediaResult]=await Promise.all([
    env.DB.prepare("SELECT id,item_type,title,caption,planned_at,status,created_at,updated_at FROM social_planner_items ORDER BY CASE WHEN planned_at IS NULL THEN 1 ELSE 0 END,planned_at ASC,created_at DESC LIMIT 100").all(),
    env.DB.prepare("SELECT pm.item_id,pm.media_id,pm.position,m.mime_type,m.byte_size,m.original_filename,m.alt_text FROM social_planner_media pm JOIN social_media m ON m.id=pm.media_id ORDER BY pm.item_id,pm.position").all()
  ]);
  const byItem=new Map();
  for(const row of mediaResult.results||[]){
    if(!byItem.has(row.item_id))byItem.set(row.item_id,[]);
    byItem.get(row.item_id).push({
      id:row.media_id,position:Number(row.position),mimeType:row.mime_type,
      byteSize:Number(row.byte_size),filename:row.original_filename||"",altText:row.alt_text||""
    });
  }
  const items=(itemsResult.results||[]).map(row=>({...row,media:byItem.get(row.id)||[]}));
  return json({ok:true,items});
}
async function createPlannerItem(request,env){
  let input;try{input=await request.json()}catch{return json({ok:false,error:"invalid_json"},400)}
  const normalized=normalizePlannerRequest(input);
  if(!normalized.ok)return json({ok:false,error:normalized.error,message:"Проверьте название, формат, дату и количество выбранных файлов."},400);
  const value=normalized.value;
  const valid=await validatePlannerMedia(env,value.itemType,value.mediaIds);
  if(!valid.ok)return json({ok:false,error:valid.error,message:"Один или несколько файлов недоступны или не подходят для выбранного формата."},409);
  const id=uuid(),ids=value.mediaIds,placeholders=ids.map(()=>"?").join(",");
  const allExists="(SELECT COUNT(*) FROM social_media WHERE is_deleting=0 AND id IN ("+placeholders+")) = "+ids.length;
  const statements=[
    env.DB.prepare(
      "INSERT INTO social_planner_items(id,item_type,title,caption,planned_at,status) SELECT ?,?,?,?,?,? WHERE "+allExists
    ).bind(id,value.itemType,value.title,value.caption,value.plannedAt,value.status,...ids)
  ];
  ids.forEach((mediaId,position)=>{
    statements.push(env.DB.prepare(
      "INSERT INTO social_planner_media(item_id,media_id,position) SELECT ?,id,? FROM social_media WHERE id=? AND is_deleting=0 AND "+allExists+" AND EXISTS(SELECT 1 FROM social_planner_items WHERE id=?)"
    ).bind(id,position,mediaId,...ids,id));
  });
  const result=await env.DB.batch(statements);
  const created=Number(result?.[0]?.meta?.changes||0)===1&&result.slice(1).every(item=>Number(item.meta?.changes||0)===1);
  if(!created){
    await env.DB.prepare("DELETE FROM social_planner_items WHERE id=?").bind(id).run();
    return json({ok:false,error:"planner_media_race",message:"Один из файлов изменил состояние. Обновите медиатеку и повторите сохранение."},409);
  }
  await recordActivity(env,{action:"planner.created",entityType:"planner_item",entityId:id,summary:"Создан план "+(value.itemType==="carousel"?"карусели":"Story"),metadata:{itemType:value.itemType,mediaCount:ids.length,status:value.status}});
  return json({ok:true,created:true,item:{id,...value,media:valid.rows.map((row,index)=>({
    id:row.id,position:index,mimeType:row.mime_type,byteSize:Number(row.byte_size),filename:row.original_filename||""
  }))}},201);
}
async function updatePlannerItem(request,itemId,env){
  let input;try{input=await request.json()}catch{return json({ok:false,error:"invalid_json"},400)}
  const normalized=normalizePlannerRequest(input);
  if(!normalized.ok)return json({ok:false,error:normalized.error,message:"Проверьте название, формат, дату и количество выбранных файлов."},400);
  const value=normalized.value;
  const current=await env.DB.prepare("SELECT id FROM social_planner_items WHERE id=? LIMIT 1").bind(itemId).first();
  if(!current)return json({ok:false,error:"planner_item_not_found"},404);
  const valid=await validatePlannerMedia(env,value.itemType,value.mediaIds);
  if(!valid.ok)return json({ok:false,error:valid.error,message:"Один или несколько файлов недоступны или не подходят для выбранного формата."},409);
  const ids=value.mediaIds,placeholders=ids.map(()=>"?").join(",");
  const allExists="(SELECT COUNT(*) FROM social_media WHERE is_deleting=0 AND id IN ("+placeholders+")) = "+ids.length;
  const statements=[
    env.DB.prepare("DELETE FROM social_planner_media WHERE item_id=? AND "+allExists).bind(itemId,...ids),
    env.DB.prepare(
      "UPDATE social_planner_items SET item_type=?,title=?,caption=?,planned_at=?,status=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND "+allExists
    ).bind(value.itemType,value.title,value.caption,value.plannedAt,value.status,itemId,...ids)
  ];
  ids.forEach((mediaId,position)=>{
    statements.push(env.DB.prepare(
      "INSERT INTO social_planner_media(item_id,media_id,position) SELECT ?,id,? FROM social_media WHERE id=? AND is_deleting=0 AND "+allExists
    ).bind(itemId,position,mediaId,...ids));
  });
  const result=await env.DB.batch(statements);
  const updated=Number(result?.[1]?.meta?.changes||0)===1&&result.slice(2).every(item=>Number(item.meta?.changes||0)===1);
  if(!updated)return json({ok:false,error:"planner_media_race",message:"Один из файлов изменил состояние. Обновите медиатеку и повторите сохранение."},409);
  await recordActivity(env,{action:"planner.updated",entityType:"planner_item",entityId:itemId,summary:"Обновлён план "+(value.itemType==="carousel"?"карусели":"Story"),metadata:{itemType:value.itemType,mediaCount:ids.length,status:value.status}});
  return json({ok:true,updated:true,item:{id:itemId,...value,media:valid.rows.map((row,index)=>({
    id:row.id,position:index,mimeType:row.mime_type,byteSize:Number(row.byte_size),filename:row.original_filename||""
  }))}});
}
async function deletePlannerItem(itemId,env){
  const result=await env.DB.prepare("DELETE FROM social_planner_items WHERE id=?").bind(itemId).run();
  if(Number(result.meta?.changes||0)!==1)return json({ok:false,error:"planner_item_not_found"},404);
  await recordActivity(env,{action:"planner.deleted",entityType:"planner_item",entityId:itemId,summary:"Удалён план карусели или Story"});
  return json({ok:true,deleted:true,itemId});
}
async function listMediaLibrary(url,env){
  const query=(url.searchParams.get("q")||"").trim().slice(0,100);
  const type=url.searchParams.get("type")||"all";
  const folderId=url.searchParams.get("folderId")||"all";
  const favoritesOnly=url.searchParams.get("favorite")==="1";
  const limit=Math.min(100,Math.max(1,Number(url.searchParams.get("limit")||60)||60));
  const offset=Math.min(5000,Math.max(0,Number(url.searchParams.get("offset")||0)||0));
  if(!["all","image","video"].includes(type))return json({ok:false,error:"invalid_media_type_filter"},400);
  if(folderId!=="all"&&folderId!=="unfiled"&&!/^[0-9a-f-]{36}$/i.test(folderId))return json({ok:false,error:"invalid_folder_id"},400);

  const where=["m.is_deleting=0"],params=[];
  if(query){where.push("(COALESCE(m.original_filename,'') LIKE ? COLLATE NOCASE OR EXISTS (SELECT 1 FROM social_media_tag_links search_link JOIN social_media_tags search_tag ON search_tag.id=search_link.tag_id WHERE search_link.media_id=m.id AND search_tag.name LIKE ? COLLATE NOCASE))");params.push("%"+query+"%","%"+query+"%")}
  if(type==="image")where.push("m.mime_type LIKE 'image/%'");
  if(type==="video")where.push("m.mime_type LIKE 'video/%'");
  if(folderId==="unfiled")where.push("m.folder_id IS NULL");
  else if(folderId!=="all"){where.push("m.folder_id=?");params.push(folderId)}
  if(favoritesOnly)where.push("m.is_favorite=1");

  const [mediaResult,folderResult]=await Promise.all([
    env.DB.prepare(
      "SELECT m.id,m.mime_type,m.byte_size,m.original_filename,m.alt_text,m.created_at,m.folder_id,m.is_favorite,f.name AS folder_name,"+
      "COALESCE((SELECT json_group_array(tag.name) FROM social_media_tag_links link JOIN social_media_tags tag ON tag.id=link.tag_id WHERE link.media_id=m.id),'[]') AS tags_json,"+
      "(SELECT COUNT(DISTINCT target.post_id) FROM social_post_targets target JOIN json_each(target.media_ids_json) media_ref ON 1=1 WHERE media_ref.value=m.id)+("+
      "SELECT COUNT(DISTINCT planner.item_id) FROM social_planner_media planner WHERE planner.media_id=m.id) AS usage_count "+
      "FROM social_media m LEFT JOIN social_media_folders f ON f.id=m.folder_id WHERE "+where.join(" AND ")+
      " ORDER BY m.is_favorite DESC,m.created_at DESC LIMIT ? OFFSET ?"
    ).bind(...params,limit,offset).all(),
    env.DB.prepare(
      "SELECT f.id,f.name,f.created_at,COUNT(m.id) AS media_count FROM social_media_folders f "+
      "LEFT JOIN social_media m ON m.folder_id=f.id AND m.is_deleting=0 GROUP BY f.id ORDER BY f.name COLLATE NOCASE"
    ).all()
  ]);
  const media=(mediaResult.results||[]).map(row=>{
    let tags=[];try{tags=JSON.parse(row.tags_json||"[]")}catch{}
    return {...row,tags,is_favorite:Number(row.is_favorite)===1,usage_count:Number(row.usage_count||0)};
  });
  return json({
    ok:true,media,folders:folderResult.results||[],offset,limit,
    hasMore:media.length===limit
  });
}
async function createMediaFolder(request,env){
  let input;try{input=await request.json()}catch{return json({ok:false,error:"invalid_json"},400)}
  const normalized=normalizeMediaFolderName(input.name);
  if(!normalized.ok)return json({ok:false,error:normalized.error,message:"Название папки должно содержать от 1 до 60 символов."},400);
  const id=uuid();
  try{
    await env.DB.prepare("INSERT INTO social_media_folders(id,name) VALUES(?,?)").bind(id,normalized.name).run();
  }catch(error){
    if(String(error?.message||error).toLowerCase().includes("unique"))return json({ok:false,error:"folder_name_exists"},409);
    throw error;
  }
  await recordActivity(env,{action:"media.folder.created",entityType:"media_folder",entityId:id,summary:"Создана папка медиатеки"});
  return json({ok:true,folder:{id,name:normalized.name,media_count:0}},201);
}
async function updateMediaFolder(request,folderId,env){
  let input;try{input=await request.json()}catch{return json({ok:false,error:"invalid_json"},400)}
  const normalized=normalizeMediaFolderName(input.name);
  if(!normalized.ok)return json({ok:false,error:normalized.error,message:"Название папки должно содержать от 1 до 60 символов."},400);
  try{
    const result=await env.DB.prepare("UPDATE social_media_folders SET name=?,updated_at=CURRENT_TIMESTAMP WHERE id=?").bind(normalized.name,folderId).run();
    if(Number(result.meta?.changes||0)!==1)return json({ok:false,error:"folder_not_found"},404);
  }catch(error){
    if(String(error?.message||error).toLowerCase().includes("unique"))return json({ok:false,error:"folder_name_exists"},409);
    throw error;
  }
  await recordActivity(env,{action:"media.folder.renamed",entityType:"media_folder",entityId:folderId,summary:"Переименована папка медиатеки"});
  return json({ok:true,folder:{id:folderId,name:normalized.name}});
}
async function deleteMediaFolder(folderId,env){
  const results=await env.DB.batch([
    env.DB.prepare("UPDATE social_media SET folder_id=NULL WHERE folder_id=?").bind(folderId),
    env.DB.prepare("DELETE FROM social_media_folders WHERE id=?").bind(folderId)
  ]);
  if(Number(results?.[1]?.meta?.changes||0)!==1)return json({ok:false,error:"folder_not_found"},404);
  await recordActivity(env,{action:"media.folder.deleted",entityType:"media_folder",entityId:folderId,summary:"Удалена папка медиатеки"});
  return json({ok:true,deleted:true,folderId,movedToUnfiled:Number(results?.[0]?.meta?.changes||0)});
}
async function updateMediaItem(request,mediaId,env){
  let input;try{input=await request.json()}catch{return json({ok:false,error:"invalid_json"},400)}
  const current=await env.DB.prepare("SELECT id,folder_id,alt_text,is_favorite,is_deleting FROM social_media WHERE id=? LIMIT 1").bind(mediaId).first();
  if(!current||Number(current.is_deleting)===1)return json({ok:false,error:"media_not_found"},404);
  let folderId=current.folder_id;
  if(Object.prototype.hasOwnProperty.call(input,"folderId")){
    folderId=input.folderId===null||input.folderId===""?null:String(input.folderId);
    if(folderId){
      if(!/^[0-9a-f-]{36}$/i.test(folderId))return json({ok:false,error:"invalid_folder_id"},400);
      const folder=await env.DB.prepare("SELECT id FROM social_media_folders WHERE id=? LIMIT 1").bind(folderId).first();
      if(!folder)return json({ok:false,error:"folder_not_found"},404);
    }
  }
  const altText=Object.prototype.hasOwnProperty.call(input,"altText")?String(input.altText||"").trim():String(current.alt_text||"");
  if(altText.length>1000)return json({ok:false,error:"alt_text_too_long"},400);
  const favorite=Object.prototype.hasOwnProperty.call(input,"isFavorite")?(input.isFavorite===true||input.isFavorite===1?1:input.isFavorite===false||input.isFavorite===0?0:null):Number(current.is_favorite||0);
  if(favorite===null)return json({ok:false,error:"invalid_favorite_value"},400);
  const result=await env.DB.prepare(
    "UPDATE social_media SET folder_id=?,alt_text=?,is_favorite=? WHERE id=? AND is_deleting=0"
  ).bind(folderId,altText||null,favorite,mediaId).run();
  if(Number(result.meta?.changes||0)!==1)return json({ok:false,error:"media_not_found"},404);
  await recordActivity(env,{action:"media.updated",entityType:"media",entityId:mediaId,summary:"Обновлены настройки медиафайла",metadata:{favorite:Boolean(favorite),inFolder:Boolean(folderId)}});
  return json({ok:true,updated:true,mediaId,folderId,altText,isFavorite:Boolean(favorite)});
}
async function replaceMediaTags(request,mediaId,env){
  let input;try{input=await request.json()}catch{return json({ok:false,error:"invalid_json"},400)}
  const normalized=normalizeMediaTags(input.tags);
  if(!normalized.ok)return json({ok:false,error:normalized.error,message:"Разрешено до 12 тегов длиной до 32 символов."},400);
  const media=await env.DB.prepare("SELECT id FROM social_media WHERE id=? AND is_deleting=0 LIMIT 1").bind(mediaId).first();
  if(!media)return json({ok:false,error:"media_not_found"},404);
  const statements=[env.DB.prepare("DELETE FROM social_media_tag_links WHERE media_id=?").bind(mediaId)];
  for(const name of normalized.tags){
    const tagId=uuid();
    statements.push(env.DB.prepare("INSERT INTO social_media_tags(id,name) VALUES(?,?) ON CONFLICT(name) DO NOTHING").bind(tagId,name));
    statements.push(env.DB.prepare(
      "INSERT INTO social_media_tag_links(media_id,tag_id) SELECT ?,id FROM social_media_tags WHERE name=? COLLATE NOCASE ON CONFLICT(media_id,tag_id) DO NOTHING"
    ).bind(mediaId,name));
  }
  await env.DB.batch(statements);
  await recordActivity(env,{action:"media.tags.updated",entityType:"media",entityId:mediaId,summary:"Обновлены теги медиафайла",metadata:{tagCount:normalized.tags.length}});
  return json({ok:true,mediaId,tags:normalized.tags});
}
async function deleteMediaItem(mediaId,env){
  const current=await env.DB.prepare("SELECT id,r2_key,is_deleting FROM social_media WHERE id=? LIMIT 1").bind(mediaId).first();
  if(!current)return json({ok:false,error:"media_not_found"},404);
  const lock=await env.DB.prepare(
    "UPDATE social_media SET is_deleting=1 WHERE id=? AND is_deleting=0 AND NOT EXISTS ("+
    "SELECT 1 FROM social_post_targets target JOIN json_each(target.media_ids_json) media_ref ON 1=1 WHERE media_ref.value=social_media.id) "+
    "AND NOT EXISTS(SELECT 1 FROM social_planner_media planner WHERE planner.media_id=social_media.id)"
  ).bind(mediaId).run();
  if(Number(lock.meta?.changes||0)!==1){
    const usage=await env.DB.prepare(
      "SELECT (SELECT COUNT(DISTINCT target.post_id) FROM social_post_targets target JOIN json_each(target.media_ids_json) media_ref ON 1=1 WHERE media_ref.value=?)+ "+
      "(SELECT COUNT(DISTINCT planner.item_id) FROM social_planner_media planner WHERE planner.media_id=?) AS usage_count"
    ).bind(mediaId,mediaId).first();
    if(Number(usage?.usage_count||0)>0)return json({ok:false,error:"media_in_use",usageCount:Number(usage.usage_count)},409);
    return json({ok:false,error:"media_delete_conflict"},409);
  }
  try{
    await env.MEDIA.delete(current.r2_key);
  }catch(error){
    await env.DB.prepare("UPDATE social_media SET is_deleting=0 WHERE id=? AND is_deleting=1").bind(mediaId).run();
    throw error;
  }
  const deleted=await env.DB.prepare("DELETE FROM social_media WHERE id=? AND is_deleting=1").bind(mediaId).run();
  if(Number(deleted.meta?.changes||0)!==1)return json({ok:false,error:"media_delete_finalize_failed"},500);
  await recordActivity(env,{action:"media.deleted",entityType:"media",entityId:mediaId,summary:"Удалён медиафайл"});
  return json({ok:true,deleted:true,mediaId});
}

function canEditPost(post){
  return !!post&&["draft","scheduled"].includes(post.status)&&
    ["pending","failed"].includes(post.target_status)&&
    !post.external_post_id&&!post.publish_lock_token&&!post.publish_lock_expires_at;
}
function validateSchedule(value){
  if(value===undefined||value===null||value==="")return {ok:true,status:"draft",scheduledAt:null};
  const scheduled=new Date(value);
  if(Number.isNaN(scheduled.getTime()))return {ok:false,error:"invalid_scheduled_at"};
  if(scheduled.getTime()<Date.now()+60_000)return {ok:false,error:"scheduled_at_must_be_at_least_1_minute_in_future"};
  return {ok:true,status:"scheduled",scheduledAt:scheduled.toISOString()};
}
function isSupportedPostMedia(postType,mimeType){
  if(postType==="reel")return mimeType==="video/mp4"||mimeType==="video/quicktime";
  if(postType==="image")return mimeType==="image/jpeg";
  return false;
}

async function createDraft(request, env) {
  let input;
  try { input = await request.json(); } catch { return json({ ok: false, error: "invalid_json" }, 400); }
  const caption = typeof input.caption === "string" ? input.caption.trim() : "";
  const mediaId = typeof input.mediaId === "string" ? input.mediaId : "";
  if (!mediaId) return json({ ok: false, error: "media_id_required" }, 400);
  if (caption.length > 2200) return json({ ok: false, error: "caption_too_long", maxLength: 2200 }, 400);

  let scheduledAt = null;
  let postStatus = "draft";
  if (input.scheduledAt !== undefined && input.scheduledAt !== null && input.scheduledAt !== "") {
    const date = new Date(input.scheduledAt);
    if (Number.isNaN(date.getTime())) return json({ ok: false, error: "invalid_scheduled_at" }, 400);
    if (date.getTime() < Date.now() + 60_000) {
      return json({ ok: false, error: "scheduled_at_must_be_at_least_1_minute_in_future" }, 400);
    }
    scheduledAt = date.toISOString();
    postStatus = "scheduled";
  }

  const identity=adminContext(request),needsApproval=identity.role==="editor";
  if(needsApproval)postStatus="draft";
  const approvalStatus=needsApproval?"pending":"approved";

  const media = await env.DB.prepare(
    "SELECT id, mime_type, is_deleting FROM social_media WHERE id = ? AND is_deleting=0 LIMIT 1"
  ).bind(mediaId).first();
  if (!media) return json({ ok: false, error: "media_not_found" }, 404);
  const postType = input.postType === "reel" ? "reel" : "image";
  if (postType === "reel" && media.mime_type !== "video/mp4" && media.mime_type !== "video/quicktime") return json({ok:false,error:"reel_video_required"},415);
  if (postType === "image" && media.mime_type !== "image/jpeg") return json({ok:false,error:"jpeg_required"},415);

  const channel = await env.DB.prepare(
    "SELECT id, external_account_id, username FROM social_channels WHERE platform = 'instagram' AND status = 'connected' ORDER BY created_at ASC LIMIT 1"
  ).first();
  if (!channel) return json({ ok: false, error: "instagram_channel_not_connected" }, 409);

  const postId = uuid();
  const targetId = uuid();
  const created=await env.DB.batch([
    env.DB.prepare(
      "INSERT INTO social_posts (id,caption,post_type,status,scheduled_at,approval_status) SELECT ?,?,?,?,?,? WHERE EXISTS (SELECT 1 FROM social_media WHERE id=? AND is_deleting=0)"
    ).bind(postId,caption,postType,postStatus,scheduledAt,approvalStatus,mediaId),
    env.DB.prepare(
      "INSERT INTO social_post_targets (id,post_id,channel_id,media_ids_json,status) SELECT ?,?,?,?,'pending' WHERE EXISTS (SELECT 1 FROM social_media WHERE id=? AND is_deleting=0) AND EXISTS (SELECT 1 FROM social_posts WHERE id=?)"
    ).bind(targetId,postId,channel.id,JSON.stringify([mediaId]),mediaId,postId),
    env.DB.prepare("DELETE FROM social_posts WHERE id=? AND NOT EXISTS (SELECT 1 FROM social_post_targets WHERE post_id=?)").bind(postId,postId),
    env.DB.prepare("INSERT INTO social_approval_requests(id,post_id,requested_by,status) SELECT ?,?,?,'pending' WHERE ?=1 AND EXISTS (SELECT 1 FROM social_posts WHERE id=?)").bind(uuid(),postId,identity.name||identity.actor,needsApproval?1:0,postId)
  ]);
  if(Number(created?.[1]?.meta?.changes||0)!==1)return json({ok:false,error:"media_unavailable",message:"Файл уже удаляется или недоступен. Обновите медиатеку."},409);

  await recordActivity(env,{actor:identity.name||identity.actor,action:"post.created",entityType:"post",entityId:postId,summary:needsApproval?"Материал отправлен на согласование":postStatus==="scheduled"?"Создана запланированная публикация":"Создан черновик публикации",metadata:{postType,status:postStatus,approvalStatus}});
  if(needsApproval)await createAdminNotification(env,{type:"post.approval.pending",title:"Новая публикация ожидает согласования",message:"Контент-менеджер отправил материал на проверку.",entityType:"post",entityId:postId});
  return json({
    ok: true,
    post: { id: postId, type: postType, status: postStatus, approvalStatus, scheduledAt, caption },
    target: { id: targetId, platform: "instagram", username: channel.username }
  }, 201);
}

async function updatePost(request, postId, env) {
  let input;
  try { input = await request.json(); } catch { return json({ ok:false,error:"invalid_json" },400); }
  const current=await env.DB.prepare(
    "SELECT p.id,p.caption,p.post_type,p.status,p.approval_status,p.scheduled_at,t.id AS target_id,t.status AS target_status,t.external_post_id,t.publish_lock_token,t.publish_lock_expires_at,t.media_ids_json FROM social_posts p JOIN social_post_targets t ON t.post_id=p.id WHERE p.id=? LIMIT 1"
  ).bind(postId).first();
  if(!current)return json({ok:false,error:"post_not_found"},404);
  if(!canEditPost(current))return json({ok:false,error:"post_not_editable",message:"Only drafts and scheduled posts that have not started publishing can be edited."},409);
  const identity=adminContext(request),needsApproval=identity.role==="editor";
  if(needsApproval&&!["pending","rejected"].includes(current.approval_status)){
    return json({ok:false,error:"approval_required",message:"Editors can only revise material that is awaiting review or was returned for changes."},403);
  }
  const caption=typeof input.caption==="string"?input.caption.trim():String(current.caption||"");
  if(caption.length>2200)return json({ok:false,error:"caption_too_long",maxLength:2200},400);
  const postType=input.postType===undefined?current.post_type:input.postType;
  if(!["image","reel"].includes(postType))return json({ok:false,error:"invalid_post_type"},400);
  const schedule=validateSchedule(input.scheduledAt===undefined?current.scheduled_at:input.scheduledAt);
  if(!schedule.ok)return json({ok:false,error:schedule.error,message:schedule.error==="invalid_scheduled_at"?"Указана некорректная дата.":"Время публикации должно быть минимум на минуту позже текущего."},400);
  const nextStatus=needsApproval?"draft":schedule.status;
  const nextApprovalStatus=needsApproval?"pending":(current.approval_status||"approved");
  let originalMediaIds=[];
  try{originalMediaIds=JSON.parse(current.media_ids_json||"[]")}catch{return json({ok:false,error:"post_media_reference_invalid"},409)}
  const existingMediaId=Array.isArray(originalMediaIds)?String(originalMediaIds[0]||""):"";
  const mediaId=typeof input.mediaId==="string"&&input.mediaId.trim()?input.mediaId.trim():existingMediaId;
  if(!mediaId)return json({ok:false,error:"media_id_required"},400);
  const media=await env.DB.prepare("SELECT id,mime_type,is_deleting FROM social_media WHERE id=? AND is_deleting=0 LIMIT 1").bind(mediaId).first();
  if(!media)return json({ok:false,error:"media_not_found"},404);
  if(!isSupportedPostMedia(postType,media.mime_type))return json({ok:false,error:postType==="reel"?"reel_video_required":"jpeg_required"},415);
  const nextMediaIds=JSON.stringify([mediaId]);
  const results=await env.DB.batch([
    env.DB.prepare("UPDATE social_posts SET caption=?,post_type=?,status=?,scheduled_at=?,approval_status=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND status IN ('draft','scheduled') AND EXISTS (SELECT 1 FROM social_post_targets t WHERE t.id=? AND t.post_id=social_posts.id AND t.status IN ('pending','failed') AND t.external_post_id IS NULL AND t.publish_lock_token IS NULL AND t.publish_lock_expires_at IS NULL) AND EXISTS (SELECT 1 FROM social_media m WHERE m.id=? AND m.is_deleting=0)")
      .bind(caption,postType,nextStatus,schedule.scheduledAt,nextApprovalStatus,postId,current.target_id,mediaId),
    env.DB.prepare("UPDATE social_post_targets SET media_ids_json=?,container_id=NULL,status='pending',error_message=NULL WHERE id=? AND post_id=? AND status IN ('pending','failed') AND external_post_id IS NULL AND publish_lock_token IS NULL AND publish_lock_expires_at IS NULL AND EXISTS (SELECT 1 FROM social_posts p WHERE p.id=? AND p.status IN ('draft','scheduled')) AND EXISTS (SELECT 1 FROM social_media m WHERE m.id=? AND m.is_deleting=0)")
      .bind(nextMediaIds,current.target_id,postId,postId,mediaId),
    env.DB.prepare("INSERT INTO social_approval_requests(id,post_id,requested_by,status) SELECT ?,?,?,'pending' WHERE ?=1 AND NOT EXISTS (SELECT 1 FROM social_approval_requests WHERE post_id=? AND status='pending')")
      .bind(uuid(),postId,identity.name||identity.actor,needsApproval?1:0,postId)
  ]);
  const parentChanges=Number(results?.[0]?.meta?.changes||0),targetChanges=Number(results?.[1]?.meta?.changes||0);
  if(parentChanges!==1||targetChanges!==1)return json({ok:false,error:"post_edit_conflict",message:"Публикация уже изменила статус или начала отправляться. Обновите контент-план и проверьте её состояние."},409);
  await recordActivity(env,{actor:identity.name||identity.actor,action:"post.updated",entityType:"post",entityId:postId,summary:needsApproval?"Материал исправлен и повторно отправлен на согласование":"Обновлена публикация",metadata:{postType,status:nextStatus,approvalStatus:nextApprovalStatus}});
  if(needsApproval&&current.approval_status==="rejected")await createAdminNotification(env,{type:"post.approval.pending",title:"Материал повторно отправлен на согласование",message:"Контент-менеджер исправил публикацию.",entityType:"post",entityId:postId});
  return json({ok:true,updated:true,post:{id:postId,caption,postType,status:nextStatus,approvalStatus:nextApprovalStatus,scheduledAt:schedule.scheduledAt,mediaId}});
}

async function deletePost(postId, env) {
  const current=await env.DB.prepare(
    "SELECT p.id,p.status,t.id AS target_id,t.status AS target_status,t.external_post_id,t.publish_lock_token,t.publish_lock_expires_at FROM social_posts p JOIN social_post_targets t ON t.post_id=p.id WHERE p.id=? LIMIT 1"
  ).bind(postId).first();
  if(!current)return json({ok:false,error:"post_not_found"},404);
  if(!canEditPost(current))return json({ok:false,error:"post_not_deletable",message:"Only drafts and scheduled posts that have not started publishing can be deleted."},409);
  const results=await env.DB.batch([
    env.DB.prepare(
      "DELETE FROM social_post_targets WHERE id=? AND post_id=? AND status IN ('pending','failed') AND external_post_id IS NULL AND publish_lock_token IS NULL AND publish_lock_expires_at IS NULL AND EXISTS (SELECT 1 FROM social_posts p WHERE p.id=? AND p.status IN ('draft','scheduled'))"
    ).bind(current.target_id,postId,postId),
    env.DB.prepare(
      "DELETE FROM social_posts WHERE id=? AND status IN ('draft','scheduled') AND NOT EXISTS (SELECT 1 FROM social_post_targets t WHERE t.post_id=social_posts.id)"
    ).bind(postId)
  ]);
  if(Number(results?.[0]?.meta?.changes||0)!==1||Number(results?.[1]?.meta?.changes||0)!==1){
    return json({ok:false,error:"post_delete_conflict",message:"Публикация изменила состояние и не была удалена. Обновите список."},409);
  }
  await recordActivity(env,{action:"post.deleted",entityType:"post",entityId:postId,summary:"Удалена публикация"});
  return json({ok:true,deleted:true,postId});
}

async function getReconcileCandidates(postId, env) {
  const post = await env.DB.prepare(
    "SELECT p.id, p.caption, p.post_type, p.created_at, t.publish_unknown_at, t.status AS target_status, c.external_account_id FROM social_posts p JOIN social_post_targets t ON t.post_id=p.id JOIN social_channels c ON c.id=t.channel_id WHERE p.id=? AND c.platform='instagram' LIMIT 1"
  ).bind(postId).first();
  if (!post) return json({ ok:false, error:"post_not_found" },404);
  if (post.target_status !== "publish_unknown") {
    return json({ ok:false, error:"reconciliation_not_required", message:"Only posts with an ambiguous publish result can be reconciled." },409);
  }
  if (!env.META_SYSTEM_USER_ACCESS_TOKEN) return json({ ok:false, error:"meta_token_missing" },503);
  const edge = await graphGet("/" + encodeURIComponent(post.external_account_id) + "/media?fields=id,caption,media_type,timestamp,permalink&limit=50", env.META_SYSTEM_USER_ACCESS_TOKEN);
  const expectedType = post.post_type === "reel" ? "VIDEO" : "IMAGE";
  const createdAt = Date.parse((post.publish_unknown_at || post.created_at) + ((post.publish_unknown_at || post.created_at).endsWith("Z") ? "" : "Z"));
  const candidates = (Array.isArray(edge.data) ? edge.data : []).map(item => {
    const timestamp = Date.parse(item.timestamp || "");
    const timeMatches = Number.isFinite(timestamp) && Number.isFinite(createdAt) && timestamp >= createdAt - 10 * 60 * 1000 && timestamp <= Date.now() + 5 * 60 * 1000;
    const captionMatches = String(item.caption || "") === String(post.caption || "");
    const typeMatches = item.media_type === expectedType;
    return {
      id: String(item.id || ""),
      caption: item.caption || "",
      mediaType: item.media_type || null,
      timestamp: item.timestamp || null,
      permalink: item.permalink || null,
      matches: captionMatches && typeMatches && timeMatches
    };
  });
  return json({
    ok:true,
    postId,
    message:"Candidates are suggestions only. Open the Instagram permalink and verify the exact media before confirming; no candidate is marked published automatically.",
    candidates
  });
}

async function confirmReconcile(request, postId, env) {
  let input;
  try { input = await request.json(); } catch { return json({ ok:false, error:"invalid_json" },400); }
  const mediaId = String(input.mediaId || "").trim();
  if (!/^\d{5,30}$/.test(mediaId)) return json({ ok:false, error:"invalid_media_id" },400);
  const post = await env.DB.prepare(
    "SELECT p.id, p.caption, p.post_type, p.created_at, t.publish_unknown_at, t.id AS target_id, t.status AS target_status, t.publish_lock_token, t.publish_lock_expires_at, c.external_account_id FROM social_posts p JOIN social_post_targets t ON t.post_id=p.id JOIN social_channels c ON c.id=t.channel_id WHERE p.id=? AND c.platform='instagram' LIMIT 1"
  ).bind(postId).first();
  if (!post) return json({ ok:false, error:"post_not_found" },404);
  if (post.target_status !== "publish_unknown" || (post.publish_lock_token && post.publish_lock_expires_at && Date.parse(String(post.publish_lock_expires_at).replace(" ", "T") + "Z") > Date.now())) {
    return json({ ok:false, error:"post_not_reconcilable", message:"The target is not in a stable manual-review state." },409);
  }
  if (!env.META_SYSTEM_USER_ACCESS_TOKEN) return json({ ok:false, error:"meta_token_missing" },503);
  const edge = await graphGet("/" + encodeURIComponent(post.external_account_id) + "/media?fields=id,caption,media_type,timestamp,permalink&limit=50", env.META_SYSTEM_USER_ACCESS_TOKEN);
  const item = (Array.isArray(edge.data) ? edge.data : []).find(x => String(x.id) === mediaId);
  if (!item) return json({ ok:false, error:"media_not_found_in_account", message:"The selected media was not found in the connected account's latest 50 posts." },422);
  const expectedType = post.post_type === "reel" ? "VIDEO" : "IMAGE";
  const sourceTime = post.publish_unknown_at || post.created_at;
  const createdAt = Date.parse(sourceTime + (sourceTime.endsWith("Z") ? "" : "Z"));
  const timestamp = Date.parse(item.timestamp || "");
  const valid = String(item.caption || "") === String(post.caption || "") &&
    item.media_type === expectedType &&
    Number.isFinite(timestamp) && Number.isFinite(createdAt) &&
    timestamp >= createdAt - 10 * 60 * 1000 && timestamp <= Date.now() + 5 * 60 * 1000;
  if (!valid) return json({ ok:false, error:"media_does_not_match_post", message:"Caption, media type, or publication time does not match this scheduled post." },422);
  const update = await env.DB.prepare(
    "UPDATE social_post_targets SET external_post_id=?, status='published', published_at=?, error_message=NULL, publish_lock_token=NULL, publish_lock_expires_at=NULL WHERE id=? AND status='publish_unknown' AND external_post_id IS NULL AND (publish_lock_token IS NULL OR datetime(publish_lock_expires_at) <= datetime('now'))"
  ).bind(mediaId, item.timestamp, post.target_id).run();
  if (Number(update.meta?.changes || 0) !== 1) return json({ ok:false, error:"reconciliation_race", message:"The target changed while reconciliation was in progress. Refresh and retry." },409);
  await env.DB.prepare(
    "UPDATE social_posts SET status='published', published_at=?, updated_at=CURRENT_TIMESTAMP WHERE id=?"
  ).bind(item.timestamp, postId).run();
  return json({ ok:true, reconciled:true, postId, instagramMediaId:mediaId, permalink:item.permalink || null });
}

async function publishDraft(postId, env) {
  const post = await env.DB.prepare(
    "SELECT p.id AS post_id, p.caption, p.post_type, p.status AS post_status, p.approval_status, p.scheduled_at, t.id AS target_id, t.status AS target_status, t.container_id, t.external_post_id, t.media_ids_json, t.publish_lock_expires_at, c.external_account_id, c.username, m.id AS media_id, m.r2_key, m.mime_type, m.alt_text FROM social_posts p JOIN social_post_targets t ON t.post_id = p.id JOIN social_channels c ON c.id = t.channel_id JOIN social_media m ON m.id = json_extract(t.media_ids_json, '$[0]') WHERE p.id = ? AND c.platform = 'instagram' LIMIT 1"
  ).bind(postId).first();

  if (!post) return json({ ok: false, error: "post_not_found_or_missing_media" }, 404);
  if (post.approval_status && post.approval_status !== "approved") return json({ok:false,error:"approval_required",message:"Публикация ожидает согласования."},409);
  if (post.target_status === "published" || post.external_post_id) {
    return json({ ok: true, alreadyPublished: true, postId, instagramMediaId: post.external_post_id || null });
  }
  if (post.target_status === "publish_unknown") {
    return json({ ok: false, error: "publish_result_unknown", message: "Meta may have accepted this publication. Reconcile the Instagram account before retrying; automatic republish is blocked.", postId }, 409);
  }
  if (!env.META_SYSTEM_USER_ACCESS_TOKEN) return json({ ok: false, error: "meta_token_missing" }, 503);
  const isReel = post.post_type === "reel";
  if (isReel && post.mime_type !== "video/mp4" && post.mime_type !== "video/quicktime") return json({ok:false,error:"reel_video_required"},415);
  if (!isReel && post.mime_type !== "image/jpeg") return json({ok:false,error:"jpeg_required"},415);

  const lockToken = uuid();
  const claim = await env.DB.prepare(
    "UPDATE social_post_targets SET status='publishing', publish_lock_token=?, publish_lock_expires_at=datetime('now','+5 minutes'), publish_attempt_count=publish_attempt_count+1, error_message=NULL WHERE id=? AND external_post_id IS NULL AND media_ids_json=? AND status IN ('pending','failed','publishing') AND (publish_lock_expires_at IS NULL OR datetime(publish_lock_expires_at) <= datetime('now')) AND EXISTS (SELECT 1 FROM social_posts p WHERE p.id=social_post_targets.post_id AND p.status=? AND p.caption=? AND p.post_type=? AND p.scheduled_at IS ?)"
  ).bind(lockToken, post.target_id, post.media_ids_json, post.post_status, post.caption, post.post_type, post.scheduled_at).run();
  if (Number(claim.meta?.changes || 0) !== 1) {
    return json({ ok: false, error: "publish_already_in_progress", message: "Another publishing attempt owns this post, or the post requires manual reconciliation.", postId }, 409);
  }

  const mediaUrl = PUBLIC_ORIGIN + "/media/" + post.media_id;
  const token = env.META_SYSTEM_USER_ACCESS_TOKEN;
  let publishRequestStarted = false;
  let outcome = "failed";
  let responseSummary = null;

  try {
    let containerId = post.container_id;
    if (!containerId) {
      const container = await graphPost(
        "/" + encodeURIComponent(post.external_account_id) + "/media",
        token,
        {
          ...(isReel ? { media_type: "REELS", video_url: mediaUrl, share_to_feed: true } : { image_url: mediaUrl }),
          caption: post.caption || "",
          ...(!isReel && post.alt_text ? { alt_text: post.alt_text } : {})
        }
      );
      if (!container.id) throw new Error("Meta did not return a media container ID.");
      containerId = String(container.id);
      await env.DB.prepare(
        "UPDATE social_post_targets SET container_id=? WHERE id=? AND publish_lock_token=?"
      ).bind(containerId, post.target_id, lockToken).run();
    }

    let status = null;
    for (let attempt = 0; attempt < 6; attempt++) {
      status = await graphGet("/" + encodeURIComponent(containerId) + "?fields=status_code,status", token);
      if (status.status_code === "FINISHED") break;
      if (status.status_code === "ERROR" || status.status_code === "EXPIRED") {
        throw new Error("Meta media container status: " + status.status_code + (status.status ? " — " + status.status : ""));
      }
      if (attempt < 5) await new Promise(resolve => setTimeout(resolve, 1500));
    }

    if (!status || status.status_code !== "FINISHED") {
      outcome = "processing";
      responseSummary = status?.status_code || "IN_PROGRESS";
      return json({
        ok: true, processing: true, postId, containerId,
        status: status?.status_code || "IN_PROGRESS",
        message: "Meta is still processing the media. Retry later to continue the same container."
      }, 202);
    }

    // Persist the ambiguous state BEFORE the network side effect. If this Worker is
    // terminated while media_publish is in flight, Cron must not reclaim and republish.
    const markSubmitting = await env.DB.prepare(
      "UPDATE social_post_targets SET status='publish_unknown', publish_unknown_at=CURRENT_TIMESTAMP, error_message='Publish request started; awaiting Instagram confirmation' WHERE id=? AND publish_lock_token=? AND status='publishing'"
    ).bind(post.target_id, lockToken).run();
    if (Number(markSubmitting.meta?.changes || 0) !== 1) {
      throw new Error("Could not persist the safe pre-publish state; Instagram publish was not started.");
    }
    // From this point, including process termination, automatic retries are blocked.
    publishRequestStarted = true;
    const published = await graphPost(
      "/" + encodeURIComponent(post.external_account_id) + "/media_publish",
      token,
      { creation_id: containerId }
    );
    if (!published.id) throw new Error("Meta did not return the published media ID.");
    outcome = "published";
    responseSummary = "instagram_media_id:" + String(published.id);
    await env.DB.prepare(
      "UPDATE social_post_targets SET external_post_id=?, status='published', published_at=CURRENT_TIMESTAMP, error_message=NULL, publish_lock_token=NULL, publish_lock_expires_at=NULL WHERE id=? AND publish_lock_token=?"
    ).bind(String(published.id), post.target_id, lockToken).run();
    await env.DB.prepare(
      "UPDATE social_posts SET status='published', published_at=CURRENT_TIMESTAMP, updated_at=CURRENT_TIMESTAMP WHERE id=?"
    ).bind(postId).run();
    await recordActivity(env,{action:"post.published",entityType:"post",entityId:postId,summary:"Публикация успешно отправлена в Instagram",metadata:{postType:post.post_type}});
    await createAdminNotification(env,{type:"post.published",title:"Публикация опубликована",message:"Пост GlowRush успешно опубликован в Instagram.",entityType:"post",entityId:postId});

    return json({
      ok: true, published: true, postId,
      instagramMediaId: String(published.id),
      username: post.username,
      message: isReel ? "The Instagram Reel was published successfully." : "The Instagram photo was published successfully."
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Instagram publishing failed";
    outcome = publishRequestStarted ? "publish_unknown" : "failed";
    responseSummary = message.slice(0, 1000);
    if (publishRequestStarted) {
      await recordActivity(env,{action:"post.publish_unknown",entityType:"post",entityId:postId,summary:"Результат публикации неоднозначен; требуется ручная сверка"});
      await createAdminNotification(env,{type:"post.publish_unknown",title:"Проверьте результат публикации",message:"Instagram мог принять публикацию. Автоматический повтор заблокирован; выполните ручную сверку.",entityType:"post",entityId:postId});
      await env.DB.prepare(
        "UPDATE social_post_targets SET status='publish_unknown', publish_unknown_at=CURRENT_TIMESTAMP, error_message=?, publish_lock_token=NULL, publish_lock_expires_at=NULL WHERE id=? AND publish_lock_token=?"
      ).bind(message.slice(0, 1500), post.target_id, lockToken).run();
      // Keep the parent post in publishing state so the scheduler cannot blindly retry it.
      return json({ ok:false, error:"publish_result_unknown", message:"Meta's publish result is ambiguous. Automatic retry has been blocked to prevent a duplicate.", postId }, 409);
    }
    await env.DB.prepare(
      "UPDATE social_post_targets SET status='failed', error_message=?, publish_lock_token=NULL, publish_lock_expires_at=NULL WHERE id=? AND publish_lock_token=?"
    ).bind(message.slice(0, 1500), post.target_id, lockToken).run();
    await env.DB.prepare(
      "UPDATE social_posts SET status='failed', updated_at=CURRENT_TIMESTAMP WHERE id=?"
    ).bind(postId).run();
    await recordActivity(env,{action:"post.publish_failed",entityType:"post",entityId:postId,summary:"Не удалось опубликовать материал в Instagram"});
    await createAdminNotification(env,{type:"post.publish_failed",title:"Не удалось опубликовать пост",message:"Проверьте статус и сообщение об ошибке в контент-плане.",entityType:"post",entityId:postId});
    return json({ ok:false, error:"instagram_publish_failed", message, postId }, 502);
  } finally {
    await env.DB.prepare(
      "INSERT INTO social_publish_attempts(id,target_id,attempt_number,outcome,http_status,response_summary) SELECT ?,id,publish_attempt_count,?,NULL,? FROM social_post_targets WHERE id=?"
    ).bind(uuid(), outcome, responseSummary, post.target_id).run();
    await env.DB.prepare(
      "UPDATE social_post_targets SET publish_lock_token=NULL, publish_lock_expires_at=NULL WHERE id=? AND publish_lock_token=?"
    ).bind(post.target_id, lockToken).run();
  }
}

async function cleanupStaleUploads(env) {
  const stale = await env.DB.prepare("SELECT id,r2_key,upload_id FROM social_upload_sessions WHERE created_at < datetime('now','-24 hours') LIMIT 100").all();
  for (const session of (stale.results || [])) {
    try { await env.MEDIA.resumeMultipartUpload(session.r2_key,session.upload_id).abort(); } catch (_) {}
    await env.DB.prepare("DELETE FROM social_upload_parts WHERE session_id=?").bind(session.id).run();
    await env.DB.prepare("DELETE FROM social_upload_sessions WHERE id=?").bind(session.id).run();
  }
}

async function runScheduled(env) {
  if (!env.DB) return;
  await cleanupStaleUploads(env);
  if (!env.META_SYSTEM_USER_ACCESS_TOKEN) return;
  const due = await env.DB.prepare(
    "SELECT p.id FROM social_posts p WHERE p.status IN ('scheduled','publishing') AND p.scheduled_at IS NOT NULL AND datetime(p.scheduled_at) <= datetime('now') AND COALESCE(p.approval_status,'approved')='approved' AND EXISTS (SELECT 1 FROM social_post_targets t WHERE t.post_id=p.id AND t.status != 'publish_unknown') ORDER BY p.scheduled_at ASC LIMIT 1"
  ).all();
  for (const row of (due.results || [])) {
    const result = await publishDraft(row.id, env);
    // One post per Cron invocation keeps each run bounded and avoids concurrent publishing.
    return result;
  }
}

export default {
  async scheduled(controller, env, ctx) {
    ctx.waitUntil(runScheduled(env));
  },

  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: {
        "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,HEAD,OPTIONS",
        "Access-Control-Allow-Headers": "Authorization,Content-Type,X-Filename,X-Alt-Text",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Max-Age": "86400"
      }});
    }

    try {
      if ((request.method === "GET" || request.method === "HEAD") && url.pathname.startsWith("/media/")) {
        const id = url.pathname.slice("/media/".length);
        if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ ok: false, error: "invalid_media_id" }, 400);
        return await serveMedia(id, env, request.method);
      }

      if (request.method === "GET" && url.pathname === "/manifest.webmanifest") return new Response(PWA_MANIFEST, {headers:{"content-type":"application/manifest+json; charset=utf-8","cache-control":"public,max-age=3600"}});
      if (request.method === "GET" && url.pathname === "/sw.js") return new Response(PWA_SERVICE_WORKER, {headers:{"content-type":"application/javascript; charset=utf-8","cache-control":"no-cache","service-worker-allowed":"/"}});
      if (request.method === "GET" && url.pathname === "/icon.svg") return new Response(PWA_ICON, {headers:{"content-type":"image/svg+xml","cache-control":"public,max-age=86400"}});
      if (request.method === "GET" && url.pathname === "/") { const html = DASHBOARD_HTML.replace("</head>", '<link rel="manifest" href="/manifest.webmanifest"><meta name="theme-color" content="#d94387"><link rel="icon" href="/icon.svg" type="image/svg+xml"></head>').replace("</body>", '<script>(function(){if("serviceWorker" in navigator){navigator.serviceWorker.register("/sw.js",{scope:"/"}).catch(function(){});}var promptEvent=null;window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();promptEvent=e;var b=document.createElement("button");b.textContent="Установить GlowRush на телефон";b.style.cssText="position:sticky;top:8px;z-index:20;margin:8px 0;width:100%;padding:13px;border:0;border-radius:12px;background:#d94387;color:white;font-weight:800";b.onclick=async function(){if(!promptEvent)return;promptEvent.prompt();await promptEvent.userChoice;promptEvent=null;b.remove();};document.body.insertBefore(b,document.body.firstChild);});})();</script></body>'); return new Response(html,{headers:{"content-type":"text/html; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"}}); }

      if (request.method === "GET" && url.pathname === "/health") {
        const base = {
          service: "glowrush-social",
          stage: "photo-and-reels-pwa",
          database: Boolean(env.DB),
          mediaStorage: Boolean(env.MEDIA),
          metaSystemUserTokenConfigured: Boolean(env.META_SYSTEM_USER_ACCESS_TOKEN),
          adminTokenConfigured: Boolean(env.SOCIAL_ADMIN_API_KEY || env.SOCIAL_ADMIN_TOKEN)
        };
        if (!env.META_SYSTEM_USER_ACCESS_TOKEN) {
          return json({ ok:false, ...base, instagram:{verified:false,error:"meta_token_missing"} }, 503);
        }
        try {
          const profile = await graphGet("/" + INSTAGRAM_ACCOUNT_ID + "?fields=id,username", env.META_SYSTEM_USER_ACCESS_TOKEN);
          const limit = await graphGet("/" + INSTAGRAM_ACCOUNT_ID + "/content_publishing_limit", env.META_SYSTEM_USER_ACCESS_TOKEN);
          return json({
            ok: true,
            ...base,
            instagram: {
              verified: String(profile.id) === INSTAGRAM_ACCOUNT_ID,
              account: { id: String(profile.id), username: profile.username || null },
              publishing: { endpointAccessible: true, data: Array.isArray(limit.data) ? limit.data : [] }
            }
          });
        } catch (error) {
          return json({
            ok:false, ...base,
            instagram:{verified:false,error:error instanceof Error ? error.message : "Meta verification failed"}
          }, 502);
        }
      }

      if (url.pathname.startsWith("/admin/")) {
        const denied = await requireAdmin(request, env);
        if (denied) return denied;
        const permissionDenied=authorizeAdminRoute(request,url);
        if(permissionDenied)return permissionDenied;

        if(request.method==="GET"&&url.pathname==="/admin/session")return json({ok:true,user:adminContext(request)});
        if(request.method==="GET"&&url.pathname==="/admin/team")return await listTeamMembers(env);
        if(request.method==="POST"&&url.pathname==="/admin/team")return await createTeamMember(request,env);
        const teamMatch=url.pathname.match(/^\/admin\/team\/([0-9a-f-]{36})$/i);
        if(teamMatch&&request.method==="DELETE")return await revokeTeamMember(teamMatch[1],request,env);

        if(request.method==="GET"&&url.pathname==="/admin/approvals")return await listApprovals(env);
        const approvalMatch=url.pathname.match(/^\/admin\/approvals\/([0-9a-f-]{36})$/i);
        if(approvalMatch&&request.method==="POST")return await reviewApproval(request,approvalMatch[1],env);

        if(request.method==="GET"&&url.pathname==="/admin/campaigns")return await listCampaigns(env);
        if(request.method==="POST"&&url.pathname==="/admin/campaigns")return await createCampaign(request,env);
        const campaignMatch=url.pathname.match(/^\/admin\/campaigns\/([0-9a-f-]{36})$/i);
        if(campaignMatch&&request.method==="PUT")return await updateCampaign(request,campaignMatch[1],env);
        if(campaignMatch&&request.method==="DELETE")return await archiveCampaign(campaignMatch[1],request,env);
        const campaignPostsMatch=url.pathname.match(/^\/admin\/campaigns\/([0-9a-f-]{36})\/posts$/i);
        if(campaignPostsMatch&&request.method==="POST")return await linkCampaignPost(request,campaignPostsMatch[1],env);
        const campaignPostMatch=url.pathname.match(/^\/admin\/campaigns\/([0-9a-f-]{36})\/posts\/([0-9a-f-]{36})$/i);
        if(campaignPostMatch&&request.method==="DELETE")return await unlinkCampaignPost(campaignPostMatch[1],campaignPostMatch[2],env);

        if(request.method==="GET"&&url.pathname==="/admin/competitors")return await listCompetitors(env);
        if(request.method==="POST"&&url.pathname==="/admin/competitors")return await createCompetitor(request,env);
        const competitorObservationMatch=url.pathname.match(/^\/admin\/competitors\/([0-9a-f-]{36})\/observations$/i);
        if(competitorObservationMatch&&request.method==="POST")return await addCompetitorObservation(request,competitorObservationMatch[1],env);
        const competitorMatch=url.pathname.match(/^\/admin\/competitors\/([0-9a-f-]{36})$/i);
        if(competitorMatch&&request.method==="PUT")return await updateCompetitor(request,competitorMatch[1],env);
        if(competitorMatch&&request.method==="DELETE")return await deleteCompetitor(competitorMatch[1],env);

        if(request.method==="GET"&&url.pathname==="/admin/hashtags")return await listHashtagSets(env);
        if(request.method==="POST"&&url.pathname==="/admin/hashtags")return await createHashtagSet(request,env);
        const hashtagUseMatch=url.pathname.match(/^\/admin\/hashtags\/([0-9a-f-]{36})\/use$/i);
        if(hashtagUseMatch&&request.method==="POST")return await useHashtagSet(hashtagUseMatch[1],env);
        const hashtagMatch=url.pathname.match(/^\/admin\/hashtags\/([0-9a-f-]{36})$/i);
        if(hashtagMatch&&request.method==="PUT")return await updateHashtagSet(request,hashtagMatch[1],env);
        if(hashtagMatch&&request.method==="DELETE")return await deleteHashtagSet(hashtagMatch[1],env);

        if(request.method==="GET"&&url.pathname==="/admin/schedule-insights")return await scheduleInsights(env);
        const recycleMatch=url.pathname.match(/^\/admin\/posts\/([0-9a-f-]{36})\/recycle$/i);
        if(recycleMatch&&request.method==="POST")return await recyclePost(request,recycleMatch[1],env);
        if(request.method==="GET"&&url.pathname==="/admin/catalog/search")return await searchGlowRushCatalog(url);
        if(request.method==="POST"&&url.pathname==="/admin/ai/ideas")return await generateContentIdeas(request,env);
        if(request.method==="GET"&&url.pathname==="/admin/integrations")return await integrationStatus(env);
        if(request.method==="POST"&&url.pathname==="/admin/integrations/telegram/test")return await testTelegram(request,env);

        if (request.method === "POST" && url.pathname === "/admin/video/start") return await startVideoUpload(request, env);
        const vp = url.pathname.match(/^\/admin\/video\/([0-9a-f-]{36})\/part\/(\d+)$/i);
        if (request.method === "PUT" && vp) return await uploadVideoPart(request, env, vp[1], Number(vp[2]));
        const vc = url.pathname.match(/^\/admin\/video\/([0-9a-f-]{36})\/complete$/i);
        if (request.method === "POST" && vc) return await completeVideoUpload(env, vc[1]);
        const va = url.pathname.match(/^\/admin\/video\/([0-9a-f-]{36})\/abort$/i);
        if (request.method === "POST" && va) return await abortVideoUpload(env, va[1]);
        if (request.method === "POST" && url.pathname === "/admin/media") {
          return await uploadMedia(request, env);
        }
        if (request.method === "GET" && url.pathname === "/admin/media") return await listMediaLibrary(url,env);
        if (request.method === "POST" && url.pathname === "/admin/media/folders") return await createMediaFolder(request,env);
        const mediaFolderMatch=url.pathname.match(/^\/admin\/media\/folders\/([0-9a-f-]{36})$/i);
        if(mediaFolderMatch&&request.method==="PUT")return await updateMediaFolder(request,mediaFolderMatch[1],env);
        if(mediaFolderMatch&&request.method==="DELETE")return await deleteMediaFolder(mediaFolderMatch[1],env);
        const mediaTagsMatch=url.pathname.match(/^\/admin\/media\/([0-9a-f-]{36})\/tags$/i);
        if(mediaTagsMatch&&request.method==="POST")return await replaceMediaTags(request,mediaTagsMatch[1],env);
        const mediaItemMatch=url.pathname.match(/^\/admin\/media\/([0-9a-f-]{36})$/i);
        if(mediaItemMatch&&request.method==="PUT")return await updateMediaItem(request,mediaItemMatch[1],env);
        if(mediaItemMatch&&request.method==="DELETE")return await deleteMediaItem(mediaItemMatch[1],env);

        if (request.method === "POST" && url.pathname === "/admin/posts") {
          return await createDraft(request, env);
        }

        const postMatch = url.pathname.match(/^\/admin\/posts\/([0-9a-f-]{36})$/i);
        if (request.method === "PUT" && postMatch) return await updatePost(request, postMatch[1], env);
        if (request.method === "DELETE" && postMatch) return await deletePost(postMatch[1], env);

        const reconcileMatch = url.pathname.match(/^\/admin\/posts\/([0-9a-f-]{36})\/reconcile$/i);
        if (reconcileMatch && request.method === "GET") {
          return await getReconcileCandidates(reconcileMatch[1], env);
        }
        if (reconcileMatch && request.method === "POST") {
          return await confirmReconcile(request, reconcileMatch[1], env);
        }

        const publishMatch = url.pathname.match(/^\/admin\/posts\/([0-9a-f-]{36})\/publish$/i);
        if (request.method === "POST" && publishMatch) {
          return await publishDraft(publishMatch[1], env);
        }

        if (request.method === "POST" && url.pathname === "/admin/ai/caption") {
          return await generateCaption(request,env);
        }
        if(request.method==="GET"&&url.pathname==="/admin/activity")return await listActivity(url,env);
        if(request.method==="GET"&&url.pathname==="/admin/notifications")return await listAdminNotifications(url,env);
        if(request.method==="POST"&&url.pathname==="/admin/notifications/read-all")return await markAllNotificationsRead(env);
        const notificationMatch=url.pathname.match(/^\/admin\/notifications\/([0-9a-f-]{36})\/read$/i);
        if(notificationMatch&&request.method==="PUT")return await markNotificationRead(notificationMatch[1],env);
        if (request.method === "GET" && url.pathname === "/admin/analytics") {
          return await getInstagramAnalytics(url, env);
        }
        if (request.method === "GET" && url.pathname === "/admin/grid") {
          return await getInstagramGrid(env);
        }
        if (request.method === "GET" && url.pathname === "/admin/planner") return await listPlannerItems(env);
        if (request.method === "POST" && url.pathname === "/admin/planner") return await createPlannerItem(request,env);
        const plannerItemMatch=url.pathname.match(/^\/admin\/planner\/([0-9a-f-]{36})$/i);
        if(plannerItemMatch&&request.method==="PUT")return await updatePlannerItem(request,plannerItemMatch[1],env);
        if(plannerItemMatch&&request.method==="DELETE")return await deletePlannerItem(plannerItemMatch[1],env);

        if (request.method === "GET" && url.pathname === "/admin/posts") {
          const result = await env.DB.prepare(
            "SELECT p.id, p.caption, p.post_type, p.status, p.approval_status, p.scheduled_at, p.published_at, p.created_at, t.status AS target_status, t.external_post_id, t.publish_lock_token, t.publish_lock_expires_at, t.media_ids_json, json_extract(t.media_ids_json, '$[0]') AS media_id, m.mime_type, m.original_filename, c.username FROM social_posts p LEFT JOIN social_post_targets t ON t.post_id = p.id LEFT JOIN social_media m ON m.id = json_extract(t.media_ids_json, '$[0]') LEFT JOIN social_channels c ON c.id = t.channel_id ORDER BY p.created_at DESC LIMIT 50"
          ).all();
          return json({ ok: true, posts: result.results || [] });
        }

        return json({ ok: false, error: "admin_route_not_found" }, 404);
      }

      return json({ ok: false, error: "not_found" }, 404);
    } catch (error) {
      return json({
        ok: false,
        error: "internal_error",
        message: error instanceof Error ? error.message : "Unexpected error"
      }, 500);
    }
  }
};
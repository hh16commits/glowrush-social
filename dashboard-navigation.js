import { DASHBOARD_DESIGN_CSS } from "./dashboard-design-system.js";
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

function replaceNavigationItems(html) {
  return html.replace(/<button id="(nav(?:Create|History|Calendar|Media|CaptionAI|Planner|Grid|Analytics|Growth|Brand|Activity))"([^>]*)>([^<]*(?:&nbsp;)?[^<]*)<\/button>/g,
    (button, id, attributes, oldLabel) => {
      const item = NAV_ITEMS[id];
      if (!item) return button;
      const [label, path] = item;
      return `<button id="${id}"${attributes} aria-label="${label}" title="${label}"><span class="nav-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="${path}"/></svg></span><span class="nav-label">${label}</span></button>`;
    });
}

function removeLegacyMobileShellOverrides(html) {
  const markers = [
    ".app{display:block!important;grid-template-columns:minmax(0,1fr)!important}",
    "html{scroll-padding-top:170px}.app{display:block}",
    ".side{padding:8px 10px 7px!important}",
  ];
  for (const marker of markers) {
    const markerIndex = html.indexOf(marker);
    if (markerIndex < 0) continue;
    const start = html.lastIndexOf("@media(max-width:760px){", markerIndex);
    if (start < 0) continue;
    let depth = 0;
    let end = -1;
    for (let index = start; index < html.length; index += 1) {
      if (html[index] === "{") depth += 1;
      else if (html[index] === "}") {
        depth -= 1;
        if (depth === 0) {
          end = index + 1;
          break;
        }
      }
    }
    if (end > start) html = html.slice(0, start) + html.slice(end);
  }
  return html;
}

function sanitizeInstagramDeleteDiagnostics(html) {
  const unsafe = `const code=deletion?.error||data?.instagram?.error||data?.error||'verification_failed';
      status.dataset.state='error';
      status.textContent='Meta не подтвердила права на удаление'+(missing.length?': '+missing.join(', '):'')+'. Код: '+String(code);`;
  const safe = `const detail=deletion?.metaError||deletion?.error||data?.instagram?.error||data?.error||null;
      const detailText=typeof detail==='string'?detail:'';
      const errorCode=Number(detail?.code)||Number(detailText.match(/(?:code|код)\\s*[:#]?\\s*(\\d+)/i)?.[1])||null;
      const errorSubcode=Number(detail?.error_subcode??detail?.subcode)||Number(detailText.match(/subcode\\s*[:#]?\\s*(\\d+)/i)?.[1])||null;
      let explanation='Meta не подтвердила права на удаление. Проверьте отдельный Facebook User Access Token и повторите проверку.';
      if(errorCode===190)explanation='Токен для удаления недействителен или истёк. Обновите отдельный Facebook User Access Token в настройках Cloudflare и повторите проверку.';
      else if(errorCode===10||errorCode===200)explanation='Токену не хватает разрешений Meta для удаления. Нужны instagram_basic и instagram_manage_contents.';
      else if(missing.length)explanation='Meta не подтвердила разрешения: '+missing.join(', ')+'. Проверьте отдельный Facebook User Access Token.';
      const diagnostic=errorCode?' Код Meta '+errorCode+(errorSubcode?' / '+errorSubcode:'')+'.':'';
      status.dataset.state='error';
      status.textContent=explanation+diagnostic;`;
  return html.replace(unsafe, safe);
}

function enableInteractiveFeedVideoPreview(html) {
  return html.replace('<video id="feedVideo" muted playsinline></video>', '<video id="feedVideo" controls playsinline preload="metadata" aria-label="Предпросмотр видео публикации"></video>');
}

function explainUnavailableAnalyticsComparison(html) {
  return html
    .replace(
    ':"Текущий период vs предыдущие "+(currentRange||"")+" дней";',
    ':comparison?.unavailableReason?"Текущий период · сравнение недоступно":"Текущий период vs предыдущие "+(currentRange||"")+" дней";'
    )
    .replace(
    ':"Meta пока не предоставила сопоставимые итоги для выбранного и предыдущего периода.";',
    ':comparison?.unavailableReason||"Meta пока не предоставила сопоставимые итоги для выбранного и предыдущего периода.";'
  );
}

function explainLongAnalyticsRange(html) {
  return html.replace(
    'if(data.account?.trendError)messages.push("Динамика: "+data.account.trendError);\n  if(data.account?.metrics?.reach===undefined)',
    'if(data.account?.trendError)messages.push("Динамика: "+data.account.trendError);\n  if(data.notes?.range)messages.push(data.notes.range);\n  if(data.account?.metrics?.reach===undefined)'
  );
}

export function enhanceDashboardNavigation(html) {
  const withIcons = replaceNavigationItems(explainLongAnalyticsRange(explainUnavailableAnalyticsComparison(enableInteractiveFeedVideoPreview(sanitizeInstagramDeleteDiagnostics(removeLegacyMobileShellOverrides(html))))));
  const withSidebarId = withIcons.replace('<aside class="side">', '<aside class="side" id="sideNavPanel">');
  const withToggle = withSidebarId.replace('<div class="navtitle">РАБОЧЕЕ ПРОСТРАНСТВО</div>',
    '<button class="nav-collapse-toggle" id="navCollapseToggle" type="button" aria-label="Свернуть навигацию" aria-controls="sideNavPanel" aria-expanded="true" title="Свернуть навигацию"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button><div class="navtitle">РАБОЧЕЕ ПРОСТРАНСТВО</div>');
  const withBackdrop = withToggle.replace('</aside><main id="mainContent"',
    '</aside><button class="nav-mobile-backdrop" id="navMobileBackdrop" type="button" aria-label="Закрыть меню" hidden></button><main id="mainContent"');
  const withMobileToggle = withBackdrop.replace('<div class="top"><div class="crumb">',
    '<div class="top"><button class="nav-mobile-toggle" id="navMobileToggle" type="button" aria-label="Открыть меню" aria-controls="sideNavPanel" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg></button><div class="crumb">');
  const withCss = withMobileToggle.replace('</head>', `<style>${DASHBOARD_DESIGN_CSS}</style></head>`);
  return withCss.replace('</body>', `<script>
(function(){
  var app=document.querySelector(".app"),side=document.getElementById("sideNavPanel"),toggle=document.getElementById("navCollapseToggle"),mobileToggle=document.getElementById("navMobileToggle"),backdrop=document.getElementById("navMobileBackdrop");
  if(!app||!side||!toggle||!mobileToggle||!backdrop)return;
  var mobileQuery=window.matchMedia("(max-width:1100px)"),previousBodyOverflow="";
  try{var saved=localStorage.getItem("glowrush-nav-expanded");if(saved==="1"||(saved===null&&window.matchMedia("(min-width:1200px)").matches))app.classList.add("nav-expanded")}catch{}
  function sync(){var expanded=app.classList.contains("nav-expanded");toggle.setAttribute("aria-expanded",String(expanded));toggle.setAttribute("aria-label",expanded?"Свернуть навигацию":"Развернуть навигацию");toggle.title=expanded?"Свернуть навигацию":"Развернуть навигацию"}
  function setMobileOpen(open,restoreFocus){
    var isOpen=Boolean(open)&&mobileQuery.matches;
    if(isOpen&&!app.classList.contains("mobile-nav-open"))previousBodyOverflow=document.body.style.overflow;
    app.classList.toggle("mobile-nav-open",isOpen);backdrop.hidden=!isOpen;
    mobileToggle.setAttribute("aria-expanded",String(isOpen));mobileToggle.setAttribute("aria-label",isOpen?"Закрыть меню":"Открыть меню");
    document.body.style.overflow=isOpen?"hidden":previousBodyOverflow;
    if(isOpen){var first=side.querySelector(".nav button:not(:disabled)");if(first)first.focus()}
    else if(restoreFocus&&mobileQuery.matches)mobileToggle.focus();
  }
  toggle.addEventListener("click",function(){app.classList.toggle("nav-expanded");try{localStorage.setItem("glowrush-nav-expanded",app.classList.contains("nav-expanded")?"1":"0")}catch{}sync()});
  mobileToggle.addEventListener("click",function(){setMobileOpen(!app.classList.contains("mobile-nav-open"),false)});
  backdrop.addEventListener("click",function(){setMobileOpen(false,true)});
  side.addEventListener("click",function(event){if(event.target.closest(".nav button"))setMobileOpen(false,false)});
  document.addEventListener("keydown",function(event){
    if(!app.classList.contains("mobile-nav-open"))return;
    if(event.key==="Escape"){event.preventDefault();setMobileOpen(false,true);return}
    if(event.key!=="Tab")return;
    var focusable=Array.from(side.querySelectorAll("a[href],button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex]:not([tabindex='-1'])")).filter(function(item){return item.getClientRects().length});
    if(!focusable.length){event.preventDefault();side.focus();return}
    var first=focusable[0],last=focusable[focusable.length-1];
    if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus()}
    else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus()}
  });
  function onViewportChange(){if(!mobileQuery.matches)setMobileOpen(false,false);}
  if(mobileQuery.addEventListener)mobileQuery.addEventListener("change",onViewportChange);else mobileQuery.addListener(onViewportChange);
  sync();
})();
</script></body>`).replace('</body>', `<script>
(function(){
  var card=document.querySelector('.side>.keycard'),top=document.querySelector('.top'),anchor=top&&top.querySelector('.notification-wrap');
  if(!card||!top||!anchor)return;
  var open=document.createElement('button');open.type='button';open.className='connection-open';open.setAttribute('aria-haspopup','dialog');open.setAttribute('aria-expanded','false');open.setAttribute('aria-controls','connectionDialog');open.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"></rect><circle cx="12" cy="12" r="3"></circle><path d="M7 5l1.5-2h7L17 5"></path></svg><span>Подключение</span>';top.insertBefore(open,anchor);
  var dialog=document.createElement('div');dialog.className='connection-dialog';dialog.id='connectionDialog';dialog.hidden=true;dialog.setAttribute('role','presentation');dialog.innerHTML='<section class="connection-dialog-panel" role="dialog" aria-modal="true" aria-labelledby="connectionDialogTitle"><div class="connection-dialog-head"><div><h2 id="connectionDialogTitle">Подключение Instagram</h2><p>Ключ и состояние текущего Worker</p></div><button type="button" class="connection-dialog-close" aria-label="Закрыть настройки подключения">×</button></div></section>';document.body.appendChild(dialog);
  var panel=dialog.querySelector('.connection-dialog-panel'),close=dialog.querySelector('.connection-dialog-close');panel.appendChild(card);
  function setOpen(value){dialog.hidden=!value;open.setAttribute('aria-expanded',String(value));if(value){var input=card.querySelector('#key');(input||close).focus()}else open.focus()}
  open.addEventListener('click',function(){setOpen(true)});close.addEventListener('click',function(){setOpen(false)});dialog.addEventListener('click',function(event){if(event.target===dialog)setOpen(false)});document.addEventListener('keydown',function(event){if(dialog.hidden)return;if(event.key==='Escape'){event.preventDefault();setOpen(false);return}if(event.key!=='Tab')return;var items=Array.from(panel.querySelectorAll('button:not(:disabled),input:not(:disabled),a[href],[tabindex]:not([tabindex="-1"])')).filter(function(item){return item.getClientRects().length});if(!items.length){event.preventDefault();close.focus();return}var first=items[0],last=items[items.length-1];if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus()}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus()}});
})();
</script></body>`);
}

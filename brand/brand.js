// PDF工具：CMURx 品牌與首頁的快速操作引導（指南第 1.2 節 A、第 8 節）。build.mjs 放進每個最上層的頁面，緊接在 theme.css 後面、同步載入：
// 放在工作台裡的時候，第一格就要是工作台選的深淺色、沒有自己的頁首。
// - 導覽列的網站名稱下面加小字「CMURx」；右邊顯示目前登入的帳號與「登出」；從工作台進來的工作台使用者，最左邊多一顆「回工作台」
// - 放在工作台裡（desk.cmu.tw/pdf 的框，工作台/外框只有一份_規格.md 第 3.3 節）：頁首藏起來，用工作台的外框；跟工作台只講三件事，見 deskFrame()
// - 首頁（有 #tools-header）在搜尋框下面加「第一次用 PDF 工具箱？」：只在繁體中文介面顯示，按關閉後這台裝置不再顯示
// 圖示照共用前端規範用 Lucide（0.469.0 的 lightbulb、x、user、log-out、arrow-left），行內 SVG。
(function () {
  'use strict';
  var HIDE_KEY = 'cmurx_guide_hidden';
  // 只有工作台嵌得進來（security-headers.json 的 frame-ancestors）；本機測試的工作台網址不固定
  var IN_DESK = window.parent !== window;
  var DESK = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? '*' : 'https://desk.cmu.tw';

  function el(tag, attrs, children) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    (children || []).forEach(function (c) { e.append(c); });
    return e;
  }

  function icon(paths) {
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    paths.forEach(function (d) {
      var p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      p.setAttribute('d', d);
      svg.appendChild(p);
    });
    return svg;
  }

  // 介面語言：網址的語言前綴，沒有就是英文（上游 v2.8.12 起；其他語言的人會先被 language-redirect.js 轉到有前綴的網址，patches/0002）
  function uiLang() {
    var m = /^\/([a-z]{2}(?:-[A-Z]{2})?)(?:\/|$)/.exec(location.pathname);
    return m ? m[1] : 'en';
  }

  // 工具頁的導覽列有 #nav-brand；首頁的導覽列是另一份，沒有 id，找圖示旁邊的名稱
  function brandSub() {
    var brand = document.getElementById('nav-brand') || document.querySelector('nav[data-simple-nav] img + span');
    if (!brand || brand.querySelector('.cmurx-brand-sub')) return;
    brand.classList.add('cmurx-brand');
    brand.appendChild(el('span', { class: 'cmurx-brand-sub' }, ['CMURx']));
  }

  function guide() {
    var header = document.getElementById('tools-header');
    if (!header || document.getElementById('cmurx-guide') || uiLang() !== 'zh-TW') return;
    try { if (localStorage.getItem(HIDE_KEY) === '1') return; } catch (e) { /* 讀不到就照常顯示 */ }
    var prefix = /^\/zh-TW(\/|$)/.test(location.pathname) ? '/zh-TW' : '';
    var link = function (href, text) { return el('a', { href: prefix + href }, [text]); };
    var close = el('button', { type: 'button', class: 'cmurx-guide-close', 'aria-label': '不再顯示這段說明' }, [icon(['M18 6 6 18', 'm6 6 12 12'])]);
    var box = el('section', { id: 'cmurx-guide', class: 'cmurx-guide', 'aria-labelledby': 'cmurx-guide-title' }, [
      icon(['M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5', 'M9 18h6', 'M10 22h4']),
      el('div', {}, [
        el('h2', { id: 'cmurx-guide-title' }, ['第一次用 PDF 工具箱？']),
        el('ul', {}, [
          el('li', {}, ['調整頁面順序、刪除、旋轉、合併：', link('/pdf-multi-tool.html', 'PDF 多功能工具')]),
          el('li', {}, ['註解、螢光標記、塗黑、簽名：', link('/edit-pdf.html', 'PDF 編輯器')]),
          el('li', {}, ['轉檔、壓縮、加密等其他功能：在上面的搜尋框輸入「Word」「壓縮」這類關鍵字']),
          el('li', {}, ['檔案只在你的瀏覽器裡處理，不會上傳。']),
        ]),
      ]),
      close,
    ]);
    close.addEventListener('click', function () {
      try { localStorage.setItem(HIDE_KEY, '1'); } catch (e) { /* 存不了就只關這次 */ }
      box.remove();
      var search = document.getElementById('search-bar');
      if (search) search.focus();
    });
    // 放在搜尋框下面（說明裡寫「上面的搜尋框」）；找不到搜尋框就放在標題下面
    var search = document.getElementById('search-bar');
    var anchor = (search && (search.closest('.mb-8') || search.parentElement)) || header;
    anchor.after(box);
  }

  // 導覽列最左邊的「回工作台」：從工作台進來的工作台使用者才有（/auth/me 的 desk；設計方案/PDF單一登入_規格.md 第 5 節）。
  // 不列工作台的功能：外框只有工作台那一份，要在外框裡用 PDF 就從工作台打開。開新分頁，這一頁正在處理的檔案不會不見
  function deskLink(row) {
    if (row.querySelector('.cmurx-desk-link')) return;
    row.prepend(el('a', { class: 'cmurx-desk-link', href: 'https://desk.cmu.tw/', target: '_blank', rel: 'noopener', 'aria-label': '回工作台（開新分頁）' },
      [icon(['m12 19-7-7 7-7', 'M19 12H5']), el('span', {}, ['工作台'])]));
  }

  // ---- 放在工作台裡 ----

  // theme.css 的淺色寫在 @media (prefers-color-scheme: light)，瀏覽器不會讓框裡跟著外層選的走，所以把那幾段直接打開或關掉
  var lightRules = [];
  function findLight(rules) {
    Array.prototype.forEach.call(rules, function (r) {
      if (r.media && /prefers-color-scheme:\s*light/.test(r.media.mediaText)) lightRules.push(r);
      else if (r.cssRules && !r.selectorText) findLight(r.cssRules);
    });
  }
  // 工作台把選的深淺色寫在框的名字上（window.name），框裡換頁還在；中途換了用訊息告訴這裡，順手改名字，下一頁也對
  function setTheme(t) {
    if (t !== 'light' && t !== 'dark') return;
    window.name = 'cmurx-' + t;
    lightRules.forEach(function (r) { r.media.mediaText = t === 'light' ? 'all' : 'not all'; });
  }

  // 跟工作台講：現在是哪個工具（麵包屑、網址）、有沒有選了檔案還沒下載（離開前先問）、是不是要開新分頁才能用、深淺色。不傳檔名、不傳帳號
  // 要隔離的工具（worker/src/isolation.js 的那一份，sso.test.mjs 比對）：Safari 在工作台裡沒有隔離，要開新分頁
  var ISOLATED = /(?:^|\/)(?:(?:excel|odg|odp|ods|odt|pages|powerpoint|pub|rtf|vsd|word|wpd|wps)-to-pdf|pdf-to-tiff|pdf-workflow)(?:\.html)?\/?$/;
  var busy = false;
  function tellDesk() {
    var h1 = document.querySelector('#uploader h1, main h1, h1'), tool = !document.getElementById('tools-header');
    // 繁中的前綴不講（上游 v2.8.12 起每頁都有）：工作台的網址照舊是 /pdf、/pdf?p=/merge-pdf，沒有前綴的會自己轉回來
    var path = location.pathname.replace(/^\/zh-TW(?=\/|$)/, '') || '/';
    window.parent.postMessage({ cmurx: 'pdf', path: path, title: tool && h1 ? h1.textContent.replace(/\s+/g, ' ').trim().slice(0, 60) : '', busy: busy, tab: !window.crossOriginIsolated && ISOLATED.test(location.pathname) }, DESK);
  }
  function setBusy(v) { if (busy !== v) { busy = v; tellDesk(); } }
  function deskFrame() {
    document.addEventListener('change', function (e) { if (e.target.type === 'file' && e.target.files && e.target.files.length) setBusy(true); }, true);
    document.addEventListener('drop', function (e) { if (e.dataTransfer && e.dataTransfer.files.length) setBusy(true); }, true);
    // 上游下載檔案都是做一個沒有放進頁面的 <a download> 再按它，頁面上聽不到，所以從按的那一下知道
    var click = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () { if (this.hasAttribute('download')) setBusy(false); return click.apply(this, arguments); };
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href]');
      if (!a) return;
      if (a.hasAttribute('download')) setBusy(false);
      else if (/^https?:$/.test(a.protocol) && a.origin !== location.origin) { a.target = '_blank'; a.rel = 'noopener'; } // 別的網站不能放進工作台
    }, true);
    window.addEventListener('message', function (e) {
      if (e.source !== window.parent || (DESK !== '*' && e.origin !== DESK) || !e.data || e.data.cmurx !== 'desk') return;
      setTheme(e.data.theme);
      if (document.readyState !== 'loading') tellDesk(); // 工作台等這一則，沒有回就當成打不開
    });
  }
  // 工具名稱由上游翻成中文，比頁面晚到：變了再說一次
  function watchTitle() {
    tellDesk();
    var h1 = document.querySelector('#uploader h1, main h1, h1');
    if (h1) new MutationObserver(tellDesk).observe(h1, { childList: true, characterData: true, subtree: true });
  }

  // 導覽列右邊：目前登入的帳號＋登出（帳號向 /auth/me 問；cookie 是 HttpOnly，網頁讀不到）
  function account() {
    var row = document.querySelector('nav[data-simple-nav] .h-16');
    if (!row || document.getElementById('cmurx-account')) return;
    var box = el('div', { id: 'cmurx-account', class: 'cmurx-account' });
    row.appendChild(box);
    fetch('/auth/me', { credentials: 'same-origin', cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (!data || !data.email) return;
        if (data.desk === true) deskLink(row);
        box.append(
          el('span', { class: 'cmurx-account-email', title: data.email }, [
            icon(['M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2', 'M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8z']),
            el('span', { class: 'visually-hidden' }, ['目前登入：']),
            el('span', { class: 'cmurx-account-text' }, [data.email]),
          ]),
          // 寫完整網址：上游的 rewriteLinks() 會把 / 開頭的連結加上語言前綴（/zh-TW/auth/logout 就找不到了），完整網址它不動
          el('a', { class: 'cmurx-account-logout', href: location.origin + '/auth/logout' }, [icon(['M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4', 'm16 17 5-5-5-5', 'M21 12H9']), '登出']),
        );
      })
      .catch(function () { /* 拿不到就不顯示，不影響使用 */ });
  }

  // 壓縮頁的常見問題連到上游的 Hyper Compress 介紹頁（商業授權的價格與購買按鈕，跟這裡無關）：只留文字
  function plainVendorLinks() {
    document.querySelectorAll('a[href$="/hyper-compress"]').forEach(function (a) { a.replaceWith(a.textContent); });
  }

  function run() {
    plainVendorLinks();
    guide();
    if (IN_DESK) { watchTitle(); return; }
    brandSub();
    account();
  }
  if (IN_DESK) {
    document.documentElement.setAttribute('data-cmurx-in-desk', '');
    try {
      findLight(document.currentScript.previousElementSibling.sheet.cssRules); // 緊接在 theme.css 後面，這時一定載好了
      setTheme((/^cmurx-(light|dark)$/.exec(window.name) || [])[1]);
    } catch (e) { /* 換不了就跟著裝置 */ }
    deskFrame();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
  else run();
})();

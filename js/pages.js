/* 📄 المصحف بالصفحات: تخطيط مصحف المدينة (604 صفحة — طبعة مجمع الملك فهد 1405هـ) سطراً بسطر،
   بتقليب الصفحات (سحب أو أزرار)، والضغط على الآية لتفسيرها، ومتابعة القراءة من آخر صفحة.
   النظام مهيأ لاستقبال تخطيطات مصاحف أخرى (كمصحف الأزهر) متى توفرت بياناتها. */
(function () {
  const { esc } = APP;
  const V = APP.views;
  const D = AR.toArabicDigits;
  const N_PAGES = 604;
  const loads = {};
  const script = src => loads[src] || (loads[src] = new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => { delete loads[src]; rej(new Error('تعذّر تحميل صفحات المصحف')); }; document.head.appendChild(s); }));
  const loadIndex = () => window.MUSHAF_INDEX ? Promise.resolve() : script('data/pages/index.js');
  async function loadPage(p) {
    window.MUSHAF_PAGES = window.MUSHAF_PAGES || {};
    if (!MUSHAF_PAGES[p]) await script('data/pages/p' + String(Math.floor((p - 1) / 20) + 1).padStart(2, '0') + '.js');
    return MUSHAF_PAGES[p];
  }
  /** رقم الصفحة التي فيها الآية */
  async function pageOf(s, a) {
    await loadIndex(); const I = MUSHAF_INDEX;
    let lo = 0, hi = I.length - 1;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; const [ms, ma] = I[m]; if (ms < s || (ms === s && ma <= a)) lo = m; else hi = m - 1; }
    return lo + 1;
  }
  const getLast = () => { try { return +localStorage.getItem('mushaf-page') || 1; } catch (e) { return 1; } };

  function pageHtml(p, lines) {
    const surahs = [...new Set(lines.filter(l => l[0] === 't').flatMap(l => l[1].map(x => x[0])))];
    const fa = lines.find(l => l[0] === 't')[1][0];
    const juz = window.QA ? QA.juzOf(fa[0], fa[1]) : '';
    const center = p <= 2;
    const body = lines.map(l => {
      if (l[0] === 'h') return `<div class="mp-head"><span>سورة ${esc(AR.SURAHS[l[1] - 1])}</span></div>`;
      if (l[0] === 'b') return '<div class="mp-basm">بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ</div>';
      return `<div class="mp-line ${center ? 'c' : ''}">${l[1].map(([s, a, t, e]) => t.split(' ').map((w, i, arr) => `<span class="mp-w" data-k="${s}:${a}">${esc(w)}${e && i === arr.length - 1 ? `<span class="mp-n">${D(a)}</span>` : ''}</span>`).join('')).join('')}</div>`;
    }).join('');
    return `<div class="mp-top"><span>${esc(surahs.map(s => AR.SURAHS[s - 1]).join(' — '))}</span><span>الجزء ${D(juz)}</span></div>
      <div class="mp-page ${center ? 'mp-first' : ''}">${body}</div>
      <div class="mp-num">${D(p)}</div>`;
  }
  // تصغير الخط حتى لا يتجاوز أي سطر عرض الصفحة
  function fit(box) {
    const pg = box.querySelector('.mp-page'); if (!pg) return;
    let fs = Math.min(30, Math.max(14, pg.clientWidth / 15.5));
    pg.style.fontSize = fs + 'px';
    for (let k = 0; k < 14; k++) {
      const over = [...pg.querySelectorAll('.mp-line')].some(l => l.scrollWidth > l.clientWidth + 1);
      if (!over) break; fs -= 0.8; pg.style.fontSize = fs + 'px';
    }
  }

  // ===== التمرير التلقائي أثناء القراءة =====
  // الثواني المخصصة للصفحة الواحدة: بطيء (ترتيل) / متوسط / سريع. يتحرك النص بحيث يبقى السطر الجاري قرب أعلى الشاشة
  const AUTO = { on: false, sec: 150 };
  try { const v = JSON.parse(localStorage.getItem('mushaf-auto') || '{}'); if (v.sec) AUTO.sec = v.sec; } catch (e) { }
  const saveAuto = () => { try { localStorage.setItem('mushaf-auto', JSON.stringify({ sec: AUTO.sec })); } catch (e) { } };
  const getCont = () => { try { return localStorage.getItem('mushaf-mode') === 'cont'; } catch (e) { return false; } };
  let autoRaf = 0, autoLock = null, autoClean = null;
  function stopAuto() {
    AUTO.on = false; cancelAnimationFrame(autoRaf); autoRaf = 0; if (autoClean) { autoClean(); autoClean = null; }
    try { autoLock && autoLock.release && autoLock.release(); } catch (e) { } autoLock = null;
  }
  function runAuto(el, wrap, page, ui) {
    cancelAnimationFrame(autoRaf); if (autoClean) { autoClean(); autoClean = null; }
    if (!AUTO.on) { ui(); return; }
    try { if (navigator.wakeLock && !autoLock) navigator.wakeLock.request('screen').then(l => { autoLock = l; }).catch(() => { }); } catch (e) { }
    window.scrollTo(0, 0);
    let t0 = performance.now(), paused = 0, lastUser = 0;
    const bump = () => { lastUser = performance.now(); };
    const evs = ['touchstart', 'wheel', 'mousedown'];
    evs.forEach(ev => window.addEventListener(ev, bump, { passive: true }));
    const cleanup = () => evs.forEach(ev => window.removeEventListener(ev, bump));
    autoClean = cleanup;
    let prev = t0;
    ui();
    const tick = now => {
      if (!AUTO.on || !el.isConnected || !wrap.isConnected) { cleanup(); return; }
      const dt = now - prev; prev = now;
      // إذا لمس المستخدم الشاشة أو حرّكها نوقف العدّاد ثانيتين ليتحكم بنفسه
      if (now - lastUser < 2000) { paused += dt; autoRaf = requestAnimationFrame(tick); return; }
      const T = AUTO.sec * 1000, t = now - t0 - paused;
      if (t >= T) {
        cleanup();
        if (page >= N_PAGES) { stopAuto(); ui(); if (window.APP) APP.toast('انتهى المصحف 🌿'); return; }
        location.replace('#/mushaf/' + (page + 1)); return; // الصفحة التالية تستأنف التمرير تلقائياً
      }
      const r = wrap.getBoundingClientRect(), top = r.top + window.scrollY, vh = window.innerHeight;
      const maxS = Math.max(0, document.documentElement.scrollHeight - vh);
      const y = Math.min(maxS, Math.max(0, top + (t / T) * r.height - vh * 0.3));
      window.scrollTo(0, y);
      autoRaf = requestAnimationFrame(tick);
    };
    autoRaf = requestAnimationFrame(tick);
  }
  // تمرير متصل بسرعة ثابتة: ارتفاع الصفحة الواحدة يُقطع في «ث/صفحة»، ولا حاجة لقلب الصفحات
  function runAutoCont(el, wrap, ui, atEnd) {
    cancelAnimationFrame(autoRaf); if (autoClean) { autoClean(); autoClean = null; }
    if (!AUTO.on) { ui(); return; }
    try { if (navigator.wakeLock && !autoLock) navigator.wakeLock.request('screen').then(l => { autoLock = l; }).catch(() => { }); } catch (e) { }
    let lastUser = 0, pos = window.scrollY, prev = performance.now();
    const bump = () => { lastUser = performance.now(); };
    const evs = ['touchstart', 'wheel', 'mousedown'];
    evs.forEach(ev => window.addEventListener(ev, bump, { passive: true }));
    autoClean = () => evs.forEach(ev => window.removeEventListener(ev, bump));
    ui();
    const tick = now => {
      if (!AUTO.on || !el.isConnected || !wrap.isConnected) { if (autoClean) { autoClean(); autoClean = null; } return; }
      const dt = Math.min(100, now - prev); prev = now;
      if (now - lastUser < 2000) { pos = window.scrollY; autoRaf = requestAnimationFrame(tick); return; }
      if (Math.abs(window.scrollY - pos) > 3) pos = window.scrollY;
      const sh = wrap.querySelector('.mp-sheet'), h = sh ? sh.offsetHeight : 900;
      pos += h / AUTO.sec * dt / 1000;
      const maxS = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      if (pos >= maxS - 2 && atEnd()) { stopAuto(); ui(); if (window.APP) APP.toast('انتهى المصحف 🌿'); return; }
      pos = Math.min(pos, maxS); window.scrollTo(0, pos);
      autoRaf = requestAnimationFrame(tick);
    };
    autoRaf = requestAnimationFrame(tick);
  }
  window.addEventListener('hashchange', () => { if (!/^#\/mushaf/.test(location.hash)) stopAuto(); });

  V.mushaf = async (el, parts, p) => {
    await loadIndex();
    const raw = +(parts && parts[0]) || 0;
    let page = raw ? Math.min(N_PAGES, Math.max(1, raw)) : 0;
    if (!page) {
      if (p.s) page = await pageOf(+p.s, +(p.a || 1));
      else page = getLast();
      location.replace('#/mushaf/' + page + (p.a ? '?hl=' + p.s + ':' + p.a : '')); return;
    }
    try { localStorage.setItem('mushaf-page', page); } catch (e) { }
    const cont = getCont(), tok = V._mtok = {};
    let lines;
    try { lines = await loadPage(page); } catch (e) { el.innerHTML = '<div class="warn">' + esc(e.message) + '</div>'; return; }
    const juzStarts = window.QA ? QA.JUZ : [];
    el.innerHTML = `<div class="mp-bar row">
        <a class="btn sm" id="mpA0" href="#/mushaf/${Math.max(1, page - 1)}" title="السابقة">→</a>
        <select id="mpSurah" class="mp-sel">${AR.SURAHS.map((n, i) => `<option value="${i + 1}">${D(i + 1)}. ${esc(n)}</option>`).join('')}</select>
        <select id="mpJuz" class="mp-sel"><option value="">الجزء</option>${juzStarts.map((j, i) => `<option value="${i}">الجزء ${D(i + 1)}</option>`).join('')}</select>
        <input id="mpGo" type="number" min="1" max="604" value="${page}" class="mp-in" title="رقم الصفحة">
        <a class="btn sm" id="mpA1" href="#/mushaf/${Math.min(N_PAGES, page + 1)}" title="التالية">←</a>
      </div>
      <div class="row mp-tools" style="gap:6px;flex-wrap:wrap;justify-content:center">
        <button class="btn sm primary" id="mpPlay">▶ استمع للصفحة</button>
        <button class="btn sm" id="mpMode" title="طريقة عرض المصحف">${cont ? '📄 عرض صفحة صفحة' : '📜 عرض متصل'}</button>
        <a class="btn sm" href="#/quran/${lines.find(l => l[0] === 't')[1][0][0]}">📖 عرض السورة بالآيات</a>
        <span class="muted" style="font-size:12px">${cont ? 'مرّر للأسفل لتقرأ المصحف متصلاً، واضغط على آية لتفسيرها' : 'اسحب يميناً ويساراً لتقليب الصفحات، واضغط على آية لتفسيرها'}</span>
      </div>
      ${cont && page > 1 ? '<div style="text-align:center;margin-bottom:8px"><button class="btn sm" id="mpUp">↑ الصفحة السابقة</button></div>' : ''}
      <div class="mp-wrap" id="mpWrap">${cont ? `<section class="mp-sheet" data-p="${page}">${pageHtml(page, lines)}</section>` : pageHtml(page, lines)}</div>
      ${cont ? '<div id="mpMore" class="muted" style="text-align:center;padding:14px;font-size:12px">…</div>' : ''}
      <div class="muted" style="font-size:11.5px;text-align:center;margin-top:6px">تخطيط مصحف المدينة النبوية (604 صفحة). مصحف الأزهر (الصفحة تنتهي في وسط الآية) يُضاف متى توفرت بيانات تخطيطه.</div>`;
    const $ = s => el.querySelector(s);
    const firstT = lines.find(l => l[0] === 't')[1][0];
    $('#mpSurah').value = firstT[0];
    const wrap = $('#mpWrap');
    const fitAll = () => { if (!cont) return fit(wrap); wrap.querySelectorAll('.mp-sheet').forEach(sh => { const w = sh.clientWidth; if (sh.dataset.fw !== String(w)) { sh.dataset.fw = w; fit(sh); } }); };
    fitAll();
    const ro = window.ResizeObserver ? new ResizeObserver(fitAll) : null; if (ro) ro.observe(wrap);
    $('#mpMode').onclick = () => { try { localStorage.setItem('mushaf-mode', cont ? 'page' : 'cont'); } catch (e) { } V.mushaf(el, [String(curPage)], {}); };
    let curPage = page, hiPage = page, loPage = page, busy = false;
    const ayatOf = ls => { const a = []; ls.forEach(l => l[0] === 't' && l[1].forEach(([s, n]) => { const k = s + ':' + n; if (!a.includes(k)) a.push(k); })); return a; };
    const addSheet = async (pn, before) => {
      const ls = await loadPage(pn), sh = document.createElement('section'); sh.className = 'mp-sheet'; sh.dataset.p = pn; sh.innerHTML = pageHtml(pn, ls);
      if (before) { const h0 = document.documentElement.scrollHeight, y = window.scrollY; wrap.prepend(sh); fitAll(); window.scrollTo(0, y + document.documentElement.scrollHeight - h0); }
      else { wrap.appendChild(sh); fitAll(); }
    };
    const moreDown = async () => {
      if (busy) return; busy = true;
      try { for (let k = 0; k < 2 && hiPage < N_PAGES; k++) { await addSheet(hiPage + 1); hiPage++; } } catch (e) { }
      busy = false;
      const m = $('#mpMore'); if (m) { if (hiPage >= N_PAGES) m.textContent = 'آخر المصحف 🌿'; else if (m.getBoundingClientRect().top < window.innerHeight + 1200) moreDown(); }
    };
    if (cont) {
      const up = $('#mpUp'); if (up) up.onclick = async () => { if (loPage <= 1 || busy) return; busy = true; try { await addSheet(loPage - 1, true); loPage--; } catch (e) { } busy = false; if (loPage <= 1) up.remove(); };
      if (window.IntersectionObserver) { const io = new IntersectionObserver(en => { if (en.some(x => x.isIntersecting)) moreDown(); }, { rootMargin: '1200px' }); io.observe($('#mpMore')); const chk = setInterval(() => { if (V._mtok !== tok || !el.isConnected) { io.disconnect(); clearInterval(chk); } }, 2000); }
      else moreDown();
      // تتبّع الصفحة الجارية أثناء التمرير لحفظ موضع القراءة وتحديث الرقم
      let tick = 0;
      const onScroll = () => {
        if (V._mtok !== tok || !el.isConnected) { window.removeEventListener('scroll', onScroll); return; }
        if (tick) return; tick = requestAnimationFrame(() => {
          tick = 0; const y = window.innerHeight * 0.3; let cp = curPage;
          for (const sh of wrap.querySelectorAll('.mp-sheet')) { const r = sh.getBoundingClientRect(); if (r.top <= y && r.bottom > y) { cp = +sh.dataset.p; break; } }
          if (cp === curPage) return; curPage = cp;
          try { localStorage.setItem('mushaf-page', cp); } catch (e) { }
          const g = $('#mpGo'); if (g) g.value = cp;
          const a0 = $('#mpA0'), a1 = $('#mpA1'); if (a0) a0.href = '#/mushaf/' + Math.max(1, cp - 1); if (a1) a1.href = '#/mushaf/' + Math.min(N_PAGES, cp + 1);
          try { history.replaceState(null, '', '#/mushaf/' + cp); } catch (e) { }
        });
      };
      window.addEventListener('scroll', onScroll, { passive: true });
    }
    const startAuto = () => cont ? runAutoCont(el, wrap, autoUi, () => hiPage >= N_PAGES) : runAuto(el, wrap, page, autoUi);
    // زر التمرير التلقائي العائم
    const ctl = document.createElement('div');
    ctl.className = 'mp-auto';
    ctl.innerHTML = `<button class="btn sm primary" id="mpAuto"></button><select id="mpSpd" title="سرعة القراءة (الوقت لكل صفحة)"><option value="240">بطيء</option><option value="150">متوسط</option><option value="90">سريع</option><option value="0">مخصّص</option></select><label class="mp-sec" title="عدد الثواني لكل صفحة ثم تُقلب الصفحة تلقائياً"><input id="mpSec" type="number" inputmode="numeric" min="10" max="1800" step="5"> ث/صفحة</label>`;
    el.appendChild(ctl);
    const autoUi = () => { ctl.querySelector('#mpAuto').textContent = AUTO.on ? '⏸ إيقاف التمرير' : '⏬ تمرير تلقائي'; };
    const spd = ctl.querySelector('#mpSpd');
    const secIn = ctl.querySelector('#mpSec');
    const syncSpd = () => { secIn.value = AUTO.sec; spd.value = ['240', '150', '90'].includes(String(AUTO.sec)) ? String(AUTO.sec) : '0'; };
    syncSpd();
    spd.onchange = () => { if (+spd.value) { AUTO.sec = +spd.value; saveAuto(); syncSpd(); if (AUTO.on) startAuto(); } else secIn.focus(); };
    secIn.onchange = () => { const v = Math.round(+secIn.value); if (!(v >= 10 && v <= 1800)) { APP.toast('اكتب عدد ثوانٍ بين ١٠ و١٨٠٠'); syncSpd(); return; } AUTO.sec = v; saveAuto(); syncSpd(); if (AUTO.on) startAuto(); };
    ctl.querySelector('#mpAuto').onclick = () => { AUTO.on = !AUTO.on; if (!AUTO.on) stopAuto(); startAuto(); };
    autoUi();
    if (AUTO.on) setTimeout(startAuto, 400);
    $('#mpSurah').onchange = async e => { location.replace('#/mushaf/' + (await pageOf(+e.target.value, 1))); };
    $('#mpJuz').onchange = async e => { if (e.target.value === '') return; const [s, a] = juzStarts[+e.target.value]; location.replace('#/mushaf/' + (await pageOf(s, a))); };
    [$('#mpA0'), $('#mpA1')].forEach(a => { if (a) a.onclick = e => { e.preventDefault(); location.replace(a.getAttribute('href')); }; }); // تنقّل الصفحات لا يُراكم سجلّاً: الرجوع يخرج من المصحف
    $('#mpGo').onchange = e => { const v = Math.min(N_PAGES, Math.max(1, +e.target.value || 1)); location.replace('#/mushaf/' + v); };
    // آيات الصفحة بالترتيب
    $('#mpPlay').onclick = async () => window.QA && QA.play(ayatOf(await loadPage(curPage)).map(k => k.split(':').map(Number)));
    // تمييز آية
    const hl = k => { wrap.querySelectorAll('.mp-w.sel').forEach(x => x.classList.remove('sel')); wrap.querySelectorAll(`[data-k="${k}"]`).forEach(x => x.classList.add('sel')); };
    if (p.hl) { hl(p.hl); if (cont) { const w0 = wrap.querySelector('.mp-w.sel'); if (w0) w0.scrollIntoView({ block: 'center' }); } }
    wrap.onclick = async e => {
      const w = e.target.closest('.mp-w'); if (!w) return;
      const k = w.dataset.k; hl(k); const sh = w.closest('.mp-sheet'), ayat = ayatOf(await loadPage(sh ? +sh.dataset.p : page));
      const [s, a] = k.split(':').map(Number);
      const it = await DB.get('items', 'quran:' + s + ':' + a); if (!it) return;
      APP.modal(`<div class="row"><b>سورة ${esc(AR.SURAHS[s - 1])} — الآية ${D(a)}</b><span class="spacer"></span><button class="icon-btn" onclick="APP.closeModal()" style="color:var(--muted)">✕</button></div>
        <div class="quran-text" style="margin:8px 0">${esc(it.text)}</div>
        <div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn primary sm" id="m1">🔊 استمع للآية</button><button class="btn sm" id="m2">▶ من هنا</button></div>
        <div id="mAp"></div>${APP.actionsBar(it)}`, box => {
        box.querySelector('#m1').onclick = () => { APP.closeModal(); QA.play([[s, a]], { noBasmala: true }); };
        box.querySelector('#m2').onclick = () => { APP.closeModal(); const i = ayat.indexOf(k); QA.play(ayat.slice(i).map(x => x.split(':').map(Number))); };
        if (window.AYAH) AYAH.panel(box.querySelector('#mAp'), it);
      });
    };
    // السحب لتقليب الصفحات: السحب نحو اليمين يعرض الصفحة التالية (كالمصحف الورقي)
    let x0 = null, y0 = null;
    wrap.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    wrap.addEventListener('touchend', e => {
      if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
      if (!cont && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) location.replace('#/mushaf/' + Math.min(N_PAGES, Math.max(1, page + (dx > 0 ? 1 : -1))));
    }, { passive: true });
    // تحميل الصفحة التالية مسبقاً
    if (page < N_PAGES) loadPage(page + 1).catch(() => { });
  };

  document.addEventListener('keydown', e => {
    const m = /^#\/mushaf\/(\d+)/.exec(location.hash); if (!m || /INPUT|SELECT|TEXTAREA/.test((e.target || {}).tagName || '')) return;
    if (e.key === 'ArrowLeft') location.replace('#/mushaf/' + Math.min(N_PAGES, +m[1] + 1));
    if (e.key === 'ArrowRight') location.replace('#/mushaf/' + Math.max(1, +m[1] - 1));
  });
  window.MUSHAF = { pageOf, loadPage };
})();

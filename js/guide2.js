/* تهيئة زادك (دائرة جانبية) + رفيق زادك (نصيحة سياقية) + زاد اليوم + هل تعلم */
(() => {
  const LS = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
  const SS = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  async function items() {
    const pr = (await DB.setting('prayer')) || {}, me = await DB.setting('me'), cz = LS('cz-v1', {});
    const books = Object.values(APP.state.books || {}).filter(b => b.count && !b.sample).length;
    return [
      { k: 'loc', t: 'موقعك لمواقيت الصلاة', d: pr.lat != null, h: '#/prayer' },
      { k: 'adh', t: 'تنبيه الأذان', d: !!pr.enabled, h: '#/prayer' },
      { k: 'wird', t: 'وردك القرآني اليومي', d: !!me, h: '#/me' },
      { k: 'cz', t: 'راحة القراءة واختصاراتك', d: !!(cz.read || cz.tabs || cz.blocks || cz.launch), h: '#/customize' },
      { k: 'lib', t: 'إضافة كتب إلى مكتبتك', d: books > 6, h: '#/library' }
    ];
  }
  async function circle() {
    if (LS('setup-off', false) || document.getElementById('zdSetup')) return;
    const list = await items(), left = list.filter(i => !i.d && !LS('setup-skip', []).includes(i.k));
    if (!left.length && !LS('setup-done', false) && list.every(i => i.d)) SS('setup-done', true);
    const DESC = { loc: 'حدّد موقعك لتظهر مواقيت الصلاة الصحيحة', adh: 'فعّل تنبيه الأذان في وقته', wird: 'اختر وردك القرآني اليومي', cz: 'خصّص الخط والاختصارات وشكل الرئيسية', lib: 'حمّل الكتب التي تحتاجها لمكتبتك', hide: 'إخفاء هذه الدائرة' };
    const SH = { loc: ['📍', 'موقع'], adh: ['🔔', 'أذان'], wird: ['☀️', 'ورد'], cz: ['🎛️', 'تخصيص'], lib: ['📚', 'كتب'] };
    const b = document.createElement('button'); b.id = 'zdSetup'; b.className = 'zd-circle'; b.setAttribute('aria-label', left.length ? 'تهيئة زادك: ' + left.length + ' خطوات متبقية' : 'تهيئة زادك: كل الخطوات مكتملة'); if (!left.length) b.classList.add('allok'); b.setAttribute('aria-expanded', 'false');
    b.innerHTML = `<span class="zd-ic">🧭</span>${left.length ? `<i>${left.length}</i>` : ''}`;
    const wrap = document.createElement('div'); wrap.id = 'zdFan'; wrap.className = 'zd-fan';
    const close = () => { wrap.classList.remove('open'); b.classList.remove('open'); b.setAttribute('aria-expanded', 'false'); };
    b.onclick = () => {
      if (wrap.classList.contains('open')) { close(); return; }
      const r = b.getBoundingClientRect(), right = r.left + r.width / 2 > innerWidth / 2, R = 150, n = list.length + 1;
      wrap.innerHTML = '';
      const mk = (ic, lb, ok, fn, i, key) => {
        const a = (90 + (90 / (n - 1)) * i) * Math.PI / 180, dx = (right ? -1 : 1) * (-Math.cos(a)) * R, dy = -Math.sin(a) * R;
        const e = document.createElement('a'); e.className = 'zd-sat' + (ok ? ' ok' : ''); e.style.setProperty('--dx', dx + 'px');
        e.style.setProperty('--dy', dy + 'px'); e.style.transitionDelay = (i * 40) + 'ms';
        e.innerHTML = `<span>${ic}</span><small>${lb}</small>${ok ? '<em>✓</em>' : ''}`; fn(e);
        const say = () => { const bub = wrap.querySelector('.zd-bub'); if (bub) { bub.textContent = (ok ? '✓ تم: ' : '') + (DESC[key] || ''); bub.classList.add('on'); } };
        e.addEventListener('mouseenter', say); e.addEventListener('focus', say); e.addEventListener('touchstart', say, { passive: true });
        wrap.appendChild(e);
      };
      const bub = document.createElement('div'); bub.className = 'zd-bub on'; bub.textContent = 'المس أي دائرة لتعرف المقصود منها، واضغطها لتضبطها'; bub.style.left = (innerWidth / 2 - (r.left + r.width / 2)) + 'px'; wrap.appendChild(bub);
      list.forEach((it, i) => mk(SH[it.k][0], SH[it.k][1], it.d, e => { e.href = it.h; e.title = it.t; e.onclick = () => close(); }, i, it.k));
      mk('✕', 'إخفاء', false, e => { e.href = 'javascript:void 0'; e.onclick = ev => { ev.preventDefault(); SS('setup-off', true); wrap.remove(); b.remove(); }; }, list.length, 'hide');
      wrap.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px`;
      requestAnimationFrame(() => { wrap.classList.add('open'); b.classList.add('open'); b.setAttribute('aria-expanded', 'true'); });
    };
    document.addEventListener('click', e => { if (!e.target.closest('#zdSetup,#zdFan')) close(); });
    document.body.appendChild(wrap); document.body.appendChild(b);
    /* سحب الدائرة إلى أي مكان (فلا تحجب نصاً)، ويُحفظ موضعها */
    const place = (x, y) => { const W = innerWidth - 62, H = innerHeight - 62; b.style.insetInlineStart = 'auto'; b.style.left = Math.max(4, Math.min(W - 4, x)) + 'px'; b.style.top = Math.max(60, Math.min(H - 4, y)) + 'px'; b.style.bottom = 'auto'; };
    try { const sp = JSON.parse(localStorage.getItem('zd-pos') || 'null'); if (sp) place(sp.x * innerWidth, sp.y * innerHeight); } catch (e) { }
    let dr = null, moved = false;
    b.addEventListener('pointerdown', e => { const r = b.getBoundingClientRect(); dr = { dx: e.clientX - r.left, dy: e.clientY - r.top, x0: e.clientX, y0: e.clientY }; moved = false; try { b.setPointerCapture(e.pointerId); } catch (x) { } });
    b.addEventListener('pointermove', e => {
      if (!dr) return;
      if (!moved && Math.hypot(e.clientX - dr.x0, e.clientY - dr.y0) < 10) return;
      if (!moved) { moved = true; close(); }
      place(e.clientX - dr.dx, e.clientY - dr.dy); e.preventDefault();
    });
    const endDrag = () => { if (dr && moved) { const r = b.getBoundingClientRect(); try { localStorage.setItem('zd-pos', JSON.stringify({ x: r.left / innerWidth, y: r.top / innerHeight })); } catch (e) { } b.dataset.drag = Date.now(); } dr = null; };
    b.addEventListener('pointerup', endDrag); b.addEventListener('pointercancel', endDrag);
    b.addEventListener('click', e => { if (Date.now() - (+b.dataset.drag || 0) < 400) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  }

  const TIPS = {
    quran: ['تعرف أن بإمكانك الضغط المطوّل على آية لنسخها أو مشاركتها أو حفظها؟', '#/quran'],
    prayer: ['فعّل تنبيه الأذان من هذه الصفحة، ثم جرّب «ودجت الشاشة الرئيسية» من التخصيص.', '#/customize'],
    library: ['حمّل ما يهمك فقط؛ وتجد ما نزّلته مرتباً على رفوفك في «مكتبتي».', '#/shelf'],
    shelf: ['اضغط أي كتاب ليفتح، وأضف كتباً جديدة من «الكتب وتحميلها».', '#/library'],
    search: ['جرّب البحث الصوتي بالضغط على أيقونة الميكروفون.', null],
    home: ['يمكنك ترتيب الرئيسية وتبويباتك من «تخصيص التطبيق».', '#/customize']
  };
  const DID = [
    'القراءة المريحة: يمكنك تكبير الخط وتباعد الأسطر من «تخصيص التطبيق».',
    'يعمل التطبيق بلا إنترنت بعد تحميل الكتب التي تحتاجها.',
    'اقلب الهاتف على وجهه أثناء الأذان ليتوقف الصوت.',
    'من «مكتبتي» ترى كتبك على رفوف بحسب الفنون.',
    'البحث يقبل الصوت: اضغط الميكروفون وقل ما تريد.'
  ];
  function tip(el, name) {
    const t = TIPS[name]; if (!t || !el || el.querySelector('.zd-tip')) return;
    const seen = LS('tips-seen', []); if (seen.includes(name) || (LS('use-days', []).length || 0) > 14) return;
    const d = document.createElement('div'); d.className = 'zd-tip';
    d.innerHTML = `<span>💡</span><div><b>رفيق زادك</b><div>${esc(t[0])}</div></div>${t[1] ? `<a class="btn sm" href="${t[1]}">جرّبها</a>` : ''}<button aria-label="إخفاء" class="zb">✕</button>`;
    d.querySelector('button').onclick = () => { SS('tips-seen', [...seen, name]); d.remove(); };
    el.insertBefore(d, el.children[1] || null);
  }
  function today(el) {
    if (el.querySelector('.zd-today')) return; const host = el.querySelector('.pl-extra') || el.querySelector('[data-blk=hero]')?.parentNode || el;
    const day = Math.floor(Date.now() / 864e5), h = new Date().getHours(), wd = new Date().getDay();
    let msg;
    if (wd === 5) msg = ['🕌 يوم الجمعة: أكثر من الصلاة على النبي ﷺ، واقرأ سورة الكهف.', '#/quran/18'];
    else if (h < 10) msg = ['☀️ ابدأ يومك بأذكار الصباح.', '#/adhkar/sabah'];
    else if (h >= 15 && h < 19) msg = ['🌇 أذكار المساء وقتها بعد العصر.', '#/adhkar/masa'];
    else msg = ['📖 ' + DID[day % DID.length], null];
    const d = document.createElement('div'); d.className = 'zd-today card';
    d.innerHTML = `<b>زاد اليوم</b><div>${esc(msg[0])}</div>${msg[1] ? `<a class="btn sm primary" href="${msg[1]}">افتح</a>` : ''}`;
    if (host === el) el.insertBefore(d, el.children[1] || null); else host.prepend(d);
  }
  const prev = window.POLISH && POLISH.afterRoute;
  const backShelf = (el, name) => {
    if (name === 'shelf' || el.querySelector('.zd-back')) return;
    const ts = +sessionStorage.getItem('from-shelf') || 0;
    if (ts && Date.now() - ts < 5000) window._zdBack = location.hash;
    if (!window._zdBack || window._zdBack !== location.hash) return;
    const a = document.createElement('a'); a.className = 'zd-back btn'; a.href = '#/shelf'; a.textContent = '🗃️ العودة إلى مكتبتي';
    el.insertBefore(a, el.firstChild);
  };
  window.GUIDE2 = { refresh() { document.getElementById('zdSetup')?.remove(); document.getElementById('zdFan')?.remove(); circle(); }, afterRoute(el, name) { try { backShelf(el, name); setTimeout(() => backShelf(el, name), 800); circle(); tip(el, name); if (name === 'home') { today(el); setTimeout(() => today(el), 600); } } catch (e) { console.error('G2', e) } } };
  if (window.POLISH) POLISH.afterRoute = (el, name) => { prev(el, name); GUIDE2.afterRoute(el, name); };
})();

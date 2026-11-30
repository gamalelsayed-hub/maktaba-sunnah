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
    if (!left.length) { if (!LS('setup-done', false) && list.every(i => i.d)) { SS('setup-done', true); } return; }
    const b = document.createElement('button'); b.id = 'zdSetup'; b.className = 'zd-circle'; b.setAttribute('aria-label', 'تهيئة زادك: ' + left.length + ' خطوات متبقية');
    b.innerHTML = `<span>🧭</span><i>${left.length}</i>`;
    b.onclick = () => {
      const m = document.createElement('div'); m.className = 'zd-modal';
      m.innerHTML = `<div class="zd-box"><h3>🧭 تهيئة زادك</h3><p class="muted">خطوات اختيارية تجعل التطبيق أنسب لك. لا إلزام.</p>
        ${list.map(i => `<div class="zd-it ${i.d ? 'ok' : ''}"><span>${i.d ? '✅' : '⬜'}</span><b>${esc(i.t)}</b>${i.d ? '' : `<a class="btn sm primary" href="${i.h}" data-close>اضبط الآن</a><button class="btn sm" data-skip="${i.k}">لاحقاً</button>`}</div>`).join('')}
        <div style="display:flex;gap:8px;margin-top:12px"><button class="btn" data-x>إغلاق</button><button class="btn" data-off>إخفاء الدائرة</button></div></div>`;
      m.addEventListener('click', e => {
        const t = e.target;
        if (t === m || t.closest('[data-x],[data-close]')) { m.remove(); }
        const s = t.closest('[data-skip]'); if (s) { SS('setup-skip', [...LS('setup-skip', []), s.dataset.skip]); m.remove(); b.remove(); circle(); }
        if (t.closest('[data-off]')) { SS('setup-off', true); m.remove(); b.remove(); }
      });
      document.body.appendChild(m);
    };
    document.body.appendChild(b);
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
  window.GUIDE2 = { afterRoute(el, name) { try { circle(); tip(el, name); if (name === 'home') { today(el); setTimeout(() => today(el), 600); } } catch (e) { console.error('G2', e) } } };
  if (window.POLISH) POLISH.afterRoute = (el, name) => { prev(el, name); GUIDE2.afterRoute(el, name); };
})();

/* ✨ لمسات الراحة: سلسلة أيام هادئة، آخر ما فتحت، شارة بلا اتصال، وضع ليلي تلقائي، اقتراحات البحث */
(() => {
  const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { } return null; };
  const AD = n => (window.AR && AR.toArabicDigits) ? AR.toArabicDigits(n) : String(n);
  const dayKey = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');

  // ---------- أيام الاستخدام (هادئة: لا خسارة ولا تهديد) ----------
  function days() { try { return JSON.parse(ls('use-days') || '[]'); } catch (e) { return []; } }
  function markToday() { const d = days(), t = dayKey(new Date()); if (d[d.length - 1] !== t) { d.push(t); ls('use-days', JSON.stringify(d.slice(-60))); } }
  function streak() {
    const d = new Set(days()); let n = 0; const c = new Date();
    if (!d.has(dayKey(c))) c.setDate(c.getDate() - 1); // لم يفتح اليوم بعد: لا نقطع السلسلة
    while (d.has(dayKey(c))) { n++; c.setDate(c.getDate() - 1); }
    return n;
  }
  markToday();

  // ---------- آخر ما فتحت (الحديث/الكتب/المسائل…) ----------
  const TRACK = ['item', 'book', 'hadith', 'fiqh', 'sira', 'sahaba', 'qawaid', 'khutba', 'adab', 'duas'];
  function track(el, name) {
    if (!TRACK.includes(name)) return;
    const h1 = el.querySelector('h1'), t = h1 ? h1.textContent.replace(/\s+/g, ' ').trim().slice(0, 60) : '';
    if (t) ls('last-open', JSON.stringify({ h: location.hash, t }));
  }
  function homeExtras(el) {
    const hero = el.querySelector('[data-blk=hero]'); if (!hero || el.querySelector('.pl-extra')) return;
    let html = '';
    const n = streak(); if (n >= 2) html += `<div class="pl-calm">🌿 ${AD(n)} أيام متتالية معنا — بارك الله فيك</div>`;
    try { const lo = JSON.parse(ls('last-open') || 'null'); if (lo && lo.h && lo.t) html += `<a class="pl-last" href="${lo.h.replace(/"/g, '&quot;')}"><span>🕘 آخر ما فتحت</span><b>${lo.t.replace(/</g, '&lt;')}</b></a>`; } catch (e) { }
    if (!html) return;
    const d = document.createElement('div'); d.className = 'pl-extra'; d.innerHTML = html;
    const cont = el.querySelector('[data-blk=cont]'); (cont || hero).after(d);
  }
  // ---------- إضافة الودجت للشاشة الرئيسية (أندرويد) ----------
  const ADH = () => window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.Adhan;
  async function pinUI(host) {
    const a = ADH(); if (!host || !a || !a.canPinWidget || host.dataset.pin) return; host.dataset.pin = 1;
    let ok = false; try { ok = (await a.canPinWidget()).supported; } catch (e) { }
    if (!ok) { host.innerHTML = '<div class="muted" style="font-size:12.5px">لإضافة الودجت: اضغط مطولاً على الشاشة الرئيسية ← الأدوات ← «زاد الأسرة المسلمة».</div>'; return; }
    host.innerHTML = '<button class="btn primary" data-pinwidget="1" style="width:100%">📲 إضافة إلى الشاشة الرئيسية</button>';
  }
  document.addEventListener('click', async e => {
    const b = e.target.closest && e.target.closest('[data-pinwidget]'); if (!b) return;
    try { const r = await ADH().pinWidget(); if (window.APP) APP.toast(r && r.requested ? 'أكّد الإضافة في النافذة التي ظهرت' : 'تعذّرت الإضافة، أضفه يدوياً: ضغط مطوّل على الشاشة ← الأدوات'); } catch (x) { if (window.APP) APP.toast('تعذّرت الإضافة، أضفه يدوياً من الأدوات'); }
  });
  function pinPrayer(el) {
    if (!ADH() || el.querySelector('#plPinBox')) return;
    const h = el.querySelector('h1, h2'); if (!h) return;
    const d = document.createElement('div'); d.id = 'plPinBox'; d.style.margin = '8px 0'; h.after(d);
  }
  const afterRoute = (el, name) => { try { track(el, name); if (name === 'home') homeExtras(el); if (name === 'prayer') pinPrayer(el); pinUI(el.querySelector('#plPinBox')); } catch (e) { } };

  // ---------- شارة بلا اتصال ----------
  const badge = document.createElement('div'); badge.className = 'pl-off'; badge.setAttribute('role', 'status'); badge.hidden = true;
  badge.textContent = '📴 بلا اتصال — ما حمّلتَه على جوالك يعمل كالمعتاد';
  document.addEventListener('DOMContentLoaded', () => document.body.appendChild(badge));
  const net = () => { badge.hidden = navigator.onLine !== false; };
  window.addEventListener('online', net); window.addEventListener('offline', net);
  if (document.body) document.body.appendChild(badge); net();

  // ---------- الوضع الليلي التلقائي ----------
  function autoDark() {
    if (ls('auto-dark') !== '1' || !document.body) return;
    const h = new Date().getHours(), night = h >= 18 || h < 5;
    document.body.classList.toggle('dark', night);
  }
  setInterval(autoDark, 10 * 60 * 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) autoDark(); });
  setTimeout(autoDark, 1500);

  // ---------- اقتراحات البحث ----------
  function suggestInit() {
    const q = document.getElementById('q'), form = document.getElementById('globalSearch'); if (!q || !form || form.dataset.pl) return; form.dataset.pl = 1;
    const box = document.createElement('div'); box.className = 'pl-sg'; box.hidden = true; box.setAttribute('role', 'listbox'); form.appendChild(box);
    const N = s => (window.AR && AR.normalize) ? AR.normalize(s) : s;
    const POP = ['الصبر', 'الربا', 'النية', 'الصلاة', 'الصدق', 'بر الوالدين', 'التوبة', 'الرزق'];
    const hide = () => { box.hidden = true; box.innerHTML = ''; };
    function build() {
      const v = q.value.trim(), n = N(v); let items = [];
      let recent = []; try { recent = JSON.parse(ls('recent-q') || '[]'); } catch (e) { }
      if (!v) { items = recent.slice(0, 5).map(x => ({ ic: '🕘', t: x, h: '#/search?q=' + encodeURIComponent(x) })); if (!items.length) items = POP.slice(0, 5).map(x => ({ ic: '🔎', t: x, h: '#/search?q=' + encodeURIComponent(x) })); }
      else {
        if (window.AR && AR.SURAHS) AR.SURAHS.forEach((s, i) => { const sn = N(s); if (sn.startsWith(n) || sn.replace(/^ال/, '').startsWith(n.replace(/^ال/, ''))) items.push({ ic: '📖', t: 'سورة ' + s, h: '#/quran/' + (i + 1) }); });
        items = items.slice(0, 3);
        recent.filter(x => N(x).includes(n) && x !== v).slice(0, 2).forEach(x => items.push({ ic: '🕘', t: x, h: '#/search?q=' + encodeURIComponent(x) }));
        POP.filter(x => N(x).startsWith(n) && x !== v).slice(0, 2).forEach(x => items.push({ ic: '🔎', t: x, h: '#/search?q=' + encodeURIComponent(x) }));
        items.push({ ic: '🔍', t: 'ابحث عن «' + v + '»', h: '#/search?q=' + encodeURIComponent(v), main: 1 });
      }
      if (!items.length) return hide();
      box.innerHTML = items.map(i => `<a href="${i.h.replace(/"/g, '&quot;')}" role="option"${i.main ? ' class="main"' : ''}><span>${i.ic}</span>${i.t.replace(/</g, '&lt;')}</a>`).join('');
      box.hidden = false;
    }
    let tm; q.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(build, 120); });
    q.addEventListener('focus', build);
    box.addEventListener('mousedown', e => e.preventDefault());
    box.addEventListener('click', e => { const a = e.target.closest('a'); if (a) { const t = a.textContent.replace(/^[^\s]+\s*/, ''); hide(); q.blur(); } });
    q.addEventListener('blur', () => setTimeout(hide, 150));
    form.addEventListener('submit', hide);
  }
  // ---------- البحث الصوتي ----------
  function voiceInit() {
    const q = document.getElementById('q'), form = document.getElementById('globalSearch');
    if (!q || !form || form.dataset.vs) return;
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR || (window.desktop && window.desktop.isDesktop)) return; // لا يظهر الزر حيث لا يُدعم
    form.dataset.vs = 1;
    const mic = document.createElement('button'); mic.type = 'button'; mic.className = 'pl-mic'; mic.setAttribute('aria-label', 'بحث صوتي'); mic.title = 'بحث صوتي'; mic.textContent = '🎤';
    form.appendChild(mic); form.classList.add('has-mic');
    let rec = null, on = false, got = '', failed = false;
    const clean = t => t.replace(/^\s*(ابحث عن|ابحث لي عن|دور على|دوّر على|افتح|أريد|اريد)\s+/, '').replace(/[.،؟?!]+$/g, '').trim();
    const stop = () => { on = false; mic.classList.remove('on'); mic.textContent = '🎤'; q.placeholder = q.dataset.ph || q.placeholder; };
    function go() {
      const t = clean(got); stop();
      if (!t) { if (failed) { failed = false; return; } if (window.APP) APP.toast('لم أسمع شيئاً. قرّب الجوال من فمك وتحدّث بعد ظهور «تحدّث الآن» ثم اضغط ⏹ عند الانتهاء', 4500); return; }
      q.value = t;
      try { const r = JSON.parse(ls('recent-q') || '[]').filter(x => x !== t); r.unshift(t); ls('recent-q', JSON.stringify(r.slice(0, 8))); } catch (e) { }
      location.hash = '#/search?q=' + encodeURIComponent(t);
    }
    mic.addEventListener('click', () => {
      if (on) { const r0 = rec, t0 = clean(got); rec = null; try { r0 && (r0.onend = null, r0.onresult = null, r0.stop()); } catch (e) { } stop(); if (t0) { got = t0; go(); } return; } /* ضغطة الإيقاف تُنهي فوراً حتى لو لم يردّ المحرّك */
      try {
        rec = new SR(); rec.lang = 'ar-SA'; rec.continuous = false; rec.interimResults = true; got = ''; failed = false;
        rec.onresult = e => { let t = ''; for (let i = 0; i < e.results.length; i++) t += e.results[i][0].transcript; got = t; q.value = t; if (e.results[e.results.length - 1].isFinal) { try { rec.stop(); } catch (x) { } } };
        rec.onerror = e => { const err = e && e.error; if (err && err !== 'no-speech' && err !== 'aborted') failed = true; if (err === 'not-allowed' || err === 'service-not-allowed') { stop(); got = ''; if (window.APP) APP.toast('اسمح للتطبيق باستخدام الميكروفون من إعدادات الجوال'); } else if (err === 'no-speech') { got = ''; } else if (err && err !== 'aborted') { if (window.APP) APP.toast('تعذّر البحث الصوتي الآن. جرّب الكتابة'); } };
        rec.onend = () => { if (on) go(); };
        q.dataset.ph = q.placeholder; q.placeholder = '🎤 تحدّث الآن…'; q.value = '';
        on = true; mic.classList.add('on'); mic.textContent = '⏹';
        const me = rec; setTimeout(() => { if (!(on && rec === me)) return; try { me.start(); } catch (e) { stop(); } }, 250); setTimeout(() => { if (on && rec === me) { try { me.onend = null; me.stop(); } catch (e) { } if (clean(got)) go(); else stop(); } }, 20000); // مهلة أمان
      } catch (e) { stop(); if (window.APP) APP.toast('البحث الصوتي غير متاح هنا'); }
    });
  }
  document.addEventListener('DOMContentLoaded', suggestInit); if (document.readyState !== 'loading') suggestInit();
  document.addEventListener('DOMContentLoaded', () => setTimeout(voiceInit, 800)); if (document.readyState !== 'loading') setTimeout(voiceInit, 800);


  // ---------- زر ✕ ثابت وظاهر على كل أشرطة التشغيل العائمة (يوقف التشغيل ويغلق الشريط) ----------
  function barX() {
    document.querySelectorAll('.qa-bar').forEach(b => {
      if (b.querySelector(':scope > .qa-close')) return;
      const x = document.createElement('button'); x.type = 'button'; x.className = 'qa-close'; x.textContent = '✕'; x.setAttribute('aria-label', 'إغلاق المشغّل وإيقافه');
      x.onclick = e => {
        e.stopPropagation();
        const own = b.querySelector('[data-a=x]'); if (own) { own.click(); }
        try { if (window.QA && QA.stop) QA.stop(); } catch (er) { } try { if (window.LP && LP.stop) LP.stop(); } catch (er) { } try { if (window.TTS && TTS.stop) TTS.stop(); } catch (er) { }
        try { if (window.LIBVOICE && LIBVOICE.stop) LIBVOICE.stop(); } catch (er) { }
        setTimeout(() => { if (b.isConnected) b.remove(); }, 60);
      };
      b.appendChild(x);
    });
  }
  new MutationObserver(() => barX()).observe(document.body, { childList: true, subtree: true });
  setInterval(barX, 1500);

  window.POLISH = { afterRoute, streak };
})();

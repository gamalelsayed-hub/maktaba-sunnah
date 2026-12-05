/* ⏬ التمرير التلقائي لكل القراءات (الكتب والأحاديث والتفاسير وغيرها): سرعة قابلة للضبط، يتوقف مؤقتاً عند لمسك الشاشة،
   ويُبقي الشاشة مضاءة، ويتوقف عند نهاية النص. (المصحف له تمريره الخاص بالصفحات.) */
(() => {
  const KEY = 'auto-read';
  const D = n => (window.AR && AR.toArabicDigits) ? AR.toArabicDigits(n) : String(n);
  const S = Object.assign({ speed: 35, resume: 2, keepOn: true, stopEnd: true }, (() => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } })());
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } };
  let on = false, raf = 0, lock = null, lastUser = 0, pos = 0, prev = 0, endSince = 0, box = null;
  const PRE = [['بطيء', 15], ['متوسط', 35], ['سريع', 70], ['أسرع', 120]];

  const route = () => (location.hash.replace(/^#\/?/, '').split(/[/?]/)[0] || '');
  const eligible = () => {
    const r = route();
    if (!r || r === 'mushaf' || r === 'mymushaf' || r === 'customize') return false;
    return document.documentElement.scrollHeight > window.innerHeight * 1.5;
  };
  const bump = () => { lastUser = performance.now(); };
  const stop = (msg) => {
    on = false; cancelAnimationFrame(raf); raf = 0;
    ['touchstart', 'wheel', 'mousedown', 'keydown'].forEach(ev => window.removeEventListener(ev, bump));
    try { lock && lock.release && lock.release(); } catch (e) { } lock = null;
    ui(); if (msg && window.APP) APP.toast(msg);
  };
  const tick = now => {
    if (!on) return;
    const dt = Math.min(100, now - prev); prev = now;
    if (now - lastUser < S.resume * 1000) { pos = window.scrollY; raf = requestAnimationFrame(tick); return; }
    if (Math.abs(window.scrollY - pos) > 4) pos = window.scrollY;
    const maxS = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    if (pos >= maxS - 2) {
      if (S.stopEnd) { if (!endSince) endSince = now; if (now - endSince > 1500) { stop('انتهى النص 🌿'); return; } } // مهلة لتحميل ما تبقى
    } else endSince = 0;
    pos = Math.min(maxS, pos + S.speed * dt / 1000); window.scrollTo(0, pos);
    raf = requestAnimationFrame(tick);
  };
  const start = () => {
    on = true; pos = window.scrollY; prev = performance.now(); lastUser = 0; endSince = 0;
    ['touchstart', 'wheel', 'mousedown', 'keydown'].forEach(ev => window.addEventListener(ev, bump, { passive: true }));
    if (S.keepOn) { try { navigator.wakeLock && navigator.wakeLock.request('screen').then(l => { lock = l; }).catch(() => { }); } catch (e) { } }
    ui(); raf = requestAnimationFrame(tick);
  };

  function ui() {
    if (!box) return;
    const show = eligible() || on;
    box.style.display = show ? '' : 'none';
    if (!show) { box.classList.remove('open'); return; }
    box.querySelector('.as-main').textContent = on ? '⏸' : '⏬';
    box.querySelector('.as-main').title = on ? 'إيقاف التمرير التلقائي' : 'تمرير تلقائي';
    box.querySelector('.as-sp').textContent = D(S.speed);
  }
  function build() {
    if (box) return;
    box = document.createElement('div'); box.id = 'asBox'; box.className = 'as-box'; box.style.display = 'none';
    box.innerHTML = `<div class="as-panel">
        <div class="as-row"><button class="btn sm" data-d="-5" aria-label="أبطأ">−</button><span class="as-lab">السرعة <b class="as-sp"></b></span><button class="btn sm" data-d="5" aria-label="أسرع">+</button></div>
        <input type="range" class="as-rng" min="5" max="200" step="5" aria-label="سرعة التمرير">
        <div class="as-row as-pre">${PRE.map(([t, v]) => `<button class="btn sm" data-v="${v}">${t}</button>`).join('')}</div>
        <label class="as-chk">بعد لمس الشاشة أكمل بعد <select class="as-res">${[1, 2, 4, 8].map(n => `<option value="${n}">${D(n)} ث</option>`).join('')}</select></label>
        <label class="as-chk"><input type="checkbox" class="as-keep"> أبقِ الشاشة مضاءة</label>
        <label class="as-chk"><input type="checkbox" class="as-end"> توقّف عند نهاية النص</label>
      </div>
      <div class="as-bar"><button class="as-gear" aria-label="إعدادات التمرير">⚙️</button><button class="as-main" aria-label="تمرير تلقائي">⏬</button></div>`;
    document.body.appendChild(box);
    const q = s => box.querySelector(s), rng = q('.as-rng');
    const sync = () => { rng.value = S.speed; q('.as-res').value = S.resume; q('.as-keep').checked = S.keepOn; q('.as-end').checked = S.stopEnd; ui(); };
    const setSp = v => { S.speed = Math.max(5, Math.min(200, Math.round(v))); save(); sync(); };
    q('.as-main').onclick = () => { if (on) stop(); else { box.classList.remove('open'); start(); } };
    q('.as-gear').onclick = () => { box.classList.toggle('open'); sync(); };
    box.querySelectorAll('[data-d]').forEach(b => b.onclick = () => setSp(S.speed + +b.dataset.d));
    box.querySelectorAll('[data-v]').forEach(b => b.onclick = () => setSp(+b.dataset.v));
    rng.oninput = () => setSp(+rng.value);
    q('.as-res').onchange = e => { S.resume = +e.target.value; save(); };
    q('.as-keep').onchange = e => { S.keepOn = e.target.checked; save(); };
    q('.as-end').onchange = e => { S.stopEnd = e.target.checked; save(); };
    sync();
  }
  const refresh = () => { build(); ui(); };
  window.addEventListener('hashchange', () => { if (on) stop(); setTimeout(refresh, 600); });
  setInterval(refresh, 1500);
  if (document.readyState !== 'loading') setTimeout(refresh, 800); else document.addEventListener('DOMContentLoaded', () => setTimeout(refresh, 800));
  window.AUTOREAD = { start, stop, get on() { return on; } };
})();

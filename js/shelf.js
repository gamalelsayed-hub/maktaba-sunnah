/* 🗃️ مكتبتي: رفوف خشبية بالأقسام، وكل كتاب غلاف قائم؛ اضغط الكتاب ليُفتح */
(() => {
  const V = APP.views;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const SHELVES = [
    { k: 'quran', t: '📖 القرآن وعلومه', types: ['quran', 'tafsir', 'mutash', 'qiraatbook', 'gharib'], hue: [150, 170] },
    { k: 'hadith', t: '📜 الحديث وشروحه', types: ['hadith', 'sharh', 'rijal'], hue: [20, 35] },
    { k: 'fiqh', t: '⚖️ الفقه وقواعده', types: ['fiqh', 'fiqhbook', 'qawaid', 'matn'], hue: [215, 230] },
    { k: 'sira', t: '🕌 السيرة والتاريخ والتراجم', types: ['sira', 'sirabook', 'tarikhbook', 'sahaba'], hue: [345, 5] },
    { k: 'adab', t: '🌿 الدعوة والأدب', types: ['dawahbook', 'adabbook', 'diwan'], hue: [265, 285] },
    { k: 'aqeeda', t: '☪️ العقيدة والتوحيد', types: [], hue: [190, 205], kw: ['عقيد', 'توحيد', 'ايمان', 'الاسماء والصفات', 'الواسطية', 'الطحاوي', 'العقائد', 'الملل والنحل', 'الفرق'] },
    { k: 'usul', t: '🧩 أصول الفقه', types: [], hue: [250, 262], kw: ['اصول الفقه', 'الاصول', 'الورقات', 'المستصفى', 'الموافقات', 'روضة الناظر', 'مقاصد'] },
    { k: 'lugha', t: '✒️ اللغة والنحو والبلاغة', types: [], hue: [95, 110], kw: ['نحو', 'صرف', 'لغة', 'اللغه', 'بلاغ', 'معجم', 'قاموس', 'لسان العرب', 'الاجرومية', 'الفية', 'اعراب', 'عروض', 'قواعد الاملاء'] },
    { k: 'tazkiya', t: '🤲 التزكية والرقائق والآداب', types: [], hue: [320, 335], kw: ['رقائق', 'الزهد', 'تزكية', 'مدارج السالكين', 'الاذكار', 'الادعية', 'رياض الصالحين', 'احياء علوم', 'صيد الخاطر', 'الفوائد', 'الوابل', 'الرقاق', 'التوبة', 'الصبر'] },
    { k: 'other', t: '📚 متفرقات', types: ['other'], hue: [40, 48] }
  ];
  const norm = x => (window.AR && AR.normalize ? AR.normalize(x || '') : String(x || ''));
  /* تصنيف الكتب غير المصنَّفة بالنوع بحسب عنوانها */
  /* العلم (ilm) في الفهرس يسبق النوع ثم كلمات العنوان؛ فلا تتسرّب كتب النحو والأصول والمصطلح إلى «متفرقات» */
  const ILM = { nahw: 'lugha', sarf: 'lugha', irab: 'lugha', balagha: 'lugha', arud: 'lugha', lugha: 'lugha', usul: 'usul', mustalah: 'hadith', ulumquran: 'quran', aqida: 'aqeeda', madhhab: 'fiqh', tazkiya: 'tazkiya', tibb: 'hadith' };
  const MF = {}; (window.PACK_MANIFEST || []).forEach(m => { MF[m.id] = m; });
  const shelfOf = b => {
    const ilm = b.ilm || (MF[b.id] || {}).ilm;
    if (ilm && ILM[ilm]) return ILM[ilm];
    const t = b.type || (MF[b.id] || {}).type || 'other', f = SHELVES.find(s => s.types.includes(t) && s.k !== 'other');
    if (f) return f.k;
    const n = norm(b.title);
    for (const s of SHELVES) if (s.kw && s.kw.some(w => n.includes(norm(w)))) return s.k;
    return 'other';
  };
  const hash = s => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };
  const cover = (b, sh, have) => {
    const h = hash(b.id), hue = sh.hue[0] + (h % 3) * ((sh.hue[1] - sh.hue[0]) / 2) + ((h >> 3) % 14) - 7, sat = 38 + (h >> 5) % 18, lt = 24 + (h >> 7) % 10;
    const t = esc((b.title || '').replace(/\s*\(.*?\)\s*/g, ' ').trim()), a = esc(b.author || '');
    return `<a class="sh-book${have ? '' : ' off'}" href="${have ? '#/book/' + esc(b.id) : '#/library?cq=' + encodeURIComponent(b.title || '')}" title="${t}" style="--bh:${Math.round(hue)};--bs:${sat}%;--bl:${lt}%">
      <span class="sh-ttl">${t}</span><span class="sh-orn"></span><span class="sh-aut">${a}</span>${have ? '' : '<span class="sh-dl">⬇ غير محمَّل</span>'}</a>`;
  };
  function per(el) { const w = el.clientWidth || 360; return Math.max(2, Math.floor((w - 24) / 100)); }

  V.shelf = async el => {
    const all = Object.values(APP.state.books).filter(b => b && b.id);
    let q = '', only = true;
    const draw = () => {
      const N = window.AR && AR.normalize ? AR.normalize : x => x, nq = N(q);
      const n = per(el);
      let html = '', total = 0;
      SHELVES.forEach(sh => {
        const secHit = nq && norm(sh.t).includes(nq);
        let list = all.filter(b => shelfOf(b) === sh.k); const tot = list.length, got = list.filter(b => b.count && !b.sample).length;
        if (only) list = list.filter(b => b.count && !b.sample);
        if (nq && !secHit) list = list.filter(b => N((b.title || '') + ' ' + (b.author || '')).includes(nq));
        list.sort((x, y) => (y.count ? 1 : 0) - (x.count ? 1 : 0) || String(x.title).localeCompare(String(y.title), 'ar'));
        if (!list.length) return; total += list.length;
        html += `<section class="sh-sec"><h2 class="sh-h">${sh.t} <small>${only ? got + ' من ' + tot : list.length}</small></h2><div class="sh-case">`;
        for (let i = 0; i < list.length; i += n) html += `<div class="sh-row">${list.slice(i, i + n).map(b => cover(b, sh, b.count && !b.sample)).join('')}</div><div class="sh-plank"></div>`;
        html += '</div></section>';
      });
      el.querySelector('#shBody').innerHTML = html || `<div class="card" style="text-align:center"><div style="font-size:34px">🗃️</div><b>${only ? 'لا كتب محمَّلة هنا بعد' : 'لا نتائج'}</b><p class="muted">${only ? 'حمّل الكتب من «الكتب وتحميلها»، أو أظهر الكتب غير المحمَّلة.' : 'جرّب كلمة أخرى.'}</p><a class="btn primary" href="#/library">⬇ الكتب وتحميلها</a></div>`;
      el.querySelector('#shCnt').textContent = total + ' كتاب';
    };
    el.innerHTML = `<h1>🗃️ مكتبتي</h1>
      <div class="sub muted">كتبك على رفوفها بحسب فنونها. اضغط كتاباً ليُفتح.</div>
      <div class="sh-tools"><input type="search" id="shQ" placeholder="ابحث باسم كتاب أو مؤلف أو قسم…"><label class="sh-chk"><input type="checkbox" id="shOnly" checked> المحمَّلة فقط</label><span id="shCnt" class="muted"></span></div>
      <div id="shBody"></div>
      <div style="margin:14px 0"><a class="btn" href="#/library">⬇ تحميل المزيد من الكتب</a></div>`;
    el.querySelector('#shQ').oninput = e => { q = e.target.value.trim(); draw(); };
    el.querySelector('#shOnly').onchange = e => { only = e.target.checked; draw(); };
    let rw = el.clientWidth; const ro = () => { if (!document.body.contains(el)) { window.removeEventListener('resize', ro); return; } if (Math.abs(el.clientWidth - rw) > 30) { rw = el.clientWidth; draw(); } };
    window.addEventListener('resize', ro);
    el.addEventListener('click', e => { const a = e.target.closest('a.sh-book:not(.off)'); if (a) sessionStorage.setItem('from-shelf', String(Date.now())); });
    draw();
  };
})();

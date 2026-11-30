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
    { k: 'other', t: '📚 كتب أخرى', types: ['other'], hue: [40, 48] }
  ];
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
        let list = all.filter(b => sh.types.includes(b.type || 'other') || (sh.k === 'other' && !SHELVES.some(s => s.types.includes(b.type))));
        if (only) list = list.filter(b => b.count && !b.sample);
        if (nq) list = list.filter(b => N((b.title || '') + ' ' + (b.author || '')).includes(nq));
        list.sort((x, y) => (y.count ? 1 : 0) - (x.count ? 1 : 0) || String(x.title).localeCompare(String(y.title), 'ar'));
        if (!list.length) return; total += list.length;
        html += `<section class="sh-sec"><h2 class="sh-h">${sh.t} <small>${list.length}</small></h2><div class="sh-case">`;
        for (let i = 0; i < list.length; i += n) html += `<div class="sh-row">${list.slice(i, i + n).map(b => cover(b, sh, b.count && !b.sample)).join('')}</div><div class="sh-plank"></div>`;
        html += '</div></section>';
      });
      el.querySelector('#shBody').innerHTML = html || `<div class="card" style="text-align:center"><div style="font-size:34px">🗃️</div><b>${only ? 'لا كتب محمَّلة هنا بعد' : 'لا نتائج'}</b><p class="muted">${only ? 'حمّل الكتب من «الكتب وتحميلها»، أو أظهر الكتب غير المحمَّلة.' : 'جرّب كلمة أخرى.'}</p><a class="btn primary" href="#/library">⬇ الكتب وتحميلها</a></div>`;
      el.querySelector('#shCnt').textContent = total + ' كتاب';
    };
    el.innerHTML = `<h1>🗃️ مكتبتي</h1>
      <div class="sub muted">كتبك على رفوفها بحسب فنونها. اضغط كتاباً ليُفتح.</div>
      <div class="sh-tools"><input type="search" id="shQ" placeholder="ابحث في مكتبتي بالعنوان أو المؤلف…"><label class="sh-chk"><input type="checkbox" id="shOnly" checked> المحمَّلة فقط</label><span id="shCnt" class="muted"></span></div>
      <div id="shBody"></div>
      <div style="margin:14px 0"><a class="btn" href="#/library">⬇ تحميل المزيد من الكتب</a></div>`;
    el.querySelector('#shQ').oninput = e => { q = e.target.value.trim(); draw(); };
    el.querySelector('#shOnly').onchange = e => { only = e.target.checked; draw(); };
    let rw = el.clientWidth; const ro = () => { if (!document.body.contains(el)) { window.removeEventListener('resize', ro); return; } if (Math.abs(el.clientWidth - rw) > 30) { rw = el.clientWidth; draw(); } };
    window.addEventListener('resize', ro);
    draw();
  };
})();

/* 🎛️ تخصيص التطبيق: اختصارات الشريط السفلي، إظهار/إخفاء وترتيب الأقسام والصفحات الفرعية وكتل الرئيسية،
   شاشة الفتح، ملفات جاهزة، تخصيص القراءة، أزرار السورة والمصحف، الإشعارات، ودجت الجوال، ونسخ احتياطي للإعدادات.
   كل الإعدادات في localStorage بمفتاح cz-v1 فتُطبَّق قبل رسم الشاشة (وبلا انتظار قاعدة البيانات). */
(() => {
  const V = APP.views;
  const esc = s => AR.escapeHtml(String(s == null ? '' : s));
  const AD = n => AR.toArabicDigits(String(n));
  const KEY = 'cz-v1';
  const LOCK = ['#/settings', '#/customize'];           // لا يمكن إخفاؤها حتى لا يضيع طريق الرجوع
  const DEFTABS = ['#/start', '#/', '#/quran', '#/tasmee?new=1'];
  const SHORT = { '#/start': 'الرئيسية', '#/': 'اليوم', '#/quran': 'المصحف', '#/tasmee?new=1': 'حفظي', '#/prayer': 'المواقيت', '#/adhkar': 'الأذكار', '#/wird': 'وردي', '#/khatma': 'الختمة', '#/hadith': 'الحديث', '#/ask': 'اسأل', '#/kids': 'الأطفال', '#/usra': 'أسرتي', '#/literacy': 'القراءة', '#/asma': 'الأسماء', '#/listen': 'استماع', '#/mushaf': 'بالصفحات', '#/saved': 'محفوظاتي', '#/tasks': 'مهامي', '#/fiqh': 'الفقه', '#/duas': 'الأدعية', '#/ruqyah': 'الرقية', '#/zakat': 'الزكاة', '#/hijri': 'التقويم', '#/search': 'بحث', '#/library': 'المكتبة', '#/shelf': 'مكتبتي', '#/radio': 'الإذاعة', '#/sira': 'السيرة', '#/rafiqa': 'رفيقة', '#/rafiq': 'رفيق', '#/parents': 'الوالدين', '#/hifz': 'المراجعة' };
  const EXTRA = [['#/start', '🏠', 'الرئيسية'], ['#/', '🕌', 'اليوم'], ['#/usra', '🏠', 'أسرتي'], ['#/taqaddum', '📊', 'تقدمي']];
  const BLOCKS = [['hero', '☀️', 'آية اليوم والترحيب'], ['shelf', '🗃️', 'مكتبتي (الرفوف)'], ['cont', '📖', 'أكمل من حيث توقفت'], ['times', '🕌', 'المواقيت وأذكار اليوم'], ['tasks', '📋', 'مهامي'], ['dash', '👤', 'لوحتك وبطاقة التعريف'], ['quick', '⚡', 'ابدأ من هنا (الاختصارات)'], ['chips', '🔎', 'جرّب البحث'], ['lib', '📚', 'مكتبتك']];
  const QB = [['play', '▶ استمع للسورة', '#qPlayAll'], ['tj', '🎨 ألوان التجويد', '#qTj'], ['mean', '📝 المعاني تحت الآيات', '#qMean'], ['pages', '📄 بالصفحات', '.mushaf-bar a[href^="#/mushaf"]'], ['test', '📝 اختبر حفظك', '.mushaf-bar a[href^="#/tasmee"]']];
  const MB = [['play', '▶ استمع للصفحة', '#mpPlay'], ['mode', '📜 تبديل العرض (متصل / صفحة صفحة)', '#mpMode'], ['surah', '📖 عرض السورة بالآيات', '.mp-tools a[href^="#/quran"]'], ['auto', '⏬ التمرير التلقائي', '.mp-auto']];
  const NOTIF = [['adhkar', '📿', 'الأذكار', '#/adhkar'], ['asma', '✨', 'اسم الله اليومي', '#/asma'], ['khatma', '📅', 'خطة الختمة', '#/khatma'], ['mawasim', '🌙', 'مواسم الطاعات', '#/mawasim'], ['fasting', '🌙', 'تذكير الصيام', '#/hijri'], ['zakat', '💰', 'الزكاة', '#/zakat'], ['tasks', '📋', 'المهام', '#/tasks'], ['wajib', '📌', 'ما لا يسع المسلم جهله', '#/wajib'], ['learn', '🎓', 'الدروس', '#/start'], ['usra', '👨‍👩‍👧', 'الأسرة', '#/usra'], ['bayt', '🏠', 'البيت', '#/bayt'], ['rafiqa', '🌸', 'رفيقة', '#/rafiqa']];
  const BGS = { '': ['الافتراضية (ورقية)', null], white: ['بيضاء', ['#ffffff', '#1b1b1b']], sepia: ['سيبيا مريحة', ['#f3e7cb', '#3b2f1c']], gray: ['رمادية فاتحة', ['#e9ecef', '#1b1b1b']], night: ['ليلية داكنة', ['#14161a', '#e6e1d0']] };
  const QFONTS = { '': 'الافتراضي (أميري قرآن)', Naskh: 'نسخ (نوتو)' };
  const TFONTS = { '': 'الافتراضي', Naskh: 'نسخ (نوتو)', 'Plex Arabic': 'بلكس العربي (بلا زخرفة)' };

  // ---------- لقطة من القائمة الجانبية قبل أن تُحوَّل أيقوناتها (تُؤخذ فور تحميل الملف) ----------
  const SNAP = [...document.querySelectorAll('#sidebar details.nav-sec')].map(d => ({
    key: d.dataset.sec,
    icon: (d.querySelector('summary .ni') || {}).textContent || '📁',
    title: ((d.querySelector('summary span') || {}).textContent || d.dataset.sec).trim(),
    links: [...d.querySelectorAll('a[data-nav]')].filter(a => !a.classList.contains('hidden')).map(a => ({
      href: a.getAttribute('href'), icon: ((a.querySelector('.ni') || {}).textContent || '•').trim(), label: ((a.querySelector('span') || {}).textContent || '').trim(), adv: a.classList.contains('adv')
    }))
  })).filter(s => s.links.length);
  const DEST = {};
  EXTRA.forEach(([h, i, l]) => DEST[h] = { icon: i, label: l, short: SHORT[h] || l });
  SNAP.forEach(s => s.links.forEach(l => { if (!DEST[l.href]) DEST[l.href] = { icon: l.icon, label: l.label, short: SHORT[l.href] || l.label.split(/[:،—\-]/)[0].trim().split(/\s+/).slice(0, 2).join(' ') }; }));

  // ---------- الإعدادات ----------
  const DEF = () => ({ hidden: [], secs: [], blocks: [], tabs: null, secOrder: null, blockOrder: null, launch: 'start', read: { qfont: '', qsize: 100, qlh: 100, bg: '', tfont: '', tlh: 100 }, qb: [], mb: [], mute: [], widget: { times: true, buttons: true, notif: false, screen: true, flip: true } });
  const norm = o => { const d = DEF(); o = o && typeof o === 'object' ? o : {}; const a = k => Array.isArray(o[k]) ? o[k].filter(x => typeof x === 'string') : d[k];
    return Object.assign(d, { hidden: a('hidden'), secs: a('secs'), blocks: a('blocks'), qb: a('qb'), mb: a('mb'), mute: a('mute'),
      tabs: Array.isArray(o.tabs) ? o.tabs.filter(x => typeof x === 'string').slice(0, 4) : null,
      secOrder: Array.isArray(o.secOrder) ? o.secOrder : null, blockOrder: Array.isArray(o.blockOrder) ? o.blockOrder : null,
      launch: ['start', 'home', 'quran', 'last'].includes(o.launch) ? o.launch : 'start',
      read: Object.assign(d.read, o.read && typeof o.read === 'object' ? o.read : {}), widget: Object.assign(d.widget, o.widget && typeof o.widget === 'object' ? o.widget : {}) }); };
  let P; try { P = norm(JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { P = DEF(); }
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) { } };

  // ---------- التطبيق على الواجهة ----------
  const q = h => String(h).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  const tabName = h => { const n = (String(h).replace(/^#\/?/, '').split(/[/?]/)[0]) || 'home'; return ['quran', 'listen', 'tajweed'].includes(n) ? 'quran' : ['tasmee', 'hifz'].includes(n) ? 'tasmee' : n; };
  function highlight() { const n = tabName(location.hash); document.querySelectorAll('#tabbar [data-tab]').forEach(a => a.classList.toggle('on', a.dataset.tab === n)); }
  function renderTabs() {
    const bar = document.getElementById('tabbar'), more = document.getElementById('tabMore'); if (!bar || !more) return;
    const tabs = (P.tabs && P.tabs.length ? P.tabs : DEFTABS).slice(0, 4), sig = tabs.join('|');
    if ((bar.dataset.cz || DEFTABS.join('|')) === sig) { bar.dataset.cz = sig; return; }
    bar.dataset.cz = sig;
    bar.querySelectorAll('a[data-tab]').forEach(a => a.remove());
    tabs.forEach(h => { const d = DEST[h] || { icon: '📌', short: h }, a = document.createElement('a'); a.href = h; a.dataset.tab = tabName(h); a.innerHTML = `<span class="ti">${esc(d.icon)}</span>${esc(d.short)}`; bar.insertBefore(a, more); });
    highlight();
  }
  function orderSecs() {
    if (!P.secOrder) return;
    const ds = [...document.querySelectorAll('#sidebar details.nav-sec')]; if (ds.length < 2 || !ds.every(d => d.parentNode === ds[0].parentNode)) return;
    const idx = d => { const i = P.secOrder.indexOf(d.dataset.sec); return i < 0 ? 99 : i; };
    const sorted = ds.slice().sort((a, b) => idx(a) - idx(b)), m = document.createComment(''); ds[0].before(m); sorted.forEach(d => m.before(d)); m.remove();
  }
  function orderBlocks(el) {
    if (!P.blockOrder) return;
    const bl = [...el.querySelectorAll('[data-blk]')]; if (bl.length < 2) return;
    const idx = b => { const i = P.blockOrder.indexOf(b.dataset.blk); if (i < 0 && b.dataset.blk === 'shelf') { const h = P.blockOrder.indexOf('hero'); return h < 0 ? -1 : h + .5; } return i < 0 ? 99 : i; };
    const sorted = bl.slice().sort((a, b) => idx(a) - idx(b)), marks = bl.map(b => { const m = document.createComment(''); b.before(m); return m; });
    sorted.forEach((b, i) => marks[i].after(b)); marks.forEach(m => m.remove());
  }
  function style() {
    const css = [], hid = new Set(P.hidden.filter(h => !LOCK.includes(h)));
    if (hid.size) {
      css.push([...hid].flatMap(h => [`#sidebar a[href="${q(h)}"]`, `#view .quick a[href="${q(h)}"]`, `#view .fam-grid a[href="${q(h)}"]`, `#view a.tile[href="${q(h)}"]`]).join(',') + '{display:none!important}');
      css.push([...hid].map(h => `#view .sp-cw:has(>a[href="${q(h)}"])`).join(',') + '{display:none!important}');
    }
    P.secs.forEach(k => css.push(`#sidebar details.nav-sec[data-sec="${q(k)}"]{display:none!important}`));
    SNAP.forEach(s => { if (s.links.every(l => hid.has(l.href))) css.push(`#sidebar details.nav-sec[data-sec="${q(s.key)}"]{display:none!important}`); });
    P.blocks.forEach(b => css.push(`[data-blk="${q(b)}"]{display:none!important}`));
    P.qb.forEach(k => { const x = QB.find(y => y[0] === k); if (x) css.push(x[2] + '{display:none!important}'); });
    P.mb.forEach(k => { const x = MB.find(y => y[0] === k); if (x) css.push(x[2] + '{display:none!important}'); });
    const R = P.read;
    if (R.qfont && QFONTS[R.qfont]) css.push(`.quran-text,.mp-page,.ayah-day{font-family:'${R.qfont}','Amiri Quran',serif!important}`);
    if (+R.qsize && +R.qsize !== 100) css.push(`.quran-text{font-size:calc(var(--fs)*1.65*${(+R.qsize / 100).toFixed(2)})!important}`);
    if (+R.qlh && +R.qlh !== 100) css.push(`.quran-text{line-height:${(2.25 * R.qlh / 100).toFixed(2)}!important}`);
    if (R.bg && BGS[R.bg] && BGS[R.bg][1]) css.push(`.mp-wrap,.mushaf{background:${BGS[R.bg][1][0]}!important;color:${BGS[R.bg][1][1]}!important}`);
    if (R.tfont && TFONTS[R.tfont]) css.push(`.text,.matn{font-family:'${R.tfont}',serif!important}`);
    if (+R.tlh && +R.tlh !== 100) css.push(`.text{line-height:${(2.05 * R.tlh / 100).toFixed(2)}!important}.matn{line-height:${(2.15 * R.tlh / 100).toFixed(2)}!important}`);
    let st = document.getElementById('czStyle'); if (!st) { st = document.createElement('style'); st.id = 'czStyle'; document.head.appendChild(st); }
    st.textContent = css.join('\n');
  }
  function apply() { style(); renderTabs(); orderSecs(); }
  const save = () => { store(); apply(); };
  apply();

  // ---------- ملفات جاهزة ----------
  const has = h => !!DEST[h];
  const PROFILES = {
    quran: { n: '📖 أريد القرآن أولاً', d: 'قرآن وأذكار ومواقيت بلا زحام', set: () => ({ secs: ['family', 'kids', 'sunnah'], hidden: [], blocks: ['tasks', 'dash', 'chips', 'lib'], tabs: ['#/start', '#/quran', '#/prayer', '#/adhkar'], launch: 'last' }) },
    worship: { n: '🕌 أريد المحافظة على عباداتي', d: 'المواقيت والأذكار والورد والختمة', set: () => ({ secs: ['kids', 'sunnah'], hidden: [], blocks: ['dash', 'chips', 'lib'], tabs: ['#/prayer', '#/adhkar', '#/wird', '#/quran'], launch: 'home' }) },
    family: { n: '👨‍👩‍👧 أريد تربية أسرتي', d: 'أسرتي والأطفال والقرآن، وإخفاء علوم الطلب', set: () => ({ secs: ['sunnah'], hidden: [], blocks: ['chips', 'lib'], tabs: ['#/start', '#/usra', '#/kids', '#/quran'], launch: 'start' }) },
    student: { n: '🎓 أريد تعلّم ديني', d: 'الحديث والفقه والسؤال، وإخفاء قسم الأطفال', set: () => ({ secs: ['kids'], hidden: [], blocks: ['tasks', 'lib'], tabs: ['#/start', '#/ask', '#/hadith', '#/quran'], launch: 'start' }) },
    literacy: { n: '✍️ أريد تعلّم القراءة والكتابة', d: 'تعلّم تدريجي مناسب للمبتدئين', set: () => ({ secs: ['sunnah'], hidden: [], blocks: ['tasks', 'dash', 'chips', 'lib'], tabs: ['#/start', '#/literacy', '#/quran', '#/adhkar'], launch: 'start' }) },
    simple: { n: '🙂 مبسّط', d: 'إخفاء الصفحات المتقدمة وأخف رئيسية', set: () => ({ secs: [], hidden: SNAP.flatMap(s => s.links.filter(l => l.adv).map(l => l.href)), blocks: ['dash', 'chips', 'lib'], tabs: null, launch: 'start' }) },
  };

  // ---------- النسخ الاحتياطي ----------
  const enc = () => btoa(unescape(encodeURIComponent(JSON.stringify({ app: 'zad-cz', v: 1, cz: P }))));
  const dec = t => { t = String(t).trim(); let o; try { o = JSON.parse(t); } catch (e) { o = JSON.parse(decodeURIComponent(escape(atob(t)))); } if (!o || !o.cz) throw new Error('الملف ليس إعدادات تخصيص'); return norm(o.cz); };

  // ---------- الصفحة ----------
  const OPEN = new Set(['prof']);
  V.customize = async el => {
    const draw = () => {
      const y = window.scrollY, hid = new Set(P.hidden), tabs = (P.tabs && P.tabs.length ? P.tabs : DEFTABS).slice(0, 4);
      const secOrd = SNAP.slice().sort((a, b) => { const i = k => { const j = (P.secOrder || []).indexOf(k); return j < 0 ? 99 : j; }; return i(a.key) - i(b.key); });
      const blkOrd = BLOCKS.slice().sort((a, b) => { const i = k => { const j = (P.blockOrder || []).indexOf(k); return j < 0 ? 99 : j; }; return i(a[0]) - i(b[0]); });
      const sw = (attr, on, label, extra = '') => `<label class="cz-sw"><input type="checkbox" ${attr} ${on ? 'checked' : ''}> <span>${label}</span></label>${extra}`;
      const arrows = (kind, k, first, last) => `<span class="cz-ar"><button class="btn sm" data-mv="${kind}:${k}:-1" ${first ? 'disabled' : ''} aria-label="أعلى">↑</button><button class="btn sm" data-mv="${kind}:${k}:1" ${last ? 'disabled' : ''} aria-label="أسفل">↓</button></span>`;
      const D = (id, title, body, note = '') => `<details class="card cz-card" data-k="${id}" ${OPEN.has(id) ? 'open' : ''}><summary><b>${title}</b></summary>${note ? `<p class="muted" style="margin:6px 0">${note}</p>` : ''}${body}</details>`;
      const opt = (o, cur) => Object.entries(o).map(([k, v]) => `<option value="${esc(k)}" ${String(k) === String(cur) ? 'selected' : ''}>${esc(Array.isArray(v) ? v[0] : v)}</option>`).join('');
      const tabRows = tabs.map((h, i) => `<div class="cz-row"><i class="ni">${esc((DEST[h] || {}).icon || '📌')}</i><b style="flex:1">${esc((DEST[h] || {}).short || h)}</b>${arrows('tab', h, i === 0, i === tabs.length - 1)}<button class="btn sm" data-unpin="${esc(h)}" aria-label="إزالة">✕</button></div>`).join('');
      const addOpts = SNAP.map(s => `<optgroup label="${esc(s.title)}">${s.links.filter(l => !tabs.includes(l.href)).map(l => `<option value="${esc(l.href)}">${esc(l.label)}</option>`).join('')}</optgroup>`).join('') + EXTRA.filter(x => !tabs.includes(x[0])).map(x => `<option value="${esc(x[0])}">${esc(x[2])}</option>`).join('');
      const secHtml = secOrd.map((s, i) => `<details class="cz-sec" data-k="s-${esc(s.key)}" ${OPEN.has('s-' + s.key) ? 'open' : ''}><summary><i class="ni">${esc(s.icon)}</i> <b>${esc(s.title)}</b>${P.secs.includes(s.key) ? ' <small class="muted">(مخفي)</small>' : ''}</summary>
          <div class="cz-row">${sw(`data-sec="${esc(s.key)}"`, !P.secs.includes(s.key), 'إظهار هذا القسم كله')}<span class="spacer"></span>${arrows('sec', s.key, i === 0, i === secOrd.length - 1)}</div>
          ${s.links.map(l => `<div class="cz-row"><i class="ni">${esc(l.icon)}</i>${sw(`data-lk="${esc(l.href)}" ${LOCK.includes(l.href) ? 'disabled' : ''}`, !hid.has(l.href), esc(l.label) + (l.adv ? ' <small class="muted">(متقدم)</small>' : ''))}<span class="spacer"></span><button class="btn sm ${tabs.includes(l.href) ? 'primary' : ''}" data-pin="${esc(l.href)}" title="اختصار في الشريط السفلي">📌</button></div>`).join('')}</details>`).join('');
      el.innerHTML = `<h1>🎛️ تخصيص التطبيق</h1>
        <div class="sub">اجعل التطبيق على مقاسك: اختصارات تفتح بلمسة، وأقسام تخفيها أو ترتّبها، وقراءة تريحك. كل شيء يُحفظ على جوالك ويُطبَّق فوراً، و«استرجاع الافتراضي» في آخر الصفحة يعيد كل شيء كما كان.</div>
        ${D('prof', '🎯 اختر هدفك (ضبط سريع بضغطة)', `<div class="cz-prof">${Object.entries(PROFILES).map(([k, p]) => `<button class="btn" data-prof="${k}"><b>${p.n}</b><small class="muted">${p.d}</small></button>`).join('')}</div>`, 'تضبط الأقسام والاختصارات وشاشة الفتح دفعة واحدة، وتبقى إعدادات القراءة والإشعارات كما هي. وتستطيع بعدها تعديل أي شيء بنفسك.')}
        ${D('launch', '🚀 شاشة الفتح', `<select id="czLaunch">${opt({ start: 'شاشة البداية (الأقسام)', home: 'اليوم (المواقيت والورد)', quran: 'المصحف', last: 'آخر صفحة قرأتها في المصحف' }, P.launch)}</select>`, 'الشاشة التي يفتح عليها التطبيق عند تشغيله (إلا إذا فُتح من إشعار أو ودجت).')}
        ${D('tabs', '📌 اختصارات الشريط السفلي', `${tabRows}<div class="cz-row"><select id="czAddTab" ${tabs.length >= 4 ? 'disabled' : ''}><option value="">＋ إضافة اختصار…</option>${addOpts}</select></div><div class="muted" style="font-size:12.5px">حتى ٤ اختصارات ويبقى زر «المزيد». ويمكنك أيضاً تثبيت أي صفحة من قائمة الأقسام بزر 📌.</div><div class="cz-row"><button class="btn sm" data-act="tabsdef">استرجاع اختصارات الشريط الافتراضية</button></div>`)}
        ${D('secs', '🗂️ الأقسام والصفحات الفرعية', secHtml, 'أوقف المفتاح لإخفاء قسم كامل أو صفحة بعينها من القائمة الجانبية ومن بطاقات الرئيسية وصفحات الأقسام. «الإعدادات» و«التخصيص» لا تُخفى. وبالأسهم ↑↓ ترتّب الأقسام في القائمة.')}
        ${D('blocks', '🏠 كتل الصفحة الرئيسية («اليوم»)', blkOrd.map((b, i) => `<div class="cz-row"><i class="ni">${b[1]}</i>${sw(`data-blk="${b[0]}"`, !P.blocks.includes(b[0]), esc(b[2]))}<span class="spacer"></span>${arrows('blk', b[0], i === 0, i === blkOrd.length - 1)}</div>`).join(''), 'أظهر ما تحتاجه ورتّبه بالأسهم.')}
        ${window.QG ? QG.card() : ''}
        ${D('read', '📖 القراءة والخط', `
          <div class="cz-fld"><button class="btn primary" data-comfort="1" style="width:100%">👓 قراءة مريحة (خط أكبر وتباعد أوسع) بلمسة</button></div>
          <div class="cz-fld"><label>الوضع الليلي</label><select id="czAutoDark"><option value="0" ${localStorage.getItem('auto-dark') === '1' ? '' : 'selected'}>يدوي (من الإعدادات)</option><option value="1" ${localStorage.getItem('auto-dark') === '1' ? 'selected' : ''}>تلقائي: ليلاً من ٦ مساءً إلى ٥ فجراً</option></select></div>
          <div class="cz-fld"><label>خط القرآن</label><select data-rd="qfont">${opt(QFONTS, P.read.qfont)}</select></div>
          <div class="cz-fld"><label>حجم نص القرآن (<span id="czQs">${AD(P.read.qsize)}</span>٪)</label><input type="range" min="80" max="160" step="5" value="${P.read.qsize}" data-rd="qsize"></div>
          <div class="cz-fld"><label>تباعد أسطر القرآن (<span id="czQl">${AD(P.read.qlh)}</span>٪)</label><input type="range" min="80" max="140" step="5" value="${P.read.qlh}" data-rd="qlh"></div>
          <div class="cz-fld"><label>خلفية المصحف</label><select data-rd="bg">${opt(BGS, P.read.bg)}</select></div>
          <div class="cz-fld"><label>خط الكتب والنصوص</label><select data-rd="tfont">${opt(TFONTS, P.read.tfont)}</select></div>
          <div class="cz-fld"><label>تباعد أسطر الكتب (<span id="czTl">${AD(P.read.tlh)}</span>٪)</label><input type="range" min="80" max="140" step="5" value="${P.read.tlh}" data-rd="tlh"></div>
          <div class="cz-pv"><div class="mp-wrap" style="padding:10px"><div class="quran-text" style="text-align:center">بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ ﴿١﴾</div></div><div class="text" style="margin-top:8px">هذا مثال لنص كتاب بخطك وتباعدك المختارين.</div></div>
          <div class="muted" style="font-size:12.5px">حجم الخط العام ومظهر التطبيق (الألوان والوضع الليلي) من «الإعدادات».</div>`)}
        ${D('btns', '🔘 أزرار السورة والمصحف', `<h4 style="margin:6px 0">صف أزرار صفحة السورة</h4>${QB.map(b => `<div class="cz-row">${sw(`data-qb="${b[0]}"`, !P.qb.includes(b[0]), esc(b[1]))}</div>`).join('')}<h4 style="margin:10px 0 6px">أزرار المصحف بالصفحات</h4>${MB.map(b => `<div class="cz-row">${sw(`data-mb="${b[0]}"`, !P.mb.includes(b[0]), esc(b[1]))}</div>`).join('')}`, 'أخفِ الأزرار التي لا تستعملها لتصفو الشاشة.')}
        ${D('notif', '🔔 الإشعارات', NOTIF.map(n => `<div class="cz-row"><i class="ni">${n[1]}</i>${sw(`data-nt="${n[0]}"`, !P.mute.includes(n[0]), esc(n[2]))}<span class="spacer"></span><a class="btn sm" href="${n[3]}">ضبط الوقت</a></div>`).join('') + '<div class="muted" style="font-size:12.5px;margin-top:6px">أذان الصلاة وتنبيهاتها من صفحة «مواقيت الصلاة». هنا تتحكم في بقية الأنواع، وأوقاتها تُضبط من صفحة كل نوع.</div>', 'أوقف أي نوع لا تريد تنبيهاته دون أن تحذف إعداداته.')}
        ${D('widget', '📲 الأذان والودجت والإشعارات (أندرويد)', `<div id="plPinBox" class="cz-fld"></div>${window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform() ? '<div class="cz-fld"><button class="btn" id="adDiagBtn">🔎 فحص الأذان على جوالي</button><div id="adDiagOut" style="margin-top:8px"></div></div>' : ''}<div class="cz-row">${sw('data-wd="screen"', P.widget.screen !== false, '🕌 شاشة الأذان (صور مساجد ونص الأذان) عند دخول الوقت')}</div><div class="cz-row">${sw('data-wd="flip"', P.widget.flip !== false, '📵 إيقاف الأذان بقلب الجوال على وجهه')}</div><div class="cz-row">${sw('data-wd="notif"', P.widget.notif, '🔔 عرض الصلاة القادمة في الإشعارات (أعلى الشاشة) مع عدّ تنازلي')}</div><div class="cz-row">${sw('data-wd="times"', P.widget.times, 'عرض مواقيت الصلاة الخمس')}</div><div class="cz-row">${sw('data-wd="buttons"', P.widget.buttons, 'عرض أزرار الأذكار والمسبحة')}</div><div class="muted" style="font-size:12.5px">الصلاة القادمة والعدّ التنازلي يبقيان دائماً. يُطبَّق التغيير على الودجت خلال لحظات إن كان مضافاً لشاشة جوالك.</div>`)}
        ${D('backup', '💾 نسخ احتياطي لتخصيصك', `<div class="cz-row" style="flex-wrap:wrap"><button class="btn" data-act="copy">📋 نسخ رمز التخصيص</button><button class="btn" data-act="dl">⬇️ حفظ كملف</button></div>
          <textarea id="czCode" rows="3" placeholder="الصق هنا رمز تخصيص من جوال آخر…" style="width:100%;margin-top:8px"></textarea>
          <div class="cz-row" style="flex-wrap:wrap"><button class="btn primary" data-act="imp">استيراد الرمز</button><button class="btn" data-act="impf">📂 استيراد من ملف</button></div>
          <div class="muted" style="font-size:12.5px">يحفظ الأقسام والاختصارات والترتيب والقراءة والإشعارات والودجت، ولا يحفظ بياناتك الشخصية.</div>`, 'انقل تخصيصك إلى جوال آخر أو شاركه مع أسرتك.')}
        <div class="card"><button class="btn" data-act="reset" style="color:#b3261e">↺ استرجاع الافتراضي لكل شيء</button></div>`;
      window.scrollTo(0, y);
    };
    const redraw = () => { draw(); };
    draw();
    const mv = (arr, def, k, d) => { const a = arr ? arr.slice() : def.slice(); def.forEach(x => { if (!a.includes(x)) a.push(x); }); const i = a.indexOf(k), j = i + d; if (i < 0 || j < 0 || j >= a.length) return arr; [a[i], a[j]] = [a[j], a[i]]; return a; };
    const pin = h => { const t = (P.tabs && P.tabs.length ? P.tabs : DEFTABS).slice(); const i = t.indexOf(h); if (i >= 0) t.splice(i, 1); else { if (t.length >= 4) return APP.toast('الشريط يتّسع لـ٤ اختصارات، أزل واحداً أولاً'); t.push(h); } P.tabs = t; save(); redraw(); };
    el.addEventListener('click', async e => {
      const b = e.target.closest && e.target.closest('#adDiagBtn,[data-adfix]'); if (!b) return;
      const AD = window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.Adhan; if (!AD || !AD.diagnose) return APP.toast('يعمل داخل تطبيق أندرويد فقط');
      if (b.dataset.adfix) { try { await AD.openSetting({ kind: b.dataset.adfix }); } catch (x) { } return; }
      const out = el.querySelector('#adDiagOut'); if (!out) return;
      let d; try { d = await AD.diagnose(); } catch (x) { out.innerHTML = '<div class="muted">تعذّر الفحص</div>'; return; }
      const row = (ok, txt, kind, fixTxt) => `<div class="cz-row" style="gap:8px;align-items:center"><span>${ok ? '✅' : '❌'}</span><span style="flex:1">${txt}</span>${ok ? '' : `<button class="btn sm" data-adfix="${kind}">${fixTxt}</button>`}</div>`;
      const mk = String(d.maker || '').toLowerCase(), hw = /huawei|honor/.test(mk);
      out.innerHTML = `<div class="muted" style="font-size:12.5px;margin-bottom:4px">${esc(d.maker)} ${esc(d.model)} — API ${d.sdk}</div>`
        + row(d.notif, 'إشعارات التطبيق', 'notif', 'تفعيل')
        + row(d.fullscreen, 'فتح شاشة الأذان فوق القفل', 'fullscreen', 'السماح')
        + row(d.overlay !== false, 'ظهور شاشة الأذان مباشرة فوق أي تطبيق (العرض فوق التطبيقات)', 'overlay', 'السماح')
        + row(d.exact, 'المنبّه الدقيق (يوقظ الأذان في وقته)', 'alarm', 'السماح')
        + row(d.battery, 'استثناء التطبيق من توفير البطارية', 'battery', 'استثناء')
        + (d.oem ? `<div class="cz-row" style="gap:8px;align-items:center"><span>⚠️</span><span style="flex:1">${hw ? 'في هواتف هونر/هواوي: افتح «تشغيل التطبيقات» وأوقف الإدارة التلقائية للتطبيق ثم فعّل: التشغيل التلقائي، والتشغيل الثانوي، والعمل في الخلفية.' : 'في هذا الجوال فعّل للتطبيق: التشغيل التلقائي والعمل في الخلفية، والظهور على شاشة القفل.'}</span><button class="btn sm" data-adfix="oem">فتح</button></div>` : '');
    });
    el.addEventListener('toggle', e => { const d = e.target; if (d.dataset && d.dataset.k) { d.open ? OPEN.add(d.dataset.k) : OPEN.delete(d.dataset.k); } }, true);
    el.addEventListener('change', async e => {
      const t = e.target, ds = t.dataset || {};
      if (window.QG && QG.handle(e, redraw)) return;
      if (ds.sec) { const k = ds.sec; P.secs = t.checked ? P.secs.filter(x => x !== k) : [...new Set([...P.secs, k])]; save(); return redraw(); }
      if (ds.lk) { const h = ds.lk; P.hidden = t.checked ? P.hidden.filter(x => x !== h) : [...new Set([...P.hidden, h])]; save(); return redraw(); }
      if (ds.blk) { const k = ds.blk; P.blocks = t.checked ? P.blocks.filter(x => x !== k) : [...new Set([...P.blocks, k])]; save(); return; }
      if (ds.qb) { const k = ds.qb; P.qb = t.checked ? P.qb.filter(x => x !== k) : [...new Set([...P.qb, k])]; save(); return; }
      if (ds.mb) { const k = ds.mb; P.mb = t.checked ? P.mb.filter(x => x !== k) : [...new Set([...P.mb, k])]; save(); return; }
      if (ds.nt) { const k = ds.nt; P.mute = t.checked ? P.mute.filter(x => x !== k) : [...new Set([...P.mute, k])]; save(); if (window.NOTIFY) NOTIFY.rescheduleAll(); return; }
      if (ds.wd) { P.widget[ds.wd] = t.checked; save(); if (ds.wd === 'notif' && t.checked && window.NOTIFY && NOTIFY.request) NOTIFY.request(); if (window.NOTIFY) NOTIFY.rescheduleAll(); return; }
      if (ds.rd) { const k = ds.rd; P.read[k] = ['qsize', 'qlh', 'tlh'].includes(k) ? +t.value : t.value; save(); return; }
      if (t.id === 'czLaunch') { P.launch = t.value; save(); return; }
      if (t.id === 'czAutoDark') { try { localStorage.setItem('auto-dark', t.value); } catch (e) { } if (t.value === '1') { const h = new Date().getHours(); document.body.classList.toggle('dark', h >= 18 || h < 5); } else { DB.setting('dark').then(d => document.body.classList.toggle('dark', !!d)); } return; }
      if (t.id === 'czAddTab' && t.value) { pin(t.value); }
    });
    el.addEventListener('input', e => { const t = e.target, k = (t.dataset || {}).rd; if (k && t.type === 'range') { P.read[k] = +t.value; style(); const o = { qsize: 'czQs', qlh: 'czQl', tlh: 'czTl' }[k]; if (o) el.querySelector('#' + o).textContent = AD(t.value); } });
    el.addEventListener('click', async e => {
      if (e.target.closest('[data-qgm]') && window.QG && QG.handle(e, redraw)) return;
      const b = e.target.closest('button'); if (!b) return; const ds = b.dataset;
      if (ds.comfort) { P.read.qsize = 125; P.read.qlh = 125; P.read.tlh = 125; save(); style(); (async () => { await DB.setting('fontSize', 19); APP.applyLook({ fontSize: 19, dark: document.body.classList.contains('dark'), theme: document.body.dataset.theme }); APP.toast('فُعّلت القراءة المريحة'); redraw(); })(); return; }
      if (ds.mv) { const [kind, k, d] = ds.mv.split(':'), dd = +d;
        if (kind === 'tab') { P.tabs = mv(P.tabs && P.tabs.length ? P.tabs : DEFTABS.slice(), DEFTABS, k, dd).slice(0, 4); }
        else if (kind === 'sec') { P.secOrder = mv(P.secOrder, SNAP.map(s => s.key), k, dd); }
        else if (kind === 'blk') { P.blockOrder = mv(P.blockOrder, BLOCKS.map(x => x[0]), k, dd); }
        save(); return redraw(); }
      if (ds.pin) return pin(ds.pin);
      if (ds.unpin) { const t = (P.tabs && P.tabs.length ? P.tabs : DEFTABS).filter(x => x !== ds.unpin); if (t.length < 1) return APP.toast('أبقِ اختصاراً واحداً على الأقل'); P.tabs = t; save(); return redraw(); }
      if (ds.prof) { const p = PROFILES[ds.prof].set(), keep = x => x.filter(has); P = norm(Object.assign({}, P, { secs: p.secs, hidden: p.hidden, blocks: p.blocks, tabs: p.tabs ? keep(p.tabs) : null, launch: p.launch, secOrder: null, blockOrder: null })); save(); APP.toast('✔ طُبّق «' + PROFILES[ds.prof].n.replace(/^\S+\s/, '') + '»'); return redraw(); }
      const a = ds.act; if (!a) return;
      if (a === 'tabsdef') { P.tabs = null; save(); return redraw(); }
      if (a === 'reset') { if (!confirm('استرجاع كل إعدادات التخصيص إلى الافتراضي؟')) return; if (window.QG) QG.reset(); P = DEF(); save(); if (window.NOTIFY) NOTIFY.rescheduleAll(); APP.toast('✔ عاد كل شيء كما كان'); return redraw(); }
      if (a === 'copy') { try { await navigator.clipboard.writeText(enc()); APP.toast('✔ نُسخ الرمز، الصقه في جوال آخر'); } catch (er) { el.querySelector('#czCode').value = enc(); APP.toast('انسخ الرمز من الخانة'); } return; }
      if (a === 'dl') { const u = URL.createObjectURL(new Blob([JSON.stringify({ app: 'zad-cz', v: 1, cz: P }, null, 1)], { type: 'application/json' })), l = document.createElement('a'); l.href = u; l.download = 'zad-takhsees.json'; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 3000); return; }
      const doImport = text => { try { P = dec(text); save(); if (window.NOTIFY) NOTIFY.rescheduleAll(); APP.toast('✔ استُوردت الإعدادات'); redraw(); } catch (er) { APP.toast('تعذّر الاستيراد: ' + (er.message || 'رمز غير صالح')); } };
      if (a === 'imp') { const v = el.querySelector('#czCode').value; if (!v.trim()) return APP.toast('الصق الرمز أولاً'); return doImport(v); }
      if (a === 'impf') { const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json,text/plain'; i.onchange = async () => { const f = i.files[0]; if (f) doImport(await f.text()); }; i.click(); }
    });
  };

  window.CZ = { afterRoute: (el, name) => { highlight(); if (name === 'home') orderBlocks(el); }, apply, get: () => P };
  window.addEventListener('hashchange', highlight);
})();

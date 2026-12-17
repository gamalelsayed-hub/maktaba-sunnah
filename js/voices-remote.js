/* 🌐 الأصوات الحيّة: تسجيلات الشيخ تُقرأ من الإنترنت (GitHub Pages) فتظهر للجميع دون تحديث التطبيق.
   - الفهرس voices/index.json يربط مفتاح كل مقطع باسم ملفه ووقت تسجيله
   - الملفات تُحفظ في الجهاز بعد أول تحميل فتعمل بلا إنترنت
   - للمراجع فقط: «انشر للجميع» يرفع تسجيلاتك الجديدة إلى مجلد inbox في المستودع، وتتولى أتمتة GitHub الباقي */
(() => {
  const OWNER = 'gamalelsayed-hub', REPO = 'maktaba-sunnah';
  const BASE = (location.protocol === 'https:' && location.host.endsWith('github.io')) ? new URL('voices/', location.href.replace(/[#?].*$/, '')).href : 'https://' + OWNER + '.github.io/' + REPO + '/voices/';
  const IK = 'voices-idx', CACHE = 'voices-v1', TK = 'ghPubToken', SK = 'voicesPubAt';
  const AD = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  let idx = null, loading = null;
  const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { } return null; };
  const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);

  function load() {
    if (loading) return loading;
    loading = (async () => {
      try {
        const r = await withTimeout(fetch(BASE + 'index.json?t=' + Date.now(), { cache: 'no-store' }), 6000);
        if (!r.ok) throw new Error(r.status);
        const j = await r.json(); idx = j.items || {}; ls(IK, JSON.stringify(idx));
      } catch (e) { try { idx = JSON.parse(ls(IK) || '{}'); } catch (x) { idx = {}; } }
      return idx;
    })();
    return loading;
  }
  const urlOf = (key, e) => BASE + encodeURIComponent(e.f) + '?v=' + (e.at || 0);
  async function cache() { try { return await caches.open(CACHE); } catch (e) { return null; } }
  // يعيد Blob المقطع (من الجهاز أو من الإنترنت) أو null إن لم يوجد له تسجيل حيّ
  async function blob(key) {
    const m = idx || await withTimeout(load(), 7000).catch(() => idx || {});
    const e = m && m[key]; if (!e) return null;
    const u = urlOf(key, e), c = await cache();
    try {
      const hit = c && await c.match(u); if (hit) return await hit.blob();
      const r = await withTimeout(fetch(u), 12000); if (!r.ok) return null;
      if (c) { c.put(u, r.clone()).catch(() => { }); }
      return await r.blob();
    } catch (x) { return null; }
  }
  // تنزيل هادئ في الخلفية لما لم يُحفظ بعد، ثم حذف النسخ القديمة من المقاطع المستبدلة
  async function prefetch() {
    const m = await load(), c = await cache(); if (!c || !m) return;
    if (navigator.connection && navigator.connection.saveData) return;
    const want = Object.entries(m).map(([k, e]) => urlOf(k, e)), keep = new Set(want.map(u => new URL(u, location.href).href));
    for (const rq of await c.keys()) if (!keep.has(rq.url)) c.delete(rq).catch(() => { });
    let i = 0;
    const worker = async () => { while (i < want.length) { const u = want[i++]; try { if (!await c.match(u)) { const r = await fetch(u); if (r.ok) await c.put(u, r); } } catch (e) { } } };
    await Promise.all([worker(), worker(), worker()]);
  }

  // ---------- النشر (للمراجع فقط) ----------
  const extOf = t => /ogg/.test(t) ? 'ogg' : /mp4|aac|m4a/.test(t) ? 'm4a' : /mpeg|mp3/.test(t) ? 'mp3' : /wav/.test(t) ? 'wav' : 'webm';
  const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
  async function pending() {
    const since = +ls(SK) || 0, all = (window.LEARN && LEARN.VS) ? await LEARN.VS.all().catch(() => []) : [];
    return all.filter(r => r.blob && (r.at || 0) > since);
  }
  async function publish() {
    const tok = ls(TK); if (!tok) { APP.toast('ضع مفتاح النشر أولاً (الزر ⚙️ بجانب «انشر للجميع»)', 5000); return false; }
    const recs = await pending(); if (!recs.length) { APP.toast('كل تسجيلاتك منشورة ✔'); return false; }
    APP.toast('جارٍ رفع ' + AD(recs.length) + ' مقطعاً…', 4000);
    const enc = new TextEncoder(), files = [], items = {};
    for (const r of recs) { const f = r.key + '.' + extOf(r.type || r.blob.type || ''); items[r.key] = { f, at: r.at || Date.now(), t: r.type || r.blob.type || '' }; files.push({ name: f, data: new Uint8Array(await r.blob.arrayBuffer()) }); }
    files.push({ name: 'index.json', data: enc.encode(JSON.stringify({ app: 'maktaba-libvoice', v: 2, at: new Date().toISOString(), items })) });
    const z = DOCX.zip(files);
    const name = 'voices-' + new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19) + '.zip';
    const r = await fetch('https://api.github.com/repos/' + OWNER + '/' + REPO + '/contents/inbox/' + name, {
      method: 'PUT', headers: { Authorization: 'Bearer ' + tok, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'أصوات جديدة من المراجع (' + recs.length + ')', content: b64(new Uint8Array(await z.arrayBuffer())), branch: 'main' })
    });
    if (r.status === 201 || r.status === 200) { ls(SK, String(Math.max(...recs.map(x => x.at || 0)))); APP.toast('✔ رُفعت ' + AD(recs.length) + ' مقاطع — تظهر للناس خلال دقيقتين تقريباً', 8000); return true; }
    const msg = r.status === 401 ? 'المفتاح غير صحيح أو انتهت صلاحيته' : r.status === 403 || r.status === 404 ? 'المفتاح لا يملك صلاحية الكتابة على المستودع' : 'خطأ ' + r.status;
    APP.toast('تعذّر النشر: ' + msg, 8000); return false;
  }
  function cardHtml(n) {
    const has = !!ls(TK);
    return `<div class="card lv-pub"><b>🌐 النشر للجميع</b>
      <div class="muted" style="font-size:13px;margin:4px 0 10px">${has ? (n ? 'عندك ' + AD(n) + ' مقطعاً جديداً لم يُنشر. ' : 'كل مقاطع الأطفال والتعلّم منشورة. ') : 'ضع مفتاح النشر مرة واحدة ليظهر تسجيلك عند الناس مباشرة دون تحديث التطبيق. '}ينشر مقاطع «الأطفال والتعلّم» حالياً.</div>
      <div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn ${n ? 'primary' : ''}" data-pub>🌐 انشر للجميع${n ? ' (' + AD(n) + ')' : ''}</button><button class="btn" data-pubkey>⚙️ ${has ? 'تغيير' : 'وضع'} مفتاح النشر</button>${has ? '<button class="btn" data-pubrm>🗑️ حذف المفتاح</button>' : ''}</div>
      <details style="margin-top:8px"><summary class="muted" style="font-size:13px">كيف أحصل على المفتاح؟</summary><ol style="line-height:1.9;font-size:13px;margin:6px 0">
        <li>من GitHub: Settings ← Developer settings ← Personal access tokens ← Fine-grained tokens ← Generate new token.</li>
        <li>Repository access: Only select repositories ← اختر maktaba-sunnah فقط.</li>
        <li>Permissions ← Repository permissions ← Contents: Read and write.</li>
        <li>انسخ المفتاح والصقه هنا. يُحفظ على هذا الجهاز فقط، ولا ترسله لأحد.</li></ol></details></div>`;
  }
  async function bind(el, rerender) {
    const q = s => el.querySelector(s); if (!q('[data-pub]')) return;
    q('[data-pub]').onclick = async e => { const b = e.currentTarget; b.disabled = true; try { if (await publish()) rerender && rerender(); } catch (x) { APP.toast('تعذّر النشر: ' + (x.message || x), 7000); } finally { b.disabled = false; } };
    q('[data-pubkey]').onclick = () => { const v = prompt('الصق مفتاح النشر (يُحفظ على هذا الجهاز فقط):'); if (v && v.trim()) { ls(TK, v.trim()); APP.toast('حُفظ المفتاح ✔'); rerender && rerender(); } };
    const rm = q('[data-pubrm]'); if (rm) rm.onclick = () => { ls(TK, null); APP.toast('حُذف المفتاح'); rerender && rerender(); };
  }
  window.VOICES = { load, blob, prefetch, publish, pending, cardHtml, bind, BASE, get idx() { return idx; } };
  const boot = () => { load().then(() => prefetch()).catch(() => { }); };
  if ('requestIdleCallback' in window) requestIdleCallback(() => setTimeout(boot, 2500)); else setTimeout(boot, 4000);
})();

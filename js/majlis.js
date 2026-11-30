/* 🕌 مجلس الأسرة: سؤال الأسبوع، تحديات الأسرة، الموعد الأسبوعي، رسائل الشكر — فوق ربط الأسرة (Firestore) */
(() => {
  const V = APP.views;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const load = async () => (await DB.setting('majlis2')) || {};
  const save = async M => { await DB.setting('majlis2', M); if (window.USYNC) { try { await USYNC.stampNow(); } catch (e) { } USYNC.changed(); } };
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const kv = (M, pre) => Object.entries(M).filter(([k]) => k.startsWith(pre)).map(([k, v]) => [k.slice(pre.length), v]);

  V.majlis = async el => {
    if (!window.USYNC || !USYNC.linked()) {
      el.innerHTML = `<h1>🕌 مجلس الأسرة</h1><div class="card" style="text-align:center"><div style="font-size:36px">👨‍👩‍👧‍👦</div><b>اربط جوالات الأسرة أولاً</b><p class="muted">المجلس يعمل بين أجهزة أفراد الأسرة المرتبطة. الربط اختياري ولا يحتاج إيميلاً ولا رقماً.</p><a class="btn primary" href="#/usra">🔗 ربط الأسرة</a></div>`;
      return;
    }
    const u = await USRA.get(), mid = USYNC.myMid(), isP = USYNC.role() === 'parent';
    const nameOf = id => (u.members.find(m => m.id === id) || {}).name || 'فرد';
    const meName = mid ? nameOf(mid) : 'أحد أفراد الأسرة';
    const M = await load();
    const qs = kv(M, 'q:').sort((a, b) => b[1].t - a[1].t), q = qs[0];
    const chs = kv(M, 'c:').sort((a, b) => b[1].t - a[1].t);
    const notes = kv(M, 'n:').sort((a, b) => b[1].t - a[1].t).slice(0, 15);
    const sched = M.sched;
    const blocked = USYNC.majlisBlocked && USYNC.majlisBlocked();

    let h = `<h1>🕌 مجلس الأسرة</h1><div class="sub muted">مجلسنا الأسبوعي: سؤال وتحدٍّ وكلمة طيبة.</div>`;
    if (blocked) h += `<div class="card" style="background:#fdecea">⚠️ لم تُفعَّل صلاحية المجلس في خادم الأسرة بعد، فلن تصل بياناتك إلى الأجهزة الأخرى حتى يحدّث الوالد القواعد من لوحة Firebase.</div>`;
    if (!mid) h += `<div class="card">لتظهر إجاباتك باسمك اختر نفسك من <a href="#/usra">صفحة الأسرة</a>.</div>`;

    h += `<h2 style="margin:14px 0 6px">📅 موعد المجلس</h2><div class="card">${sched ? `<b>كل ${DAYS[sched.day]} بعد ${esc(sched.time)}</b>` : '<span class="muted">لم يُحدَّد موعد بعد.</span>'}` +
      (isP ? `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><select id="mjDay">${DAYS.map((d, i) => `<option value="${i}" ${sched && sched.day === i ? 'selected' : ''}>${d}</option>`).join('')}</select><input type="time" id="mjTime" value="${sched ? esc(sched.time) : '20:00'}"><button class="btn sm primary" id="mjSched">حفظ الموعد</button></div>` : '') + '</div>';

    h += `<h2 style="margin:14px 0 6px">❓ سؤال الأسبوع</h2>`;
    if (q) {
      const ans = kv(M, 'a:' + q[0] + ':'), mine = mid ? (M['a:' + q[0] + ':' + mid] || {}).v : '';
      h += `<div class="card"><h3>${esc(q[1].v)}</h3><div class="muted" style="font-size:13px">من ${esc(q[1].by || '')}</div>` +
        ans.map(([m, a]) => `<div style="margin-top:8px;padding:8px;background:rgba(0,0,0,.04);border-radius:10px"><b>${esc(nameOf(m))}:</b> ${esc(a.v)}</div>`).join('') +
        (mid ? `<textarea id="mjAns" rows="2" placeholder="إجابتك…" style="width:100%;margin-top:10px">${esc(mine || '')}</textarea><button class="btn primary" id="mjAnsB">${mine ? 'تعديل إجابتي' : 'إرسال إجابتي'}</button>` : '') + '</div>';
    } else h += '<div class="card muted">لم يُطرح سؤال بعد.</div>';
    if (isP) h += `<div class="card"><b>طرح سؤال جديد</b><input id="mjQ" placeholder="مثال: ما أجمل موقف في سيرة النبي ﷺ أثّر فيك هذا الأسبوع؟" style="width:100%;margin:6px 0"><button class="btn" id="mjQB">نشر السؤال</button></div>`;

    h += `<h2 style="margin:14px 0 6px">🏆 تحديات الأسرة</h2>`;
    h += chs.map(([id, c]) => {
      const prog = u.members.map(m => [m.id, (M['p:' + id + ':' + m.id] || {}).v || 0]), tot = prog.reduce((s, x) => s + x[1], 0), pct = Math.min(100, Math.round(tot * 100 / c.v.target));
      return `<div class="card"><b>${esc(c.v.title)}</b><div class="muted" style="font-size:13px">الهدف: ${c.v.target} ${esc(c.v.unit || '')} · المنجز: ${tot}</div><progress max="100" value="${pct}" style="width:100%"></progress>` +
        `<div style="margin-top:6px;font-size:14px">${prog.filter(x => x[1]).map(([m, n]) => `${esc(nameOf(m))}: ${n}`).join(' · ') || '<span class="muted">لم يبدأ أحد بعد</span>'}</div>` +
        (mid ? `<button class="btn sm primary" data-add="${id}" style="margin-top:8px">＋ أنجزت واحداً</button>` : '') + (isP ? ` <button class="btn sm" data-delc="${id}">حذف</button>` : '') + '</div>';
    }).join('') || '<div class="card muted">لا تحديات بعد.</div>';
    if (isP) h += `<div class="card"><b>تحدٍّ جديد</b><input id="mjCT" placeholder="مثال: ختمة القرآن، أو حفظ سورة الملك" style="width:100%;margin:6px 0"><div style="display:flex;gap:8px;flex-wrap:wrap"><input id="mjCN" type="number" min="1" placeholder="الهدف (عدد)" style="width:120px"><input id="mjCU" placeholder="الوحدة: جزء، آية، يوم…" style="flex:1;min-width:120px"></div><button class="btn" id="mjCB" style="margin-top:8px">إضافة التحدي</button></div>`;

    h += `<h2 style="margin:14px 0 6px">💌 كلمة شكر أو دعاء</h2><div class="card"><input id="mjN" placeholder="اكتب كلمة طيبة لأحد أفراد الأسرة…" style="width:100%"><button class="btn" id="mjNB" style="margin-top:8px">إرسال</button></div>` +
      notes.map(([id, n]) => `<div class="card" style="margin:6px 0"><span>${esc(n.v)}</span><div class="muted" style="font-size:12px">— ${esc(n.by || '')}</div></div>`).join('');
    el.innerHTML = h;

    const val = id => (el.querySelector('#' + id) || {}).value || '';
    const go = async fn => { const M2 = await load(); await fn(M2); await save(M2); APP.rerender(); };
    const on = (id, f) => { const b = el.querySelector('#' + id); if (b) b.onclick = f; };
    on('mjSched', () => go(m => { m.sched = { v: 1, day: +val('mjDay'), time: val('mjTime') || '20:00', t: Date.now() }; }));
    on('mjQB', () => { const t = val('mjQ').trim(); if (t) go(m => { m['q:' + uid()] = { v: t, by: meName, t: Date.now() }; }); });
    on('mjAnsB', () => { const t = val('mjAns').trim(); if (t && q) go(m => { m['a:' + q[0] + ':' + mid] = { v: t, t: Date.now() }; }); });
    on('mjCB', () => { const t = val('mjCT').trim(), n = +val('mjCN'); if (t && n > 0) go(m => { m['c:' + uid()] = { v: { title: t, target: n, unit: val('mjCU').trim() }, t: Date.now() }; }); });
    on('mjNB', () => { const t = val('mjN').trim(); if (t) go(m => { m['n:' + uid()] = { v: t, by: meName, t: Date.now() }; }); });
    el.querySelectorAll('[data-add]').forEach(b => b.onclick = () => go(m => { const k = 'p:' + b.dataset.add + ':' + mid; m[k] = { v: ((m[k] || {}).v || 0) + 1, t: Date.now() }; }));
    el.querySelectorAll('[data-delc]').forEach(b => b.onclick = () => { if (confirm('حذف هذا التحدي؟')) go(m => { delete m['c:' + b.dataset.delc]; Object.keys(m).filter(k => k.startsWith('p:' + b.dataset.delc + ':')).forEach(k => delete m[k]); }); });
  };

  /* تذكير بموعد المجلس قبله بساعة */
  if (window.NOTIFY) NOTIFY.register('majlis', async () => {
    const M = await load(), s = M.sched; if (!s || !window.USYNC || !USYNC.linked()) return [];
    const [hh, mm] = String(s.time || '20:00').split(':').map(Number), out = [], now = new Date();
    for (let i = 0; i < 14; i++) { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, hh - 1, mm || 0); if (d.getDay() === s.day && d > now) out.push({ title: '🕌 مجلس الأسرة بعد ساعة', body: 'لا تنسَ سؤال الأسبوع وتحدّي الأسرة.', at: d, channel: 'reminders', route: '#/majlis' }); }
    return out;
  });
})();

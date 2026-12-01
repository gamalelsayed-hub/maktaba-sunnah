// 📝 ملاحظات القرّاء على النصوص: تُرسل إلى Firebase (مجموعة notes: إنشاء فقط، لا قراءة لغير صاحب المشروع)
(() => {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const LIMIT = 8, KEY = 'notes-sent';
  const today = () => new Date().toISOString().slice(0, 10);
  const sentToday = () => { try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); return o.d === today() ? o.n : 0; } catch (e) { return 0; } };
  const bump = () => { try { localStorage.setItem(KEY, JSON.stringify({ d: today(), n: sentToday() + 1 })); } catch (e) { } };
  const rid = () => { const a = new Uint8Array(10); crypto.getRandomValues(a); return [...a].map(x => 'abcdefghijklmnopqrstuvwxyz0123456789'[x % 36]).join(''); };
  const S = v => ({ stringValue: String(v) });
  async function send(f) {
    if (!window.USYNC || !USYNC.token) throw new Error('no-sync');
    const a = await USYNC.token();
    const r = await fetch(USYNC.FS + '/notes?documentId=' + rid(), { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + a.id }, body: JSON.stringify({ fields: { item: S(f.item), book: S(f.book), title: S(f.title), kind: S(f.kind), text: S(f.text), quote: S(f.quote), t: S(new Date().toISOString()) } }) });
    if (!r.ok) throw new Error('http ' + r.status);
  }
  function plain(it) { const t = it && (it.text || it.ar || it.body || ''); return typeof t === 'string' ? t.replace(/\s+/g, ' ').trim() : ''; }
  function open(it) {
    if (!it) return;
    const title = APP.titleOf(it), quote0 = plain(it).slice(0, 160);
    const left = LIMIT - sentToday();
    APP.modal(`<h2 style="margin-top:0">📝 ملاحظة على النص</h2>
      <div class="muted" style="font-size:13px;margin-bottom:8px">${esc(title)}</div>
      <label class="muted">نوع الملاحظة</label>
      <select id="ntKind"><option>خطأ في النص (كلمة أو حرف)</option><option>خطأ علمي</option><option>اقتراح</option><option>أخرى</option></select>
      <label class="muted">الجملة أو الكلمة المقصودة (اختياري)</label>
      <input id="ntQuote" maxlength="200" placeholder="الصق الكلمة أو الجملة هنا" style="width:100%">
      <label class="muted">ملاحظتك</label>
      <textarea id="ntText" maxlength="800" style="min-height:110px" placeholder="اكتب ما لاحظته، والصواب إن كنت تعرفه"></textarea>
      <div class="muted" style="font-size:12px;margin:6px 0">تُرسل الملاحظة دون أي بيانات شخصية، ولا يراها غيري. المتبقي لك اليوم: ${left}.</div>
      <div class="row"><button class="btn primary" id="ntGo">إرسال</button><button class="btn" id="ntCopy">نسخ</button><button class="btn" id="ntX">إلغاء</button></div>`, b => {
      const val = () => ({ item: it.id, book: it.bookId || '', title: title.slice(0, 200), kind: b.querySelector('#ntKind').value, quote: (b.querySelector('#ntQuote').value || '').trim().slice(0, 200) || quote0, text: b.querySelector('#ntText').value.trim().slice(0, 800) });
      b.querySelector('#ntX').onclick = () => $close();
      const $close = () => document.getElementById('modal').classList.add('hidden');
      b.querySelector('#ntCopy').onclick = () => { const v = val(); APP.copy(`ملاحظة على: ${v.title}\n[${v.kind}]\n«${v.quote}»\n${v.text}`); };
      b.querySelector('#ntGo').onclick = async () => {
        const v = val(); if (v.text.length < 3) return APP.toast('اكتب ملاحظتك أولاً');
        if (sentToday() >= LIMIT) return APP.toast('بلغت حدّ اليوم، جزاك الله خيراً، حاول غداً');
        const btn = b.querySelector('#ntGo'); btn.disabled = true; btn.textContent = 'جارٍ الإرسال…';
        try { await send(v); bump(); $close(); APP.toast('وصلت ملاحظتك، جزاك الله خيراً 🌿', 4000); }
        catch (e) { btn.disabled = false; btn.textContent = 'إرسال'; APP.toast('تعذّر الإرسال الآن (تحقق من الاتصال)، يمكنك نسخها وإرسالها لنا', 5000); }
      };
    });
  }
  window.NOTES = { open };
})();

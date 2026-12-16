"""اختبار: (١) إعادة مقاطع الأطفال التائهة في مخزن الكتب إلى مخزن الأطفال، واستيراد ملف تصدير يحوي مفاتيح الأطفال
(٢) سحب أيقونة التمرير التلقائي وحفظ موضعها دون تشغيل التمرير. التشغيل من جذر المستودع."""
import functools, http.server, os, socketserver, sys, threading, time
from playwright.sync_api import sync_playwright
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); PORT = 8804
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
socketserver.TCPServer.allow_reuse_address = True
srv = socketserver.TCPServer(('127.0.0.1', PORT), functools.partial(Q, directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start()
ok = True
def check(c, m):
    global ok
    if not c: ok = False; print('FAIL:', m)
with sync_playwright() as p:
    b = p.chromium.launch(); ctx = b.new_context(viewport={'width': 390, 'height': 800}, has_touch=False); pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    pg.goto(f'http://127.0.0.1:{PORT}/index.html')
    for _ in range(120):
        if pg.evaluate("!!(window.LIBVOICE && window.LEARN && LEARN.clips && window.APP && APP.state)"): break
        time.sleep(1)
    for _ in range(90):
        if pg.evaluate("Object.keys(APP.state.books||{}).length>0"): break
        time.sleep(1)
    try: pg.wait_for_selector('#modal [data-p=aam]', timeout=6000); pg.click('#modal [data-p=aam]'); time.sleep(0.8)
    except Exception: pass
    keys = pg.evaluate("LEARN.clips().slice(0,3).map(c=>c.key)"); check(len(keys) == 3, 'لا مفاتيح أطفال')
    # ---- (١) إصلاح التائه
    pg.evaluate("""async ks => { const V = LIBVOICE._int.VS;
      for (const k of ks) await V.put({ id:k, bookId:k, blob:new Blob(['x'+k],{type:'audio/webm'}), type:'audio/webm', sec:0, at:Date.now(), exp:0 });
      await V.put({ id:'real:1', bookId:'real', blob:new Blob(['r'],{type:'audio/webm'}), type:'audio/webm', sec:0, at:Date.now(), exp:0 });
      APP.state.reviewerUnlocked = true; }""", keys)
    pg.evaluate("location.hash='#/voicerec'"); time.sleep(3)
    if os.environ.get('DBG'): print('TXT', pg.evaluate("document.querySelector('#view, main, #app')?.innerText?.slice(0,300)"), pg.evaluate("location.hash"))
    res = pg.evaluate("""async ks => { const all = await LIBVOICE._int.VS.every(); const lk = await LEARN.VS.keys();
      return { left: all.map(r=>r.id), kids: ks.filter(k=>lk.includes(k)).length }; }""", keys)
    check(res['kids'] == 3, f"لم تُنقل مقاطع الأطفال {res}"); check(res['left'] == ['real:1'], f"بقي في مخزن الكتب {res['left']}")
    # ---- استيراد ملف يحوي مفاتيح أطفال ومقطع كتاب عادي
    imp = pg.evaluate("""async () => { const k = LEARN.clips()[5].key, enc = new TextEncoder();
      const z = DOCX.zip([{ name: k + '.webm', data: enc.encode('kid') }, { name: 'bk_1.webm', data: enc.encode('bk') },
        { name: 'index.json', data: enc.encode(JSON.stringify({ app: 'maktaba-libvoice', v: 2, items: { [k]: { f: k + '.webm', b: k, s: 0, at: 5, t: 'audio/webm' }, 'bk:1': { f: 'bk_1.webm', b: 'bk', s: 0, at: 5, t: 'audio/webm' } } })) }]);
      const r = await LIBVOICE.importFiles([new File([z], 'x.zip')]);
      return { r, inKids: (await LEARN.VS.keys()).includes(k), inBooks: (await LIBVOICE._int.VS.every()).map(x => x.id) }; }""")
    check(imp['r']['added'] == 2 and imp['inKids'] and 'bk:1' in imp['inBooks'] and len(imp['inBooks']) == 2, f'توجيه الاستيراد خاطئ {imp}')
    # ---- (٢) سحب الأيقونة
    pg.evaluate("location.hash='#/settings'"); time.sleep(1.5)
    pg.evaluate("const d=document.createElement('div'); d.style.height='4000px'; document.body.appendChild(d)"); time.sleep(2.2)
    pg.wait_for_selector('#asBox .as-main', state='visible', timeout=8000)
    r0 = pg.evaluate("(()=>{const r=document.querySelector('#asBox .as-main').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()")
    pg.mouse.move(*r0); pg.mouse.down(); pg.mouse.move(r0[0]+20, r0[1]-60, steps=4); pg.mouse.move(r0[0]+60, r0[1]-200, steps=6); pg.mouse.up(); time.sleep(0.5)
    r1 = pg.evaluate("(()=>{const r=document.querySelector('#asBox .as-main').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()")
    check(abs(r1[1] - r0[1]) > 100, f'الأيقونة لم تتحرك {r0} {r1}')
    check(not pg.evaluate("AUTOREAD.on"), 'السحب شغّل التمرير')
    check(pg.evaluate("!!localStorage.getItem('auto-read-pos')"), 'الموضع لم يُحفظ')
    time.sleep(0.6); pg.mouse.click(*r1); time.sleep(0.4)
    check(pg.evaluate("AUTOREAD.on"), 'النقرة العادية لا تشغّل التمرير'); pg.evaluate("AUTOREAD.stop()")
    pg.reload(); time.sleep(3); pg.evaluate("location.hash='#/settings'"); time.sleep(1)
    pg.evaluate("const d=document.createElement('div'); d.style.height='4000px'; document.body.appendChild(d)"); time.sleep(2.2)
    r2 = pg.evaluate("(()=>{const r=document.querySelector('#asBox .as-main').getBoundingClientRect();return [r.x,r.y]})()")
    check(abs(r2[1] - (r1[1] - 23)) < 6, f'الموضع لم يُستعد بعد إعادة التحميل {r1} {r2}')
    check(not errs, f'أخطاء {errs[:2]}'); b.close()
srv.shutdown(); print('PASS' if ok else 'FAILED'); sys.exit(0 if ok else 1)

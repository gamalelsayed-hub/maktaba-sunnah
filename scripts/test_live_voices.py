"""اختبار الأصوات الحيّة: (١) تشغيل مقطع من فهرس الإنترنت بدل المرفق (٢) نشر تسجيل جديد من زر المراجع إلى inbox.
التشغيل من جذر المستودع: python3 scripts/test_live_voices.py"""
import base64, functools, http.server, json, os, socketserver, sys, threading, time, zipfile, io
from playwright.sync_api import sync_playwright
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); PORT = 8822
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
socketserver.TCPServer.allow_reuse_address = True
srv = socketserver.TCPServer(('127.0.0.1', PORT), functools.partial(Q, directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start()
ok = True
def check(c, m):
    global ok
    if not c: ok = False; print('FAIL:', m)
audio = open(os.path.join(ROOT, 'audio/learn/h0a.m4a'), 'rb').read()
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 800}); errs = []; fetched = []; puts = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    def voices(route):
        u = route.request.url; fetched.append(u)
        if 'index.json' in u: route.fulfill(status=200, content_type='application/json', headers={'access-control-allow-origin': '*'}, body=json.dumps({'v': 1, 'items': {'h0b': {'f': 'h0b.m4a', 'at': 7}}}))
        else: route.fulfill(status=200, content_type='audio/mp4', headers={'access-control-allow-origin': '*'}, body=audio)
    pg.route('**/gamalelsayed-hub.github.io/maktaba-sunnah/voices/**', voices)
    def api(route):
        if route.request.method == 'PUT': puts.append((route.request.url, route.request.headers.get('authorization'), route.request.post_data)); route.fulfill(status=201, content_type='application/json', headers={'access-control-allow-origin': '*'}, body='{}')
        else: route.fulfill(status=200, headers={'access-control-allow-origin': '*'}, body='{}')
    pg.route('https://api.github.com/**', api)
    pg.goto(f'http://127.0.0.1:{PORT}/index.html')
    for _ in range(100):
        if pg.evaluate("!!(window.VOICES&&window.LEARN&&LEARN.say&&window.APP&&APP.state)"): break
        time.sleep(1)
    for _ in range(90):
        if pg.evaluate("Object.keys(APP.state.books||{}).length>0"): break
        time.sleep(1)
    try: pg.wait_for_selector('#modal [data-p=aam]', timeout=6000); pg.click('#modal [data-p=aam]'); time.sleep(0.8)
    except Exception: pass
    # (١) التشغيل الحيّ
    idx = pg.evaluate("VOICES.load().then(i => Object.keys(i))"); check(idx == ['h0b'], f'الفهرس {idx}')
    bl = pg.evaluate("VOICES.blob('h0b').then(b => b ? b.size : 0)"); check(bl == len(audio), f'حجم المقطع {bl}')
    check(pg.evaluate("VOICES.blob('zzz').then(b => b === null)"), 'مقطع غير موجود يجب أن يعطي null')
    n1 = len([u for u in fetched if u.endswith('.m4a') or '.m4a?' in u]); pg.evaluate("VOICES.blob('h0b')"); time.sleep(0.5)
    check(len([u for u in fetched if '.m4a' in u]) == n1, 'المقطع لم يُحفظ على الجهاز بعد أول تحميل')
    # (٢) النشر
    pg.evaluate("""async () => { await LEARN.VS.put('h0c', new Blob(['abc'], { type: 'audio/webm' })); localStorage.removeItem('voicesPubAt'); localStorage.setItem('ghPubToken', 'TESTTOKEN'); }""")
    check(pg.evaluate("VOICES.pending().then(a => a.some(r => r.key === 'h0c'))"), 'المقطع الجديد لا يظهر كغير منشور')
    r = pg.evaluate("VOICES.publish()"); check(r is True, 'النشر لم ينجح')
    check(len(puts) == 1 and '/contents/inbox/voices-' in puts[0][0] and puts[0][1] == 'Bearer TESTTOKEN', f'طلب النشر {puts[:1]}')
    if puts:
        body = json.loads(puts[0][2]); z = zipfile.ZipFile(io.BytesIO(base64.b64decode(body['content'])))
        ix = json.loads(z.read('index.json')); check('h0c' in ix['items'] and 'h0c.webm' in z.namelist(), f'محتوى الملف {list(ix["items"])}'); check(body['branch'] == 'main', 'الفرع')
    check(pg.evaluate("VOICES.pending().then(a => a.length === 0)"), 'بعد النشر يجب ألا يبقى شيء معلّق')
    # الواجهة: البطاقة تظهر للمراجع
    pg.evaluate("APP.state.reviewerUnlocked = true; location.hash = '#/voicerec'"); time.sleep(3)
    check(pg.evaluate("!!document.querySelector('[data-pub]')"), 'زر انشر للجميع لا يظهر')
    pg.evaluate("localStorage.removeItem('ghPubToken')")
    check(not errs, f'أخطاء {errs[:2]}'); b.close()
srv.shutdown(); print('PASS' if ok else 'FAILED'); sys.exit(0 if ok else 1)

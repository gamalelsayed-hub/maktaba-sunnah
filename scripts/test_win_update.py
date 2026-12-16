"""اختبار زر فحص التحديث في نسخة ويندوز: يحاكي واجهة Electron (window.desktop) ويتحقق من النافذة ورسالة آخر نسخة.
التشغيل من جذر المستودع: python3 scripts/test_win_update.py  (يحتاج playwright وchromium)"""
import functools, http.server, os, socketserver, sys, threading, time
from playwright.sync_api import sync_playwright
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
PORT = 8808
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(('127.0.0.1', PORT), functools.partial(Q, directory=ROOT)); srv.allow_reuse_address = True
threading.Thread(target=srv.serve_forever, daemon=True).start()
STUB = """window.__opened=[];window.desktop={isDesktop:true,version:async()=>window.__ver,
 latestRelease:async()=>[{name:'maktaba-sunnah-setup-1.62.45.exe',url:'https://github.com/gamalelsayed-hub/maktaba-sunnah/releases/download/windows-latest/maktaba-sunnah-setup-1.62.45.exe',size:90e6},
                         {name:'maktaba-sunnah-setup-1.62.46.exe',url:'https://github.com/gamalelsayed-hub/maktaba-sunnah/releases/download/windows-latest/maktaba-sunnah-setup-1.62.46.exe',size:91e6}],
 openExternal:async u=>{window.__opened.push(u)},fetchText:async()=>'',fetchBin:async()=>new Uint8Array()};window.__ver='1.62.45';"""
ok = True
def check(c, msg):
    global ok
    if not c: ok = False; print('FAIL:', msg)
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:200])); pg.add_init_script(STUB)
    pg.goto(f'http://127.0.0.1:{PORT}/index.html#/settings')
    for _ in range(120):
        if pg.evaluate("!!(window.UPDATER && window.DB && window.APP)"): break
        time.sleep(1)
    for _ in range(90):
        if pg.evaluate("Object.keys(APP.state.books||{}).length>0"): break
        time.sleep(1)
    time.sleep(1.5)
    check(pg.evaluate("UPDATER.desk && UPDATER.can"), 'UPDATER لا يتعرف على ويندوز')
    try:
        pg.wait_for_selector('#modal [data-p=aam]', timeout=8000); pg.click('#modal [data-p=aam]'); time.sleep(0.8)
    except Exception: pass   # نافذة اختيار نوع العرض عند أول فتح
    pg.evaluate("location.hash='#/settings'"); pg.wait_for_selector('#chkUp', timeout=15000)
    check('1.62.45' in (pg.text_content('#appVer') or '') or pg.wait_for_function("document.querySelector('#appVer').textContent.includes('1.62.45')") is not None, 'رقم النسخة الحالية لا يظهر')
    # الفحص اليومي التلقائي قد يعرض النافذة وحده؛ وإلا نضغط الزر يدوياً
    try: pg.wait_for_selector('#upGo', timeout=4000)
    except Exception: pg.click('#chkUp', timeout=8000); pg.wait_for_selector('#upGo', timeout=10000)
    txt = pg.evaluate("document.body.innerText")
    check('1.62.46' in txt and 'Windows protected your PC' in txt, 'نافذة النسخة الجديدة ناقصة')
    pg.click('#upGo'); time.sleep(0.5)
    opened = pg.evaluate("window.__opened")
    check(opened == ['https://github.com/gamalelsayed-hub/maktaba-sunnah/releases/download/windows-latest/maktaba-sunnah-setup-1.62.46.exe'], f'رابط التنزيل غير صحيح {opened}')
    pg.evaluate("window.__ver='1.62.46'"); pg.evaluate("UPDATER.check(true)"); time.sleep(1.5)
    check('لديك آخر نسخة' in pg.evaluate("document.body.innerText"), 'رسالة «لديك آخر نسخة» لا تظهر')
    check(not errs, f'أخطاء صفحة {errs[:2]}')
    b.close()
srv.shutdown(); print('PASS' if ok else 'FAILED'); sys.exit(0 if ok else 1)

"""اختبار التشغيل المتصل بلا فواصل: يولّد آيات صوتية فيها صمت في النهاية ويقيس زمن الانتقال في الوضعين.
التشغيل من جذر المستودع: python3 scripts/test_gapless.py  (يحتاج playwright وchromium)"""
import io, math, struct, threading, time, wave, http.server, socketserver, functools, os, sys
from playwright.sync_api import sync_playwright
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SR = 22050

def wav(tone, silence):
    n = int(SR * tone); buf = io.BytesIO(); w = wave.open(buf, 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    fr = b''.join(struct.pack('<h', int(12000 * math.sin(2 * math.pi * 440 * i / SR) * (1 if i < n - 200 else (n - i) / 200))) for i in range(n))
    w.writeframes(fr + b'\x00\x00' * int(SR * silence)); w.close(); return buf.getvalue()

A, C = wav(2.0, 1.5), wav(2.0, 0.0)           # آية بصمت طويل في آخرها، وآية بلا صمت
PORT = 8791
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(('127.0.0.1', PORT), functools.partial(Q, directory=ROOT)); srv.allow_reuse_address = True
threading.Thread(target=srv.serve_forever, daemon=True).start()

def route(r):
    u = r.request.url
    if 'everyayah.com' in u:
        a = int(u.split('/')[-1][3:6])
        r.fulfill(status=200, body=C if a >= 3 else A, headers={'content-type': 'audio/wav', 'access-control-allow-origin': '*'})
    else: r.continue_()

def run(mode, pg):
    pg.evaluate("QA.stop()"); pg.evaluate("m=>DB.setting('gapless',m)", mode)
    pg.evaluate("QA.play([[2,1],[2,2],[2,3]],{reciter:'husary',noBasmala:true})")
    t0, last, ev = time.time(), -1, []
    while time.time() - t0 < 10:
        i = pg.evaluate("QA.P.i")
        if i != last: ev.append(round(time.time() - t0, 2)); last = i
        time.sleep(0.03)
    return ev

ok = True
with sync_playwright() as p:
    b = p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required']); pg = b.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:200])); pg.route('**/*', route)
    pg.goto(f'http://127.0.0.1:{PORT}/index.html')
    for _ in range(120):
        if pg.evaluate("!!(window.QA && window.DB && window.APP && QA.silenceTail)"): break
        time.sleep(1)
    u = pg.evaluate("""()=>{const f=(n,t)=>{const a=new Float32Array(n);for(let i=0;i<t;i++)a[i]=0.5*Math.sin(i/5);return a};
      return [QA.silenceTail([f(3000,2000)],1000),QA.silenceTail([f(3000,3000)],1000),QA.silenceTail([f(3000,0)],1000)]}""")
    print('silenceTail', u)
    if not (abs(u[0] - 2.12) < 0.05 and u[1] == 0 and u[2] == 0): ok = False; print('FAIL: silenceTail')
    on, off = run('on', pg), run('off', pg)
    print('متصل:', on, ' آية بآية:', off)
    d_on, d_off = on[2] - on[0] if len(on) > 2 else 99, off[2] - off[0] if len(off) > 2 else 99
    if not (len(on) == 3 and len(off) == 3 and d_on < d_off - 2.0): ok = False; print('FAIL: الوضع المتصل لم يقصّ الصمت')
    if errs: ok = False; print('FAIL: page errors', errs[:3])
    b.close()
srv.shutdown()
print('PASS' if ok else 'FAILED'); sys.exit(0 if ok else 1)

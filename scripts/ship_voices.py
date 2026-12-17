#!/usr/bin/env python3
"""تحويل ملفات «نسخة كاملة» المصدَّرة من التطبيق إلى أصوات مرفقة مع التطبيق (مقاطع الأطفال والتعلّم).
الاستعمال من جذر المستودع:   python3 scripts/ship_voices.py [--remote] ملف1.zip [ملف2.zip ...]
- الوضع العادي: أصوات مرفقة داخل التطبيق (audio/learn/ + index.js) وتحتاج إصداراً جديداً
- وضع --remote: أصوات حيّة تُقرأ من الإنترنت (voices/ + index.json) فتظهر للجميع دون إصدار جديد
- يفك كل ملف، ويحوّل كل مقطع إلى m4a صغير (يعمل على أندرويد وآيفون والويب) داخل audio/learn/
- يدمج النتيجة في audio/learn/index.js (الأحدث يغلب عند تكرار المفتاح)
- يتجاهل أي مقطع ليس من مفاتيح الأطفال (إن توفّر ملف js/learn-data.js تُقرأ المفاتيح منه)
يحتاج ffmpeg."""
import json, os, re, subprocess, sys, tempfile, zipfile
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
REMOTE = '--remote' in sys.argv
IDX = os.path.join(ROOT, 'voices', 'index.json') if REMOTE else os.path.join(ROOT, 'audio', 'learn', 'index.js')
OUT = os.path.join(ROOT, 'voices') if REMOTE else os.path.join(ROOT, 'audio', 'learn')
def load_map():
    if REMOTE:
        try: return json.load(open(IDX, encoding='utf-8')).get('items', {})
        except Exception: return {}
    try: return json.loads(re.search(r'LEARN_AUDIO = (\{.*\});', open(IDX, encoding='utf-8').read(), re.S).group(1))
    except Exception: return {}
def main(zips):
    m = load_map(); added = 0; best = {}
    for zp in zips:
        z = zipfile.ZipFile(zp)
        idx = json.loads(z.read('index.json'))
        items = idx.get('items') or {k: {'f': f, 'at': 0} for k, f in (idx.get('files') or {}).items()}
        for k, v in items.items():
            if not re.fullmatch(r'[\w.-]+', k): print('تخطّي مفتاح غير صالح', k); continue
            if v.get('at', 0) < best.get(k, (-1,))[0]: continue
            best[k] = (v.get('at', 0), z, v['f'])
    os.makedirs(OUT, exist_ok=True)
    with tempfile.TemporaryDirectory() as td:
        for k, (_, z, f) in sorted(best.items()):
            src = os.path.join(td, os.path.basename(f)); open(src, 'wb').write(z.read(f))
            out = os.path.join(OUT, k + '.m4a')
            r = subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', src, '-vn', '-ac', '1', '-ar', '32000', '-c:a', 'aac', '-b:a', '48k', '-movflags', '+faststart', out], capture_output=True, text=True)
            if r.returncode or not os.path.getsize(out): print('فشل تحويل', k, r.stderr[:120]); continue
            m[k] = {'f': k + '.m4a', 'at': best[k][0]} if REMOTE else k + '.m4a'; added += 1
    if REMOTE:
        json.dump({'v': 1, 'items': m}, open(IDX, 'w', encoding='utf-8'), ensure_ascii=False, sort_keys=True, indent=0); print('تم:', added, 'مقطعاً، المجموع', len(m)); return
    js = '/* التسجيلات البشرية المرفقة مع التطبيق: المفتاح ← اسم الملف داخل audio/learn/ (يُولَّد بـ scripts/ship_voices.py) */\nwindow.LEARN_AUDIO = ' + json.dumps(m, ensure_ascii=False, sort_keys=True, indent=0) + ';\n'
    open(IDX, 'w', encoding='utf-8').write(js); print('تم:', added, 'مقطعاً، المجموع', len(m))
if __name__ == '__main__':
    if len(sys.argv) < 2: sys.exit(__doc__)
    main([a for a in sys.argv[1:] if a != '--remote'])

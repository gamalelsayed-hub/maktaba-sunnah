#!/usr/bin/env python3
"""تصحيح أخطاء استخراج آلية مؤكدة السياق في كل كتب data/book-*.js (إصلاحات محافظة فقط).
python3 scripts/fix_books_text.py [--dry]   — يحدّث packVersion وdata/manifest.js للكتب المتغيّرة."""
import json, os, re, glob, hashlib, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DRY = '--dry' in sys.argv
AR = r'[ء-ي]'
PRE = r'(?:صلى|صلي|رسول|رضى|رضي|رحمه|عبد|لعن|إلا|الا|أن|إن|قال|عند|ذكر|وقال|فقال|بإذن|توفيق|بعون)'
NXT = r'(?:تعالى|عز وجل|عليه|عنه|عنهم|عنها|عنهما|سبحانه|جل|وحده|ورسوله|أعلم|رحمه|إلى)'
RULES = [
    (re.compile(rf'(?<!{AR})({PRE}) اله(?!{AR})'), r'\1 الله'),
    (re.compile(rf'(?<!{AR})اله (?={NXT}(?!{AR}))'), 'الله '),
    (re.compile(r'(صلى|صلي|صلّى) (الله|اله) عليه سلم'), r'\1 الله عليه وسلم'),
    (re.compile(r'(?<!و)\bعليه سلم(?!{AR})'.replace('{AR}', AR)), 'عليه وسلم'),
]
mp = os.path.join(ROOT, 'data', 'manifest.js'); man = open(mp, encoding='utf-8').read(); chg = {}
for f in sorted(glob.glob(os.path.join(ROOT, 'data', 'book-*.js'))):
    s = open(f, encoding='utf-8').read()
    try: P = json.loads(s[s.index('=') + 1:].strip().rstrip(';'))
    except Exception: continue
    n = 0
    for it in P['items']:
        t = it.get('text')
        if not t: continue
        for rx, rep in RULES:
            t, k = rx.subn(rep, t); n += k
        it['text'] = t
    if not n: continue
    book = P['book']; bid = book['id']; chg[bid] = n
    if DRY: continue
    book.pop('packVersion', None)
    body = json.dumps({'book': book, 'items': P['items']}, ensure_ascii=False, separators=(',', ':'))
    book['packVersion'] = hashlib.sha1(body.encode()).hexdigest()[:12]
    open(f, 'w', encoding='utf-8').write('window.PACK=' + json.dumps(P, ensure_ascii=False, separators=(',', ':')) + ';')
    size = os.path.getsize(f)
    man, c = re.subn(rf'("id": "{re.escape(bid)}",.*?"size": )\d+(,\s*"version": ")[0-9a-f]+', lambda x: f'{x.group(1)}{size}{x.group(2)}{book["packVersion"]}', man, count=1, flags=re.S)
    if not c: print('manifest entry not found', bid)
if not DRY: open(mp, 'w', encoding='utf-8').write(man)
print(sum(chg.values()), 'تصحيحاً في', len(chg), 'كتاباً'); print(chg)

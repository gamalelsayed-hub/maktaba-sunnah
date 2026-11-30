#!/usr/bin/env python3
"""تصحيح أخطاء الاستخراج الآلي الظاهرة في نص «الجامع لأحكام القرآن» (OpenITI/الشاملة).
تصحيحات مؤكدة فقط؛ كل مواضع الفراغ (【....】) تُوسم «سقط في المصدر». تُحدِّث packVersion والمانيفست.
تشغيل: python3 scripts/fix_qurtubi_text.py"""
import json, os, re, hashlib
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = os.path.join(ROOT, 'data', 'book-tafsir-qurtubi.js')
s = open(P, encoding='utf-8').read()
pack = json.loads(s[s.index('=') + 1:].strip().rstrip(';'))
AR = r'[ء-ي]'
WORD = [  # (نمط, بديل) على مستوى الكلمة
    (rf'(?<!{AR})اله(?!{AR})', 'الله'),
    (r'الله عليه سلم', 'الله عليه وسلم'),
    (r'قول ماك،', 'قول مالك،'),
    (r'قال سيعد:', 'قال سعيد:'),
    (r'الشعبي ولأعمش', 'الشعبي والأعمش'),
    (r'بال اسم', 'بلا اسم'),
    (r'لااشتقاق', 'لا اشتقاق'),
    (r'منخلقه', 'من خلقه'),
    (r'لأفي أول قراءة', 'لا في أول قراءة'),
    (r'يستفتحون ب الحمد', 'يستفتحون بالحمد'),
    (r'وقال مرة ف\. ض إلى عبدي', 'وقال مرة فوض إلى عبدي'),
    (r'ديوان شعر فر\. ى مجالد', 'ديوان شعر فروى مجالد'),
    (r'واحد ق\. لي الشافعي', 'واحد قولي الشافعي'),
    (r'【\.{3,}】', '【…سقط في المصدر…】'),
]
log = {}
for it in pack['items']:
    t = it.get('text', '')
    for pat, rep in WORD:
        t, n = re.subn(pat, rep, t)
        if n: log[pat] = log.get(pat, 0) + n
    it['text'] = t
book = pack['book']; book.pop('packVersion', None)
body = json.dumps({'book': book, 'items': pack['items']}, ensure_ascii=False, separators=(',', ':'))
book['packVersion'] = hashlib.sha1(body.encode()).hexdigest()[:12]
out = 'window.PACK=' + json.dumps(pack, ensure_ascii=False, separators=(',', ':')) + ';'
open(P, 'w', encoding='utf-8').write(out)
size = os.path.getsize(P)
for mp in [os.path.join(ROOT, 'data', 'manifest.js')]:
    m = open(mp, encoding='utf-8').read()
    m = re.sub(r'("id": "tafsir-qurtubi",.*?"size": )\d+(,\s*"version": ")[0-9a-f]+', lambda x: f'{x.group(1)}{size}{x.group(2)}{book["packVersion"]}', m, count=1, flags=re.S)
    open(mp, 'w', encoding='utf-8').write(m)
print(log, size, book['packVersion'])

#!/usr/bin/env python3
"""فحص الكلمات النادرة (ظهرت مرة واحدة في الكتاب) الشبيهة بكلمة شائعة بحرف ناقص/زائد/مبدَّل؛ يكتب CSV للمراجعة.
python3 scripts/audit_rare_tokens.py out.csv [cap_per_book]"""
import json, re, glob, os, sys, csv, collections
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = sys.argv[1]; CAP = int(sys.argv[2]) if len(sys.argv) > 2 else 25
AR = r'[ء-ي]'; tok = re.compile(AR + '{4,}')
STRIP = re.compile(r'[ً-ْـ]')
rows = []
CONF = [set(g) for g in ['بتثنيئ', 'جحخ', 'دذ', 'رز', 'سش', 'صض', 'طظ', 'عغ', 'فق', 'هة', 'يى', 'ال', 'نل', 'مو', 'كل']]
def confusable(a, b): return any(a in g and b in g for g in CONF)
for f in sorted(glob.glob(os.path.join(ROOT, 'data', 'book-*.js'))):
    s = open(f, encoding='utf-8').read()
    try: P = json.loads(s[s.index('=') + 1:].strip().rstrip(';'))
    except Exception: continue
    T = '\n'.join((i.get('text') or '') for i in P['items'])
    if len(T) < 100000: continue
    F = collections.Counter(tok.findall(STRIP.sub('', T)))
    freq = {w: c for w, c in F.items() if c >= 150}
    dele, wild = {}, {}
    for w, c in freq.items():
        if len(w) > 14: continue
        for i in range(len(w)):
            dele.setdefault(w[:i] + w[i + 1:], []).append(w)
            wild.setdefault(w[:i] + '*' + w[i + 1:], []).append(w)
    cand = []
    for t, c in F.items():
        if c != 1 or len(t) > 14: continue
        best = None
        for w in dele.get(t, ()):  # ناقص حرفاً
            if len(w) >= 5: best = ('ناقص حرف', w, freq[w])
        if not best:
            for i in range(len(t)):
                for w in wild.get(t[:i] + '*' + t[i + 1:], ()):
                    if w != t and len(w) >= 5 and confusable(t[i], w[i]) and (not best or freq[w] > best[2]): best = ('حرف مبدّل', w, freq[w])
                if 0 < i < len(t) - 1 and len(t) > 5 and t[:i] + t[i + 1:] in freq: best = best or ('حرف زائد', t[:i] + t[i + 1:], freq[t[:i] + t[i + 1:]])
        if best: cand.append((best[2], t, best))
    cand.sort(reverse=True)
    for fr, t, b in cand[:CAP]:
        i0 = T.find(t)
        while i0 > 0 and re.match(AR, T[i0 - 1]): i0 = T.find(t, i0 + 1)
        ctx = T[max(0, i0 - 35):i0 + len(t) + 25].replace('\n', ' ') if i0 >= 0 else ''
        rows.append([P['book']['title'], P['book']['id'], t, b[1], b[0], b[2], ctx])
    print(P['book']['id'], len(cand), file=sys.stderr)
with open(OUT, 'w', encoding='utf-8-sig', newline='') as fh:
    w = csv.writer(fh); w.writerow(['الكتاب', 'المعرّف', 'الكلمة المشتبه بها', 'الأرجح', 'نوع الاشتباه', 'تكرار الأرجح', 'السياق']); w.writerows(rows)
print(len(rows), 'صفاً')

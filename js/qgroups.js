/* مجموعات اختصارات الرئيسية: تُطوى وتُفتح، ويُحفظ اختيارك، ولها بطاقة في «تخصيص التطبيق» */
(() => {
  const GR = [['ib', '🕌 عبادتك اليوم'], ['qr', '📖 القرآن'], ['ilm', '🎓 العلم'], ['tl', '🧰 أدوات']];
  const KEY = 'qg-v1', DEF = () => ({ hide: [], open: ['ib'], order: [], seen: false });
  const get = () => { try { return Object.assign(DEF(), JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) { return DEF(); } };
  const put = q => { try { localStorage.setItem(KEY, JSON.stringify(q)); } catch (e) { } };
  const ord = q => GR.slice().sort((a, b) => { const i = k => { const j = q.order.indexOf(k); return j < 0 ? 99 : j; }; return i(a[0]) - i(b[0]); });

  function apply(el) {
    const host = el.querySelector('.qgroups'); if (!host) return;
    const q = get();
    ord(q).forEach(([k]) => { const d = host.querySelector(`details[data-g="${k}"]`); if (d) host.appendChild(d); });
    host.querySelectorAll('details.qg').forEach(d => {
      const k = d.dataset.g; d.style.display = q.hide.includes(k) ? 'none' : '';
      d.open = q.open.includes(k);
      if (d.dataset.qb) return; d.dataset.qb = '1';
      d.addEventListener('toggle', () => { const c = get(); c.open = d.open ? [...new Set([...c.open, k])] : c.open.filter(x => x !== k); put(c); });
    });
  }
  function card() {
    const q = get(), o = ord(q);
    const off = (() => { try { return !!JSON.parse(localStorage.getItem('setup-off')); } catch (e) { return false; } })();
    return `<details class="card cz-card" data-k="qg"><summary><b>🧩 الرئيسية ودائرة التهيئة</b></summary><div class="cz-row"><b style="flex:1">🧭 دائرة «تهيئة زادك» الطافية</b><label class="cz-sw"><input type="checkbox" data-qgs="circle:x" ${off ? '' : 'checked'}> <span>إظهار</span></label></div><p class="muted" style="margin:6px 0">مجموعات «ابدأ من هنا»:</p><p class="muted" style="margin:6px 0">أظهر المجموعة أو أخفِها، واجعلها مفتوحة أو مطويّة عند فتح الرئيسية، ورتّبها.</p>` +
      o.map(([k, t], i) => `<div class="cz-row"><b style="flex:1">${t}</b>
        <label class="cz-sw"><input type="checkbox" data-qgs="show:${k}" ${q.hide.includes(k) ? '' : 'checked'}> <span>إظهار</span></label>
        <label class="cz-sw"><input type="checkbox" data-qgs="open:${k}" ${q.open.includes(k) ? 'checked' : ''}> <span>مفتوحة</span></label>
        <span class="cz-ar"><button class="btn sm" data-qgm="${k}:-1" ${i === 0 ? 'disabled' : ''} aria-label="أعلى">↑</button><button class="btn sm" data-qgm="${k}:1" ${i === o.length - 1 ? 'disabled' : ''} aria-label="أسفل">↓</button></span></div>`).join('') + '</details>';
  }
  /* يُستدعى من صفحة التخصيص؛ يعيد true إذا عالج الحدث */
  function handle(e, redraw) {
    const t = e.target, c = get();
    if (t.dataset && t.dataset.qgs) { const [w, k] = t.dataset.qgs.split(':'); if (w === 'circle') { try { localStorage.setItem('setup-off', t.checked ? 'false' : 'true'); if (t.checked) localStorage.setItem('setup-skip', '[]'); } catch (e) { } if (window.GUIDE2) GUIDE2.refresh(); return true; } if (w === 'show') c.hide = t.checked ? c.hide.filter(x => x !== k) : [...new Set([...c.hide, k])]; else c.open = t.checked ? [...new Set([...c.open, k])] : c.open.filter(x => x !== k); put(c); return true; }
    const b = t.closest && t.closest('[data-qgm]'); if (b) { const [k, d] = b.dataset.qgm.split(':'), keys = ord(c).map(x => x[0]), i = keys.indexOf(k), j = i + +d; if (j >= 0 && j < keys.length) { [keys[i], keys[j]] = [keys[j], keys[i]]; c.order = keys; put(c); redraw(); } return true; }
    return false;
  }
  window.QG = { apply, card, handle, reset: () => put(DEF()) };
  const prev = POLISH.afterRoute;
  POLISH.afterRoute = (el, name) => { prev(el, name); if (name === 'home') { apply(el); setTimeout(() => apply(el), 700); } };
})();

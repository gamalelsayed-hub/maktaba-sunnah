/* 📱 جسر تطبيق الجوال (أندرويد عبر Capacitor): يُحمَّل قبل بقية الوحدات.
   يوفّر للتطبيق ما لا تدعمه نافذة الويب داخل أندرويد: التعرف على الكلام، والقراءة الصوتية،
   وتنزيل الصوت والكتب دون قيود المتصفح، وزر الرجوع. لا يفعل شيئاً في المتصفح أو سطح المكتب. */
(() => {
  const C = window.Capacitor;
  if (!C || !C.isNativePlatform || !C.isNativePlatform()) return;
  const P = C.Plugins || {};
  const root = document.documentElement;
  root.classList.add('native', 'native-' + (C.getPlatform ? C.getPlatform() : ''));

  // ===== حواف الشاشة في أندرويد 15+ (التطبيق يُرسم تحت شريط الحالة) =====
  // Capacitor 8 يحقن --safe-area-inset-*؛ وإن لم يصل منه شيء ولا من env() نضع ارتفاع شريط الحالة المعتاد
  const insetFix = () => {
    const cs = getComputedStyle(root);
    if (cs.getPropertyValue('--safe-area-inset-top').trim()) return;
    const probe = document.createElement('div');
    probe.style.cssText = 'position:fixed;top:0;height:env(safe-area-inset-top,0px);visibility:hidden';
    document.body.appendChild(probe); const h = probe.offsetHeight; probe.remove();
    if (!h && C.getPlatform && C.getPlatform() === 'android') { root.style.setProperty('--native-sat', '28px'); root.style.setProperty('--native-sab', '16px'); }
  };
  if (document.body) setTimeout(insetFix, 300); else document.addEventListener('DOMContentLoaded', () => setTimeout(insetFix, 300));
  // أيقونات شريط الحالة فاتحة فوق الأخضر
  if (P.SystemBars && P.SystemBars.setStyle) P.SystemBars.setStyle({ style: 'DARK' }).catch(() => { });
  else if (P.StatusBar && P.StatusBar.setStyle) P.StatusBar.setStyle({ style: 'DARK' }).catch(() => { });

  // ===== تنزيل النصوص والملفات عبر الطبقة الأصلية (بلا قيود CORS) =====
  const b64ToU8 = b64 => { const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
  const http = P.CapacitorHttp;
  window.desktop = Object.assign(window.desktop || {}, { isMobile: true });
  if (http) {
    window.desktop.fetchText = async url => {
      const r = await http.get({ url, responseType: 'text' });
      if (r.status >= 400) throw new Error('المصدر رد بخطأ ' + r.status);
      return typeof r.data === 'string' ? r.data : JSON.stringify(r.data);
    };
    window.desktop.fetchBin = async url => {
      const r = await http.get({ url, responseType: 'blob' });
      if (r.status >= 400) throw new Error('المصدر رد بخطأ ' + r.status);
      return typeof r.data === 'string' ? b64ToU8(r.data) : new Uint8Array(r.data);
    };
  }

  // ===== حفظ الملفات ومشاركتها والطباعة (نافذة الويب في أندرويد لا تنزّل الروابط ولا تطبع) =====
  const FO = P.FileOut;
  if (FO) window.NATIVE_FILE = {
    async save(name, blob, mime) {
      const data = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1] || ''); r.onerror = rej; r.readAsDataURL(blob); });
      const out = await FO.save({ name, data, mime: mime || blob.type || 'application/octet-stream' });
      return out;
    },
    share: (uri, mime, title) => FO.share({ uri, mime, title: title || 'مشاركة الملف' }),
    open: (uri, mime) => FO.open({ uri, mime }),
    print: (html, name) => FO.print({ html, name: name || 'document' })
  };

  // ===== التعرف على الكلام: محوّل بنفس واجهة SpeechRecognition في المتصفح =====
  const SRP = P.SpeechRecognition;
  if (SRP) {
    class NativeSR {
      constructor() { this.lang = 'ar-SA'; this.continuous = true; this.interimResults = true; this.onresult = null; this.onerror = null; this.onend = null; this._last = ''; this._subs = []; this._on = false; }
      _emit(text, isFinal) { if (!this.onresult) return; const r = [{ transcript: text }]; r.isFinal = isFinal; this.onresult({ resultIndex: 0, results: [r] }); }
      async start() {
        this._cancel = false;
        try {
          const av = await SRP.available(); if (!av.available) throw { error: 'not-available' };
          const perm = await SRP.requestPermissions(); if (perm && perm.speechRecognition && perm.speechRecognition !== 'granted') throw { error: 'not-allowed' };
          this._on = true; this._last = ''; this._stopping = false; clearTimeout(this._tm);
          this._subs.push(await SRP.addListener('partialResults', d => { const t = (d.matches && d.matches[0]) || ''; if (t) { this._last = t; this._emit(t, false); if (this._stopping) { clearTimeout(this._tm); this._tm = setTimeout(() => this._finish(), 500); } } }));
          this._subs.push(await SRP.addListener('listeningState', d => { if (d.status === 'stopped') { /* النتيجة النهائية قد تصل بعد إشعار التوقف بلحظات: ننتظرها بدل الإعلان عن «لم أسمع» */ this._stopping = true; clearTimeout(this._tm); this._tm = setTimeout(() => this._finish(), this._last ? 500 : 1800); } }));
          if (this._cancel) { this._finish(); return; }
          const sr = await SRP.start({ language: this.lang, maxResults: 3, partialResults: true, popup: false }); const m0 = sr && sr.matches && sr.matches[0]; if (m0) { this._last = m0; this._emit(m0, false); }
          if (this._cancel) { try { await SRP.stop(); } catch (e) { } this._finish(); }
        } catch (e) { this._on = false; this.onerror && this.onerror({ error: e.error || 'network' }); this.onend && this.onend(); }
      }
      _finish() {
        if (!this._on) return; this._on = false; clearTimeout(this._tm);
        if (this._last) this._emit(this._last, true);
        this._subs.forEach(s => s.remove && s.remove()); this._subs = [];
        this.onend && this.onend();
      }
      async stop() { this._cancel = true; try { await SRP.stop(); } catch (e) { } this._finish(); }
    }
    window.SpeechRecognition = NativeSR;
  }

  // ===== القراءة الصوتية (محرك الجهاز) =====
  const TTSP = P.TextToSpeech;
  if (TTSP) window.NATIVE_TTS = {
    speak: (text, rate) => TTSP.speak({ text, lang: 'ar-SA', rate: rate || 1, pitch: 1, volume: 1, category: 'playback' }),
    stop: () => TTSP.stop().catch(() => { }),
    hasArabic: async () => { try { const r = await TTSP.getSupportedLanguages(); return (r.languages || []).some(l => /^ar/i.test(l)); } catch (e) { return true; } },
    openInstall: () => TTSP.openInstall && TTSP.openInstall().catch(() => { })
  };

  // ===== زر الرجوع في أندرويد: يرجع داخل التطبيق، ويغلق النوافذ أولاً =====
  const App = P.App;
  // رجوع منطقي: داخل القسم خطوة خطوة، ومن رئيسية أي قسم إلى شاشة البداية، ومن شاشة البداية ضغطتان للخروج
  const HOMES = ['', 'all', 'parents', 'rafiq', 'rafiqa', 'usra', 'ilm', 'lugha', 'tarikh', 'dawah', 'wajib', 'taqaddum', 'literacy', 'kids', 'usul', 'bayt', 'tarbiya'];
  let lastBack = 0;
  const goStart = () => { location.hash = '#/start'; };
  if (App) App.addListener('backButton', () => {
    const modal = document.getElementById('modal'), side = document.getElementById('sidebar');
    if (modal && !modal.classList.contains('hidden')) { modal.classList.add('hidden'); return; }
    if (side && side.classList.contains('open')) { window.APP && APP.closeMenu && APP.closeMenu(); return; }
    const path = (location.hash.slice(1) || '/').split('?')[0], parts = path.split('/').filter(Boolean);
    if (parts[0] === 'start') {
      const now = Date.now();
      if (now - lastBack < 2200) return App.exitApp();
      lastBack = now; window.APP && APP.toast && APP.toast('اضغط رجوع مرة أخرى للخروج'); return;
    }
    if (document.body.classList.contains('learn-mode') && window.LEARN) { if (!LEARN.back()) goStart(); return; }
    if (parts.length <= 1 && HOMES.includes(parts[0] || '')) return goStart();
    if (history.length > 1) history.back(); else goStart();
  });
})();

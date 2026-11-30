/* المرحلة الثانية: خريطة العلم الشرعي، المصطلح الشرعي، اقرأ هذا أولاً، رحلة زاد، مركز أدواتك، سؤال اليوم، ماذا أقرأ الآن، صلة */
(() => {
  const V = APP.views;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const LS = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
  const SS = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
  const N = s => (window.AR && AR.normalize ? AR.normalize(s) : s);

  /* ---- عدّاد زيارات الصفحات (محلي فقط) ---- */
  const FEAT = [['quran', '#/quran', '📖', 'المصحف والتفسير'], ['mushaf', '#/mushaf', '📄', 'المصحف بالصفحات'], ['listen', '#/listen', '🎧', 'الاستماع للقرآن'], ['adhkar', '#/adhkar', '📿', 'الأذكار'], ['prayer', '#/prayer', '🕌', 'مواقيت الصلاة'], ['wird', '#/wird', '☀️', 'وردي اليومي'], ['khatma', '#/khatma', '📅', 'خطة الختمة'], ['hadith', '#/hadith', '📜', 'الحديث وشروحه'], ['fiqh', '#/fiqh', '⚖️', 'الفقه المقارن'], ['sira', '#/sira', '🕌', 'السيرة'], ['sahaba', '#/sahaba', '👥', 'سير الصحابة'], ['tajweed', '#/tajweed', '🎙️', 'تعلّم التجويد'], ['tasmee', '#/tasmee?new=1', '📝', 'اختبار الحفظ'], ['hifz', '#/hifz', '🧠', 'مراجعة الحفظ'], ['duas', '#/duas', '🤲', 'الأدعية'], ['asma', '#/asma', '✨', 'أسماء الله الحسنى'], ['zakat', '#/zakat', '💰', 'حاسبة الزكاة'], ['hijri', '#/hijri', '📅', 'التقويم الهجري'], ['talab', '#/talab', '🎓', 'منهج طلب العلم'], ['shelf', '#/shelf', '🗃️', 'مكتبتي'], ['ask', '#/ask', '❓', 'اسأل عن مسألة'], ['kids', '#/kids', '🧒', 'الأطفال']];
  const visit = name => { const v = LS('visits', {}); v[name] = (v[name] || 0) + 1; SS('visits', v); };

  /* ---- خريطة العلم الشرعي ---- */
  const MAP = [
    ['📖 علوم القرآن', [['المصحف والتفسير', '#/quran', 'قراءة الآيات وتفسيرها'], ['التجويد', '#/tajweed', 'إتقان التلاوة'], ['القراءات', '#/qiraat', 'القراءات المتواترة'], ['الحفظ والمراجعة', '#/hifz', 'تثبيت ما حفظت']]],
    ['📜 علوم الحديث', [['الحديث وشروحه', '#/hadith', 'متون وشروح'], ['الأربعون النووية', '#/arbaeen', 'بداية موفقة للمبتدئ'], ['الرواة', '#/rijal', 'من نقلوا الحديث']]],
    ['⚖️ الفقه وأصوله', [['الفقه المقارن', '#/fiqh', 'أقوال المذاهب'], ['القواعد الفقهية', '#/qawaid', 'ضوابط جامعة'], ['اسأل عن مسألة', '#/ask', 'ابحث في مسألة بعينها']]],
    ['🕌 السيرة والتاريخ', [['السيرة', '#/sira', 'حياة النبي ﷺ'], ['سير الصحابة', '#/sahaba', 'قدوات وتراجم']]],
    ['🎓 طلب العلم', [['منهج طلب العلم', '#/talab', 'ترتيب التعلم وتدرجه']]]
  ];
  V.map = async el => {
    el.innerHTML = `<h1>🗺️ خريطة العلم الشرعي</h1><div class="sub muted">أين أنت من العلوم؟ اختر باباً وابدأ منه.</div>` +
      MAP.map(([t, l]) => `<h2 style="margin:16px 0 6px">${t}</h2><div class="g3">${l.map(([n, h, d]) => `<a class="tile" href="${h}"><b>${n}</b><small>${d}</small></a>`).join('')}</div>`).join('') +
      `<p class="muted" style="margin-top:14px">للتدرّج المنظم راجع <a href="#/paths">اقرأ هذا أولاً</a>.</p>`;
  };

  /* ---- اقرأ هذا أولاً ---- */
  const PATHS = [
    ['🌱 مبتدئ في العلم', 'تدرّج بسيط يبني الأساس.', [['القرآن: تلاوة وتدبّر', '#/quran'], ['الأربعون النووية', '#/arbaeen'], ['أذكار اليوم والليلة', '#/adhkar'], ['سيرة النبي ﷺ', '#/sira']]],
    ['📗 أريد الحديث', 'من الأصل الصغير إلى الشروح.', [['الأربعون النووية', '#/arbaeen'], ['الحديث وشروحه', '#/hadith'], ['الرواة لمعرفة الأسانيد', '#/rijal']]],
    ['⚖️ أريد الفقه', 'ابدأ بالمسائل ثم قارن.', [['اسأل عن مسألة', '#/ask'], ['الفقه المقارن', '#/fiqh'], ['القواعد الفقهية', '#/qawaid']]],
    ['🎙️ أريد إتقان التلاوة', 'من النطق الصحيح إلى الحفظ.', [['تعلّم التجويد', '#/tajweed'], ['الاستماع للقرآن', '#/listen'], ['مراجعة الحفظ', '#/hifz'], ['اختبار الحفظ', '#/tasmee?new=1']]]
  ];
  V.paths = async el => {
    el.innerHTML = `<h1>🧭 اقرأ هذا أولاً</h1><div class="sub muted">مسارات مقترحة بحسب هدفك.</div>` +
      PATHS.map(([t, d, s]) => `<div class="card"><h3>${t}</h3><p class="muted">${d}</p><ol style="padding-inline-start:20px;line-height:2.1">${s.map(([n, h]) => `<li><a href="${h}">${n}</a></li>`).join('')}</ol></div>`).join('');
  };

  /* ---- المصطلح الشرعي ---- */
  const GL = [
    ['الفرض', 'ما طلبه الشارع طلباً جازماً، ويُثاب فاعله ويُعاقب تاركه.'], ['الواجب', 'عند الجمهور بمعنى الفرض، وعند الحنفية ما ثبت بدليل ظني.'], ['المندوب', 'ما طلبه الشارع طلباً غير جازم، ويُثاب فاعله ولا يُعاقب تاركه، ويسمى السنة والمستحب.'],
    ['المباح', 'ما استوى فعله وتركه شرعاً.'], ['المكروه', 'ما طلب الشارع تركه طلباً غير جازم.'], ['الحرام', 'ما طلب الشارع تركه طلباً جازماً.'],
    ['الصحيح (الحديث)', 'ما اتصل سنده بنقل العدل التام الضبط من غير شذوذ ولا علة.'], ['الحسن (الحديث)', 'كالصحيح لكن في راويه خفة في الضبط.'], ['الضعيف (الحديث)', 'ما فقد شرطاً من شروط القبول.'],
    ['المتواتر', 'ما رواه جمع يستحيل تواطؤهم على الكذب عن مثلهم إلى منتهاه.'], ['السند', 'سلسلة الرواة الموصلة إلى المتن.'], ['المتن', 'ألفاظ الحديث التي ينتهي إليها السند.'],
    ['الإجماع', 'اتفاق مجتهدي الأمة في عصر على حكم شرعي.'], ['القياس', 'إلحاق مسألة لا نص فيها بمسألة منصوص عليها لعلة جامعة.'], ['الاجتهاد', 'بذل الفقيه وسعه لاستنباط الحكم الشرعي من أدلته.'],
    ['التقليد', 'أخذ قول المجتهد دون معرفة دليله.'], ['الفتوى', 'الإخبار بالحكم الشرعي عن دليل لمن سأل عنه.'], ['الناسخ والمنسوخ', 'رفع حكم شرعي متقدم بدليل شرعي متأخر.'],
    ['العام والخاص', 'العام ما يشمل أفراداً كثيرين، والخاص ما يقصر على بعضهم.'], ['المطلق والمقيد', 'المطلق لفظ لم يقيَّد بوصف، والمقيد ما قُيّد بوصف.'],
    ['المكي والمدني', 'المكي ما نزل قبل الهجرة، والمدني ما نزل بعدها.'], ['أسباب النزول', 'الوقائع أو الأسئلة التي نزلت الآية بسببها.'], ['التفسير', 'بيان معاني القرآن الكريم.'], ['التأويل', 'يُطلق عند السلف على التفسير، وعند المتأخرين على صرف اللفظ عن ظاهره بدليل.'],
    ['الإدغام (تجويد)', 'إدخال حرف ساكن في حرف متحرك بعده فيصيران حرفاً مشدداً.'], ['الإخفاء (تجويد)', 'نطق بالحرف بصفة بين الإظهار والإدغام عارياً عن التشديد.'], ['المد', 'إطالة الصوت بحرف المد.'],
    ['الزكاة', 'حق واجب في مال مخصوص لطائفة مخصوصة في وقت مخصوص.'], ['النصاب', 'أقل مقدار من المال تجب فيه الزكاة.'], ['الحول', 'مرور سنة هجرية كاملة على المال المملوك.'],
    ['الربا', 'زيادة مشروطة في عقد قرض أو بيع بين أموال ربوية على وجه مخصوص، وهو محرم.'], ['الغرر', 'ما يكون مجهول العاقبة أو الوصف في العقد.'], ['الرخصة', 'ما شُرع من الأحكام لعذر مع قيام السبب الأصلي.'], ['العزيمة', 'الحكم الأصلي الذي لم يتغير لعذر.'],
    ['السنة', 'ما أُثر عن النبي ﷺ من قول أو فعل أو تقرير.'], ['الأثر', 'يطلق غالباً على ما جاء عن الصحابة والتابعين.'], ['الحديث القدسي', 'ما يرويه النبي ﷺ عن ربه عز وجل بلفظ منه ﷺ.']
  ];
  V.glossary = async el => {
    const draw = q => { const n = N(q || ''); const l = GL.filter(([t, d]) => !n || N(t + ' ' + d).includes(n)); el.querySelector('#glB').innerHTML = l.map(([t, d]) => `<details class="card" style="margin:6px 0"><summary><b>${esc(t)}</b></summary><p>${esc(d)}</p></details>`).join('') || '<p class="muted">لا نتائج.</p>'; };
    el.innerHTML = `<h1>📖 المصطلح الشرعي</h1><div class="sub muted">تعريفات موجزة؛ للتفصيل راجع كتب أهل الفن.</div><input type="search" id="glQ" placeholder="ابحث عن مصطلح…" style="width:100%;margin:8px 0"><div id="glB"></div>`;
    el.querySelector('#glQ').oninput = e => draw(e.target.value); draw();
  };

  /* ---- سؤال اليوم ---- */
  const QS = [
    ['كم عدد سور القرآن الكريم؟', '١١٤ سورة.'], ['ما أطول سورة في القرآن؟', 'سورة البقرة.'], ['ما أقصر سورة في القرآن؟', 'سورة الكوثر.'], ['ما السورة التي تسمى قلب القرآن في الحديث المشهور؟', 'سورة يس (والحديث فيه ضعف عند كثير من المحدثين).'],
    ['كم عدد الصلوات المفروضة في اليوم والليلة؟', 'خمس صلوات.'], ['ما أول ما يُحاسب عليه العبد يوم القيامة من عمله؟', 'الصلاة، كما في الحديث.'], ['كم عدد أركان الإسلام؟', 'خمسة.'], ['كم عدد أركان الإيمان؟', 'ستة.'],
    ['ما اسم أول مسجد بُني في الإسلام؟', 'مسجد قباء على أشهر الأقوال.'], ['في أي شهر فُرض صيام رمضان؟', 'في السنة الثانية من الهجرة، شهر شعبان على المشهور.'], ['ما السورة التي لا تبدأ بالبسملة؟', 'سورة التوبة.'], ['ما السورة التي تكررت فيها «فبأي آلاء ربكما تكذبان»؟', 'سورة الرحمن.'],
    ['من هو أول الخلفاء الراشدين؟', 'أبو بكر الصديق رضي الله عنه.'], ['ما الغار الذي نزل فيه الوحي أول مرة؟', 'غار حراء.'], ['ما أول ما نزل من القرآن؟', 'صدر سورة العلق: «اقرأ باسم ربك الذي خلق».'], ['كم عدد أجزاء القرآن؟', 'ثلاثون جزءاً.'],
    ['ما هي ليلة القدر في ميزان القرآن؟', 'خير من ألف شهر، كما في سورة القدر.'], ['من الصحابي الملقب بسيف الله المسلول؟', 'خالد بن الوليد رضي الله عنه.'], ['ما اسم الكتاب الذي جمع الأربعين حديثاً للنووي؟', 'الأربعون النووية.'], ['ما السورة التي فيها آية الكرسي؟', 'سورة البقرة.']
  ];
  const qotd = () => QS[Math.floor(Date.now() / 864e5) % QS.length];
  V.qotd = async el => { const [q, a] = qotd(); el.innerHTML = `<h1>❓ سؤال اليوم</h1><div class="card"><h3>${esc(q)}</h3><button class="btn primary" id="qa">أظهر الجواب</button><p id="qaA" class="hidden" style="font-size:18px;margin-top:10px">${esc(a)}</p></div><p class="muted">يتجدد كل يوم.</p>`; el.querySelector('#qa').onclick = e => { el.querySelector('#qaA').classList.remove('hidden'); e.target.remove(); }; };

  /* ---- ماذا أقرأ الآن؟ ---- */
  function now() {
    const d = new Date(), h = d.getHours(), wd = d.getDay(), last = LS('last-open', null);
    if (wd === 5 && h < 17) return ['📖 يوم الجمعة: سورة الكهف', '#/quran/18'];
    if (h >= 4 && h < 10) return ['☀️ أذكار الصباح', '#/adhkar/sabah'];
    if (h >= 15 && h < 19) return ['🌇 أذكار المساء', '#/adhkar/masa'];
    if (h >= 21 || h < 4) return ['🌙 ورد قبل النوم: سورة الملك', '#/quran/67'];
    if (last && last.h) return ['📖 أكمل من حيث توقفت', last.h];
    return ['🌟 الأربعون النووية', '#/arbaeen'];
  }
  V.now = async el => { const [t, h] = now(); location.replace(h); };

  /* ---- رحلة زاد: مسار إرشادي لاستثمار كل ميزة ---- */
  const STAGES = [
    ['🚀 ابدأ بداية صحيحة', [
      ['prayer', '#/prayer', '🕌', 'اضبط موقعك والأذان', 'تظهر لك مواقيت صلاتك الدقيقة ويصلك الأذان في وقته، وتجد الودجت والإشعار الدائم.'],
      ['customize', '#/customize', '🎛️', 'اجعل التطبيق على مقاسك', 'رتّب الرئيسية والأقسام وغيّر الخط، فلا ترى إلا ما تحتاجه.'],
      ['wird', '#/wird', '☀️', 'حدّد وردك اليومي', 'ورد قرآني يناسب وقتك، مع تتبّع ما أنجزته كل يوم.'],
      ['adhkar', '#/adhkar', '📿', 'أذكار الصباح والمساء', 'حصن يومك، وتجد معها المسبحة الإلكترونية.']]],
    ['📖 مع القرآن', [
      ['quran', '#/quran', '📖', 'اقرأ المصحف مع التفسير', 'اضغط على أي آية لتفسيرها أو نسخها أو مشاركتها.'],
      ['listen', '#/listen', '🎧', 'استمع للقرآن', 'قرّاء متعددون، ويمكنك الاستماع أثناء العمل.'],
      ['khatma', '#/khatma', '📅', 'ابدأ خطة ختمة', 'خطة بمقدار يومي مناسب لك مع تذكير.'],
      ['tasmee', '#/tasmee?new=1', '📝', 'اختبر حفظك', 'اقرأ من حفظك ويُصحّح لك التطبيق.'],
      ['hifz', '#/hifz', '🧠', 'راجع محفوظك', 'جدول مراجعة ذكي يذكّرك بما يحتاج مراجعة.'],
      ['tajweed', '#/tajweed', '🎙️', 'تعلّم التجويد', 'دروس مختصرة وتدريب على الأحكام.']]],
    ['🎓 مع العلم', [
      ['ask', '#/ask', '❓', 'اسأل عن مسألة', 'ابحث في مسألة فقهية بعينها وانظر أقوال أهل العلم.'],
      ['hadith', '#/hadith', '📜', 'تصفّح الحديث وشروحه', 'متون الأحاديث وشروحها في مكان واحد.'],
      ['fiqh', '#/fiqh', '⚖️', 'قارن بين المذاهب', 'أقوال المذاهب في المسألة نفسها.'],
      ['sira', '#/sira', '🕌', 'السيرة على خط زمني', 'أحداث السيرة والخلفاء بترتيب السنين.'],
      ['sahaba', '#/sahaba', '👥', 'تعرّف على الصحابة', 'تراجم وبحث بالأسماء.'],
      ['talab', '#/talab', '🎓', 'منهج طلب العلم', 'ترتيب متدرّج إن أردت أن تتعلم بنظام.']]],
    ['🗃️ مكتبتك وأدواتك', [
      ['library', '#/library', '⬇️', 'حمّل كتباً تهمّك', 'اختر ما تحتاجه فقط من آلاف الكتب.'],
      ['shelf', '#/shelf', '🗃️', 'افتح مكتبتي', 'كتبك على رفوف بحسب العلوم، واضغط الكتاب ليُفتح.'],
      ['search', '#/search', '🔎', 'ابحث في كل شيء', 'بحث في النصوص والكتب، حتى بالصوت.'],
      ['saved', '#/saved', '⭐', 'احفظ هوامشك', 'علّم ما يعجبك وسجّل ملاحظاتك ليبقى معك.'],
      ['glossary', '#/glossary', '📖', 'المصطلح الشرعي', 'تعريفات موجزة لما يمرّ بك من مصطلحات.']]],
    ['👨‍👩‍👧 مع أسرتك', [
      ['usra', '#/usra', '🔗', 'اربط جوالات الأسرة', 'مزامنة أسرتك وقائمة التسوق ومهام البيت.'],
      ['majlis', '#/majlis', '🕌', 'ابدأ مجلس الأسرة', 'سؤال أسبوعي وتحدٍّ وكلمة طيبة.'],
      ['kids', '#/kids', '🧒', 'ركن الأطفال', 'حفظ وقصص وأناشيد وألعاب للصغار.'],
      ['zakat', '#/zakat', '💰', 'احسب زكاتك', 'حاسبة سهلة بحسب نوع مالك.']]]
  ];
  const allSteps = () => STAGES.flatMap(s => s[1]);
  const manual = () => LS('journey-done', []);
  const isDone = k => !!LS('visits', {})[k] || manual().includes(k);
  const nextStep = () => allSteps().find(s => !isDone(s[0]));
  V.journey = async el => {
    const all = allSteps(), done = all.filter(s => isDone(s[0])).length, pct = Math.round(done * 100 / all.length), nx = nextStep();
    el.innerHTML = `<h1>🛤️ رحلة زاد</h1><div class="sub muted">مسار يعلّمك كيف تستفيد من كل ميزة في التطبيق. خطوة صغيرة كل يوم تكفي.</div>
      <div class="card zd-jhead"><div class="zd-ring" style="--p:${pct}"><b>${pct}%</b></div><div><b>${done} من ${all.length} خطوة</b>${nx ? `<div class="muted" style="margin:4px 0">الخطوة التالية: ${nx[2]} ${esc(nx[3])}</div><a class="btn primary sm" href="${nx[1]}">ابدأها الآن</a>` : '<div>🎉 أتممت الرحلة، بارك الله فيك!</div>'}</div></div>` +
      `<button class="btn" id="jCircle" style="margin:0 0 10px">🧭 إظهار دائرة «تهيئة زادك» الطافية</button>` + STAGES.map(([t, st]) => { const d = st.filter(s => isDone(s[0])).length; return `<details class="card zd-stage" ${d < st.length ? 'open' : ''}><summary><b>${t}</b> <small class="muted">${d}/${st.length}</small></summary>` +
        st.map(s => `<div class="zd-step ${isDone(s[0]) ? 'ok' : ''}"><span class="zd-st-i">${s[2]}</span><div class="zd-st-t"><b>${esc(s[3])}</b><small>${esc(s[4])}</small></div><div class="zd-st-a"><a class="btn sm ${isDone(s[0]) ? '' : 'primary'}" href="${s[1]}">${isDone(s[0]) ? 'افتح' : 'جرّبها'}</a><button class="btn sm" data-jd="${s[0]}" aria-label="${isDone(s[0]) && manual().includes(s[0]) ? 'إلغاء الإنجاز' : 'تم'}">${isDone(s[0]) ? '✅' : '☐'}</button></div></div>`).join('') + '</details>'; }).join('');
    const jc = el.querySelector('#jCircle'); if (jc) jc.onclick = () => { try { localStorage.setItem('setup-off', 'false'); localStorage.setItem('setup-skip', '[]'); } catch (e) { } if (window.GUIDE2) GUIDE2.refresh(); APP.toast('ظهرت الدائرة على حافة الشاشة 🧭'); };
    el.querySelectorAll('[data-jd]').forEach(b => b.onclick = () => { const k = b.dataset.jd, m = manual(); if (LS('visits', {})[k] && !m.includes(k)) return APP.toast('أُنجزت تلقائياً لأنك زرت الصفحة'); SS('journey-done', m.includes(k) ? m.filter(x => x !== k) : [...m, k]); APP.rerender(); });
  };

  /* ---- مركز أدواتك ---- */
  V.tools = async el => {
    const v = LS('visits', {}), used = FEAT.filter(f => v[f[0]]).sort((a, b) => v[b[0]] - v[a[0]]).slice(0, 6), unused = FEAT.filter(f => !v[f[0]]);
    const tile = f => `<a class="tile" href="${f[1]}"><span class="ic">${f[2]}</span><b>${f[3]}</b></a>`;
    el.innerHTML = `<h1>🧰 مركز أدواتك</h1><div class="sub muted">ما تستخدمه كثيراً، وما لم تجرّبه بعد.</div>
      <h2 style="margin:12px 0 6px">⭐ الأكثر استخداماً</h2>${used.length ? `<div class="g3">${used.map(tile).join('')}</div>` : '<p class="muted">ستظهر هنا أدواتك بعد استخدامها.</p>'}
      <h2 style="margin:16px 0 6px">🆕 لم تستخدمها بعد</h2><div class="g3">${unused.map(tile).join('')}</div>
      <h2 style="margin:16px 0 6px">🧭 أدلة وإرشاد</h2><div class="g3">${[['🗺️', 'خريطة العلم الشرعي', '#/map'], ['🧭', 'اقرأ هذا أولاً', '#/paths'], ['📖', 'المصطلح الشرعي', '#/glossary'], ['❓', 'سؤال اليوم', '#/qotd'], ['🛤️', 'رحلة زاد', '#/journey']].map(f => tile(['', f[2], f[0], f[1]])).join('')}</div>
      <p style="margin-top:14px"><a class="btn" href="#/all">كل أقسام زاد الأسرة</a></p>`;
  };

  /* ---- صلة: اقتراح مرتبط بما تقرأ في صفحة السورة ---- */
  function sila(el, name) {
    if (name !== 'quran' || !/^#\/quran\/\d+/.test(location.hash) || el.querySelector('.zd-sila')) return;
    const d = document.createElement('div'); d.className = 'zd-tip zd-sila';
    d.innerHTML = '<span>🔗</span><div><b>صلة</b><div>مرتبط بما تقرأ: <a href="#/listen">استمع للسورة</a> · <a href="#/tasmee?new=1">اختبر حفظك</a> · <a href="#/glossary">المصطلحات</a></div></div>';
    el.appendChild(d);
  }

  /* ---- تبويبات تجمع الصفحات المتقاربة بعد دمج بنود القائمة ---- */
  const TABSETS = [[['🗃️ الرفوف', '#/shelf'], ['⬇️ التحميل', '#/library'], ['🔎 البحث', '#/search']], [['🎧 القرّاء', '#/listen'], ['📻 الإذاعات', '#/radio']], [['📚 القصص', '#/literacy/stories'], ['🌙 مسموعة', '#/hekayat']]];
  function tabs(el) {
    if (el.querySelector('.zd-tabs')) return;
    const path = location.hash.split('?')[0], set = TABSETS.find(t => t.some(x => path === x[1] || path.startsWith(x[1] + '/')));
    if (!set) return;
    const d = document.createElement('div'); d.className = 'zd-tabs';
    d.innerHTML = set.map(x => `<a href="${x[1]}" class="${path === x[1] || path.startsWith(x[1] + '/') ? 'on' : ''}">${x[0]}</a>`).join('');
    el.insertBefore(d, el.firstChild);
  }

  /* ---- ربط الصفحة الرئيسية ---- */
  function homeCards(el) {
    if (el.querySelector('.zd-now')) return;
    const [t, h] = now(), [q] = qotd(), d = document.createElement('div'); d.className = 'zd-now card';
    const nx = nextStep(); d.innerHTML = `<b>ماذا أقرأ الآن؟</b><a class="btn sm primary" href="${h}">${esc(t)}</a><a class="btn sm" href="#/qotd">❓ ${esc(q)}</a><a class="btn sm" href="#/map">🗺️ خريطة العلم</a><a class="btn sm" href="#/tools">🧰 أدواتك</a>${nx ? `<a class="btn sm" href="#/journey">🛤️ رحلتك: ${esc(nx[3])}</a>` : ''}`;
    const host = el.querySelector('.zd-today'); if (host) host.after(d); else el.insertBefore(d, el.children[1] || null);
  }
  const prev = POLISH.afterRoute;
  POLISH.afterRoute = (el, name) => { prev(el, name); try { visit(name); sila(el, name); tabs(el); [500, 1200, 2500, 5000].forEach(t => setTimeout(() => { if (document.body.contains(el)) tabs(el); }, t)); if (name === 'home') setTimeout(() => homeCards(el), 700); } catch (e) { console.error('G3', e); } };
})();

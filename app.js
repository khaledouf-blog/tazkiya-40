(function () {
  var $ = function (id) { return document.getElementById(id); };
  var LESSONS = Array.isArray(window.LESSONS) ? window.LESSONS : [];
  // قيم افتراضية آمنة: لا undefined مهما كان ملف الدروس
  var TOTAL = window.TOTAL_DAYS || LESSONS.length || 40;
  var SOURCE = window.SOURCE_NAME || "مدونة الروحانيات في الإسلام — خالد أبوعوف";
  var APP_URL = "https://khaledouf-blog.github.io/tazkiya-40/";
  var KEY = "tazkiya.v1";
  var st = {
    started: false, done: {}, cur: 1, remind: false, time: "20:00", lastNotified: "",
    themeMode: "system", fontScale: 0, dhikrCounts: {}, dhikrGoal: 33, doneDates: {}, celebrated: {}
  };
  var savedState = {};
  try { savedState = JSON.parse(localStorage.getItem(KEY) || "{}"); st = Object.assign(st, savedState); } catch (e) {}
  // توافق الحالة القديمة: لا تضيع أي بيانات سابقة
  ["done", "dhikrCounts", "doneDates", "celebrated"].forEach(function (k) {
    if (!st[k] || typeof st[k] !== "object") st[k] = {};
  });
  // ترحيل المظهر القديم: theme/dark إلى themeMode ثلاثي بلا فقدان
  if (!savedState.themeMode || ["light", "dark", "system"].indexOf(st.themeMode) < 0) {
    st.themeMode = (st.theme === "dark" || st.theme === "light") ? st.theme
      : (typeof st.dark === "boolean" ? (st.dark ? "dark" : "light") : "system");
  }
  delete st.theme; delete st.dark;
  st.cur = Math.min(Math.max(parseInt(st.cur, 10) || 1, 1), TOTAL);
  st.fontScale = Math.min(2, Math.max(0, parseInt(st.fontScale, 10) || 0));
  if ([0, 33, 100].indexOf(st.dhikrGoal) < 0) st.dhikrGoal = 33;
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }
  function lesson(n) { return LESSONS.find(function (l) { return l.day === n; }); }
  function num(n) { return Number(n).toLocaleString("ar-EG"); }
  function doneCount() {
    var c = 0;
    for (var i = 1; i <= TOTAL; i++) if (st.done[i]) c++;
    return c;
  }
  /* ===== القفل التسلسلي ===== */
  function frontier() { // أول درس غير منجز
    for (var i = 1; i <= TOTAL; i++) if (!st.done[i]) return i;
    return TOTAL;
  }
  function isUnlocked(n) { return !!st.done[n] || n <= frontier(); }
  function lockedMsg(n) {
    toast("🔒 الدرس " + num(n) + " مقفول — أكمل الدرس " + num(frontier()) + " واجتز اختباره ليُفتح");
  }
  // مراحل الرحلة: الأسبوع الأول ثم المراحل الخمس
  var STAGES = [
    { from: 1, to: 7, name: "الأسبوع الأول: بداية الطريق" },
    { from: 8, to: 14, name: "اليقظة والتوبة والمحاسبة" },
    { from: 15, to: 21, name: "أمراض القلب والصحبة والزهد" },
    { from: 22, to: 28, name: "الخشوع والصلاة والقرآن والذكر" },
    { from: 29, to: 35, name: "الشكر واليقين والصبر" },
    { from: 36, to: 40, name: "المحبة والاتباع وخاتمة التوحيد" }
  ];
  function stageOf(n) {
    for (var i = 0; i < STAGES.length; i++) if (n >= STAGES[i].from && n <= STAGES[i].to) return STAGES[i];
    return STAGES[STAGES.length - 1];
  }
  function stageDone(s) {
    for (var i = s.from; i <= s.to; i++) if (!st.done[i]) return false;
    return true;
  }
  // الحقل قد يكون نصًا أو كائن {t, r} — نتعامل مع الصيغتين
  function fieldParts(v) {
    if (!v) return null;
    if (typeof v === "string") return v.trim() ? { t: v, r: "" } : null;
    if (typeof v === "object" && v.t) return { t: String(v.t), r: v.r ? String(v.r) : "" };
    return null;
  }
  function fillCard(cardId, textId, v, wrap) {
    var p = fieldParts(v), card = $(cardId), el = $(textId);
    if (!p) { card.hidden = true; el.textContent = ""; return null; }
    card.hidden = false;
    el.textContent = wrap ? "﴿" + p.t + "﴾" : p.t;
    if (p.r) {
      var s = document.createElement("span");
      s.className = "ref"; s.textContent = " — " + p.r;
      el.appendChild(s);
    }
    return p;
  }
  var toastTimer = null;
  function toast(msg) {
    var t = $("toast");
    t.textContent = msg; t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, 2600);
  }

  /* ===== الوضع الليلي وحجم الخط ===== */
  var FONT_SCALES = [1, 1.12, 1.28];
  var FONT_LABELS = ["صغير", "متوسط", "كبير"];
  var systemDarkMQ = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  function isDark() {
    if (st.themeMode === "dark") return true;
    if (st.themeMode === "light") return false;
    return !!(systemDarkMQ && systemDarkMQ.matches); // حسب النظام
  }
  var THEME_ICONS = { light: "☀️", dark: "🌙", system: "🌓" };
  var THEME_LABELS = { light: "نهاري", dark: "ليلي", system: "حسب النظام" };
  function applyTheme() {
    document.documentElement.dataset.theme = isDark() ? "dark" : "light";
    document.querySelectorAll(".theme-toggle").forEach(function (b) {
      b.textContent = THEME_ICONS[st.themeMode];
      b.title = "المظهر: " + THEME_LABELS[st.themeMode];
    });
    document.querySelectorAll("[data-theme-mode]").forEach(function (b) {
      b.classList.toggle("on", b.dataset.themeMode === st.themeMode);
    });
  }
  function setThemeMode(mode) {
    if (["light", "dark", "system"].indexOf(mode) < 0) return;
    st.themeMode = mode; save(); applyTheme();
  }
  if (systemDarkMQ) {
    var onSystemTheme = function () { if (st.themeMode === "system") applyTheme(); };
    if (systemDarkMQ.addEventListener) systemDarkMQ.addEventListener("change", onSystemTheme);
    else if (systemDarkMQ.addListener) systemDarkMQ.addListener(onSystemTheme);
  }
  function applyFont() {
    document.documentElement.style.setProperty("--lesson-scale", FONT_SCALES[st.fontScale]);
    var lbl = $("font-label"); if (lbl) lbl.textContent = FONT_LABELS[st.fontScale];
  }

  /* ===== سلسلة الالتزام ===== */
  function dateKey(d) {
    return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
  }
  function streaks() {
    var set = {};
    Object.keys(st.doneDates).forEach(function (k) { if (st.done[k] && st.doneDates[k]) set[st.doneDates[k]] = true; });
    var days = Object.keys(set).sort();
    var best = 0, run = 0, prev = null;
    days.forEach(function (ds) {
      var d = new Date(ds + "T12:00:00");
      run = (prev && (d - prev) === 86400000) ? run + 1 : 1;
      if (run > best) best = run;
      prev = d;
    });
    var cur = 0, d = new Date();
    if (!set[dateKey(d)]) d.setDate(d.getDate() - 1); // السلسلة تعيش إن أكملت أمس ولم تكمل اليوم بعد
    while (set[dateKey(d)]) { cur++; d.setDate(d.getDate() - 1); }
    return { current: cur, best: best };
  }

  /* ===== التنقل بين الشاشات ===== */
  var SCREENS = ["start", "day", "index", "search", "progress", "settings"];
  function show(name) {
    SCREENS.forEach(function (s) { $("s-" + s).hidden = s !== name; });
    $("tabs").hidden = name === "start";
    document.querySelectorAll("#tabs button").forEach(function (b) {
      b.classList.toggle("on", b.dataset.go === name);
    });
    if (name === "start") renderStart();
    if (name === "day") renderDay();
    if (name === "index") renderIndex();
    if (name === "search") renderSearch();
    if (name === "progress") renderProgress();
    if (name === "settings") renderSettings();
    window.scrollTo(0, 0);
  }
  function goDay(n) {
    n = Math.min(Math.max(n, 1), TOTAL);
    if (!isUnlocked(n)) { lockedMsg(n); return false; }
    st.cur = n; st.started = true; save(); show("day");
    return true;
  }

  function renderStart() {
    var c = doneCount(), sk = streaks();
    if (st.started) {
      if (!isUnlocked(st.cur)) st.cur = frontier();
      $("btn-start").textContent = "أكمل من اليوم " + num(st.cur);
      if (c > 0) $("start-meta").textContent = "خلصت " + num(c) + " من " + num(TOTAL) + " يومًا. خطوة صغيرة صادقة كل يوم.";
    } else {
      $("btn-start").textContent = "ابدأ الرحلة";
    }
    var sl = $("start-streak");
    if (sk.current > 0) {
      sl.hidden = false;
      sl.textContent = "🔥 سلسلتك الحالية: " + num(sk.current) + (sk.current === 1 ? " يوم" : " أيام متتالية");
    } else sl.hidden = true;
  }

  /* ===== عداد الذكر ===== */
  function renderCounter() {
    var count = st.dhikrCounts[st.cur] || 0, goal = st.dhikrGoal;
    $("count-num").textContent = num(count);
    $("count-label").textContent = goal ? "من " + num(goal) : "اضغط للعدّ";
    $("count-bar").style.width = goal ? Math.min(100, Math.round(count / goal * 100)) + "%" : "0%";
    $("btn-count").classList.toggle("goal-hit", !!goal && count >= goal);
    document.querySelectorAll(".goal-chips button").forEach(function (b) {
      b.classList.toggle("on", parseInt(b.dataset.goal, 10) === goal);
    });
  }

  function renderDay() {
    if (!isUnlocked(st.cur)) st.cur = frontier();
    var n = st.cur, l = lesson(n);
    $("card-quiz").hidden = true;
    $("d-num").textContent = "اليوم " + num(n) + " من " + num(TOTAL);
    $("d-stage").textContent = stageOf(n).name;
    $("d-bar").style.width = Math.round((doneCount() / TOTAL) * 100) + "%";
    $("d-title").textContent = l && l.title ? l.title : "درس اليوم " + num(n);
    var t = $("d-text");
    t.textContent = "";
    if (l && l.text) {
      String(l.text).split("\n").forEach(function (line) {
        if (!line.trim()) return;
        var p = document.createElement("p");
        p.textContent = line;
        t.appendChild(p);
      });
    } else {
      var p = document.createElement("p");
      p.textContent = "اقرأ درس اليوم من مصدره في المدونة بالأسفل.";
      t.appendChild(p);
    }
    fillCard("card-verse", "d-verse", l && l.verse, true);
    var dhikr = fillCard("card-dhikr", "d-dhikr", l && l.dhikr, false);
    if (dhikr) renderCounter();
    fillCard("card-q", "d-q", l && l.question, false);
    var s = $("d-src");
    s.textContent = "";
    if (l && l.src) {
      s.append("المصدر: " + SOURCE + " — ");
      var a = document.createElement("a");
      a.href = l.src; a.target = "_blank"; a.rel = "noopener";
      a.textContent = "اقرأ الدرس في المدونة";
      s.append(a);
    }
    var doneBtn = $("btn-done");
    doneBtn.textContent = st.done[n] ? "منجز ✓ · أعد الاختبار" : "أنهيت الدرس، ابدأ الاختبار";
    doneBtn.classList.toggle("done-state", !!st.done[n]);
    doneBtn.disabled = !l || !quizFor(n);
    $("btn-prev").disabled = n <= 1 || !isUnlocked(n - 1);
    var nextBtn = $("btn-next");
    nextBtn.disabled = n >= TOTAL;
    nextBtn.textContent = (n < TOTAL && !isUnlocked(n + 1)) ? "التالي 🔒" : "التالي ←";
  }

  /* ===== فهرس الدروس ===== */
  function lessonRow(l, snippet) {
    var locked = !isUnlocked(l.day);
    var b = document.createElement("button");
    b.type = "button";
    b.className = "lesson-row" + (st.done[l.day] ? " done" : "") + (l.day === st.cur ? " current" : "") + (locked ? " locked" : "");
    if (locked) b.setAttribute("aria-label", "اليوم " + num(l.day) + " — مقفول");
    var badge = document.createElement("span");
    badge.className = "day-badge";
    badge.textContent = st.done[l.day] ? "✓" : (locked ? "🔒" : num(l.day));
    var title = document.createElement("span");
    title.className = "row-title";
    title.textContent = "اليوم " + num(l.day) + ": " + (l.title || "");
    if (locked) snippet = "مقفول — أكمل الدرس السابق واجتز اختباره ليُفتح";
    if (snippet) {
      var sn = document.createElement("span");
      sn.className = "row-snippet";
      sn.textContent = snippet;
      title.appendChild(sn);
    }
    b.appendChild(badge); b.appendChild(title);
    if (st.done[l.day]) {
      var chk = document.createElement("span");
      chk.className = "row-check"; chk.textContent = "منجز";
      b.appendChild(chk);
    } else if (locked) {
      var lk = document.createElement("span");
      lk.className = "row-check locked-tag"; lk.textContent = "مقفول";
      b.appendChild(lk);
    }
    b.onclick = function () { goDay(l.day); };
    return b;
  }
  function renderIndex() {
    var list = $("index-list");
    list.textContent = "";
    $("index-meta").textContent = "خلصت " + num(doneCount()) + " من " + num(TOTAL) + " — الدروس تُفتح بالترتيب بعد اجتياز اختبار كل درس";
    STAGES.forEach(function (s) {
      var h = document.createElement("h3");
      h.className = "stage-title";
      var doneIn = 0;
      for (var i = s.from; i <= s.to; i++) if (st.done[i]) doneIn++;
      var name = document.createElement("span");
      name.textContent = (stageDone(s) ? "🏅 " : "") + s.name;
      var cnt = document.createElement("span");
      cnt.className = "stage-count";
      cnt.textContent = "الأيام " + num(s.from) + "–" + num(s.to) + " · " + num(doneIn) + "/" + num(s.to - s.from + 1);
      h.appendChild(name); h.appendChild(cnt);
      list.appendChild(h);
      for (var d = s.from; d <= s.to; d++) {
        var l = lesson(d);
        if (l) list.appendChild(lessonRow(l));
      }
    });
  }

  /* ===== البحث ===== */
  function normalizeAr(s) {
    return String(s || "")
      .replace(/[\u064B-\u0652\u0670\u0640]/g, "")
      .replace(/[إأآٱ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي")
      .replace(/ؤ/g, "و").replace(/ئ/g, "ي")
      .replace(/[٠-٩]/g, function (c) { return "٠١٢٣٤٥٦٧٨٩".indexOf(c); })
      .toLowerCase();
  }
  function lessonHaystack(l) {
    var v = fieldParts(l.verse), d = fieldParts(l.dhikr), q = fieldParts(l.question);
    return normalizeAr([l.title, l.text, v && v.t, d && d.t, q && q.t].join("\n"));
  }
  var hayCache = {};
  function searchLessons(query) {
    var q = normalizeAr(query).trim();
    if (!q) return [];
    var words = q.split(/\s+/);
    return LESSONS.filter(function (l) {
      if (!hayCache[l.day]) hayCache[l.day] = lessonHaystack(l);
      return words.every(function (w) { return hayCache[l.day].indexOf(w) >= 0; });
    });
  }
  function renderSearch() {
    var input = $("search-input"), box = $("search-results"), meta = $("search-meta");
    var q = input.value.trim();
    box.textContent = "";
    if (!q) {
      meta.textContent = "اكتب كلمة وسنبحث في الدروس الأربعين كلها.";
      return;
    }
    var results = searchLessons(q);
    if (!results.length) {
      meta.textContent = "";
      var empty = document.createElement("p");
      empty.className = "empty-state";
      empty.textContent = "لا نتائج عن «" + q + "» 🌿 جرّب كلمة أخرى أو صيغة أبسط.";
      box.appendChild(empty);
      return;
    }
    meta.textContent = "وجدنا " + num(results.length) + (results.length === 1 ? " درسًا" : " دروس") + " — النتائج المقفولة تُفتح بعد اجتياز اختبار الدرس السابق.";
    results.forEach(function (l) {
      var text = String(l.text || "").replace(/\s+/g, " ").trim();
      box.appendChild(lessonRow(l, isUnlocked(l.day) ? text.slice(0, 130) + "…" : null));
    });
  }

  /* ===== التقدم والسلسلة والشارات ===== */
  function renderProgress() {
    var bar = $("p-bar");
    bar.textContent = "";
    var c = doneCount(), sk = streaks();
    for (var i = 1; i <= TOTAL; i++) {
      var b = document.createElement("button");
      b.type = "button";
      var locked = !isUnlocked(i);
      b.textContent = st.done[i] ? "✓" : (locked ? "🔒" : num(i));
      b.setAttribute("aria-label", "اليوم " + num(i) + (st.done[i] ? " — منجز" : locked ? " — مقفول" : ""));
      if (st.done[i]) b.classList.add("done");
      if (locked) b.classList.add("locked");
      if (i === st.cur) b.classList.add("current");
      (function (k) { b.onclick = function () { goDay(k); }; })(i);
      bar.appendChild(b);
    }
    $("p-sum").textContent = "خلصت " + num(c) + " من " + num(TOTAL) + " يومًا";
    $("p-barfill").style.width = Math.round((c / TOTAL) * 100) + "%";
    $("p-note").textContent =
      c === 0 ? "رحلتك تبدأ بخطوة واحدة صادقة اليوم." :
      c >= TOTAL ? "أتممت الأربعين يومًا، تقبل الله منك وثبّت قلبك 🌿" :
      "باقي " + num(TOTAL - c) + " يومًا. الثبات يبدأ بخطوة صغيرة صادقة كل يوم.";
    $("p-streak").textContent = num(sk.current);
    $("p-streak-best").textContent = num(sk.best);
    var badges = $("p-badges");
    badges.textContent = "";
    STAGES.forEach(function (s) {
      var span = document.createElement("span");
      var won = stageDone(s);
      span.className = "badge" + (won ? " won" : "");
      span.textContent = (won ? "🏅 " : "") + s.name;
      badges.appendChild(span);
    });
  }

  function renderSettings() {
    applyTheme(); applyFont();
    $("r-on").checked = !!st.remind;
    $("r-time").value = st.time || "20:00";
    $("r-note").textContent = "التذكير يعمل عند فتح التطبيق أو بقائه مفتوحًا في الخلفية؛ لأن التطبيق بدون سيرفر ولا يستطيع إرسال إشعارات والتطبيق مغلق تمامًا.";
  }
  function checkReminder() {
    if (!st.remind || !("Notification" in window) || Notification.permission !== "granted") return;
    var now = new Date(), hm = ("0" + now.getHours()).slice(-2) + ":" + ("0" + now.getMinutes()).slice(-2);
    var today = now.toDateString();
    if (hm >= st.time && st.lastNotified !== today) {
      st.lastNotified = today; save();
      if (navigator.serviceWorker) {
        navigator.serviceWorker.ready.then(function (r) {
          r.showNotification("تزكية القلب — ٤٠ يوم", { body: "درس اليوم في انتظارك", icon: "icons/icon-192.png?v=2" });
        });
      }
    }
  }

  /* ===== المشاركة فقط (لا نسخ نصوص) ===== */
  function shareText(l) {
    var v = fieldParts(l.verse), d = fieldParts(l.dhikr);
    var lines = ["🌿 تزكية القلب — اليوم " + num(l.day) + " من " + num(TOTAL), l.title || ""];
    if (v) lines.push("", "﴿" + v.t + "﴾" + (v.r ? " — " + v.r : ""));
    if (d) lines.push("", "📿 " + d.t);
    lines.push("", "تابع الرحلة: " + APP_URL);
    if (l.src) lines.push("مصدر الدرس: " + l.src);
    return lines.join("\n");
  }
  function wrapLines(ctx, text, maxWidth) {
    var words = String(text).split(/\s+/), lines = [], line = "";
    words.forEach(function (w) {
      var test = line ? line + " " + w : w;
      if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = w; }
      else line = test;
    });
    if (line) lines.push(line);
    return lines;
  }
  function shareImage(l) {
    var v = fieldParts(l.verse), d = fieldParts(l.dhikr);
    var canvas = document.createElement("canvas");
    canvas.width = 1080; canvas.height = 1080;
    var ctx = canvas.getContext("2d");
    if (!ctx) { toast("المشاركة غير مدعومة على هذا الجهاز"); return; }
    var grad = ctx.createLinearGradient(0, 0, 0, 1080);
    grad.addColorStop(0, "#1a5c44"); grad.addColorStop(1, "#0e3527");
    ctx.fillStyle = grad; ctx.fillRect(0, 0, 1080, 1080);
    ctx.strokeStyle = "#c49a3f"; ctx.lineWidth = 6;
    ctx.strokeRect(48, 48, 984, 984);
    ctx.textAlign = "center"; ctx.direction = "rtl";
    function drawTexts() {
      /* توزيع عمودي متوازن: لوجو، هوية، عنوان، آية/ذكر، سطر بوابة أسفل الإطار.
         الظاهر في الصورة مختصر فقط؛ الرابط الكامل يبقى في نص المشاركة لا في الصورة. */
      ctx.fillStyle = "#e3c476";
      ctx.font = "700 46px 'Noto Naskh Arabic', Tahoma, serif";
      ctx.fillText("الروحانيات في الإسلام", 540, 392);
      ctx.fillStyle = "#f7f3ea";
      ctx.font = "700 66px 'Noto Naskh Arabic', Tahoma, serif";
      ctx.fillText("تزكية القلب — اليوم " + num(l.day) + " من " + num(TOTAL), 540, 492);
      ctx.font = "700 58px 'Noto Naskh Arabic', Tahoma, serif";
      var titleLines = wrapLines(ctx, l.title || "", 880).slice(0, 2);
      var quote = v ? "﴿" + v.t + "﴾" + (v.r ? " — " + v.r : "") : (d ? "📿 " + d.t : "");
      ctx.font = "46px 'Noto Naskh Arabic', Tahoma, serif";
      var quoteLines = quote ? wrapLines(ctx, quote, 840).slice(0, 4) : [];
      /* كتلة العنوان والآية تتوسط المساحة بين ٥٤٠ و٨٧٠ مهما كان عدد الأسطر */
      var blockH = titleLines.length * 80 + (quoteLines.length ? 56 + quoteLines.length * 68 : 0);
      var y = 540 + Math.max(0, (330 - blockH) / 2) + 58;
      ctx.fillStyle = "#f7f3ea";
      ctx.font = "700 58px 'Noto Naskh Arabic', Tahoma, serif";
      titleLines.forEach(function (line) { ctx.fillText(line, 540, y); y += 80; });
      if (quoteLines.length) {
        /* فاصل ذهبي صغير بين العنوان والآية */
        ctx.strokeStyle = "#c49a3f"; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(440, y - 38); ctx.lineTo(640, y - 38); ctx.stroke();
        ctx.fillStyle = "#e9e2cf";
        ctx.font = "46px 'Noto Naskh Arabic', Tahoma, serif";
        y += 28;
        quoteLines.forEach(function (line) { ctx.fillText(line, 540, y); y += 68; });
      }
      /* سطر البوابة المختصر أسفل الإطار */
      ctx.strokeStyle = "rgba(196,154,63,.55)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(180, 918); ctx.lineTo(900, 918); ctx.stroke();
      ctx.fillStyle = "#e3c476";
      ctx.font = "700 42px 'Noto Naskh Arabic', Tahoma, serif";
      ctx.fillText("بوابة الروحانيات: elrohaneyat.surge.sh", 540, 982);
      finish();
    }
    function finish() {
      canvas.toBlob(function (blob) {
        if (!blob) { toast("المشاركة غير مدعومة على هذا الجهاز"); return; }
        var file = null;
        try { file = new File([blob], "tazkiya-day-" + l.day + ".png", { type: "image/png" }); } catch (e) {}
        if (file && navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
          navigator.share({ files: [file], title: "تزكية القلب — اليوم " + num(l.day) }).catch(function () {});
        } else {
          toast("المشاركة غير مدعومة على هذا الجهاز");
        }
      }, "image/png");
    }
    var img = new Image();
    img.onload = function () { try { ctx.drawImage(img, 425, 84, 230, 230); } catch (e) {} drawTexts(); };
    img.onerror = drawTexts;
    img.src = "logo.svg?v=2";
  }


  /* ===== اختبار الدرس والقفل التسلسلي ===== */
  var QUIZ = Array.isArray(window.QUIZ) ? window.QUIZ : [];
  function quizFor(n) {
    var q = QUIZ.find(function (x) { return x.day === n; });
    return (q && Array.isArray(q.questions) && q.questions.length) ? q : null;
  }
  var quizState = null; // {day, order:[[optIdx...] per question], picked:[], submitted:bool}
  function shuffled(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function openQuiz() {
    var n = st.cur, q = quizFor(n);
    if (!q) { toast("اختبار هذا الدرس غير متاح بعد"); return; }
    quizState = {
      day: n, picked: q.questions.map(function () { return -1; }), submitted: false,
      order: q.questions.map(function (qq) { return shuffled(qq.options.map(function (_, i) { return i; })); })
    };
    $("card-quiz").hidden = false;
    $("quiz-intro").textContent = st.done[n]
      ? "أعد اختبار اليوم " + num(n) + " للمراجعة — إنجازك محفوظ مهما كانت النتيجة. الاجتياز بإجابة سؤالين من ثلاثة على الأقل."
      : "أجب عن أسئلة اليوم " + num(n) + " الثلاثة من نص الدرس. الاجتياز بإجابة سؤالين من ثلاثة على الأقل، وبه يُفتح الدرس التالي.";
    $("quiz-result").hidden = true;
    $("btn-quiz-submit").hidden = false;
    $("btn-quiz-retry").hidden = true;
    $("btn-quiz-next").hidden = true;
    renderQuiz();
    $("card-quiz").scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function renderQuiz() {
    var q = quizFor(quizState.day), body = $("quiz-body");
    body.textContent = "";
    q.questions.forEach(function (qq, qi) {
      var box = document.createElement("div");
      box.className = "quiz-q";
      var h = document.createElement("p");
      h.className = "quiz-question";
      h.textContent = num(qi + 1) + ". " + qq.q;
      box.appendChild(h);
      quizState.order[qi].forEach(function (optIdx) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "quiz-opt";
        b.textContent = qq.options[optIdx];
        if (quizState.picked[qi] === optIdx) b.classList.add("picked");
        if (quizState.submitted) {
          b.disabled = true;
          if (optIdx === qq.answer) b.classList.add("correct");
          else if (quizState.picked[qi] === optIdx) b.classList.add("wrong");
        } else {
          b.onclick = function () { quizState.picked[qi] = optIdx; renderQuiz(); };
        }
        box.appendChild(b);
      });
      body.appendChild(box);
    });
  }
  function submitQuiz() {
    if (!quizState || quizState.submitted) return;
    if (quizState.picked.some(function (p) { return p < 0; })) {
      toast("أجب عن الأسئلة الثلاثة أولًا 🌿");
      return;
    }
    var n = quizState.day, q = quizFor(n), score = 0;
    q.questions.forEach(function (qq, qi) { if (quizState.picked[qi] === qq.answer) score++; });
    quizState.submitted = true;
    renderQuiz();
    var passed = score >= 2; // قاعدة الاجتياز: سؤالان من ثلاثة على الأقل
    var res = $("quiz-result");
    res.hidden = false;
    $("btn-quiz-submit").hidden = true;
    if (passed) {
      var already = !!st.done[n];
      if (!already) {
        var s = stageOf(n), wasStageDone = stageDone(s);
        st.done[n] = true;
        st.doneDates[n] = dateKey(new Date());
        save();
        if (!wasStageDone && stageDone(s) && !st.celebrated[s.from]) {
          st.celebrated[s.from] = true; save();
          var cel = $("celebrate");
          cel.textContent = doneCount() >= TOTAL
            ? "🏆 أتممت رحلة الأربعين يومًا كلها، تقبل الله منك وثبّت قلبك 🌿"
            : "🏅 أحسنت! أكملت مرحلة «" + s.name + "» — واصل، خطوة صغيرة صادقة كل يوم.";
          cel.hidden = false;
        }
      }
      res.textContent = "🎉 أحسنت! أجبت عن " + num(score) + " من " + num(q.questions.length) + " — اجتزت اختبار اليوم " + num(n) +
        (n < TOTAL ? " وفُتح لك الدرس التالي 🔓" : " وأتممت الرحلة كلها 🌿");
      res.className = "quiz-result pass";
      if (navigator.vibrate) navigator.vibrate([60, 40, 60]);
      $("btn-quiz-next").hidden = n >= TOTAL;
      // تحديث أزرار اليوم دون إخفاء الاختبار
      var keepQuiz = true;
      renderDayKeepQuiz();
    } else {
      res.textContent = "أجبت عن " + num(score) + " من " + num(q.questions.length) + " — الاجتياز بسؤالين على الأقل. راجع الدرس وحاول مرة أخرى، الإعادة بلا حد 🌿";
      res.className = "quiz-result fail";
      $("btn-quiz-retry").hidden = false;
    }
  }
  function renderDayKeepQuiz() {
    var card = $("card-quiz"), wasHidden = card.hidden;
    renderDay();
    card.hidden = wasHidden;
  }

  /* ===== الأحداث ===== */
  $("btn-start").onclick = function () { st.started = true; save(); show("day"); };
  $("btn-start-index").onclick = function () { show("index"); };
  $("btn-start-search").onclick = function () { show("search"); };
  $("btn-done").onclick = function () { openQuiz(); };
  $("btn-quiz-submit").onclick = submitQuiz;
  $("btn-quiz-retry").onclick = function () { openQuiz(); };
  $("btn-quiz-close").onclick = function () { $("card-quiz").hidden = true; };
  $("btn-quiz-next").onclick = function () { goDay(quizState.day + 1); };
  $("btn-prev").onclick = function () { if (st.cur > 1 && isUnlocked(st.cur - 1)) { st.cur--; save(); $("celebrate").hidden = true; renderDay(); window.scrollTo(0, 0); } };
  $("btn-next").onclick = function () {
    if (st.cur >= TOTAL) return;
    if (!isUnlocked(st.cur + 1)) { lockedMsg(st.cur + 1); return; }
    st.cur++; save(); $("celebrate").hidden = true; renderDay(); window.scrollTo(0, 0);
  };
  $("btn-home").onclick = function () { show("start"); };
  $("btn-reset").onclick = function () {
    if (window.confirm("تصفير تقدمك والبدء من اليوم الأول؟")) {
      st.done = {}; st.doneDates = {}; st.celebrated = {}; st.dhikrCounts = {};
      st.cur = 1; st.started = false; save(); show("start");
    }
  };
  document.querySelectorAll("#tabs button").forEach(function (b) {
    b.onclick = function () { show(b.dataset.go); };
  });
  document.querySelectorAll(".theme-toggle").forEach(function (b) {
    b.onclick = function () {
      var order = ["system", "light", "dark"];
      setThemeMode(order[(order.indexOf(st.themeMode) + 1) % order.length]);
      toast("المظهر: " + THEME_LABELS[st.themeMode] + " " + THEME_ICONS[st.themeMode]);
    };
  });
  document.querySelectorAll("[data-theme-mode]").forEach(function (b) {
    b.onclick = function () { setThemeMode(b.dataset.themeMode); };
  });
  $("font-up").onclick = function () { st.fontScale = Math.min(2, st.fontScale + 1); save(); applyFont(); };
  $("font-down").onclick = function () { st.fontScale = Math.max(0, st.fontScale - 1); save(); applyFont(); };
  $("search-input").addEventListener("input", renderSearch);

  $("btn-count").onclick = function () {
    var before = st.dhikrCounts[st.cur] || 0;
    st.dhikrCounts[st.cur] = before + 1;
    save(); renderCounter();
    if (st.dhikrGoal && before < st.dhikrGoal && st.dhikrCounts[st.cur] >= st.dhikrGoal) {
      toast("أتممت " + num(st.dhikrGoal) + "، تقبل الله ذكرك 📿");
      if (navigator.vibrate) navigator.vibrate(80);
    }
  };
  document.querySelectorAll(".goal-chips button").forEach(function (b) {
    b.onclick = function () { st.dhikrGoal = parseInt(b.dataset.goal, 10) || 0; save(); renderCounter(); };
  });
  $("btn-count-reset").onclick = function () {
    st.dhikrCounts[st.cur] = 0; save(); renderCounter(); toast("صفّرنا العداد");
  };

  $("btn-share").onclick = function () {
    var l = lesson(st.cur);
    if (!l) return;
    var text = shareText(l);
    if (navigator.share) {
      navigator.share({ title: "تزكية القلب — اليوم " + num(l.day), text: text, url: APP_URL })
        .catch(function () { /* ألغى المستخدم المشاركة */ });
    } else toast("المشاركة غير مدعومة على هذا الجهاز");
  };
  $("btn-share-img").onclick = function () {
    var l = lesson(st.cur);
    if (l) shareImage(l);
  };

  $("r-time").onchange = function () { st.time = this.value; save(); };
  $("r-on").onchange = function () {
    var on = this.checked, box = this;
    if (on && "Notification" in window && Notification.permission !== "granted") {
      Notification.requestPermission().then(function (p) {
        if (p !== "granted") { box.checked = false; on = false; }
        st.remind = on; save();
      });
    } else { st.remind = on; save(); }
  };

  applyTheme(); applyFont();
  if ("serviceWorker" in navigator && location.protocol.indexOf("http") === 0) {
    navigator.serviceWorker.register("sw.js").catch(function () {});
  }
  show(st.started ? "day" : "start");
  checkReminder();
  setInterval(checkReminder, 60000);
})();

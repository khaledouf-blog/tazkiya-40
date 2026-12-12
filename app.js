(function () {
  var $ = function (id) { return document.getElementById(id); };
  var KEY = "tazkiya.v1";
  var st = { started: false, done: {}, cur: 1, remind: false, time: "20:00", lastNotified: "" };
  try { st = Object.assign(st, JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }
  function lesson(n) { return window.LESSONS.find(function (l) { return l.day === n; }); }
  var EMPTY = "لم يُضف بعد";

  function show(name) {
    ["start", "day", "progress", "settings"].forEach(function (s) { $("s-" + s).hidden = s !== name; });
    $("tabs").hidden = name === "start";
    document.querySelectorAll("#tabs button").forEach(function (b) { b.classList.toggle("on", b.dataset.go === name); });
    if (name === "day") renderDay();
    if (name === "progress") renderProgress();
    if (name === "settings") renderSettings();
  }
  function fill(el, val) {
    el.textContent = val || EMPTY; el.classList.toggle("empty", !val);
  }
  function renderDay() {
    var n = st.cur, l = lesson(n);
    $("d-num").textContent = "اليوم " + n + " من " + window.TOTAL_DAYS;
    $("d-title").textContent = l ? l.title : "—";
    var t = $("d-text");
    t.textContent = "";
    if (l && l.text) {
      l.text.split("\n").forEach(function (line) {
        var p = document.createElement("p");
        p.textContent = line;
        t.appendChild(p);
      });
      t.classList.remove("empty");
    } else {
      t.textContent = l ? "نص الدرس لم يُضف بعد — اقرأه من المصدر بالأسفل." : "لا يوجد درس لهذا اليوم بعد.";
      t.classList.add("empty");
    }
    fill($("d-verse"), l && l.verse ? "﴿" + l.verse.t + "﴾ — " + l.verse.r : "");
    fill($("d-dhikr"), l && l.dhikr ? l.dhikr.t : "");
    fill($("d-q"), l && l.question ? l.question.t : "");
    var s = $("d-src"); s.textContent = "";
    if (l) {
      s.append("المصدر: " + window.SOURCE_NAME + " — ");
      var a = document.createElement("a"); a.href = l.src; a.target = "_blank"; a.rel = "noopener"; a.textContent = "رابط الدرس"; s.append(a);
    }
    $("btn-done").textContent = st.done[n] ? "تم ✓ (إلغاء)" : "تم ✓";
    $("btn-done").disabled = !l;
    $("btn-prev").disabled = n <= 1; $("btn-next").disabled = n >= window.TOTAL_DAYS;
  }
  function renderProgress() {
    var bar = $("p-bar"); bar.textContent = "";
    var c = 0;
    for (var i = 1; i <= window.TOTAL_DAYS; i++) {
      var d = document.createElement("div"); d.textContent = st.done[i] ? "✓" : String(i);
      if (st.done[i]) { d.classList.add("done"); c++; }
      if (!lesson(i)) d.classList.add("none");
      (function (k) { d.onclick = function () { st.cur = k; save(); show("day"); }; })(i);
      bar.appendChild(d);
    }
    $("p-sum").textContent = "خلصت " + c + " من " + window.TOTAL_DAYS + " يوم";
  }
  function renderSettings() {
    $("r-on").checked = st.remind; $("r-time").value = st.time;
    $("r-note").textContent = "التذكير يعمل عند فتح التطبيق أو بقاءه مفتوحًا في الخلفية؛ لأن التطبيق بدون سيرفر ولا يستطيع إرسال إشعارات والتطبيق مغلق تمامًا.";
  }
  function checkReminder() {
    if (!st.remind || !("Notification" in window) || Notification.permission !== "granted") return;
    var now = new Date(), hm = ("0" + now.getHours()).slice(-2) + ":" + ("0" + now.getMinutes()).slice(-2);
    var today = now.toDateString();
    if (hm >= st.time && st.lastNotified !== today) {
      st.lastNotified = today; save();
      navigator.serviceWorker.ready.then(function (r) {
        r.showNotification("تزكية القلب — ٤٠ يوم", { body: "درس اليوم في انتظارك", icon: "icons/icon-192.png" });
      });
    }
  }

  $("btn-start").onclick = function () { st.started = true; save(); show("day"); };
  $("btn-done").onclick = function () { if (st.done[st.cur]) delete st.done[st.cur]; else st.done[st.cur] = true; save(); renderDay(); };
  $("btn-prev").onclick = function () { st.cur--; save(); renderDay(); };
  $("btn-next").onclick = function () { st.cur++; save(); renderDay(); };
  document.querySelectorAll("#tabs button").forEach(function (b) { b.onclick = function () { show(b.dataset.go); }; });
  $("r-time").onchange = function () { st.time = this.value; save(); };
  $("r-on").onchange = function () {
    var on = this.checked, box = this;
    if (on && "Notification" in window && Notification.permission !== "granted") {
      Notification.requestPermission().then(function (p) { if (p !== "granted") { box.checked = false; on = false; } st.remind = on; save(); });
    } else { st.remind = on; save(); }
  };

  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(function () {});
  show(st.started ? "day" : "start");
  checkReminder(); setInterval(checkReminder, 60000);
})();

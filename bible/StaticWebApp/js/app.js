/* StaticWebApp: header, navigation, text size, themes, verse selection, copy / share / image,
   bookmarks, highlights and notes, reading plans, verse of the day, reminders, offline download,
   pop-ups for footnotes and cross references, swipe between chapters and listening.
   Plain ES5, no libraries, so that it runs in old Android / iOS web views. */
(function () {
  "use strict";
  var win = window, doc = document, root = doc.documentElement, body = doc.body;
  var ROOT = body.getAttribute("data-root") || "";
  var DATA = win.BIBLE_INFO || { info: {}, books: [] };
  var BOOKS = DATA.books || [];
  var INFO = DATA.info || {};
  var curBook = parseInt(body.getAttribute("data-book"), 10) || 0;
  var curChap = parseInt(body.getAttribute("data-chapter"), 10) || 0;
  var onChapter = curBook > 0;
  var NAV = win.navigator;
  var INDEX = DATA.indexWord || "Index";
  var HELPWORD = DATA.helpWord || "Help";
  var VOTD = DATA.votdWord || "Verse of the day";
  var LINKS = {
    freely: "“Freely you have received; Freely give” — Matt 10:8",
    site: "https://wordofgod.in/", team: "https://www.wordofgodteam.com/"
  };

  var store = {
    get: function (k) { try { return win.localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { win.localStorage.setItem(k, v); } catch (e) { /* private mode */ } }
  };
  function esc(t) {
    return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function byId(id) { return doc.getElementById(id); }

  var PATHS = {
    left: "M15 5l-7 7 7 7", right: "M9 5l7 7-7 7",
    first: "M18 5l-7 7 7 7M11 5l-7 7 7 7", last: "M6 5l7 7-7 7M13 5l7 7-7 7",
    list: "M4 6h16M4 12h16M4 18h16", up: "M5 15l7-7 7 7M12 8v11",
    copy: "M9 9h11v11H9zM5 15V4h11", share: "M12 3v12M7 8l5-5 5 5M5 14v6h14v-6",
    close: "M6 6l12 12M18 6L6 18", image: "M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4",
    mark: "M4 20h6M14 4l6 6-9 9-6-6z", bookmark: "M6 3h12v18l-6-4-6 4z", note: "M5 4h14v12H9l-4 4z"
  };
  function icon(name) {
    return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="' + PATHS[name] + '"/></svg>';
  }

  /* ---- chapters in reading order ---- */
  var flat = [], bookStart = {}, position = -1;
  (function () {
    for (var i = 0; i < BOOKS.length; i++) {
      var chapters = BOOKS[i].chapters || [];
      bookStart[i] = flat.length;
      for (var j = 0; j < chapters.length; j++) {
        if (BOOKS[i].number === curBook && chapters[j] === curChap) { position = flat.length; }
        flat.push({ b: i, book: BOOKS[i].number, c: chapters[j] });
      }
    }
  })();
  function pageUrl(item) { return ROOT + "data/" + item.book + "/" + item.c + ".html"; }
  function chapterUrl(book, chapter, verse) {
    return ROOT + "data/" + book + "/" + chapter + ".html" + (verse ? "#v" + verse : "");
  }
  function bookAt(number) {
    for (var i = 0; i < BOOKS.length; i++) { if (BOOKS[i].number === number) { return BOOKS[i]; } }
    return null;
  }
  function bookIndex() {
    for (var i = 0; i < BOOKS.length; i++) { if (BOOKS[i].number === curBook) { return i; } }
    return -1;
  }
  var prevChapter = position > 0 ? flat[position - 1] : null;
  var nextChapter = position >= 0 && position < flat.length - 1 ? flat[position + 1] : null;
  var bi = bookIndex();
  var prevBook = bi > 0 ? flat[bookStart[bi - 1]] : null;
  var nextBook = bi >= 0 && bi < BOOKS.length - 1 ? flat[bookStart[bi + 1]] : null;
  var bookName = bi >= 0 ? BOOKS[bi].name : "";
  function longName(number) { var b = bookAt(number); return b ? b.name : String(number); }
  function shortName(number) { var b = bookAt(number); return b ? (b.shortName || b.name) : String(number); }
  /* reference of copied / shared text and pictures: the short book name */
  function shortLabel(number, c, v, e) { return shortName(number) + " " + c + (v ? ":" + v + (e > v ? "-" + e : "") : ""); }
  function placeLabel(number, c, v, e) { return longName(number) + " " + c + (v ? ":" + v + (e > v ? "-" + e : "") : ""); }

  function link(cls, item, name, label) {
    if (!item) { return '<span class="btn off" aria-hidden="true">' + icon(name) + "</span>"; }
    return '<a class="btn ' + cls + '" href="' + pageUrl(item) + '" aria-label="' + esc(label) + '" title="' + esc(label) + '">' + icon(name) + "</a>";
  }

  /* ---- sheets (pop-ups) and toast ---- */
  var toast = doc.createElement("div");
  toast.id = "toast"; toast.setAttribute("role", "status");
  body.appendChild(toast);
  var toastTimer = 0;
  function say(message) {
    toast.textContent = message; toast.className = "show";
    win.clearTimeout(toastTimer);
    toastTimer = win.setTimeout(function () { toast.className = ""; }, 2200);
  }
  function closeSheet() { var d = byId("dialog"); if (d) { body.removeChild(d); } }
  function sheet(html, onAct) {
    closeSheet();
    var box = doc.createElement("div");
    box.id = "dialog";
    box.innerHTML = '<div class="sheet">' + html + "</div>";
    box.onclick = function (e) {
      var node = e.target;
      if (node === box) { closeSheet(); return; }
      while (node && node !== box) {
        var act = node.getAttribute && node.getAttribute("data-do");
        if (act) {
          if (act === "close") { closeSheet(); } else if (onAct) { onAct(act, node, e); }
          return;
        }
        node = node.parentNode;
      }
    };
    body.appendChild(box);
    return box;
  }
  function closeButton() { return '<button class="btn x" type="button" data-do="close" aria-label="Close">' + icon("close") + "</button>"; }

  /* ---- text size, theme, notes ---- */
  var STEPS = [70, 80, 90, 100, 115, 130, 150, 175, 200, 240];
  function fontIndex() {
    var p = parseInt(store.get("bible.fs"), 10) || 100, best = 3, gap = 1e9;
    for (var i = 0; i < STEPS.length; i++) {
      if (Math.abs(STEPS[i] - p) < gap) { gap = Math.abs(STEPS[i] - p); best = i; }
    }
    return best;
  }
  function setFont(i) {
    i = Math.max(0, Math.min(STEPS.length - 1, i));
    root.style.fontSize = STEPS[i] + "%";
    store.set("bible.fs", String(STEPS[i]));
    var out = byId("fsval");
    if (out) { out.textContent = STEPS[i] + "%"; }
  }
  function setTheme(t) {
    root.setAttribute("data-theme", t);
    store.set("bible.theme", t);
    var buttons = doc.querySelectorAll("#menu [data-theme]");
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].className = "btn" + (buttons[i].getAttribute("data-theme") === t ? " on" : "");
    }
  }
  function setNotes(show) {
    if (show) { root.className = root.className.replace(/\bhide-notes\b/g, "").replace(/\s+/g, " ").trim(); }
    else if (!/\bhide-notes\b/.test(root.className)) { root.className = (root.className + " hide-notes").trim(); }
    store.set("bible.notes", show ? "1" : "0");
    var b = byId("notesbtn");
    if (b) { b.className = "btn" + (show ? " on" : ""); b.textContent = show ? "On" : "Off"; }
  }

  /* ---- copy and share (text) ---- */
  function legacyCopy(text) {
    var area = doc.createElement("textarea"), ok = false;
    area.value = text; area.setAttribute("readonly", "");
    area.style.cssText = "position:fixed;top:0;left:0;opacity:0";
    body.appendChild(area); area.select();
    try { area.setSelectionRange(0, text.length); ok = doc.execCommand("copy"); } catch (e) { ok = false; }
    body.removeChild(area);
    return ok;
  }
  function copyText(text, message) {
    var done = function (ok) { say(ok ? (message || "Copied to clipboard") : "Could not copy"); };
    if (NAV.clipboard && win.isSecureContext) {
      NAV.clipboard.writeText(text).then(function () { done(true); }, function () { done(legacyCopy(text)); });
    } else { done(legacyCopy(text)); }
  }
  function shareDialog(text) {
    var q = encodeURIComponent(text);
    sheet('<div class="sh">' + closeButton() + '</div><pre>' + esc(text) + '</pre><div class="opts">' +
      '<a class="btn" target="_blank" rel="noopener" href="https://wa.me/?text=' + q + '">WhatsApp</a>' +
      '<a class="btn" target="_blank" rel="noopener" href="https://t.me/share/url?url=%20&amp;text=' + q + '">Telegram</a>' +
      '<a class="btn" href="mailto:?subject=' + encodeURIComponent(INFO.commonName || "Bible verse") + "&amp;body=" + q + '">Email</a>' +
      '<a class="btn" href="sms:?&amp;body=' + q + '">SMS</a>' +
      '<button class="btn" type="button" data-do="copy">' + icon("copy") + " Copy</button></div>",
      function (act) { if (act === "copy") { copyText(text); } });
  }
  /* extra (optional): a second value, e.g. a file name: Android gets (payload, extra), iOS {data: payload, name: extra} */
  function bridge(androidName, iosName, payload, extra) {
    try {
      if (win.Android && typeof win.Android[androidName] === "function") {
        if (extra === undefined) { win.Android[androidName](payload); } else { win.Android[androidName](payload, extra); }
        return true;
      }
    } catch (e1) { /* next */ }
    try {
      var h = win.webkit && win.webkit.messageHandlers && win.webkit.messageHandlers[iosName];
      if (h) { h.postMessage(extra === undefined ? payload : { data: payload, name: extra }); return true; }
    } catch (e2) { /* next */ }
    return false;
  }
  function shareText(text) {
    if (bridge("share", "share", text)) { return; }
    if (NAV.share) {
      NAV.share({ text: text }).then(function () {}, function (error) {
        if (!error || error.name !== "AbortError") { shareDialog(text); }
      });
      return;
    }
    shareDialog(text);
  }

  /* ---- scripts loaded on demand: chapters (for pop-ups) and the verses of the day ---- */
  var chapters = {}, votd = win.BIBLE_VOTD || null;
  win.BIBLE_CH = function (b, c, verses) { chapters[b + "." + c] = verses; };
  function loadScript(src, done) {
    var s = doc.createElement("script");
    s.charset = "utf-8"; s.src = src;
    s.onload = function () { done(true); };
    s.onerror = function () { done(false); };
    doc.getElementsByTagName("head")[0].appendChild(s);
  }
  function loadChapter(b, c, done) {
    var key = b + "." + c;
    if (chapters[key]) { done(chapters[key]); return; }
    loadScript(ROOT + "data/" + b + "/" + c + ".js", function () { done(chapters[key] || null); });
  }
  function loadVotd(done) {
    if (votd) { done(votd); return; }
    loadScript(ROOT + "data/verse-of-day.js", function () { votd = win.BIBLE_VOTD || []; done(votd); });
  }
  function dayNumber(d) { return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); }
  function todayVerse(list) {
    if (!list || !list.length) { return null; }
    var now = new Date();
    return list[(dayNumber(now) - Math.floor(Date.UTC(now.getFullYear(), 0, 0) / 864e5)) % list.length];
  }
  function verseText(v) {
    return v.t + "\n— " + shortLabel(v.b, v.c, v.v, v.e) + (INFO.abbr ? " (" + INFO.abbr + ")" : "");
  }

  /* ---- bookmarks, highlights and notes (kept on the device) ---- */
  var user = (function () {
    try { var u = JSON.parse(store.get("bible.user") || "null"); if (u && u.items) { return u; } } catch (e) { /* new */ }
    return { items: {} };
  })();
  function saveUser() { store.set("bible.user", JSON.stringify(user)); }
  function itemKey(b, c, v) { return b + ":" + c + ":" + v; }
  function tidyItem(k) {
    var it = user.items[k];
    if (it && !it.bm && !it.hl && !it.n) { delete user.items[k]; }
  }
  function decorate(el) {
    var it = user.items[itemKey(curBook, curChap, el.getAttribute("data-v"))];
    el.className = el.className.replace(/\s*\bu-[a-z]\b/g, "");
    var old = el.querySelectorAll(".mk");
    for (var i = 0; i < old.length; i++) { el.removeChild(old[i]); }
    if (!it) { return; }
    if (it.hl) { el.className += " u-" + it.hl; }
    if (it.bm || it.n) {
      var s = doc.createElement("span");
      s.className = "mk";
      s.innerHTML = (it.bm ? '<svg class="mki bmk" viewBox="0 0 24 24" aria-label="Bookmark"><path d="' + PATHS.bookmark + '"/></svg>' : "") +
        (it.n ? '<svg class="mki" viewBox="0 0 24 24" aria-label="Note"><path d="M4 4h16v12H9l-5 4zM8 8h8M8 12h5"/></svg>' : "");
      el.appendChild(s);
    }
  }
  function decorateAll() {
    var all = doc.querySelectorAll(".verse");
    for (var i = 0; i < all.length; i++) { decorate(all[i]); }
  }
  function sortedKeys() {
    return Object.keys(user.items).sort(function (a, b) {
      var x = a.split(":"), y = b.split(":");
      for (var i = 0; i < 3; i++) { if (+x[i] !== +y[i]) { return +x[i] - +y[i]; } }
      return 0;
    });
  }
  function download(name, text) {
    try {
      var blob = new win.Blob([text], { type: "application/json" });
      var a = doc.createElement("a");
      a.href = win.URL.createObjectURL(blob); a.download = name;
      body.appendChild(a); a.click(); body.removeChild(a);
      say("Saved " + name);
    } catch (e) { copyText(text, "Download is not possible here; the backup was copied"); }
  }
  function backupText() {
    return JSON.stringify({ app: "bible-reader", version: 1, bible: INFO.abbr || "", items: user.items }, null, 1);
  }
  function importBackup(text) {
    var data;
    try { data = JSON.parse(text); } catch (e) { say("That is not a backup file"); return; }
    if (!data || !data.items || typeof data.items !== "object") { say("That is not a backup file"); return; }
    var count = 0;
    for (var k in data.items) {
      if (Object.prototype.hasOwnProperty.call(data.items, k) && /^\d+:\d+:\d+$/.test(k)) {
        var it = data.items[k];
        user.items[k] = { s: String(it.s || ""), bm: it.bm ? 1 : 0, hl: /^[ygbp]$/.test(it.hl || "") ? it.hl : "", n: String(it.n || "") };
        tidyItem(k); count++;
      }
    }
    saveUser(); decorateAll();
    say(count + " items imported");
    showMine("bm");
  }
  function showMine(filter) {
    var rows = "", keys = sortedKeys();
    for (var i = 0; i < keys.length; i++) {
      var it = user.items[keys[i]], p = keys[i].split(":");
      if ((filter === "bm" && !it.bm) || (filter === "hl" && !it.hl) || (filter === "n" && !it.n)) { continue; }
      rows += '<div class="it"><a href="' + chapterUrl(p[0], p[1], p[2]) + '">' + esc(placeLabel(+p[0], p[1], p[2])) + "</a> " +
        (it.bm ? "★ " : "") + (it.hl ? '<span class="dot u-' + it.hl + '"></span> ' : "") +
        '<button class="btn sm" type="button" data-do="del" data-k="' + keys[i] + '" aria-label="Remove">' + icon("close") + "</button>" +
        (it.s ? '<p class="sn">' + esc(it.s) + "</p>" : "") + (it.n ? '<p class="nt">' + esc(it.n) + "</p>" : "") + "</div>";
    }
    var titles = { bm: "My bookmarks", hl: "My highlights", n: "My notes" },
      empty = { bm: "Tap a verse, then use the Bookmark button.", hl: "Tap a verse, then use the Highlight button.", n: "Tap a verse, then use the Note button." };
    sheet('<div class="sh"><h3>' + titles[filter] + '</h3>' + closeButton() + '</div>' +
      (rows || '<p class="muted">Nothing here yet. ' + empty[filter] + '</p>'),
      function (act, node) {
        if (act === "del") { delete user.items[node.getAttribute("data-k")]; saveUser(); decorateAll(); showMine(filter); }
      });
  }
  function showBackup() {
    sheet('<div class="sh"><h3>Backup and restore</h3>' + closeButton() + '</div>' +
      '<p class="muted">Bookmarks, highlights and notes are kept on this device only.</p>' +
      '<div class="opts"><button class="btn" type="button" data-do="export">Export file</button>' +
      '<button class="btn" type="button" data-do="copyall">Copy backup</button>' +
      '<label class="btn">Import file<input type="file" accept=".json,application/json" id="impfile" hidden></label></div>' +
      '<textarea id="imptext" rows="2" placeholder="Or paste a backup here"></textarea>' +
      '<button class="btn" type="button" data-do="import">Import pasted backup</button>',
      function (act, node) {
        if (act === "export") { download("bible-bookmarks-notes.json", backupText()); }
        else if (act === "copyall") { copyText(backupText(), "Backup copied"); }
        else if (act === "import") { importBackup(byId("imptext").value); }
      });
    var file = byId("impfile");
    if (file) {
      file.onchange = function () {
        if (!file.files || !file.files[0]) { return; }
        var reader = new win.FileReader();
        reader.onload = function () { importBackup(String(reader.result)); };
        reader.readAsText(file.files[0]);
      };
    }
  }

  /* ---- reading plans ---- */
  var PLANS = [
    { id: "year", name: "Whole Bible in a year", days: 365, test: function () { return true; } },
    { id: "nt90", name: "New Testament in 90 days", days: 90, test: function (b) { return b >= 40 && b <= 66; } },
    { id: "gospels30", name: "The four Gospels in 30 days", days: 30, test: function (b) { return b >= 40 && b <= 43; } },
    { id: "psalms30", name: "Psalms in 30 days", days: 30, test: function (b) { return b === 19; } }
  ];
  function planList(plan) {
    var list = [];
    for (var i = 0; i < flat.length; i++) { if (plan.test(flat[i].book)) { list.push(flat[i]); } }
    return list;
  }
  function savedPlan() {
    try {
      var p = JSON.parse(store.get("bible.plan") || "null");
      if (p) { for (var i = 0; i < PLANS.length; i++) { if (PLANS[i].id === p.id) { p.def = PLANS[i]; return p; } } }
    } catch (e) { /* none */ }
    return null;
  }
  function describeChapters(list) {
    var out = [], i = 0;
    while (i < list.length) {
      var j = i;
      while (j + 1 < list.length && list[j + 1].book === list[i].book && list[j + 1].c === list[j].c + 1) { j++; }
      out.push(longName(list[i].book) + " " + list[i].c + (j > i ? "–" + list[j].c : ""));
      i = j + 1;
    }
    return out.join(", ");
  }
  function planToday(plan) {
    var list = planList(plan.def), days = Math.min(plan.def.days, list.length);
    var s = plan.start.split("-");
    var index = dayNumber(new Date()) - Math.floor(Date.UTC(+s[0], +s[1] - 1, +s[2]) / 864e5);
    var result = { days: days, index: index, done: index >= days, chapters: [] };
    if (days && index >= 0 && index < days) {
      result.chapters = list.slice(Math.floor(index * list.length / days), Math.floor((index + 1) * list.length / days));
    }
    return result;
  }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function dateText(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function showPlan() {
    var plan = savedPlan(), html = '<div class="sh"><h3>Reading plan</h3>' + closeButton() + "</div>";
    if (!plan) {
      html += "<p>Choose a plan. Each day shows the chapters to read.</p><div class=\"col\">";
      for (var i = 0; i < PLANS.length; i++) {
        if (planList(PLANS[i]).length) { html += '<button class="btn wide" type="button" data-do="start" data-id="' + PLANS[i].id + '">' + esc(PLANS[i].name) + "</button>"; }
      }
      html += "</div>";
    } else {
      var t = planToday(plan);
      html += "<p><strong>" + esc(plan.def.name) + "</strong><br>" + (t.done ? "Plan complete. Well done!" : "Day " + (Math.max(t.index, 0) + 1) + " of " + t.days) + "</p>";
      if (t.chapters.length) {
        html += "<p>" + esc(describeChapters(t.chapters)) + '</p><div class="opts">';
        for (var c = 0; c < t.chapters.length; c++) {
          html += '<a class="btn" href="' + pageUrl(t.chapters[c]) + '">' + esc(longName(t.chapters[c].book) + " " + t.chapters[c].c) + "</a>";
        }
        html += "</div>";
      }
      html += '<div class="opts"><button class="btn" type="button" data-do="shift" data-d="1">Day before</button>' +
        '<button class="btn" type="button" data-do="shift" data-d="-1">Day after</button>' +
        '<button class="btn" type="button" data-do="stop">Stop plan</button></div>';
    }
    html += "<h4>Daily reminder</h4>" + reminderHtml();
    sheet(html, function (act, node) {
      if (act === "start") { store.set("bible.plan", JSON.stringify({ id: node.getAttribute("data-id"), start: dateText(new Date()) })); showPlan(); }
      else if (act === "stop") { store.set("bible.plan", ""); showPlan(); }
      else if (act === "shift") {
        var p = savedPlan(), s = p.start.split("-"), d = new Date(+s[0], +s[1] - 1, +s[2] + parseInt(node.getAttribute("data-d"), 10));
        p.start = dateText(d); delete p.def; store.set("bible.plan", JSON.stringify(p)); showPlan();
      } else if (act === "remon") { setReminder(true); }
      else if (act === "remoff") { setReminder(false); }
    });
  }
  function planSummary() {
    var plan = savedPlan();
    if (!plan) { return ""; }
    var t = planToday(plan);
    return t.chapters.length ? describeChapters(t.chapters) : "";
  }

  /* ---- daily reminder (needs the wrapper app: Android.scheduleDailyReminder, webkit "reminder") ---- */
  function reminderSupported() {
    return !!((win.Android && typeof win.Android.scheduleDailyReminder === "function") ||
      (win.webkit && win.webkit.messageHandlers && win.webkit.messageHandlers.reminder));
  }
  function reminderState() {
    try { return JSON.parse(store.get("bible.rem") || "null"); } catch (e) { return null; }
  }
  function reminderHtml() {
    var r = reminderState();
    if (!reminderSupported()) {
      return '<p class="muted">Reminders are sent by the Android / iOS app. In a browser there is no reminder.</p>';
    }
    return '<div class="opts"><input type="time" id="remtime" value="' + (r ? pad(r.h) + ":" + pad(r.m) : "07:00") + '">' +
      '<button class="btn' + (r ? " on" : "") + '" type="button" data-do="remon">' + (r ? "Change time" : "Turn on") + "</button>" +
      (r ? '<button class="btn" type="button" data-do="remoff">Turn off</button>' : "") + "</div>";
  }
  function sendReminder(on, h, m) {
    loadVotd(function (list) {
      var v = todayVerse(list), parts = [];
      if (v) { parts.push(verseText(v)); }
      var reading = planSummary();
      if (reading) { parts.push("Today's reading: " + reading); }
      var title = INFO.commonName || INFO.abbr || "Bible";
      try {
        if (win.Android && typeof win.Android.scheduleDailyReminder === "function") {
          if (on) { win.Android.scheduleDailyReminder(h, m, title, parts.join("\n\n")); }
          else if (typeof win.Android.cancelDailyReminder === "function") { win.Android.cancelDailyReminder(); }
          return;
        }
        var r = win.webkit && win.webkit.messageHandlers && win.webkit.messageHandlers.reminder;
        if (r) { r.postMessage(on ? { action: "schedule", hour: h, minute: m, title: title, text: parts.join("\n\n") } : { action: "cancel" }); }
      } catch (e) { /* wrapper without the bridge */ }
    });
  }
  function setReminder(on) {
    if (on) {
      var t = (byId("remtime") || {}).value || "07:00", p = t.split(":");
      var r = { h: parseInt(p[0], 10) || 0, m: parseInt(p[1], 10) || 0 };
      store.set("bible.rem", JSON.stringify(r));
      sendReminder(true, r.h, r.m);
      say("Reminder set for " + pad(r.h) + ":" + pad(r.m));
    } else {
      store.set("bible.rem", "");
      sendReminder(false, 0, 0);
      say("Reminder turned off");
    }
    showPlan();
  }
  (function () {   // every start refreshes the text of the reminder
    var r = reminderState();
    if (r && reminderSupported()) { sendReminder(true, r.h, r.m); }
  })();

  /* ---- verse as an image ---- */
  var CARDS = [
    { bg: ["#a35a0c", "#4a2604"], fg: "#ffffff" }, { bg: ["#fffdf8", "#efe3c8"], fg: "#2a2118" },
    { bg: ["#1d2b3a", "#0c141d"], fg: "#f3efe4" }, { bg: ["#2f6b4f", "#16392a"], fg: "#ffffff" },
    { bg: ["#1b5e20", "#0b2e0f"], fg: "#ffffff" }, { bg: ["#7a1f2b", "#3b0d14"], fg: "#ffffff" },
    { bg: ["#4b2e83", "#24143f"], fg: "#ffffff" }, { bg: ["#0f766e", "#064e48"], fg: "#ffffff" },
    { bg: ["#dbeafe", "#93c5fd"], fg: "#12263f" }, { bg: ["#fde2e4", "#f9b4bd"], fg: "#4a1f27" },
    { bg: ["#f4ecd8", "#e0cfa6"], fg: "#3b2f20" }, { bg: ["#2b2b2b", "#0e0e0e"], fg: "#f3efe4" }
  ];
  (function () {   // 108 more styles: 18 hues in 6 tones, from dark to light (the 12 above come first: 120 in all)
    function hsl(h, sat, light) { return "hsl(" + h + "," + sat + "%," + light + "%)"; }
    var tones = [
      function (h) { return { bg: [hsl(h, 45, 24), hsl(h, 50, 8)], fg: "#ffffff" }; },
      function (h) { return { bg: [hsl(h, 55, 34), hsl(h, 60, 15)], fg: "#ffffff" }; },
      function (h) { return { bg: [hsl(h, 65, 46), hsl(h, 70, 28)], fg: "#ffffff" }; },
      function (h) { return { bg: [hsl(h, 80, 58), hsl(h, 75, 38)], fg: "#ffffff" }; },
      function (h) { return { bg: [hsl(h, 55, 72), hsl(h, 50, 56)], fg: hsl(h, 60, 12) }; },
      function (h) { return { bg: [hsl(h, 70, 93), hsl(h, 65, 80)], fg: hsl(h, 50, 15) }; }
    ];
    for (var t = 0; t < tones.length; t++) { for (var h = 0; h < 360; h += 20) { CARDS.push(tones[t](h)); } }
  })();
  function drawCard(text, reference, style) {
    var size = 1080, canvas = doc.createElement("canvas"), pad2 = 90;
    canvas.width = size; canvas.height = size;
    var ctx = canvas.getContext("2d"), card = CARDS[style % CARDS.length];
    var grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, card.bg[0]); grad.addColorStop(1, card.bg[1]);
    ctx.fillStyle = grad; ctx.fillRect(0, 0, size, size);
    var family = win.getComputedStyle(body).fontFamily || "serif";
    ctx.fillStyle = card.fg; ctx.textAlign = "center"; ctx.textBaseline = "top";
    if (root.getAttribute("dir") === "rtl") { ctx.direction = "rtl"; }
    var fontSize = 68, lines, lineHeight, maxWidth = size - 2 * pad2, maxHeight = 640;
    function wrap() {
      ctx.font = fontSize + "px " + family;
      lineHeight = Math.round(fontSize * 1.4);
      var words = text.split(/\s+/), out = [], line = "";
      for (var i = 0; i < words.length; i++) {
        var test = line ? line + " " + words[i] : words[i];
        if (line && ctx.measureText(test).width > maxWidth) { out.push(line); line = words[i]; } else { line = test; }
      }
      if (line) { out.push(line); }
      return out;
    }
    lines = wrap();
    while (lines.length * lineHeight > maxHeight && fontSize > 22) { fontSize -= 3; lines = wrap(); }
    var y = pad2 + Math.max(0, (maxHeight - lines.length * lineHeight) / 2) + 40;
    for (var i = 0; i < lines.length; i++) { ctx.fillText(lines[i], size / 2, y + i * lineHeight); }
    ctx.globalAlpha = 0.9; ctx.font = "bold 44px " + family;
    ctx.fillText("— " + reference, size / 2, size - 250);
    ctx.globalAlpha = 0.6; ctx.font = "32px " + family;
    ctx.fillText(INFO.commonName || INFO.abbr || "", size / 2, size - 170);
    ctx.fillRect(size / 2 - 60, size - 200, 120, 3);
    return canvas;
  }
  function showCard(text, reference, style) {
    var canvas;
    function paint(i) {
      canvas = drawCard(text, reference, i);
      return canvas.toDataURL("image/png");
    }
    var url;
    try { url = paint(style || 0); } catch (e) { say("Pictures are not available here"); return; }
    var swatches = "";
    for (var i = 0; i < CARDS.length; i++) {
      swatches += '<button class="sw' + (i === (style || 0) ? " on" : "") + '" type="button" data-do="pick" data-i="' + i + '" aria-label="Style ' + (i + 1) +
        '" style="background:linear-gradient(135deg,' + CARDS[i].bg[0] + "," + CARDS[i].bg[1] + ')"></button>';
    }
    var box = sheet('<div class="sh"><h3>Verse picture</h3>' + closeButton() + '</div><img class="card" alt="" src="' + url + '">' +
      '<div class="opts"><button class="btn" type="button" data-do="shareimg">' + icon("share") + " Share</button>" +
      '<button class="btn" type="button" data-do="saveimg">Save</button></div>' +
      '<div class="swatches" aria-label="Styles">' + swatches + "</div>",
      function (act, node) {
        if (act === "pick") {     // change the picture in place, so the list keeps its scroll position
          var chosen = parseInt(node.getAttribute("data-i"), 10), all = box.querySelectorAll(".sw");
          for (var k = 0; k < all.length; k++) { all[k].className = "sw" + (k === chosen ? " on" : ""); }
          box.querySelector("img.card").src = paint(chosen);
        }
        else if (act === "saveimg") { saveImage(canvas, pictureName(reference)); }
        else if (act === "shareimg") { shareImage(canvas, text + "\n\u2014 " + reference, pictureName(reference)); }
      });
  }
  /* file name of a picture: the verse reference, a hyphen and the Bible abbreviation, e.g. "எபி 8_12-TSVA1929.png" */
  function pictureName(reference) {
    var name = String(reference).replace(/[\\\/:*?"<>|\u0000-\u001f]/g, "_").replace(/\s+/g, " ").replace(/^[\s.]+|[\s.]+$/g, "");
    return (name || "verse") + (INFO.abbr ? "-" + String(INFO.abbr).replace(/[\\\/:*?"<>|\s]/g, "") : "") + ".png";
  }
  function saveImage(canvas, name) {
    var url = canvas.toDataURL("image/png");
    if (bridge("saveImage", "saveImage", url, name)) { return; }
    var a = doc.createElement("a");
    a.href = url; a.download = name;
    body.appendChild(a); a.click(); body.removeChild(a);
    say("Picture saved");
  }
  function shareImage(canvas, text, name) {
    if (bridge("shareImage", "shareImage", canvas.toDataURL("image/png"), name)) { return; }
    if (canvas.toBlob && NAV.share && win.File) {
      canvas.toBlob(function (blob) {
        var file = new win.File([blob], name, { type: "image/png" });
        if (NAV.canShare && NAV.canShare({ files: [file] })) {
          NAV.share({ files: [file], text: text }).then(function () {}, function () {});
        } else { saveImage(canvas, name); }
      }, "image/png");
      return;
    }
    saveImage(canvas, name);
  }

  /* ---- verse of the day ---- */
  function showVotd() {
    loadVotd(function (list) {
      var v = todayVerse(list);
      if (!v) { say("No verse of the day"); return; }
      var text = verseText(v);
      sheet('<div class="sh"><h3>' + esc(VOTD) + '</h3>' + closeButton() + '</div><blockquote>' + esc(v.t) + "</blockquote><p>— " +
        esc(placeLabel(v.b, v.c, v.v, v.e)) + '</p><div class="opts"><a class="btn" href="' + chapterUrl(v.b, v.c, v.v) + '">Read chapter</a>' +
        '<button class="btn" type="button" data-do="copy">' + icon("copy") + " Copy</button>" +
        '<button class="btn" type="button" data-do="share">' + icon("share") + " Share</button>" +
        '<button class="btn" type="button" data-do="img">' + icon("image") + " Picture</button></div>",
        function (act) {
          if (act === "copy") { copyText(text); }
          else if (act === "share") { shareText(text); }
          else if (act === "img") { showCard(v.t, shortLabel(v.b, v.c, v.v, v.e)); }
        });
    });
  }

  /* ---- offline download ---- */
  function downloadAll() {
    if (!(win.caches && /^https?:$/.test(win.location.protocol))) {
      sheet('<div class="sh"><h3>Offline use</h3>' + closeButton() + "</div><p>This copy of the Bible is read from files on this device, so every chapter already works without internet.</p>");
      return;
    }
    var urls = [], i;
    for (i = 0; i < flat.length; i++) {
      urls.push(ROOT + "data/" + flat[i].book + "/" + flat[i].c + ".html");
      urls.push(ROOT + "data/" + flat[i].book + "/" + flat[i].c + ".js");
    }
    var total = urls.length, finished = 0, failed = 0, next = 0, active = 4, cancelled = false;
    sheet('<div class="sh"><h3>Download for offline use</h3>' + closeButton() + '</div><p id="dlmsg">Starting…</p>' +
      '<progress id="dlbar" max="' + total + '" value="0"></progress><div class="opts"><button class="btn" type="button" data-do="cancel">Cancel</button></div>',
      function (act) { if (act === "cancel") { cancelled = true; } });
    function update() {
      var bar = byId("dlbar"), msg = byId("dlmsg");
      if (bar) { bar.value = finished; }
      if (msg) { msg.textContent = finished + " of " + total + " files" + (failed ? " (" + failed + " failed)" : ""); }
    }
    win.caches.open("bible-pages").then(function (cache) {
      function work() {
        if (cancelled || next >= total) {
          active--;
          if (active === 0) {
            var msg = byId("dlmsg");
            if (msg) { msg.textContent = cancelled ? "Cancelled. What was downloaded stays available." : (failed ? "Done, but " + failed + " files failed. Try again later." : "Done. The whole Bible works offline now."); }
            if (!cancelled && !failed) { store.set("bible.offline", "1"); }
          }
          return;
        }
        var url = urls[next++];
        win.fetch(url).then(function (response) {
          if (response.ok) { return cache.put(url, response); }
          failed++;
        }).catch(function () { failed++; }).then(function () { finished++; update(); work(); });
      }
      for (var w = 0; w < 4; w++) { work(); }
    }, function () { var msg = byId("dlmsg"); if (msg) { msg.textContent = "The browser does not allow offline storage."; } });
  }

  /* ---- listening (the device's own speech voice; voice, speed and pitch can be chosen) ---- */
  var speaking = false, speakIndex = 0, speakEls = [];
  function speechSettings() {
    var saved = {};
    try { saved = JSON.parse(store.get("bible.tts") || "{}") || {}; } catch (e) { saved = {}; }
    return { voice: String(saved.voice || ""), rate: +saved.rate || 1, pitch: +saved.pitch || 1 };
  }
  function stopSpeaking() {
    speaking = false;
    if (win.speechSynthesis) { win.speechSynthesis.cancel(); }
    for (var i = 0; i < speakEls.length; i++) { speakEls[i].className = speakEls[i].className.replace(/\s*\bspeak\b/g, ""); }
    var b = byId("listenbtn");
    if (b) { b.textContent = "Listen to this chapter"; }
  }
  function speakNext() {
    if (!speaking || speakIndex >= speakEls.length) { stopSpeaking(); return; }
    var el = speakEls[speakIndex], span = el.querySelector(".vt"), set = speechSettings();
    el.className += " speak";
    if (el.scrollIntoView) { try { el.scrollIntoView({ block: "center", behavior: "smooth" }); } catch (e) { /* old */ } }
    var u = new win.SpeechSynthesisUtterance((span || el).textContent), voices = win.speechSynthesis.getVoices();
    u.lang = root.getAttribute("lang") || "";
    for (var i = 0; i < voices.length; i++) {
      if (set.voice && voices[i].voiceURI === set.voice) { u.voice = voices[i]; u.lang = voices[i].lang || u.lang; break; }
    }
    u.rate = set.rate; u.pitch = set.pitch;
    u.onend = function () { el.className = el.className.replace(/\s*\bspeak\b/g, ""); speakIndex++; speakNext(); };
    u.onerror = function () { stopSpeaking(); };
    win.speechSynthesis.speak(u);
  }
  function startListening() {
    speakEls = doc.querySelectorAll(".verse"); speakIndex = 0; speaking = true;
    var b = byId("listenbtn");
    if (b) { b.textContent = "Stop listening"; }
    speakNext();
  }
  function showListen() {
    if (speaking) { stopSpeaking(); return; }
    if (!win.speechSynthesis || !win.SpeechSynthesisUtterance) { say("Listening is not available on this device"); return; }
    var lang = (root.getAttribute("lang") || "").toLowerCase().split("-")[0], set = speechSettings();
    function voiceList() {
      var voices = win.speechSynthesis.getVoices() || [], mine = [], rest = [], i;
      for (i = 0; i < voices.length; i++) {
        ((lang && lang !== "und" && (voices[i].lang || "").toLowerCase().indexOf(lang) === 0) ? mine : rest).push(voices[i]);
      }
      return { mine: mine, rest: rest };
    }
    function options(list, chosen) {
      var h = "";
      for (var i = 0; i < list.length; i++) {
        h += '<option value="' + esc(list[i].voiceURI) + '"' + (list[i].voiceURI === chosen ? " selected" : "") + ">" + esc(list[i].name + " (" + list[i].lang + ")") + "</option>";
      }
      return h;
    }
    function body_() {
      var v = voiceList(), h = '<option value="">Automatic (' + esc(lang || "device default") + ")</option>";
      if (v.mine.length) { h += '<optgroup label="This language">' + options(v.mine, set.voice) + "</optgroup>"; }
      if (v.rest.length) { h += '<optgroup label="Other voices">' + options(v.rest, set.voice) + "</optgroup>"; }
      return h;
    }
    var box = sheet('<div class="sh"><h3>Listen to this chapter</h3>' + closeButton() + '</div>' +
      '<label class="fld">Voice<select id="ttsvoice">' + body_() + '</select></label>' +
      '<p class="muted" id="ttsnone"' + (voiceList().mine.length || !lang || lang === "und" ? " hidden" : "") + '>No voice for this language is installed on this device. Install one in the device settings, or pick another voice.</p>' +
      '<label class="fld">Speed <span id="ttsrv">' + set.rate.toFixed(1) + '×</span><input id="ttsrate" type="range" min="0.5" max="2" step="0.1" value="' + set.rate + '"></label>' +
      '<label class="fld">Pitch <span id="ttspv">' + set.pitch.toFixed(1) + '</span><input id="ttspitch" type="range" min="0.5" max="2" step="0.1" value="' + set.pitch + '"></label>' +
      '<div class="opts"><button class="btn" type="button" data-do="test">Test voice</button>' +
      '<button class="btn on" type="button" data-do="start">Start listening</button></div>',
      function (act) {
        save();
        if (act === "test") {
          win.speechSynthesis.cancel();
          var s = speechSettings(), u = new win.SpeechSynthesisUtterance((doc.querySelector(".verse .vt") || doc.body).textContent.slice(0, 120)),
            voices = win.speechSynthesis.getVoices();
          u.lang = root.getAttribute("lang") || "";
          for (var i = 0; i < voices.length; i++) { if (s.voice && voices[i].voiceURI === s.voice) { u.voice = voices[i]; u.lang = voices[i].lang; } }
          u.rate = s.rate; u.pitch = s.pitch;
          win.speechSynthesis.speak(u);
        } else if (act === "start") { win.speechSynthesis.cancel(); closeSheet(); startListening(); }
      });
    function save() {
      var v = byId("ttsvoice"), r = byId("ttsrate"), p = byId("ttspitch");
      if (!v) { return; }
      set = { voice: v.value, rate: +r.value || 1, pitch: +p.value || 1 };
      store.set("bible.tts", JSON.stringify(set));
      byId("ttsrv").textContent = set.rate.toFixed(1) + "×"; byId("ttspv").textContent = set.pitch.toFixed(1);
    }
    var inputs = ["ttsvoice", "ttsrate", "ttspitch"];
    for (var n = 0; n < inputs.length; n++) { byId(inputs[n]).onchange = save; byId(inputs[n]).oninput = save; }
    // Some browsers load the voices after the page: refill the list when they arrive.
    win.speechSynthesis.onvoiceschanged = function () {
      var sel = byId("ttsvoice");
      if (sel) { sel.innerHTML = body_(); }
    };
    return box;
  }
  win.addEventListener("pagehide", function () { if (win.speechSynthesis) { win.speechSynthesis.cancel(); } }, false);

  /* ---- help ---- */
  var HELP = [
    ["Install this app", "Tap Install this app (in the Aa menu or at the bottom of any page). On Android and desktop Chrome / Edge the browser asks you to confirm. On iPhone and iPad open the page in Safari, tap Share, then Add to Home Screen. The app then opens like any other app, with no address bar."],
    ["Download for offline use", "Open the left menu and tap Download for offline use. All chapters are saved on this device, so you can read without internet. Wait until it says it is finished. This works when the Bible is opened from a web address (https), not from a file."],
    ["Select verses", "Tap a verse to select it. Tap more verses to add them; tap a selected verse again to remove it. A bar with the buttons below appears at the bottom."],
    ["Copy and Share", "Copy puts the selected verses on the clipboard as: 1 text ... - Book 1:1-3 (ABBR). Share sends the same text to another app (WhatsApp, Messages, e-mail ...). If the device cannot share, a list of WhatsApp, Telegram, Email, SMS and Copy is shown."],
    ["Picture", "Makes a picture of the selected verses with a background style of your choice. Pick a style, then save or share the picture."],
    ["Bookmarks", "Select verses and tap Bookmark. A bookmark icon appears beside the verse. See all of them in the left menu under My bookmarks; tap a place to go there, or the cross to remove it."],
    ["Highlights", "Select verses, tap Highlight and choose a colour (yellow, green, blue or pink). Choose No highlight to remove it. See them under My highlights in the left menu."],
    ["Notes", "Select a verse, tap Note, write your note and save. A note icon appears beside the verse. All notes are under My notes in the left menu."],
    ["Export and Import (backup)", "Bookmarks, highlights and notes are stored only on this device and browser. Open Backup and restore in the left menu. Export file saves them as a file, Copy backup copies the text. To restore, or to move them to another device, use Import file or paste the backup text and tap Import pasted backup. Importing merges with what is already there."],
    ["Reading plan", "Open Reading plan and reminder in the left menu, choose a plan (the whole Bible in a year, the New Testament in 90 days, the Gospels in 30 days, Psalms in 30 days) and see today's chapters. Use the Day before / Day after buttons to move the plan, and Stop plan to end it. Where the app supports it you can also set a daily reminder; in a plain browser there is no reminder."],
    ["Listen to this chapter", "Open Listen to this chapter in the left menu. Choose a voice, the speed and the pitch, tap Test voice to hear it, then Start listening. The chapter is read verse by verse and the verse being read is marked. Choose the menu item again to stop. The voices come from your device; if there is none for this language, install one in the device settings (text-to-speech)."],
    ["Notes and cross references on / off", "Footnotes and cross references can take space. In the left menu use the Notes and cross references switch (On / Off) to show or hide them in the text. Tap a footnote or a cross reference to read it in a pop-up."],
    ["Text size", "Open the Aa menu. A\u2212 makes the text smaller, A+ larger, and the percentage in the middle resets it to 100%."],
    ["Theme", "In the Aa menu choose Auto (follows your device), Light, Dark or Sepia."]
  ];
  function showHelp() {
    var h = '<div class="sh"><h3>' + esc(HELPWORD) + '</h3>' + closeButton() + "</div>";
    var own = DATA.help || [];   // the Bible's language first (same topics, same order), then English
    for (var i = 0; i < HELP.length; i++) {
      if (own[i]) { h += '<h4 class="own">' + esc(own[i][0]) + "</h4><p>" + esc(own[i][1]) + "</p>"; }
      h += "<h4>" + esc(HELP[i][0]) + "</h4><p" + (own[i] ? ' class="muted"' : "") + ">" + esc(HELP[i][1]) + "</p>";
    }
    sheet(h);
  }

  /* ---- header and menu ---- */
  var bar = byId("bar"), installPrompt = null;
  function buildBar() {
    var html = '<div class="row"><button class="btn" id="hamb" type="button" aria-label="Menu" title="Menu">' + icon("list") + "</button>", i;
    if (onChapter) {
      html += '<select id="bsel" aria-label="Book">';
      for (i = 0; i < BOOKS.length; i++) {
        html += '<option value="' + i + '"' + (BOOKS[i].number === curBook ? " selected" : "") + ">" + esc(BOOKS[i].name) + "</option>";
      }
      html += '</select><select id="csel" aria-label="Chapter">';
      var list = bi >= 0 ? BOOKS[bi].chapters : [];
      for (var j = 0; j < list.length; j++) {
        html += '<option value="' + list[j] + '"' + (list[j] === curChap ? " selected" : "") + ">" + list[j] + "</option>";
      }
      html += "</select>";
    } else {
      html += '<span class="title">' + esc(INFO.commonName || INFO.shortName || INFO.abbr || doc.title) + "</span>";
    }
    html += '<button class="btn" id="aa" type="button" aria-label="Text size and theme" title="Text size and theme" style="font-weight:700">Aa</button></div>';
    if (onChapter) {
      html += '<div class="row">' + link("pb", prevBook, "first", "Previous book") + link("pc", prevChapter, "left", "Previous chapter") +
        '<span class="label">' + esc(bookName) + " " + curChap + "</span>" +
        link("nc", nextChapter, "right", "Next chapter") + link("nb", nextBook, "last", "Next book") + "</div>";
    }
    html += '<div id="menu" hidden>' +
      '<div class="mrow"><span>Text size</span><button class="btn" type="button" data-act="fs-" aria-label="Smaller">A&minus;</button>' +
      '<button class="btn" type="button" data-act="fs0" id="fsval" aria-label="Reset text size">100%</button>' +
      '<button class="btn" type="button" data-act="fs+" aria-label="Larger">A+</button></div>' +
      '<div class="mrow"><span>Theme</span><button class="btn" type="button" data-theme="auto">Auto</button>' +
      '<button class="btn" type="button" data-theme="light">Light</button><button class="btn" type="button" data-theme="dark">Dark</button>' +
      '<button class="btn" type="button" data-theme="sepia">Sepia</button></div>' +
      '<div class="mrow"><button class="btn wide installbtn" type="button" hidden>' + icon("share") + ' Install this app</button></div></div>';
    html += "</div>";
    html += '<div id="drawer" hidden><div class="dback" data-close="1"></div><nav class="dpanel"><div class="dhead"><strong>' +
      esc(INFO.commonName || INFO.shortName || INFO.abbr || "") + '</strong><button class="btn" type="button" data-close="1" aria-label="Close">' + icon("close") + "</button></div>" +
      '<div class="mlist"><a class="mi" href="' + ROOT + 'contents.html">' + esc(INDEX) + "</a>" +
      '<button class="mi" type="button" data-act="bm">My bookmarks</button>' +
      '<button class="mi" type="button" data-act="hl">My highlights</button>' +
      '<button class="mi" type="button" data-act="n">My notes</button>' +
      '<button class="mi" type="button" data-act="backup">Backup and restore</button>' +
      '<button class="mi" type="button" data-act="plan">Reading plan and reminder</button>' +
      '<button class="mi" type="button" data-act="votd">' + esc(VOTD) + '</button>' +
      (onChapter && win.speechSynthesis ? '<button class="mi" type="button" data-act="listen" id="listenbtn">Listen to this chapter</button>' : "") +
      '<button class="mi" type="button" data-act="offline">Download for offline use</button>' +
      '<button class="mi installbtn" type="button" data-act="install" hidden>Install this app</button>' +
      (doc.querySelector(".fn, .xr") ? '<div class="mrow"><span>Notes and cross references</span><button class="btn" type="button" id="notesbtn" data-act="notes">On</button></div>' : "") +
      '<button class="mi" type="button" data-act="help">' + esc(HELPWORD) + '</button>' +
      '<a class="mi" href="' + ROOT + 'contents.html#about">About this Bible</a>' +
      '<a class="mi" href="' + LINKS.team + '" target="_blank" rel="noopener">About Us</a></div>' +
      '<div class="mfoot"><p>No Copyright</p><p>' + esc(LINKS.freely) + '</p>' +
      '<p>Powered by <a href="' + LINKS.site + '" target="_blank" rel="noopener">WordOfGod.in</a></p></div></nav></div>';
    bar.innerHTML = html;
    var bsel = byId("bsel"), csel = byId("csel");
    if (bsel) {
      bsel.onchange = function () { win.location.href = pageUrl(flat[bookStart[parseInt(bsel.value, 10)]]); };
      csel.onchange = function () { win.location.href = ROOT + "data/" + curBook + "/" + csel.value + ".html"; };
    }
    byId("aa").onclick = function (e) {
      var menu = byId("menu");
      menu.hidden = !menu.hidden;
      e.stopPropagation();
    };
    byId("menu").onclick = function (e) {
      var node = e.target;
      while (node && node.id !== "menu" && !(node.getAttribute && (node.getAttribute("data-act") || node.getAttribute("data-theme")))) { node = node.parentNode; }
      if (node && node.id !== "menu") {
        var act = node.getAttribute("data-act"), theme = node.getAttribute("data-theme");
        if (act === "fs-") { setFont(fontIndex() - 1); }
        else if (act === "fs+") { setFont(fontIndex() + 1); }
        else if (act === "fs0") { setFont(3); }
        else if (theme) { setTheme(theme); }
      }
      e.stopPropagation();
    };
    var drawer = byId("drawer");
    function showDrawer(on) { drawer.hidden = !on; }
    byId("hamb").onclick = function (e) { byId("menu").hidden = true; showDrawer(true); e.stopPropagation(); };
    drawer.onclick = function (e) {
      var node = e.target;
      while (node && node !== drawer && !(node.getAttribute && (node.getAttribute("data-act") || node.getAttribute("data-close")))) { node = node.parentNode; }
      if (!node || node === drawer) { return; }
      if (node.getAttribute("data-close")) { showDrawer(false); return; }
      var act = node.getAttribute("data-act");
      if (act === "notes") { setNotes(/\bhide-notes\b/.test(root.className)); return; }
      showDrawer(false);
      if (act === "bm" || act === "hl" || act === "n") { showMine(act); }
      else if (act === "backup") { showBackup(); }
      else if (act === "help") { showHelp(); }
      else if (act === "plan") { showPlan(); }
      else if (act === "votd") { showVotd(); }
      else if (act === "listen") { if (speaking) { stopSpeaking(); } else { showListen(); } }
      else if (act === "offline") { downloadAll(); }
      else if (act === "install") { runInstall(); }
    };
    doc.onclick = function () { var m = byId("menu"); if (m) { m.hidden = true; } };
    setFont(fontIndex());
    setTheme(root.getAttribute("data-theme") || "auto");
    setNotes(store.get("bible.notes") !== "0");
  }
  if (bar) { buildBar(); }
  /* Install this app: the Aa menu, the drawer and the footer of every page */
  var installButtons = [];
  function installHint() {
    var ios = /iPad|iPhone|iPod/.test(win.navigator.userAgent);
    say(ios ? "Tap Share, then Add to Home Screen" : "Use the browser menu: Install app / Add to Home screen");
  }
  function runInstall() {
    if (installPrompt) { installPrompt.prompt(); installPrompt = null; } else { installHint(); }
  }
  (function () {
    var standalone = (win.matchMedia && win.matchMedia("(display-mode: standalone)").matches) || win.navigator.standalone;
    if (standalone) { return; }
    var footers = doc.querySelectorAll("footer.site"), f, nodes, k;
    for (f = 0; f < footers.length; f++) {
      var p = doc.createElement("p");
      p.innerHTML = '<button class="btn installbtn" type="button" hidden>Install this app</button>';
      footers[f].insertBefore(p, footers[f].firstChild);
    }
    nodes = doc.querySelectorAll(".installbtn");
    for (k = 0; k < nodes.length; k++) {
      nodes[k].hidden = false;
      if (!nodes[k].getAttribute("data-act")) { nodes[k].onclick = function (e) { runInstall(); e.stopPropagation(); }; }
      installButtons.push(nodes[k]);
    }
  })();
  win.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); installPrompt = e; }, false);
  win.addEventListener("appinstalled", function () {
    for (var k = 0; k < installButtons.length; k++) { installButtons[k].hidden = true; }
  }, false);

  /* ---- go to top ---- */
  var topButton = doc.createElement("button");
  topButton.id = "top"; topButton.type = "button"; topButton.setAttribute("aria-label", "Go to top");
  topButton.innerHTML = icon("up");
  body.appendChild(topButton);
  topButton.onclick = function () {
    try { win.scrollTo({ top: 0, behavior: "smooth" }); } catch (e) { win.scrollTo(0, 0); }
  };
  function onScroll() {
    var shown = (win.pageYOffset || root.scrollTop || 0) > 300, sb = byId("selbar");
    topButton.className = shown ? "show" : "";
    topButton.style.bottom = sb && !sb.hidden ? (sb.offsetHeight + 16) + "px" : "";
  }
  win.addEventListener("scroll", onScroll, false);
  onScroll();

  /* ---- verse selection ---- */
  var selbar = null;
  function ranges(numbers) {
    numbers.sort(function (a, b) { return a - b; });
    var parts = [], start = null, last = null;
    for (var i = 0; i <= numbers.length; i++) {
      var n = numbers[i];
      if (start !== null && n === last + 1) { last = n; continue; }
      if (start !== null) { parts.push(start === last ? String(start) : start + "-" + last); }
      start = n; last = n;
    }
    return parts.join(",");
  }
  function selectedVerses() {
    var picked = doc.querySelectorAll(".verse.sel"), list = [];
    for (var i = 0; i < picked.length; i++) {
      var span = picked[i].querySelector(".vt");
      list.push({ n: parseInt(picked[i].getAttribute("data-v"), 10), el: picked[i], t: (span || picked[i]).textContent.replace(/\s+/g, " ").trim() });
    }
    list.sort(function (a, b) { return a.n - b.n; });
    return list;
  }
  function referenceOf(list) {
    var numbers = [];
    for (var i = 0; i < list.length; i++) { numbers.push(list[i].n); }
    return shortName(curBook) + " " + curChap + ":" + ranges(numbers);
  }
  function selectionText() {
    var list = selectedVerses();
    if (!list.length) { return ""; }
    var lines = [];
    for (var i = 0; i < list.length; i++) { lines.push(list.length > 1 ? list[i].n + " " + list[i].t : list[i].t); }
    var abbr = INFO.abbr || INFO.shortName || "";
    var text = lines.join("\n") + "\n— " + referenceOf(list) + (abbr ? " (" + abbr + ")" : "");
    return text;
  }
  function clearSelection() {
    var picked = doc.querySelectorAll(".verse.sel");
    for (var i = 0; i < picked.length; i++) { picked[i].className = picked[i].className.replace(/\s*\bsel\b/g, ""); }
    updateSelection();
  }
  function applyToSelection(change) {
    var list = selectedVerses();
    for (var i = 0; i < list.length; i++) {
      var k = itemKey(curBook, curChap, list[i].n);
      var it = user.items[k] || (user.items[k] = {});
      it.s = it.s || list[i].t.slice(0, 90);
      change(it, list.length);
      tidyItem(k);
    }
    saveUser(); decorateAll(); clearSelection();
  }
  function editNote() {
    var list = selectedVerses();
    if (list.length !== 1) { say("Select one verse to write a note"); return; }
    var k = itemKey(curBook, curChap, list[0].n), it = user.items[k] || {};
    sheet('<div class="sh"><h3>Note: ' + esc(referenceOf(list)) + "</h3>" + closeButton() + '</div><textarea id="notetext" rows="5">' + esc(it.n || "") + "</textarea>" +
      '<div class="opts"><button class="btn" type="button" data-do="save">Save</button>' +
      (it.n ? '<button class="btn" type="button" data-do="delete">Delete note</button>' : "") + "</div>",
      function (act) {
        var text = (byId("notetext").value || "").replace(/^\s+|\s+$/g, "");
        closeSheet();
        applyToSelection(function (item) { item.n = act === "save" ? text : ""; });
      });
  }
  function updateSelection() {
    var count = doc.querySelectorAll(".verse.sel").length;
    if (!selbar) {
      selbar = doc.createElement("div");
      selbar.id = "selbar"; selbar.hidden = true;
      selbar.innerHTML = '<div class="top"><span id="selcount"></span>' +
        '<button class="btn" type="button" data-act="clear" aria-label="Clear selection">' + icon("close") + "</button></div>" +
        '<div class="acts"><button class="btn" type="button" data-act="copy">' + icon("copy") + " Copy</button>" +
        '<button class="btn" type="button" data-act="share">' + icon("share") + " Share</button>" +
        '<button class="btn" type="button" data-act="image">' + icon("image") + " Picture</button>" +
        '<button class="btn" type="button" data-act="hl">' + icon("mark") + " Highlight</button>" +
        '<button class="btn" type="button" data-act="bm">' + icon("bookmark") + " Bookmark</button>" +
        '<button class="btn" type="button" data-act="note">' + icon("note") + " Note</button></div>" +
        '<div class="pal" id="pal" hidden><button class="dot u-y" type="button" data-act="c" data-c="y" aria-label="Yellow"></button>' +
        '<button class="dot u-g" type="button" data-act="c" data-c="g" aria-label="Green"></button>' +
        '<button class="dot u-b" type="button" data-act="c" data-c="b" aria-label="Blue"></button>' +
        '<button class="dot u-p" type="button" data-act="c" data-c="p" aria-label="Pink"></button>' +
        '<button class="btn" type="button" data-act="c" data-c="">No highlight</button></div>';
      selbar.onclick = function (e) {
        var node = e.target;
        while (node && node !== selbar && !(node.getAttribute && node.getAttribute("data-act"))) { node = node.parentNode; }
        var act = node && node.getAttribute && node.getAttribute("data-act");
        if (act === "copy") { copyText(selectionText()); }
        else if (act === "share") { shareText(selectionText()); }
        else if (act === "clear") { clearSelection(); }
        else if (act === "image") {
          var list = selectedVerses(), text = "";
          for (var i = 0; i < list.length; i++) { text += (text ? " " : "") + list[i].t; }
          if (text.length > 700) { say("Select fewer verses for a picture"); return; }
          showCard(text, referenceOf(list));
        }
        else if (act === "hl") { byId("pal").hidden = !byId("pal").hidden; }
        else if (act === "c") { var c = node.getAttribute("data-c"); applyToSelection(function (it) { it.hl = c; }); }
        else if (act === "bm") {
          var all = true, sel = selectedVerses();
          for (var j = 0; j < sel.length; j++) { var x = user.items[itemKey(curBook, curChap, sel[j].n)]; if (!x || !x.bm) { all = false; } }
          applyToSelection(function (it) { it.bm = all ? 0 : 1; });
          say(all ? "Bookmark removed" : "Bookmarked");
        }
        else if (act === "note") { editNote(); }
      };
      body.appendChild(selbar);
    }
    selbar.hidden = count === 0;
    if (count === 0) { byId("pal").hidden = true; }
    byId("selcount").textContent = count + (count === 1 ? " verse" : " verses");
    onScroll();
  }

  /* ---- pop-ups: footnotes and cross references ---- */
  function showFootnote(a) {
    var target = byId((a.getAttribute("href") || "").slice(1)), text = target ? target.textContent.replace(/^\s*\[\d+\]\s*/, "") : "";
    sheet('<div class="sh"><h3>' + esc(a.textContent) + "</h3>" + closeButton() + "</div><p>" + esc(text) + "</p>");
  }
  function showCrossReference(a) {
    var p = (a.getAttribute("data-r") || "").split("."), b = +p[0], c = +p[1], from = +p[2], to = +p[3] || from;
    var box = sheet('<div class="sh"><h3>' + esc(placeLabel(b, c, from + (to > from ? "–" + to : ""))) + "</h3>" + closeButton() + '</div><div id="xrbody"><p class="muted">Loading…</p></div>' +
      '<div class="opts"><a class="btn" href="' + chapterUrl(b, c, from) + '">Open chapter</a><button class="btn" type="button" data-do="xcopy">' + icon("copy") + " Copy</button></div>");
    var out = "";
    loadChapter(b, c, function (verses) {
      var holder = byId("xrbody");
      if (!holder) { return; }
      var html = "";
      for (var v = from; v <= to; v++) {
        if (verses && verses[v]) { html += "<p><sup>" + v + "</sup> " + esc(verses[v]) + "</p>"; out += (out ? " " : "") + verses[v]; }
      }
      holder.innerHTML = html || '<p class="muted">The verse could not be loaded.</p>';
    });
    var prev = box.onclick;
    box.onclick = function (e) {
      if (e.target.getAttribute && e.target.getAttribute("data-do") === "xcopy") {
        copyText(out + "\n— " + shortLabel(b, c, from, to) + (INFO.abbr ? " (" + INFO.abbr + ")" : ""));
        return;
      }
      prev(e);
    };
  }

  /* ---- the chapter text ---- */
  var text = byId("text");
  if (text && onChapter) {
    decorateAll();
    text.onclick = function (e) {
      var node = e.target;
      while (node && node !== text) {
        var cls = node.className || "";
        if (node.tagName === "A") {
          if (/\bfn\b/.test(cls)) { e.preventDefault(); showFootnote(node); }
          else if (/\bxl\b/.test(cls)) { e.preventDefault(); showCrossReference(node); }
          return;
        }
        if (/\bmk\b/.test(cls)) {
          var el = node.parentNode, it = user.items[itemKey(curBook, curChap, el.getAttribute("data-v"))];
          if (it && it.n) { sheet('<div class="sh"><h3>' + esc(bookName + " " + curChap + ":" + el.getAttribute("data-v")) + "</h3>" + closeButton() + "</div><p>" + esc(it.n) + "</p>"); }
          return;
        }
        if (/\bverse\b/.test(cls)) { break; }
        node = node.parentNode;
      }
      if (!node || node === text) { return; }
      var chosen = win.getSelection ? String(win.getSelection()) : "";
      if (chosen && chosen.length > 0) { return; }                  // the reader is selecting text natively
      node.className = /\bsel\b/.test(node.className) ? node.className.replace(/\s*\bsel\b/g, "") : node.className + " sel";
      updateSelection();
    };
    // a link such as chapter.html#v3 or #v3-5 marks those verses
    var m = /^#v(\d+)(?:-(\d+))?$/.exec(win.location.hash || "");
    if (m) {
      var from = parseInt(m[1], 10), to = m[2] ? parseInt(m[2], 10) : from;
      for (var v = from; v <= to; v++) {
        var el2 = byId("v" + v);
        if (el2) { el2.className += " hl"; }
      }
      var first = byId("v" + from);
      if (first && first.scrollIntoView) { first.scrollIntoView(); }
    }
    store.set("bible.last", curBook + "/" + curChap);
    doc.onkeydown = function (e) {
      var tag = (e.target && e.target.tagName) || "";
      if (tag === "SELECT" || tag === "INPUT" || tag === "TEXTAREA" || e.altKey || e.ctrlKey || e.metaKey || byId("dialog")) { return; }
      if (e.keyCode === 37 && prevChapter) { win.location.href = pageUrl(prevChapter); }
      if (e.keyCode === 39 && nextChapter) { win.location.href = pageUrl(nextChapter); }
    };

    /* swipe left: next chapter, swipe right: previous chapter */
    var sx = null, sy = 0, st = 0, blocked = false;
    body.addEventListener("touchstart", function (e) {
      var t = e.target, n = t;
      blocked = false;
      while (n && n !== body) { if (n.id === "bar" || n.id === "dialog" || n.id === "selbar" || n.tagName === "SELECT" || n.tagName === "TEXTAREA") { blocked = true; break; } n = n.parentNode; }
      if (e.touches.length !== 1 || blocked || (win.visualViewport && win.visualViewport.scale > 1.05)) { sx = null; return; }
      sx = e.touches[0].clientX; sy = e.touches[0].clientY; st = new Date().getTime();
    }, { passive: true });
    body.addEventListener("touchend", function (e) {
      if (sx === null || !e.changedTouches.length) { return; }
      var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      var quick = new Date().getTime() - st < 700, chosen = win.getSelection ? String(win.getSelection()) : "";
      sx = null;
      if (!quick || chosen || Math.abs(dx) < 90 || Math.abs(dx) < 2.2 * Math.abs(dy)) { return; }
      var target = dx < 0 ? nextChapter : prevChapter;
      if (target) { win.location.href = pageUrl(target); }
    }, { passive: true });
  }

  /* ---- index page: start / continue, shortcuts ---- */
  var keep = byId("continue");
  if (keep && flat.length) {
    var last = (store.get("bible.last") || "").split("/"), item = flat[0], label = "Start reading";
    for (var k = 0; k < flat.length; k++) {
      if (String(flat[k].book) === last[0] && String(flat[k].c) === last[1]) { item = flat[k]; label = "Continue reading"; break; }
    }
    keep.innerHTML = '<a href="' + pageUrl(item) + '">' + label + ": " + esc(longName(item.book)) + " " + item.c + "</a>";
  }
  if (!onChapter) {   // links of the home-screen shortcuts: contents.html#votd, #plan, #my
    if (win.location.hash === "#votd") { showVotd(); }
    else if (win.location.hash === "#plan") { showPlan(); }
    else if (win.location.hash === "#my") { showMine("bm"); }
  }

  /* ---- offline use (only when served over http / https) ---- */
  if ("serviceWorker" in NAV && /^https?:$/.test(win.location.protocol)) {
    win.addEventListener("load", function () {
      NAV.serviceWorker.register(ROOT + "sw.js").then(function () {}, function () {});
    });
  }
})();

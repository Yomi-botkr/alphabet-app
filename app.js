/* =========================================================
   알파벳 익히기 · 앱 동작
   - 로그인·서버·데이터베이스 없이 브라우저만으로 작동합니다.
   - 진도는 config.js의 SAVE_PROGRESS가 true일 때만 이 기기의 브라우저(localStorage)에 저장합니다.
   ========================================================= */
(function () {
  "use strict";

  var C = window.APP_CONFIG;
  var LETTERS = window.LETTERS;
  var STROKES = window.STROKES;
  var $app = document.getElementById("app");
  var $modal = document.getElementById("modal");
  var $toast = document.getElementById("toast");

  document.title = C.APP_TITLE;

  /* ---------------------------------------------------------
     도우미
     --------------------------------------------------------- */
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function $(sel, root) { return (root || $app).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || $app).querySelectorAll(sel)); }
  function on(sel, fn, root) { $all(sel, root).forEach(function (el) { el.addEventListener("click", fn); }); }

  var toastTimer = null;
  function toast(msg, ms) {
    $toast.textContent = msg;
    $toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { $toast.hidden = true; }, ms || 3500);
  }

  // 그림: 파일이 없으면 대신 보여 줄 글자를 표시
  //   fallback 생략 → 단어 표시 (스티커처럼 단어가 따로 안 보이는 곳)
  //   fallback ""   → 빈 칸만 표시 (단어 카드처럼 아래에 단어가 이미 있는 곳)
  //   퀴즈에서는 정답이 보이지 않도록 "?"를 넘깁니다.
  function picHTML(w, fallback) {
    var fb = fallback === undefined ? w.show : fallback;
    var alt = fallback === undefined ? w.show : "";
    return '<div class="pic"><img src="' + esc(w.image) + '" alt="' + esc(alt) + '" draggable="false"' +
      ' data-fallback="' + esc(fb) + '"></div>';
  }
  // 그림을 불러오지 못하면 대체 표시로 바꿈 (모든 화면 공통)
  document.addEventListener("error", function (e) {
    var img = e.target;
    if (!img || img.tagName !== "IMG" || !img.hasAttribute("data-fallback")) return;
    var box = document.createElement("div");
    box.className = "pic-fallback";
    box.textContent = img.getAttribute("data-fallback");
    if (img.parentNode) img.parentNode.replaceChild(box, img);
  }, true);

  // 단어에서 첫 글자(X는 끝 글자) 강조
  function wordHTML(w, letter) {
    var s = w.show;
    if (letter.soundPos === "end") {
      return esc(s.slice(0, -1)) + '<span class="hl">' + esc(s.slice(-1)) + "</span>";
    }
    return '<span class="hl">' + esc(s.charAt(0)) + "</span>" + esc(s.slice(1));
  }

  /* ---------------------------------------------------------
     저장 (기기 안 localStorage, 서버 없음)
     --------------------------------------------------------- */
  function freshProgress() { return { version: 1, unlockedIndex: 0, allUnlocked: false, letters: {} }; }
  function loadProgress() {
    var p = freshProgress();
    if (!C.SAVE_PROGRESS) return p;
    try {
      var raw = localStorage.getItem(C.STORAGE_KEY);
      if (raw) {
        var d = JSON.parse(raw);
        if (d && typeof d === "object") {
          p.unlockedIndex = Math.min(25, Math.max(0, d.unlockedIndex | 0));
          p.allUnlocked = !!d.allUnlocked;
          p.letters = d.letters || {};
        }
      }
    } catch (e) { /* 저장소를 쓸 수 없는 환경이면 기록 없이 진행 */ }
    return p;
  }
  function saveProgress() {
    if (!C.SAVE_PROGRESS) return;
    try { localStorage.setItem(C.STORAGE_KEY, JSON.stringify(progress)); } catch (e) { }
  }
  var progress = loadProgress();

  function isPassed(i) { var r = progress.letters[LETTERS[i].letter]; return !!(r && r.passed); }
  function starsOf(i) { var r = progress.letters[LETTERS[i].letter]; return r ? (r.stars || 0) : 0; }
  function isUnlocked(i) { return progress.allUnlocked || i <= progress.unlockedIndex; }
  function passedCount() { var n = 0; for (var i = 0; i < 26; i++) if (isPassed(i)) n++; return n; }
  function totalStars() { var n = 0; for (var i = 0; i < 26; i++) n += starsOf(i); return n; }
  function currentIndex() {
    for (var i = 0; i < 26; i++) if (!isPassed(i) && isUnlocked(i)) return i;
    return -1;
  }

  /* ---------------------------------------------------------
     소리 (브라우저 음성 TTS · 녹음 파일로 교체 가능)
     --------------------------------------------------------- */
  var hasTTS = "speechSynthesis" in window;
  var voice = null;
  var voiceWarned = false;
  function pickVoice() {
    if (!hasTTS) return;
    var vs = window.speechSynthesis.getVoices() || [];
    var us = vs.filter(function (v) { return /^en[-_]US/i.test(v.lang); });
    var en = vs.filter(function (v) { return /^en/i.test(v.lang); });
    var pool = us.length ? us : en;
    voice = pool.filter(function (v) { return /samantha|google us english|zira|aria|jenny|female/i.test(v.name); })[0] ||
      pool.filter(function (v) { return v.localService; })[0] || pool[0] || null;
  }
  if (hasTTS) {
    pickVoice();
    if (typeof window.speechSynthesis.addEventListener === "function") {
      window.speechSynthesis.addEventListener("voiceschanged", pickVoice);
    } else {
      window.speechSynthesis.onvoiceschanged = pickVoice;
    }
  }
  function warnNoVoice() {
    if (voiceWarned) return;
    voiceWarned = true;
    toast("이 기기에서는 소리가 나오지 않아요. 선생님께 알려 주세요.", 5000);
  }
  function tts(text) {
    if (!hasTTS) { warnNoVoice(); return; }
    var synth = window.speechSynthesis;
    synth.cancel();
    var u = new SpeechSynthesisUtterance(text);
    u.lang = "en-US";
    if (voice) u.voice = voice;
    u.rate = C.TTS_RATE;
    synth.speak(u);
    if (!voice && synth.getVoices().length > 0) warnNoVoice();
  }
  // 모든 소리는 이 함수 하나로 재생합니다.
  function playSound(key, text) {
    if (C.USE_RECORDED_AUDIO) {
      var done = false;
      var fallback = function () { if (!done) { done = true; tts(text); } };
      try {
        var a = new Audio("audio/" + key + ".mp3");
        a.onerror = fallback;
        var pr = a.play();
        if (pr && pr.then) pr.then(function () { done = true; }).catch(fallback);
      } catch (e) { fallback(); }
      return;
    }
    tts(text);
  }
  // 글자 이름은 철자("ay", "bee" …)로 읽어 "capital A"처럼 읽히지 않게 함 (data/letters.js의 names)
  function sayLetter(L) { playSound("letter_" + L.lower, L.name || L.upper); }
  function sayWord(w) { playSound("word_" + w.word, w.say); }
  function flash(btn) {
    if (!btn) return;
    btn.classList.remove("playing"); void btn.offsetWidth; btn.classList.add("playing");
  }

  /* ---------------------------------------------------------
     화면 전환
     --------------------------------------------------------- */
  var cleanup = null;
  function render(html) {
    if (cleanup) { cleanup(); cleanup = null; }
    $app.innerHTML = html;
    window.scrollTo(0, 0);
  }

  /* ---------- 시작 화면 ---------- */
  function showHome() {
    render(
      '<section class="home">' +
      '  <div class="logo">A<b>a</b></div>' +
      "  <h1>" + esc(C.APP_TITLE) + "</h1>" +
      '  <p class="sub">A부터 Z까지, 한 글자씩 익혀요</p>' +
      '  <div class="stats"><span class="chip">⭐ ' + totalStars() + '</span><span class="chip">스티커 ' + passedCount() + " / 26</span></div>" +
      '  <button class="btn primary big" id="go-start">시작하기</button>' +
      "</section>" +
      '<button class="teacher-btn" id="go-teacher" aria-label="교사 메뉴">⚙️</button>'
    );
    on("#go-start", showMap);
    on("#go-teacher", openTeacher);
  }

  /* ---------- 알파벳 지도 ---------- */
  function starText(n) { return n ? "⭐".repeat(n) : ""; }
  function showMap() {
    var cur = currentIndex();
    var tiles = LETTERS.map(function (L, i) {
      var cls = "tile";
      var stars = "";
      if (!isUnlocked(i)) { cls += " locked"; stars = "🔒"; }
      else if (isPassed(i)) { cls += " done"; stars = starText(starsOf(i)); }
      if (i === cur) cls += " current";
      return '<button class="' + cls + '" data-i="' + i + '"' + (isUnlocked(i) ? "" : " disabled") +
        ' aria-label="' + L.upper + (isUnlocked(i) ? "" : " 잠김") + '">' +
        '<span class="en">' + L.upper + L.lower + '</span><span class="stars">' + stars + "</span></button>";
    }).join("");
    render(
      '<header class="topbar">' +
      '  <button class="icon-btn" id="go-home" aria-label="처음으로">🏠</button>' +
      '  <div class="title">글자를 골라 보세요</div>' +
      '  <button class="btn" id="go-board">스티커판</button>' +
      "</header>" +
      '<div class="map-grid">' + tiles + "</div>"
    );
    on("#go-home", showHome);
    on("#go-board", showBoard);
    on(".tile", function () {
      var i = +this.getAttribute("data-i");
      if (isUnlocked(i)) startLesson(i);
    });
  }

  /* ---------------------------------------------------------
     글자 학습 (4단계)
     --------------------------------------------------------- */
  var S = null; // 현재 학습 상태

  function startLesson(i) {
    S = {
      i: i,
      L: LETTERS[i],
      step: 1,
      done: { 1: false, 2: false, 3: false, 4: false },
      write: { tab: "upper", upper: false, lower: false },
      heard: {},
      quizAttempts: 0
    };
    showStep();
  }

  var STEP_NAMES = { 1: "보고 듣기", 2: "따라 쓰기", 3: "짝 찾기", 4: "첫소리" };

  function lessonFrame(inner, opt) {
    opt = opt || {};
    var dots = [1, 2, 3, 4].map(function (n) {
      var c = n === S.step ? "on" : (S.done[n] ? "done" : "");
      return '<span class="' + c + '"></span>';
    }).join("");
    var footer = opt.noFooter ? "" :
      '<footer class="footer">' +
      '  <button class="btn" id="step-prev"' + (S.step === 1 ? " disabled" : "") + ">← 이전</button>" +
      '  <button class="btn primary" id="step-next"' + (S.done[S.step] ? "" : " disabled") + ">" + (opt.nextLabel || "다음 →") + "</button>" +
      "</footer>";
    return (
      '<header class="topbar">' +
      '  <button class="icon-btn" id="go-map" aria-label="알파벳 지도로">←</button>' +
      '  <div class="title"><span class="en">' + S.L.upper + " " + S.L.lower + '</span> · ' + STEP_NAMES[S.step] + "</div>" +
      '  <div class="dots" aria-label="' + S.step + '단계 / 4단계">' + dots + "</div>" +
      "</header>" +
      '<section class="stage">' + inner + "</section>" + footer
    );
  }

  function bindFrame() {
    on("#go-map", showMap);
    on("#step-prev", function () { if (S.step > 1) { S.step--; showStep(); } });
    on("#step-next", function () { if (S.done[S.step] && S.step < 4) { S.step++; showStep(); } });
  }
  function markDone(n) {
    S.done[n] = true;
    var b = $("#step-next");
    if (b && S.step === n) b.disabled = false;
  }

  function showStep() {
    if (S.step === 1) stepLook();
    else if (S.step === 2) stepWrite();
    else if (S.step === 3) stepPair();
    else stepSound();
  }

  /* ---------- ① 보고 듣기 ---------- */
  function stepLook() {
    var L = S.L;
    render(lessonFrame(
      '<p class="hint">글자를 보고 소리를 들어 보세요.</p>' +
      // 대문자·소문자를 한 카드로 묶어, 어디를 눌러도 글자 이름을 한 번만 읽음
      '<button class="big-letters say" aria-label="' + L.upper + ' 소리 듣기">' +
      '<span class="up">' + L.upper + '</span><span class="low">' + L.lower + "</span></button>" +
      '<button class="sound-btn" id="say" aria-label="소리 듣기">🔊</button>'
    ));
    bindFrame();
    var play = function () { sayLetter(L); flash($("#say")); markDone(1); };
    on(".say", play);
    on("#say", play);
  }

  /* ---------- ② 따라 쓰기 ---------- */
  var SVGNS = "http://www.w3.org/2000/svg";

  function stepWrite() {
    var L = S.L;
    var W = S.write;
    var tab = function (key, label, ch) {
      return '<button class="btn' + (W.tab === key ? " on" : "") + '" data-tab="' + key + '">' +
        label + ' <span class="en">' + ch + "</span>" + (W[key] ? ' <span class="check">✓</span>' : "") + "</button>";
    };
    render(lessonFrame(
      '<p class="hint">순서를 보고 따라 써 보세요.<small>먼저 [획순 보기]를 눌러 보세요.</small></p>' +
      '<div class="write-tabs">' + tab("upper", "대문자", L.upper) + tab("lower", "소문자", L.lower) + "</div>" +
      '<div class="write-box" id="write-box" style="width:100%;max-width:640px"></div>' +
      '<div class="write-tools">' +
      '  <button class="btn primary" id="w-anim">▶ 획순 보기</button>' +
      '  <button class="btn" id="w-clear">지우기</button>' +
      '  <button class="btn" id="w-swap" hidden></button>' +
      "</div>"
    ));
    bindFrame();
    on("[data-tab]", function () { W.tab = this.getAttribute("data-tab"); stepWrite(); });

    var ch = W.tab === "upper" ? L.upper : L.lower;
    var pad = buildWritePad($("#write-box"), STROKES[ch], function () {
      if (!W[W.tab]) {
        W[W.tab] = true;
        updateWriteUI();
      }
    });
    cleanup = pad.destroy;
    on("#w-anim", pad.animate);
    on("#w-clear", pad.clear);
    on("#w-swap", function () { W.tab = W.tab === "upper" ? "lower" : "upper"; stepWrite(); });

    function updateWriteUI() {
      // 탭 체크 표시
      $all("[data-tab]").forEach(function (b) {
        var key = b.getAttribute("data-tab");
        if (W[key] && !b.querySelector(".check")) b.insertAdjacentHTML("beforeend", ' <span class="check">✓</span>');
      });
      var swap = $("#w-swap");
      if (W.tab === "upper" && W.upper && !W.lower) { swap.hidden = false; swap.textContent = "소문자 쓰기 →"; swap.classList.add("primary"); }
      else swap.hidden = true;
      if (W.upper && W.lower) markDone(2);
    }
    updateWriteUI();
  }

  // 디자인(style.css)의 색을 그대로 가져옴
  function cssColor(name, fallback) {
    var v = getComputedStyle(document.documentElement).getPropertyValue(name);
    return (v && v.trim()) || fallback;
  }

  // 4줄 칸 + 점선 글자 + 획순 애니메이션 + 손가락 쓰기 캔버스
  function buildWritePad(box, glyph, onInk) {
    var ANIM = cssColor("--stroke-anim", "#4A7BB7");    // 획순 애니메이션 선
    var BADGE = cssColor("--stroke-badge", "#D9735B");  // 획 번호 동그라미
    var GUIDE = cssColor("--stroke-guide", "#BFC6D2");  // 점선 안내 글자
    var VH = 110;
    var gw = glyph.w;
    var VW = Math.max(gw + 70, 120);
    var ox = (VW - gw) / 2;

    // 배경 SVG
    var svg = document.createElementNS(SVGNS, "svg");
    svg.setAttribute("viewBox", "0 0 " + VW + " " + VH);
    svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
    var lines = [[10, "#D7D2C6", ""], [40, "#C9D3E2", "2 2"], [70, "#E3A99A", ""], [100, "#D7D2C6", ""]];
    lines.forEach(function (l) {
      var ln = document.createElementNS(SVGNS, "line");
      ln.setAttribute("x1", 4); ln.setAttribute("x2", VW - 4);
      ln.setAttribute("y1", l[0]); ln.setAttribute("y2", l[0]);
      ln.setAttribute("stroke", l[1]); ln.setAttribute("stroke-width", 0.8);
      if (l[2]) ln.setAttribute("stroke-dasharray", l[2]);
      svg.appendChild(ln);
    });
    var g = document.createElementNS(SVGNS, "g");
    g.setAttribute("transform", "translate(" + ox + " 0)");
    svg.appendChild(g);

    // 점선 안내 글자
    glyph.s.forEach(function (d) {
      var p = document.createElementNS(SVGNS, "path");
      p.setAttribute("d", d);
      p.setAttribute("fill", "none");
      p.setAttribute("stroke", GUIDE);
      p.setAttribute("stroke-width", 2.2);
      p.setAttribute("stroke-linecap", "round");
      p.setAttribute("stroke-linejoin", "round");
      p.setAttribute("stroke-dasharray", "0.1 3.2");
      g.appendChild(p);
    });
    // 애니메이션 층
    var animG = document.createElementNS(SVGNS, "g");
    g.appendChild(animG);
    box.appendChild(svg);

    // 쓰기 캔버스
    var cv = document.createElement("canvas");
    box.appendChild(cv);
    var ctx = cv.getContext("2d");
    var dpr = Math.max(1, window.devicePixelRatio || 1);
    var drawing = false, last = null, ink = 0, inked = false;
    var strokes = []; // 크기가 바뀌면 다시 그리기 위해 보관

    function size() {
      var r = box.getBoundingClientRect();
      cv.width = Math.round(r.width * dpr);
      cv.height = Math.round(r.height * dpr);
      redraw();
    }
    function lineW() { return Math.max(6, box.getBoundingClientRect().height / VH * 5); }
    function setPen() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.lineCap = "round"; ctx.lineJoin = "round";
      ctx.strokeStyle = "#2B3A55"; ctx.lineWidth = lineW();
    }
    function redraw() {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cv.width, cv.height);
      setPen();
      strokes.forEach(function (pts) {
        ctx.beginPath();
        pts.forEach(function (p, k) { if (k) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); });
        if (pts.length === 1) ctx.lineTo(pts[0][0] + 0.01, pts[0][1]);
        ctx.stroke();
      });
    }
    function pos(e) { var r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
    function down(e) {
      e.preventDefault();
      drawing = true;
      try { cv.setPointerCapture(e.pointerId); } catch (x) { }
      last = pos(e);
      strokes.push([last]);
      setPen();
      ctx.beginPath(); ctx.moveTo(last[0], last[1]); ctx.lineTo(last[0] + 0.01, last[1]); ctx.stroke();
    }
    function move(e) {
      if (!drawing) return;
      e.preventDefault();
      var p = pos(e);
      setPen();
      ctx.beginPath(); ctx.moveTo(last[0], last[1]); ctx.lineTo(p[0], p[1]); ctx.stroke();
      ink += Math.hypot(p[0] - last[0], p[1] - last[1]);
      strokes[strokes.length - 1].push(p);
      last = p;
      if (!inked && ink > 60) { inked = true; onInk(); }
    }
    function up() { drawing = false; }
    cv.addEventListener("pointerdown", down);
    cv.addEventListener("pointermove", move);
    cv.addEventListener("pointerup", up);
    cv.addEventListener("pointercancel", up);
    cv.addEventListener("pointerleave", up);
    window.addEventListener("resize", size);
    size();

    var timers = [];
    function stopAnim() {
      timers.forEach(clearTimeout); timers = [];
      while (animG.firstChild) animG.removeChild(animG.firstChild);
    }
    function animate() {
      stopAnim();
      var t = 0;
      var badgePts = [];
      glyph.s.forEach(function (d, k) {
        var p = document.createElementNS(SVGNS, "path");
        p.setAttribute("d", d);
        p.setAttribute("fill", "none");
        p.setAttribute("stroke", ANIM);
        p.setAttribute("stroke-width", 4.2);
        p.setAttribute("stroke-linecap", "round");
        p.setAttribute("stroke-linejoin", "round");
        p.style.opacity = "0";
        animG.appendChild(p);
        var len = Math.max(1, p.getTotalLength());
        var dur = Math.max(450, len * 14);
        p.style.strokeDasharray = len + " " + len;
        p.style.strokeDashoffset = len;
        var p0 = p.getPointAtLength(0);
        var start = { x: p0.x, y: p0.y };
        // i·j의 점처럼 아주 짧은 획은 번호가 점을 가리지 않게 옆에 둠
        if (len < 20) start.x += 9;
        // 같은 점에서 시작하는 획은 번호가 겹치지 않게 옆으로 조금 옮김
        badgePts.forEach(function (b) {
          if (Math.hypot(b.x - start.x, b.y - start.y) < 8) start.x += 10;
        });
        badgePts.push(start);
        var badge = document.createElementNS(SVGNS, "g");
        badge.style.opacity = "0";
        var c = document.createElementNS(SVGNS, "circle");
        c.setAttribute("cx", start.x); c.setAttribute("cy", start.y); c.setAttribute("r", 4.6);
        c.setAttribute("fill", BADGE);
        var tx = document.createElementNS(SVGNS, "text");
        tx.setAttribute("x", start.x); tx.setAttribute("y", start.y + 2.4);
        tx.setAttribute("text-anchor", "middle");
        tx.setAttribute("class", "stroke-num");
        tx.textContent = String(k + 1);
        badge.appendChild(c); badge.appendChild(tx);
        timers.push(setTimeout(function () {
          p.style.opacity = "1";
          badge.style.opacity = "1";
          p.style.transition = "stroke-dashoffset " + dur + "ms linear";
          void p.getBoundingClientRect();
          p.style.strokeDashoffset = "0";
        }, t));
        animG.appendChild(badge);
        t += dur + 350;
      });
      // 다 그린 뒤에는 옅게 남겨서 따라 쓰기 쉽게
      timers.push(setTimeout(function () {
        $all("path", animG).forEach(function (p) { p.style.transition = "opacity .8s"; p.style.opacity = "0.25"; });
      }, t + 600));
    }
    function clear() {
      strokes = [];
      redraw();
    }
    return {
      animate: animate,
      clear: clear,
      destroy: function () { stopAnim(); window.removeEventListener("resize", size); }
    };
  }

  /* ---------- ③ 짝 찾기 ---------- */
  function distractors(L, kind, n) {
    var correct = kind === "upper" ? L.upper : L.lower;
    var pool = shuffle(kind === "upper" ? L.confusablesUpper : L.confusables)
      .filter(function (c) { return c !== correct; });
    var out = pool.slice(0, n);
    while (out.length < n) {
      var r = pick(LETTERS)[kind];
      if (r !== correct && out.indexOf(r) < 0) out.push(r);
    }
    return out;
  }

  function stepPair() {
    var L = S.L;
    var opts = shuffle([L.lower].concat(distractors(L, "lower", 3)));
    render(lessonFrame(
      '<p class="hint">짝이 되는 소문자를 찾아 보세요.</p>' +
      '<div class="pair-target en" id="pair">' + L.upper + "</div>" +
      '<div class="option-row">' + opts.map(function (c) {
        return '<button class="option" data-c="' + c + '">' + c + "</button>";
      }).join("") + "</div>" +
      '<div class="feedback" id="fb"></div>'
    ));
    bindFrame();
    on(".option", function () {
      var btn = this, c = btn.getAttribute("data-c"), fb = $("#fb");
      if (S.done[3] && btn.classList.contains("correct")) return;
      if (c === L.lower) {
        btn.classList.add("correct");
        $all(".option").forEach(function (b) { b.disabled = true; });
        var pair = $("#pair");
        pair.classList.add("matched");
        pair.innerHTML = L.upper + '<span class="pair-lower">' + L.lower + "</span>";
        fb.className = "feedback good"; fb.textContent = "잘했어요!";
        sayLetter(L);
        markDone(3);
      } else {
        btn.classList.remove("shake"); void btn.offsetWidth; btn.classList.add("shake");
        fb.className = "feedback bad"; fb.textContent = "다시 찾아 보세요.";
      }
    });
  }

  /* ---------- ④ 첫소리 듣기 ---------- */
  function stepSound() {
    var L = S.L;
    var end = L.soundPos === "end";
    var allHeard = L.words.every(function (w) { return S.heard[w.word]; });
    render(lessonFrame(
      '<p class="hint">그림을 눌러 소리를 들어 보세요. ' + (end ? "끝소리가 같아요!" : "첫소리가 같아요!") +
      (end ? '<small><span class="en">x</span>는 단어 끝에서 자주 들려요.</small>' : "") + "</p>" +
      '<div class="word-cards">' + L.words.map(function (w) {
        return '<button class="word-card' + (S.heard[w.word] ? " heard" : "") + '" data-w="' + w.word + '">' +
          picHTML(w, "") + '<div class="word">' + wordHTML(w, L) + "</div></button>";
      }).join("") + "</div>",
      { nextLabel: "퀴즈 풀기 →" }
    ));
    bindFrame();
    var next = $("#step-next");
    next.disabled = !allHeard;
    // 4단계에서는 [다음] 대신 퀴즈를 시작
    next.onclick = function () { if (!next.disabled) startQuiz(); };
    on(".word-card", function () {
      var key = this.getAttribute("data-w");
      var w = L.words.filter(function (x) { return x.word === key; })[0];
      sayWord(w);
      S.heard[key] = true;
      this.classList.add("heard");
      if (L.words.every(function (x) { return S.heard[x.word]; })) next.disabled = false;
    });
  }

  /* ---------- ④ 퀴즈 ---------- */
  function buildQuiz() {
    var idx = S.i;
    var prev = [];
    for (var k = 0; k < idx; k++) if (isPassed(k)) prev.push(k);
    var nPrev = Math.min(2, prev.length);
    var nCur = C.QUIZ_COUNT - nPrev;

    // 현재 글자 문제 유형: A·B·C를 한 번씩 넣고, 남는 자리는 그림 문제(B) 위주로
    var curTypes = shuffle(["A", "B", "C"]);
    while (curTypes.length < nCur) curTypes.push(curTypes.length % 2 ? "B" : pick(["A", "C"]));
    curTypes = curTypes.slice(0, nCur);

    var qs = [];
    var usedWords = {};
    function wordFor(li) {
      var ws = shuffle(LETTERS[li].words).filter(function (w) { return !usedWords[w.word]; });
      var w = ws[0] || pick(LETTERS[li].words);
      usedWords[w.word] = true;
      return w;
    }
    curTypes.forEach(function (t) { qs.push({ li: idx, type: t }); });
    shuffle(prev).slice(0, nPrev).forEach(function (li) { qs.push({ li: li, type: pick(["A", "B", "C"]) }); });

    return shuffle(qs).map(function (q) {
      var L = LETTERS[q.li];
      if (q.type === "A") {
        q.answer = L.upper;
        q.options = shuffle([L.upper].concat(distractors(L, "upper", 2)));
      } else {
        q.answer = L.lower;
        q.options = shuffle([L.lower].concat(distractors(L, "lower", 2)));
      }
      if (q.type === "B") q.word = wordFor(q.li);
      return q;
    });
  }

  function startQuiz() {
    S.quizAttempts++;
    S.quiz = { qs: buildQuiz(), n: 0, results: [] };
    showQuestion();
  }

  function showQuestion() {
    var Q = S.quiz, q = Q.qs[Q.n], L = LETTERS[q.li];
    var bar = Q.qs.map(function (_, k) {
      var c = k < Q.results.length ? (Q.results[k] ? "ok" : "no") : (k === Q.n ? "now" : "");
      return '<span class="' + c + '"></span>';
    }).join("");
    var hint, prompt;
    if (q.type === "A") {
      hint = "소리를 듣고 알맞은 글자를 골라 보세요.";
      prompt = '<button class="sound-btn" id="q-say" aria-label="다시 듣기">🔊</button>';
    } else if (q.type === "B") {
      hint = L.soundPos === "end" ? "그림의 끝 글자를 골라 보세요." : "그림의 첫 글자를 골라 보세요.";
      prompt = '<div class="row">' + picHTML(q.word, "?") + '<button class="sound-btn" id="q-say" aria-label="다시 듣기">🔊</button></div>';
    } else {
      hint = "짝이 되는 소문자를 골라 보세요.";
      prompt = '<div class="pair-target en">' + L.upper + "</div>";
    }
    render(lessonFrame(
      '<div class="quiz-head"><div class="quiz-progress" aria-label="' + (Q.n + 1) + "번 / " + Q.qs.length + '번">' + bar + "</div></div>" +
      '<p class="hint">' + hint + "</p>" +
      '<div class="quiz-prompt">' + prompt + "</div>" +
      '<div class="option-row">' + q.options.map(function (c) {
        return '<button class="option" data-c="' + c + '">' + c + "</button>";
      }).join("") + "</div>" +
      '<div class="feedback" id="fb"></div>',
      { noFooter: true }
    ));
    on("#go-map", showMap);

    var speak = function () {
      if (q.type === "A") sayLetter(L); else if (q.type === "B") sayWord(q.word);
      flash($("#q-say"));
    };
    on("#q-say", speak);
    if (q.type !== "C") setTimeout(speak, 350);

    var answered = false;
    on(".option", function () {
      if (answered) return;
      answered = true;
      var c = this.getAttribute("data-c");
      var ok = c === q.answer;
      var fb = $("#fb");
      $all(".option").forEach(function (b) {
        b.disabled = true;
        if (b.getAttribute("data-c") === q.answer) b.classList.add("correct");
      });
      if (ok) { fb.className = "feedback good"; fb.textContent = "맞았어요!"; }
      else {
        this.classList.add("wrong");
        fb.className = "feedback bad";
        fb.innerHTML = '정답은 <span class="en">' + q.answer + "</span>예요.";
      }
      Q.results.push(ok);
      var t = setTimeout(function () {
        Q.n++;
        if (Q.n < Q.qs.length) showQuestion(); else finishQuiz();
      }, ok ? 1000 : 1800);
      cleanup = function () { clearTimeout(t); };
    });
  }

  function finishQuiz() {
    var score = S.quiz.results.filter(Boolean).length;
    var pass = score >= C.PASS_SCORE;
    if (!pass) {
      // 떨어진 기록 남기기 (통과하면 지워짐)
      var rec = progress.letters[S.L.letter] || {};
      progress.letters[S.L.letter] = { passed: !!rec.passed, stars: rec.stars || 0, retry: true };
      saveProgress();
      render(lessonFrame(
        '<div class="panel">' +
        "<h2>조금만 더 연습해 볼까요?</h2>" +
        "<p>" + S.quiz.qs.length + "문제 중 " + score + "문제를 맞혔어요. " + C.PASS_SCORE + "문제를 맞히면 통과예요.</p>" +
        '<div class="btns">' +
        '<button class="btn primary big" id="retry">다시 도전</button>' +
        '<button class="btn" id="relisten">첫소리 다시 듣기</button>' +
        "</div></div>",
        { noFooter: true }
      ));
      on("#go-map", showMap);
      on("#retry", startQuiz);
      on("#relisten", stepSound);
      return;
    }
    // 별: 첫 도전 5/5 → 3개, 4/5 → 2개 / 다시 도전해서 통과 → 1개
    // (지도로 나갔다가 다시 들어와도 앞서 떨어진 기록이 있으면 '다시 도전'으로 봅니다)
    var key = S.L.letter;
    var prevRec = progress.letters[key] || {};
    var firstTry = S.quizAttempts === 1 && !prevRec.retry;
    var stars = firstTry ? (score >= C.QUIZ_COUNT ? 3 : 2) : 1;
    progress.letters[key] = { passed: true, stars: Math.max(stars, prevRec.stars || 0) };
    if (S.i < 25) progress.unlockedIndex = Math.max(progress.unlockedIndex, S.i + 1);
    saveProgress();
    S.done[4] = true;
    showResult(stars, score);
  }

  /* ---------- 결과 · 보상 ---------- */
  function showResult(stars, score) {
    var L = S.L;
    var all = passedCount() === 26;
    var starHTML = [1, 2, 3].map(function (n) { return '<span class="' + (n <= stars ? "" : "off") + '">⭐</span>'; }).join("");
    var hasNext = S.i < 25;
    render(
      '<section class="stage">' +
      '<div class="panel">' +
      '<div class="result-stars">' + starHTML + "</div>" +
      "<h2>" + (all ? "알파벳 완주! 🎉" : "잘했어요! 스티커를 받았어요.") + "</h2>" +
      "<p>" + C.QUIZ_COUNT + "문제 중 " + score + "문제를 맞혔어요.</p>" +
      '<div class="sticker">' + picHTML(L.words[0]) + '<span class="en">' + L.upper + L.lower + "</span></div>" +
      '<div class="btns">' +
      (hasNext ? '<button class="btn primary big" id="next-letter">다음 글자 <span class="en">' + LETTERS[S.i + 1].upper + "</span> →</button>" : "") +
      '<button class="btn" id="to-map">알파벳 지도로</button>' +
      (all ? '<button class="btn" id="to-board">스티커판 보기</button>' : "") +
      "</div></div></section>"
    );
    on("#next-letter", function () { startLesson(S.i + 1); });
    on("#to-map", showMap);
    on("#to-board", showBoard);
  }

  /* ---------- 스티커판 ---------- */
  function showBoard() {
    var n = passedCount();
    var cells = LETTERS.map(function (L, i) {
      if (isPassed(i)) {
        return '<div class="cell got">' + picHTML(L.words[0]) + '<span class="en">' + L.upper + L.lower + "</span></div>";
      }
      return '<div class="cell">' + L.upper + "</div>";
    }).join("");
    render(
      '<header class="topbar">' +
      '  <button class="icon-btn" id="go-map" aria-label="알파벳 지도로">←</button>' +
      '  <div class="title">스티커판 · ' + n + " / 26</div>" +
      "</header>" +
      (n === 26 ? '<div class="banner">알파벳 완주! A부터 Z까지 모두 모았어요 🎉</div>' : "") +
      '<div class="board">' + cells + "</div>"
    );
    on("#go-map", showMap);
  }

  /* ---------------------------------------------------------
     교사 메뉴 (비밀번호)
     --------------------------------------------------------- */
  function closeModal() { $modal.hidden = true; $modal.innerHTML = ""; }
  function openModal(html) {
    $modal.innerHTML = '<div class="panel" role="dialog" aria-modal="true">' + html + "</div>";
    $modal.hidden = false;
  }
  $modal.addEventListener("click", function (e) { if (e.target === $modal) closeModal(); });

  function openTeacher() {
    openModal(
      "<h2>교사 메뉴</h2><p>비밀번호를 입력하세요.</p>" +
      '<input type="password" id="pw" inputmode="numeric" autocomplete="off" aria-label="비밀번호">' +
      '<div class="err" id="pw-err"></div>' +
      '<div class="btns"><button class="btn primary" id="pw-ok">확인</button><button class="btn" id="pw-cancel">닫기</button></div>'
    );
    var input = $("#pw", $modal);
    setTimeout(function () { input.focus(); }, 50);
    var check = function () {
      if (input.value === String(C.TEACHER_PASSWORD)) teacherMenu();
      else { $("#pw-err", $modal).textContent = "비밀번호가 맞지 않아요."; input.value = ""; input.focus(); }
    };
    on("#pw-ok", check, $modal);
    on("#pw-cancel", closeModal, $modal);
    input.addEventListener("keydown", function (e) { if (e.key === "Enter") check(); });
  }

  function teacherMenu() {
    openModal(
      "<h2>교사 메뉴</h2>" +
      "<p>통과 " + passedCount() + "글자 · 별 " + totalStars() + "개" + (C.SAVE_PROGRESS ? "" : "<br>(설정에서 저장이 꺼져 있어요)") + "</p>" +
      '<div class="btns">' +
      '<button class="btn" id="t-unlock">' + (progress.allUnlocked ? "다시 순서대로 잠그기" : "전체 잠금 해제") + "</button>" +
      '<button class="btn danger" id="t-reset">진도 초기화</button>' +
      '<button class="btn primary" id="t-close">닫기</button>' +
      "</div>"
    );
    on("#t-unlock", function () {
      progress.allUnlocked = !progress.allUnlocked;
      saveProgress();
      toast(progress.allUnlocked ? "모든 글자를 열었어요." : "다시 순서대로 잠갔어요.");
      teacherMenu();
    }, $modal);
    on("#t-reset", function () {
      openModal(
        "<h2>진도를 초기화할까요?</h2><p>이 기기의 별, 스티커, 잠금 기록이 모두 지워지고 되돌릴 수 없어요.</p>" +
        '<div class="btns"><button class="btn danger" id="r-yes">네, 모두 지울게요</button><button class="btn" id="r-no">취소</button></div>'
      );
      on("#r-yes", function () {
        progress = freshProgress();
        try { localStorage.removeItem(C.STORAGE_KEY); } catch (e) { }
        closeModal();
        toast("진도를 초기화했어요.");
        showHome();
      }, $modal);
      on("#r-no", teacherMenu, $modal);
    }, $modal);
    on("#t-close", function () { closeModal(); showHome(); }, $modal);
  }

  /* ---------------------------------------------------------
     시작
     --------------------------------------------------------- */
  showHome();

  // 개발·점검용 (화면에는 영향 없음)
  window.__alphabetApp = { startLesson: startLesson, showMap: showMap, getProgress: function () { return progress; } };
})();

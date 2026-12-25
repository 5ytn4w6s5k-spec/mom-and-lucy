/* Screens and controls. TV layout is driven by arrow keys, Enter and Back. Phone layout uses taps and bottom tabs. Voice and phone remotes come in through window.App. */
(function () {
  'use strict';
  var P = window.Program, Store = window.Store;
  var VERSION = '2026.12.25.6';      // written by firetv/publish.sh, never by hand
  var app = document.getElementById('app'), modal = document.getElementById('modal');
  var S = P.newState();          // her saved progress
  var realS = null;              // set while previewing or practicing, so neither ever touches saved progress
  var V = { screen: 'home', sess: null, idx: 0, p: null, x: null, L: null, ci: null, result: null, lastFocus: null, press: false, week: null };
  var arrowAt = 0, didAt = 0, lastPress = Date.now(), timer = null, DAY = 86400000, TWICE = 600;      // a second press within TWICE does nothing, anywhere
  var SCREENS = ['home', 'hello', 'today', 'choose', 'week', 'garden', 'progress', 'checkin', 'workout', 'planted'];
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var PETALS = [['#f8ccd3', '#f3c14b'], ['#e86a8a', '#f7b9d0'], ['#c9546e', '#f4c2c6'], ['#f7b9d0', '#fff2c9'], ['#f6c94e', '#8a5a2b'], ['#f29bb0', '#fbe38a'], ['#e9556b', '#4a2530']];

  function esc(x) { return String(x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(sel, el) { return (el || document).querySelector(sel); }
  function all(sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); }
  function pref(k, d) { try { var v = localStorage.getItem('mlgs-' + k); return v === null ? d : v; } catch (e) { return d; } }
  function setPref(k, v) { try { localStorage.setItem('mlgs-' + k, v); } catch (e) {} }
  function many(n, one, more) { return n + ' ' + (n === 1 ? one : more || one + 's'); }

  /* what this device remembers */
  var layoutPref = pref('layout', 'auto'), textPref = pref('text', 'large'), soundOn = pref('sound', '1') !== '0', leadOn = pref('lead', '0') === '1';
  if (['auto', 'tv', 'phone'].indexOf(layoutPref) < 0) layoutPref = 'auto';

  function isTV() { return document.documentElement.classList.contains('tv'); }
  /* The TV layout is for a wide screen across the room. A phone turned sideways is wide too, but it is touched and low, so it stays a phone */
  var FIRE = /\bAFT/.test(navigator.userAgent), touches = !FIRE && (navigator.maxTouchPoints > 0 || (window.matchMedia && matchMedia('(pointer: coarse)').matches));
  function looksLikeTV() {
    if (window.TV && window.TV.shell) return !!window.TV.tv; var W = window.innerWidth, H = window.innerHeight;
    return FIRE || (W >= 900 && W > H && H >= (touches ? 600 : 480));
  }
  function applyLayout() {
    var tv = layoutPref === 'tv' || (layoutPref === 'auto' && looksLikeTV()), W = window.innerWidth, H = window.innerHeight;
    var had = isTV(), root = document.documentElement.classList; root.toggle('tv', tv); root.toggle('larger', textPref === 'larger'); root.toggle('wide', !tv && W > H); root.toggle('short', !tv && W <= H && H <= 560); return had !== tv;
  }
  /* the word for a press: a remote has OK, a laptop has a mouse, a phone has a finger */
  var hands = window.TV && window.TV.shell || FIRE ? 'keys' : touches ? 'touch' : window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches ? 'mouse' : 'keys';
  function pressWord() { return !isTV() || hands === 'touch' ? 'Tap' : hands === 'mouse' ? 'Choose' : 'Press OK'; }
  function usesHands(h) { if (h === hands || (h !== 'keys' && (FIRE || (window.TV && window.TV.shell)))) return; hands = h; if (V.screen === 'workout') updatePlayer(); else if (V.screen === 'week' && $('.wkhint')) put($('.wkhint'), weekHint()); }
  function flowerSvg(k, cls) {
    var c = PETALS[(k || 0) % PETALS.length], s = '<svg class="' + (cls || '') + '" viewBox="-50 -50 100 100" aria-hidden="true">';
    for (var i = 0; i < 6; i++) s += '<ellipse cx="0" cy="-26" rx="14" ry="22" fill="' + c[0] + '" transform="rotate(' + i * 60 + ')" opacity=".95"/>';
    return s + '<circle r="13" fill="' + c[1] + '"/></svg>';
  }
  var ICON = {
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/></svg>',
    week: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
    garden: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8" r="3"/><path d="M12 11v10M12 16c-3 0-5-2-5-4 3 0 5 2 5 4zM12 18c3 0 5-2 5-4-3 0-5 2-5 4z"/></svg>',
    progress: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19h16M6 16l4-5 3 3 5-7"/></svg>'
  };

  /* ---------- small pictures: each still is drawn once at the size it is shown, framed on Mom, so a TV stick never holds a dozen full-size pictures ---------- */
  var small = {};
  function th(id, cls) { return '<canvas class="th ' + (cls || '') + '" data-th="' + esc(id) + '" aria-hidden="true"></canvas>'; }
  function paintThumbs(root) {
    all('canvas[data-g]', root).forEach(paintGarden);
    all('canvas[data-th]', root).forEach(function (c) {
      var id = c.getAttribute('data-th'), m = small[id]; if (!id) return;
      if (m && m.cv) { drawThumb(c, id, m.cv); return; }
      if (m) { m.wait.push(c); return; }
      m = small[id] = { cv: null, wait: [c] }; var im = new Image();
      im.onload = function () {
        var k = document.createElement('canvas'); k.width = 640; k.height = 360; k.getContext('2d').drawImage(im, 0, 0, 640, 360); m.cv = k; im.onload = im.onerror = null;
        m.wait.forEach(function (w) { if (document.contains(w)) drawThumb(w, id, k); }); m.wait = [];
      };
      im.onerror = function () { delete small[id]; }; im.src = 'media/' + id + '.jpg';
    });
  }
  function drawThumb(c, id, src) {
    var w = c.clientWidth, h = c.clientHeight, d = Math.min(2, window.devicePixelRatio || 1); if (!w || !h) return;
    c.width = Math.round(w * d); c.height = Math.round(h * d);
    var b = window.Cues[id] ? window.Cues[id].b : [.1, .1, .9, .95], ar = w / h, sh = 1, sw = ar * 9 / 16, x, y = 0; if (sw > 1) { sw = 1; sh = 16 / 9 / ar; y = Math.max(0, Math.min(1 - sh, b[1] - .04)); }
    x = b[2] - b[0] > sw ? b[0] - .02 : (b[0] + b[2]) / 2 - sw / 2; x = Math.max(0, Math.min(1 - sw, x));      // lying down she is wider than the frame: her head comes first
    c.getContext('2d').drawImage(src, x * 640, y * 360, sw * 640, sh * 360, 0, 0, c.width, c.height);
  }

  /* ---------- the garden: eight pictures of one place, and she moves through them by coming back ---------- */
  var STAGE_AT = [0, 1, 4, 9, 18, 35, 60, 100];
  var STAGE_NEXT = ['', 'the first hydrangeas open', 'a whole bush is in bloom', 'both sides of the path are in bloom', 'the roses start', 'the roses climb around the window', 'petals cover the path', 'the rose arch blooms over the path'];
  function stageOf(n) { var i = 0; while (i + 1 < STAGE_AT.length && n >= STAGE_AT[i + 1]) i += 1; return i; }
  function gardenSrc(i) { return 'media/garden_' + i + '.jpg'; }
  /* Between two pictures one more flower patch of the next one opens after every workout. Each patch is x, y, radius in thousandths of the picture, where the next picture has blooms the last one lacks, and never on Lucy's face */
  var PATCH = ['', '295,667,120;111,650,120', '448,522,85;873,606,85;830,456,85;958,333,77', '570,514,75;242,272,75;450,558,75;922,431,75;364,417,75;603,656,68;320,308,75;628,406,68', '828,342,66;962,256,66;475,544,66;58,892,59;392,442,66;592,542,66;916,508,66;308,281,66;745,297,66;423,661,66;967,431,65;656,375,59;903,208,65;50,539,59;66,192,66;183,56,59', '967,747,58;31,764,58;906,747,58;967,847,58;95,814,58;452,639,58;327,558,58;347,806,58;916,653,64;506,453,58;809,408,58;597,692,58;395,553,58;967,228,58;722,344,58;869,475,52;78,517,58;597,439,64;381,369,52;842,606,58;270,189,52;559,553,79;970,508,71;833,250,58', '69,747,71;389,514,52;864,533,58;445,583,58;69,553,96;828,369,58;456,469,64;378,611,87;120,808,96;567,450,58;830,250,79;808,464,64;345,464,87;528,533,87;936,519,87;973,44,87;439,722,87;905,142,87;386,231,58;306,869,79;908,800,66;956,266,80;964,664,87;762,394,58;617,350,52;411,342,58;517,311,52;658,256,52;542,222,52;752,222,58;619,203,52;688,183,58;428,131,52;720,103,52;623,103,52;494,78,52;580,50,52;656,50,96;778,44,52', ''].map(function (t) { return t ? t.split(';').map(function (p) { return p.split(',').map(Number); }) : []; });
  function opened(n) { return Math.min(PATCH[stageOf(n)].length, n - STAGE_AT[stageOf(n)]); }      // how many patches of the next picture are open
  var gpics = {}, gUse = 0;
  function gardenPic(i, fn) {
    var g = gpics[i]; if (!g) {
      Object.keys(gpics).sort(function (a, b) { return gpics[a].at - gpics[b].at; }).slice(0, -2).forEach(function (k) { if (gpics[k].ok) delete gpics[k]; });      // a TV stick never holds more than three big pictures
      g = gpics[i] = { im: new Image(), ok: false, wait: [] }; g.im.onload = function () { g.ok = true; var w = g.wait; g.wait = []; w.forEach(function (f) { f(g.im); }); }; g.im.onerror = function () { delete gpics[i]; }; g.im.src = gardenSrc(i);
    }
    g.at = ++gUse; if (g.ok) fn(g.im); else g.wait.push(fn);
  }
  function soft(x, cx, cy, r) { var g = x.createRadialGradient(cx, cy, 0, cx, cy, r); [[0, 1], [.58, 1], [.685, .844], [.79, .5], [.895, .156], [1, 0]].forEach(function (p) { g.addColorStop(p[0], 'rgba(0,0,0,' + p[1] + ')'); }); x.fillStyle = g; x.fillRect(cx - r, cy - r, 2 * r, 2 * r); }
  /* the garden after n workouts, drawn once */
  function gardenCv(n, cls, alt) { return '<canvas class="gcv ' + (cls || '') + '" data-g="' + n + '"' + (alt ? ' role="img" aria-label="' + alt + '"' : ' aria-hidden="true"') + ' style="background-image:url(' + gardenSrc(stageOf(n)) + ')"></canvas>'; }
  function paintGarden(c) {
    var n = +c.getAttribute('data-g'), i = stageOf(n), k = opened(n), d = Math.min(2, window.devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight; if (!w || !h) return; var W = Math.min(1280, Math.round(Math.max(w, h * 16 / 9) * d)), H = Math.round(W * 9 / 16);
    gardenPic(i, function (a) {
      function base() { c.width = W; c.height = H; c.getContext('2d').drawImage(a, 0, 0, W, H); }
      if (!k) { base(); return; }
      gardenPic(i + 1, function (b) {
        base(); var t = document.createElement('canvas'), x = t.getContext('2d'); t.width = W; t.height = H; PATCH[i].slice(0, k).forEach(function (p) { soft(x, p[0] * W / 1000, p[1] * H / 1000, p[2] * W / 1000); });
        x.globalCompositeOperation = 'source-in'; x.drawImage(b, 0, 0, W, H); c.getContext('2d').drawImage(t, 0, 0);
      });
    });
  }
  function gardenNext() { var i = stageOf(S.total); return i >= 7 ? 'Your garden is in full bloom, and it never fades.' : many(STAGE_AT[i + 1] - S.total, 'more session') + ' and ' + STAGE_NEXT[i + 1] + '.'; }

  /* ---------- saving ---------- */
  function persist() { if (realS) return; S.rev += 1; Store.save(S); }
  /* Two saves are always joined, never swapped. One that arrives in the middle of a workout waits for the end of it */
  var held = null;
  function calm() { return ['hello', 'workout', 'checkin', 'planted'].indexOf(V.screen) < 0 && modal.hidden; }
  function onStored(raw, src) {
    var own = realS || S;
    if (src === 'shared-empty') { if (own.total > 0 || own.reset) Store.save(own); return; }
    if (src === 'local') { S = P.sanitize(raw); return; }
    held = { raw: held ? Store.merge(P, held.raw, raw, false) : raw, src: src }; joinIn();
  }
  function joinIn(force, quiet) {
    if (!held || (!force && !calm())) return; var h = held, own = realS || S, inc = P.sanitize(h.raw), mine = Store.mark(own), all; held = null;
    all = Store.merge(P, own, inc, h.src === 'shared' && mine !== pref('synced', '') && own.rev > inc.rev);      // on a tie the shared one wins, unless something changed here since they last agreed
    if (Store.mark(all) === mine) own.rev = Math.max(own.rev, inc.rev); else { if (realS) realS = all; else S = all; }
    if (h.src === 'shared') { setPref('synced', Store.mark(all)); if (Store.mark(all) !== mine || Store.mark(all) !== Store.mark(inc)) Store.save(all); }
    if (Store.mark(all) !== mine && !realS && !quiet) again();
  }
  function again() { var i = focusables().indexOf(document.activeElement), from = okFrom; render(); okFrom = from; var el = i >= 0 && focusables()[i]; if (el) el.focus({ preventScroll: true }); }

  /* ---------- routing ---------- */
  function go(screen) { if (location.hash !== '#' + screen) location.hash = screen; else route(); }
  function route() {
    var h = (location.hash || '').replace('#', ''); if (SCREENS.indexOf(h) < 0) h = 'home';
    if (h === 'hello' && !(V.screen === 'home' && $('#open'))) h = 'home';   // the hello only ever follows a press on the menu
    if (h === 'workout' && !V.sess) h = 'home';
    if (h === 'checkin' && !V.ci) h = 'today';
    if (h === 'planted' && !V.result) h = 'home';
    if (V.screen === 'hello' && h !== 'hello') { clearTimeout(V.helloT); V.greeting = false; if (h !== 'workout') hush(); }
    if (V.screen === 'planted' && h !== 'planted') endScene();
    if (h !== 'workout' && V.screen === 'workout') { if (V.sess) { credit(); keepSess(); } stopAll(); clearLead(); V.back = true; }
    V.screen = h; awake(); closeModal(true); joinIn(false, true); ambient(); if (h === 'hello') { runHello(); return; } render();
    if (h === 'home' && V.after) { V.after = ''; setTimeout(function () { if (V.screen === 'home') go('hello'); }, 60); }
  }
  function swap(screen) { location.replace('#' + screen); }   // leaves the hello out of the Back trail
  function busy() { var p = V.p, x = V.x; return V.screen === 'workout' && !!p && ((x && x.st === 'play') || (p.run && !p.paused) || (leading() && !V.L.paused)); }
  function back() {
    if (!modal.hidden) { if (V.onBack) V.onBack(); else closeModal(); return; }
    if (V.screen === 'workout') takeBreak();
    else if (V.screen === 'hello') swap('home');
    else if (V.screen === 'checkin') go('today');
    else if (V.screen !== 'home') go('home');
  }

  /* ---------- shell ---------- */
  function shell(inner, opts) {
    opts = opts || {};
    var tabs = [['home', 'Home'], ['week', 'Week'], ['garden', 'Garden'], ['progress', 'Progress']], at = V.screen === 'today' || V.screen === 'choose' || V.screen === 'checkin' ? 'home' : V.screen;
    function nav(icons) { return tabs.map(function (t) { return '<button data-go="' + t[0] + '"' + (at === t[0] ? ' aria-current="page"' : '') + '>' + (icons ? ICON[t[0]] : '') + t[1] + '</button>'; }).join(''); }
    var banner = realS ? '<div class="banner"><span><b>Practice.</b> Try anything, nothing here counts.</span><button data-act="exit-preview">Stop practicing</button></div>' : '';
    if (opts.bare) return banner + inner;
    var top = '<header class="top"><div class="brand">' + flowerSvg(2) + '<span>Mom and Lucy Get Strong</span></div>' + (isTV() ? '<nav class="nav" aria-label="Sections">' + nav() + '</nav>' : '') + (isTV() || V.screen === 'home' ? voiceBtn() : '') + '<button class="btn quiet" data-act="menu">Settings</button></header>';
    return banner + (opts.head || top) + inner + (isTV() ? '' : '<nav class="tabs" aria-label="Sections">' + nav(true) + '</nav>');
  }
  function render() {
    okFrom = Date.now() + 600;
    stopTick(); clearLead(); var root = document.documentElement.classList; root.remove('helloing'); root.toggle('athome', V.screen === 'home'); root.toggle('ingarden', V.screen === 'garden');
    var s = V.screen, html;
    if (s === 'week') html = shell(weekView());
    else if (s === 'garden') html = shell(gardenView());
    else if (s === 'progress') html = shell(progressView());
    else if (s === 'checkin') html = shell(checkinView());
    else if (s === 'choose') html = shell(chooseView(), isTV() ? { head: '<header class="top"><h1>Choose a workout</h1><button class="btn" data-go="home">Back to the menu</button></header>' } : {});
    else if (s === 'workout') html = shell(playerView(), { bare: true });
    else if (s === 'planted') html = shell(plantedView(), { bare: true });
    else if (s === 'today') html = shell(todayView());
    else html = shell(homeView());
    app.innerHTML = html; paintThumbs(app); hush();
    if (s === 'home') { placeCover(false); fitLine(); }
    else if (s === 'week' && !isTV()) $('.day.today').scrollIntoView({ block: 'nearest' });
    else if (s === 'planted') runScene();
    else if (s === 'workout') { if (V.back) thaw(); V.back = false; arrowAt = 0; keepSess(); newEx(); mountVideo(); if (leadOn) { V.L = { on: false }; if (V.press) leadStart(); } V.press = false; updatePlayer(); preloadNext(); if (whyNow()) setTimeout(updatePlayer, V.why.till - Date.now() + 30); }
    var af = s === 'workout' ? $('#' + nextKey()) : $('[data-af]', app); if (af && (isTV() || s === 'workout')) af.focus({ preventScroll: !isTV() });
    tell();
  }

  /* ---------- opening menu, and the hello that leads into the workout ---------- */
  function today(o) { return P.today(S, o || {}); }
  function nameOf(s) { return s.name || ({ strength: 'Strength', movement: 'Stretch and move', yoga: 'Yoga', pilates: 'Pilates', gentle: 'Short and gentle' })[s.kind] || 'Your workout'; }
  var TELL = 'Tell me what\'s going on today, and then we\'ll get your body right. Lucy and I can\'t wait to move with you.';
  var GREETS = ['Hello, Mom. I hope you are having a lovely day.', 'Hi Mom. It is so good to see you.', 'Hello, Mom. Long day on your feet?', 'Welcome back, Mom. I hope today was kind to you.', 'Hi Mom. Was it a rough one today?', 'Hello, Mom. You look ready.', 'Hi Mom. Take a nice deep breath.',
    'There you are, Mom. Lucy has been watching the door.', 'Hello, Mom. It is lovely to see you.', 'Hi Mom. I am so glad you are here.', 'Hello, Mom. This is your time now.', 'Hi again, Mom. I hope you are having a lovely day.', 'Hello, Mom. Feeling a little tired?', 'Look who is here. Hello, Mom.'];
  function greetIdx() { var d = new Date(), k = Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / DAY); return ((k % GREETS.length) + GREETS.length) % GREETS.length; }
  function voiceBtn() { return '<button class="btn sm" data-act="sound" aria-pressed="' + soundOn + '">Voice: ' + (soundOn ? 'on' : 'off') + '</button>'; }
  function leadBtn(cls) { return '<button class="btn ' + (cls || '') + '" id="lead" data-act="lead" aria-pressed="' + leadOn + '">Lead me: ' + (leadOn ? 'on' : 'off') + '</button>'; }
  /* the whole background moves through the day's stills. Each one is placed so Mom stays clear of the menu, and of the words during the hello */
  function coverHtml(items) {
    var seen = {}, ids = items.map(function (it) { return it.id; }).filter(function (id) { var c = window.Cues[id], k = c && c.b.join(); if (!c || seen[k]) return false; seen[k] = 1; return true; }); if (!ids.length) ids = ['mob_reach'];
    if (!isTV()) { var tall = ids.filter(function (id) { var b = window.Cues[id].b; return b[2] - b[0] <= .4; }); if (tall.length > 2) ids = tall; }      // a tall screen shows her standing and sitting, a lying pose would be cut
    function shot(id, on) { return '<div class="shot' + (on ? ' on' : '') + '" data-id="' + id + '"><img src="media/' + id + '.jpg" alt=""></div>'; }
    return '<div class="scene" id="cover" data-ids="' + ids.join(',') + '" data-i="0" aria-hidden="true">' + shot(ids[0], true) + shot(ids[1] || ids[0], false) + '</div>';
  }
  function placeShot(el, glide) {
    var o = $('#open'); if (!o) return;
    var tv = isTV(), hi = o.classList.contains('hi'), b = window.Cues[el.getAttribute('data-id')].b, L = .9, W, H, iw, ih, x, y, size = 1280;
    if (tv) {
      W = o.clientWidth; H = o.clientHeight; var c = Math.max(W / 1280, H / 720), k = hi ? 1 : .89; size = 1280 * c; iw = size * k; ih = iw * 9 / 16; y = (H - ih) / 2;
      if (!hi) {
        x = (.42 * W + .985 * W) / 2 - (b[0] + L) / 2 * iw;                      // Mom and Lucy centred in the space beside the menu
        x = Math.max(.42 * W - b[0] * iw, x);                                    // but Mom never slides under the menu
        x = Math.max(W - iw, Math.min(x, .29 * W)); y = H - ih;
      } else {
        x = (L - b[0]) * iw < W * .97 ? W / 2 - (b[0] + L) / 2 * iw : .03 * W - b[0] * iw;
        x = Math.max(W - iw, Math.min(x, 0)); y -= Math.max(0, Math.min(b[3] - .71, b[1] - .03)) * ih;        // floor moves ride up, above the words
      }
    } else {
      /* phone: the picture is the whole background. Mom fills the part above the words, from the top line down to where the cream begins */
      var q = coverBox(), top = q.top, words = q.words, t; W = window.innerWidth; H = window.innerHeight;
      if (q.side) {                                                              // turned sideways: the words are on the left, she is on the right
        ih = Math.max(q.bottom - top + 12, .6 * W * 9 / 16); iw = ih * 16 / 9; y = top - 4;
        x = (.46 * W + W) / 2 - (b[0] + L) / 2 * iw; x = Math.max(.47 * W - b[0] * iw, x); x = Math.max(W - iw, Math.min(x, .36 * W));
      } else {
        t = Math.max(0, b[1] - .05); ih = (words - top) / (Math.min(.86, b[3] * .92) - t); ih = Math.min(ih, Math.max(W * .94 / (b[2] - b[0]) * 9 / 16, (words - top) * 1.14)); ih = Math.max(ih, W * 9 / 16, words + 60 - top);
        iw = ih * 16 / 9; y = Math.max(top - t * ih, words + 60 - ih); y = Math.min(y, top);
        var win = W / iw, left = (b[0] + b[2]) / 2 - win / 2, near = Math.min(b[0] - .06 * win, .92 - win); if (near + win > .77) left = near;      // when Lucy fits beside her, both are in it
        if (b[2] - b[0] > win) left = b[0] - .02; x = -Math.max(0, Math.min(1 - win, left)) * iw;
      }
    }
    el.style.width = size + 'px'; el.style.height = size * 9 / 16 + 'px';
    el.style.transition = glide ? 'opacity 1.2s ease, transform 1.5s cubic-bezier(.4, 0, .2, 1)' : 'opacity 1.2s ease';
    el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) scale(' + (iw / size).toFixed(4) + ')';
    el.classList.toggle('soft', tv && y + ih < H - 1);
    el.firstChild.style.transformOrigin = Math.round((b[0] + b[2]) * 50) + '% ' + Math.round((b[1] + b[3]) * 50) + '%';
  }
  /* where the words are on a phone right now, so the cream sits only behind them */
  function coverBox() {
    var o = $('#open'), hi = o.classList.contains('hi'), side = !hi && document.documentElement.classList.contains('wide'), head = $('.top', app), tabs = $('.tabs', app), box = $(hi ? '.hello' : '.om', o), H = window.innerHeight, bn = $('.banner', app);
    var q = { side: side, top: hi || !head ? (bn ? bn.offsetHeight : 0) : Math.round(head.getBoundingClientRect().bottom), words: Math.round(box.getBoundingClientRect().top), bottom: hi || !tabs ? H : Math.round(tabs.getBoundingClientRect().top) };
    if (hi) q.words = H - box.offsetHeight;      // it may still be rising into place
    o.style.setProperty('--w', q.words + 'px'); o.style.setProperty('--h', q.top + 'px'); return q;
  }
  function placeCover(glide) { all('#cover .shot').forEach(function (el) { placeShot(el, glide); }); }
  function fitLine() {      // whatever font this device has, today's workout and its button share one line
    var o = $('.omm'), t = o && $('span', o), k = 1; if (!t) return; o.style.fontSize = ''; while (t.scrollWidth > t.clientWidth && k > .8) { k -= .04; o.style.fontSize = k.toFixed(2) + 'rem'; }
  }
  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', fitLine);
  /* the moving stills run only on the screen that shows them, and rest after three quiet minutes */
  var coverT = null;
  function ambient() { clearInterval(coverT); coverT = null; if (V.screen === 'home' || V.screen === 'hello') coverT = setInterval(nextShot, 3800); else if (V.screen === 'today' && !isTV()) coverT = setInterval(nextReel, 3200); }
  function asleep() { var z = V.screen !== 'hello' && Date.now() - lastPress > 180000; document.documentElement.classList.toggle('resting', z); return z || document.hidden; }
  function nextShot() {
    var c = $('#cover'); if (!c || c.hasAttribute('data-hold') || asleep()) return; var ids = c.getAttribute('data-ids').split(','); if (ids.length < 2) return;
    var i = (+c.getAttribute('data-i') + 1) % ids.length, on = $('.shot.on', c), off = $('.shot:not(.on)', c), im = off.firstChild; c.setAttribute('data-i', i);
    function show() { im.onload = null; if (!document.contains(c) || c.hasAttribute('data-hold')) return; placeShot(off, false); im.style.animation = 'none'; void im.offsetWidth; im.style.animation = ''; off.classList.add('on'); on.classList.remove('on'); }
    off.setAttribute('data-id', ids[i]); var src = 'media/' + ids[i] + '.jpg'; if (im.getAttribute('src') === src && im.complete) show(); else { im.onload = show; im.src = src; }
  }
  function nextReel() {
    var r = $('#reel'); if (!r || asleep()) return; var ids = r.getAttribute('data-ids').split(','), i = (+r.getAttribute('data-i') + 1) % ids.length; if (ids.length < 2) return; r.setAttribute('data-i', i);
    var on = $('img.on', r), off = $('img:not(.on)', r); off.src = 'media/' + ids[i] + '.jpg'; off.classList.add('on'); on.classList.remove('on');
  }
  function liveSess() { return V.sess && V.idx < V.sess.items.length ? V.sess : null; }
  function quietLine(sess) { var t = sess.message || sess.why || ''; if (!t) { var d = P.week(S).filter(function (x) { return x.today; })[0]; if (d && d.optional && !d.done) t = 'A rest day. This is here if you feel like it.'; } return t; }
  function homeView() {
    findSess();
    var sess = liveSess(), pv = sess || today(), n = pv.items.length, hr = new Date().getHours(), line = V.saved || (sess ? '' : quietLine(pv));
    var h = '<div class="open" id="open">' + coverHtml(pv.items) + '<div class="veil"></div>';
    h += '<section class="om"><p class="eyebrow">' + DAYS[new Date().getDay()] + '</p><h1>Good ' + (hr < 12 ? 'morning' : hr < 17 ? 'afternoon' : 'evening') + ', Mom</h1><div class="omb">';
    if (sess) h += '<button class="btn primary big" data-act="resume" data-af>Continue my workout</button><div class="omt"><button class="btn" data-act="hello">Start fresh</button><button class="btn" data-go="choose">Choose a specific workout</button></div>';
    else h += '<button class="btn primary big" data-act="hello" data-af>Start the day</button><button class="btn" data-go="choose">Choose a specific workout</button>';
    h += '</div>' + goalCard() + '<div class="omm"><span>' + (sess ? 'You are on move ' + (V.idx + 1) + ' of ' + n : esc(nameOf(pv)) + ', ' + pv.mins + ' min') + '</span><button class="btn sm" data-go="today">See the moves</button></div>';
    if (line) h += '<p class="note">' + esc(line) + '</p>';
    h += '</section>';
    return h + '<section class="hello" aria-live="polite" hidden><p class="hline" id="hline"></p><div class="hfeel" id="hfeel"></div><div class="hlead">' + leadBtn('sm') + '<span>Hands-free: I run the whole workout for you.</span></div></section></div>';
  }
  function helloChips(ache) {
    var was = $('#hfeel').children.length;
    var c = ache ? [['hip', 'Hip'], ['shoulder', 'Shoulder'], ['feet', 'Feet'], ['back', 'Back']].map(function (a) { return '<button class="btn" data-act="feel" data-energy="ok" data-ache="' + a[0] + '">' + a[1] + '</button>'; }).join('')
      : '<button class="btn primary" data-act="feel" data-energy="ok" data-ache="none">Feeling good</button><button class="btn" data-act="feel" data-energy="low" data-ache="none">A little tired</button><button class="btn" data-act="feel-ache">Something aches</button>';
    var box = $('#hfeel'); box.innerHTML = c; box.classList.toggle('four', !!ache); V.aching = !!ache; $('button', box).focus({ preventScroll: true }); if (was && !isTV()) placeCover(true); tell();
  }
  function begin(sess, soft) {      // every workout starts here
    bank(); V.sess = sess; V.idx = 0; V.saved = ''; resetP(); V.press = true; V.why = { t: sess.why || sess.message || '', till: Date.now() + (soft ? 9500 : 9000) };
    if (soft) { var o = $('#open'); if (o) o.classList.add('leaving'); setTimeout(function () { if (V.screen === 'hello') swap('workout'); }, 650); } else go('workout');
  }
  function helloGo(energy, ache) { clearTimeout(V.helloT); begin(today({ energy: energy, ache: ache }), V.screen === 'hello'); }
  function runHello() {
    okFrom = Date.now() + 600;
    var o = $('#open'), line = $('#hline'), parts = [GREETS[greetIdx()]].concat(TELL.match(/[^.?!]+[.?!]+/g)).map(function (x) { return x.trim(); });
    var len = parts.reduce(function (a, b) { return a + b.length; }, 0), at = 0, marks = parts.map(function (x) { var m = at / len; at += x.length; return m; }), shown = -1, t0 = Date.now(), key = 'greet_' + greetIdx();
    o.classList.add('hi'); document.documentElement.classList.add('helloing'); $('.hello', o).hidden = false; line.textContent = parts[0]; helloChips(false); placeCover(true);
    all('.om button', o).forEach(function (b) { b.disabled = true; });
    speak(key); V.greeting = true; V.helloAt = Date.now(); V.toFeel = settle;
    function tick() {
      if (V.screen !== 'hello' || !document.contains(o)) return;
      var live = soundOn && !snd.error && !blocked && snd.duration > 0, dur = live ? snd.duration : 8.5, t = live ? snd.currentTime : (Date.now() - t0) / 1000, over = live ? snd.ended : t >= dur, i = 0;
      while (i + 1 < marks.length && t / dur >= marks[i + 1] - .01) i += 1;
      if (i !== shown) { shown = i; words(line, parts[i]); }
      if (over || (Date.now() - t0) / 1000 > dur + 6) { settle(); return; }
      V.helloT = setTimeout(tick, 120);
    }
    tick();
    function settle() {          // the picture stays where it is and nothing starts until she answers
      clearTimeout(V.helloT); V.greeting = false; okFrom = Date.now() + TWICE; tell();
      var c = $('#cover'); if (c) c.setAttribute('data-hold', '1');
      words(line, 'How are you feeling today?'); speak('l_feel');
    }
  }
  /* OK in the middle of the greeting, before she has touched an arrow, goes to the question. It never answers for her */
  function skipHello() { if (V.screen !== 'hello' || !V.greeting || arrowAt > V.helloAt) return false; V.toFeel(); return true; }
  function words(el, t) { el.classList.remove('in'); void el.offsetWidth; el.textContent = t; el.classList.add('in'); }

  /* ---------- voice ---------- */
  var snd = new Audio(), blocked = false;         // nothing ever plays by itself: the voice only follows a press
  snd.preload = 'auto';
  function playSnd() { try { var p = snd.play(); if (p && p.catch) p.catch(function (e) { if (e && e.name !== 'AbortError') blocked = true; }); } catch (e) { blocked = true; } }
  function speak(key, onMissing) { if (!soundOn) return; blocked = false; snd.onerror = onMissing || null; try { snd.pause(); snd.src = 'audio/coach/' + key + '.mp3'; playSnd(); } catch (e) { blocked = true; } }
  function hush() { try { snd.onerror = null; snd.pause(); } catch (e) {} pool.forEach(function (a) { try { a.pause(); } catch (e) {} }); }
  var pool = [0, 1, 2, 3].map(function () { var a = new Audio(); a.preload = 'auto'; a.n = 0; return a; }), poolBad = false;
  function readyNum(n) { if (!soundOn || n < 1 || n > 60) return null; var a = pool[n % 4]; if (a.n !== n) { a.n = n; a.src = 'audio/coach/n_' + n + '.mp3'; } return a; }
  function unlockNums() { if (!soundOn) return; [1, 2, 3, 4].forEach(function (n) { var a = readyNum(n); try { var p = a.play(); if (p && p.catch) p.catch(function () {}); a.pause(); } catch (e) {} }); }   // some phones only let a player speak later if it was touched by the press
  function sayNum(n) {
    if (!soundOn) return; if (poolBad) { speak('n_' + n); return; }
    pool.forEach(function (q) { if (q.n !== n) try { q.pause(); } catch (e) {} });
    var a = readyNum(n); if (a) { try { a.currentTime = 0; } catch (e) {} var p = a.play(); if (p && p.catch) p.catch(function (e) { if (e && e.name === 'NotAllowedError') { poolBad = true; if (V.p && V.p.run === 'count' && !V.p.paused) speak('n_' + n); } }); }
    readyNum(n + 1); readyNum(n + 2);
  }
  var ahead = { im: null, au: null };
  function preloadNext() {      // only the next picture and the next words
    var it = V.sess && V.sess.items[V.idx + 1]; if (!it) return; ahead.im = new Image(); ahead.im.src = 'media/' + it.id + '.jpg';
    if (soundOn) { ahead.au = ahead.au || new Audio(); ahead.au.preload = 'auto'; ahead.au.src = 'audio/coach/' + it.id + '.mp3'; }
  }

  /* ---------- Play exercise: her words and the picture run on one clock ---------- */
  var LOOP = 4.6;
  function cues(id) { return window.Cues[id]; }
  function newEx() { if (V.x && V.x.iv) clearInterval(V.x.iv); V.x = { st: 'idle', t: 0, moving: false, line: -1, iv: null, cap: '' }; }
  function still() { var v = $('#demo video'); if (!v) return; v.pause(); try { v.currentTime = 0; } catch (e) {} }
  function roll(rate) { var v = $('#demo video'); if (!v) return; v.playbackRate = rate || 1; var p = v.play(); if (p && p.catch) p.catch(function () {}); }
  function playEx() {
    var x = V.x, id = cur().id, c = cues(id);
    if (x.st === 'play') { x.st = 'pause'; hush(); var v0 = $('#demo video'); if (v0) v0.pause(); updatePlayer(); return; }
    if (x.st === 'pause') { x.st = 'play'; x.last = Date.now(); if (x.voice) playSnd(); if (x.moving) roll(x.rate); updatePlayer(); return; }
    if (V.p.run && !V.p.paused) pauseRun();
    V.p.played = true; newEx(); x = V.x; x.st = 'play'; x.voice = soundOn; x.last = x.t0 = Date.now(); x.from = c.s[c.m];
    var span = c.d - x.from; x.rate = Math.max(.8, Math.min(1.3, Math.max(1, Math.round(span / LOOP)) * LOOP / span));
    still(); speak(id);
    x.iv = setInterval(function () { tickEx(x, c); }, 80); updatePlayer();
  }
  function tickEx(x, c) {
    if (V.x !== x || V.screen !== 'workout') { clearInterval(x.iv); return; }
    var now = Date.now(), dt = (now - x.last) / 1000; x.last = now; if (x.st !== 'play') return;
    if (x.voice && (blocked || snd.error || (snd.currentTime === 0 && now - x.t0 > 6000))) x.voice = false;   // no sound on this device: words and picture still run
    x.t = x.voice ? snd.currentTime : x.t + dt;
    var i = 0; while (i + 1 < c.s.length && x.t >= c.s[i + 1]) i += 1;
    if (i !== x.line) { x.line = i; x.cap = c.t[i]; updatePlayer(); }
    if (!x.moving && x.t >= x.from) { x.moving = true; still(); roll(x.rate); }   // holds the first still until she describes the movement
    var bar = $('#exbar'); if (bar) bar.style.transform = 'scaleX(' + Math.min(1, x.t / c.d) + ')';
    if (x.voice ? snd.ended : x.t >= c.d) endEx(x);
  }
  function endEx(x) {
    clearInterval(x.iv); x.st = 'done'; x.cap = ''; var v = $('#demo video'); if (v) { v.playbackRate = 1; if (v.paused) roll(1); }
    if (leading()) leadWork(); updatePlayer(); toNext();
  }
  function stopEx() { var x = V.x; if (!x) return; if (x.iv) clearInterval(x.iv); if (x.st === 'play' || x.st === 'pause') { x.st = 'idle'; x.cap = ''; hush(); } }      // cut short is not heard

  /* ---------- the weekly goal and the garden card ---------- */
  function goalDots(g) {
    var h = ''; for (var i = 0; i < Math.min(7, Math.max(g.goal, g.count)); i++) h += '<span class="gd' + (i < g.count ? ' on' : '') + '">' + (i < g.count ? flowerSvg((i + S.total) % 7) : '') + '</span>';
    return '<span class="gdots">' + h + '</span>';
  }
  function goalWords(g) { return g.met ? 'Goal met this week. Your garden is loving it.' : g.count ? (g.goal - g.count) + ' more to reach this week\'s goal.' : 'This week\'s goal is ' + g.goal + ' sessions.'; }
  function goalCard() {
    var g = P.weekGoal(S);
    return '<button class="gcard" data-go="garden" aria-label="Your garden. ' + g.count + ' of ' + g.goal + ' sessions this week">' + gardenCv(S.total, 'gpic') + '<span class="ginfo"><b>Your garden</b>' + goalDots(g) + '<small>' + goalWords(g) + '</small></span></button>';
  }

  /* ---------- today's list ---------- */
  function moveRow(it, i) {
    var mv = P.MOVES[it.id];
    return '<li class="mv"><span class="n num">' + (i + 1) + '</span>' + th(it.id) + '<span class="mt"><b>' + esc(mv.name) + '</b><small class="num">' + esc(P.doseText(it)) + '</small></span></li>';
  }
  function todayView() {
    var sess = liveSess(), pv = sess || today(), line = sess ? '' : quietLine(pv), ids = pv.items.map(function (it) { return it.id; });
    var h = '<div class="screen"><div class="home"><section class="hero"><p class="eyebrow">' + (sess ? 'Move ' + (V.idx + 1) + ' of ' + pv.items.length : S.total ? 'Session ' + (S.total + 1) : 'Your first session') + '</p><h1>' + esc(nameOf(pv)) + '</h1>';
    h += '<p class="meta"><span>About <b class="num">' + pv.mins + ' minutes</b></span><span><b class="num">' + pv.items.length + '</b> moves</span></p>';
    if (line) h += '<p class="note">' + esc(line) + '</p>';
    h += '<div class="row">';
    if (sess) h += '<button class="btn primary big" data-act="resume" data-af>Continue</button><button class="btn" data-act="restart">Start a new one</button><button class="btn" data-go="choose">Choose a specific workout</button>';
    else h += '<button class="btn primary big" data-act="start" data-af>Start</button><button class="btn" data-go="choose">Choose a specific workout</button><button class="btn" data-act="adjust">Achy or short on time?</button>';
    h += '<button class="btn" data-go="home">Back to the menu</button></div><p class="soft">Lucy is waiting by the mat. Go at your own pace, and skip anything that does not feel right today.</p><p class="safe">Stop if anything feels sharp, or if you feel dizzy or short of breath.</p></section>';
    h += '<section class="moves" aria-label="Moves in this session">' + (isTV() ? '' : '<div class="reel" id="reel" data-ids="' + ids.join(',') + '" data-i="0" role="img" aria-label="Mom and Lucy training"><img class="on" src="media/' + ids[0] + '.jpg" alt=""><img src="media/' + (ids[1] || ids[0]) + '.jpg" alt=""></div>') + '<h2>What is in it</h2><ol>' + pv.items.map(moveRow).join('') + '</ol></section></div></div>';
    return h;
  }

  /* ---------- check-in ---------- */
  function chip(group, val, label, cur, dis) { return '<button class="btn" data-ci="' + group + '" data-val="' + val + '" aria-pressed="' + (String(cur) === String(val)) + '"' + (dis ? ' disabled title="Opens up as you go"' : '') + '>' + label + '</button>'; }
  function checkinView() {
    var c = V.ci, opts = P.timeOptions(S);
    var h = '<div class="screen"><div class="checkin"><div><p class="eyebrow">Quick check-in</p><h1>How are you today?</h1></div>';
    h += '<div class="q"><h2>Energy</h2><div class="chips">' + chip('energy', 'low', 'Low', c.energy) + chip('energy', 'ok', 'Okay', c.energy) + chip('energy', 'great', 'Great', c.energy) + '</div></div>';
    h += '<div class="q"><h2>Anything achy?</h2><div class="chips">' + [['none', 'Nothing'], ['hip', 'Hip'], ['shoulder', 'Shoulder'], ['feet', 'Feet'], ['back', 'Back']].map(function (a) { return chip('ache', a[0], a[1], c.ache); }).join('') + '</div></div>';
    h += '<div class="q"><h2>How long do you have?</h2><div class="chips">' + opts.map(function (o) { return chip('mins', o.mins, o.mins + ' min', c.mins, !o.open); }).join('') + '</div>';
    if (opts.some(function (o) { return !o.open; })) h += '<p class="hint">Longer sessions open up as you keep going.</p>';
    return h + '</div><div class="chips"><button class="btn primary big" data-act="begin" data-af>Let\'s go</button><button class="btn" data-go="today">Back</button></div></div></div>';
  }

  /* ---------- player ---------- */
  var SAFE = 'Stop if anything feels sharp.';
  function cur() { return V.sess.items[V.idx]; }
  /* set = the set she is on, sets = sets really finished, tap = the ones she pressed OK for, here = seconds on this move */
  function newP(o) { return { set: 1, sets: 0, side: 1, tap: 0, el: 0, n: 0, run: null, ph: '', pt: 0, paused: false, fin: '', done: false, used: false, msg: '', frac: 0, played: !!(o && o.played), here: o ? o.here : 0, bit: !!(o && (o.bit || o.sets || o.frac >= .5)) }; }
  function resetP(same) { stopTick(); V.p = newP(same && V.p); if (V.sess) V.sess.at = null; }
  /* The honest record. Full: every set and both sides really finished. Part: she played it, or stayed on it 20 seconds or more. Flicking past it is not doing it. */
  function credit(how) {
    if (!V.sess || !V.p) return; var p = V.p, r = V.sess.rec = V.sess.rec || {}, got = how === 'full' || p.sets >= cur().sets ? 'full' : how === 'part' || p.bit || p.sets > 0 || p.frac >= .5 || p.played || p.here >= 20 ? 'part' : '';
    if (got) { V.sess.last = Date.now(); if (r[V.idx] !== 'full') r[V.idx] = got; }
  }
  /* Where she is inside this move: the set, the side, the seconds left. Leaving, or a reload, comes back to the same place, paused */
  function freeze() {
    var p = V.p, o; if (!p || !V.sess || !cur()) return null; o = JSON.parse(JSON.stringify(p)); delete o.wait; delete o.last;
    if (o.run && o.ph === 'lead') { o.run = null; o.ph = ''; } else if (o.run) { if (o.ph === 'switch') { o.el = o.n = 0; o.ph = 'go'; } o.paused = true; }
    o.msg = o.run ? 'Paused. Take your time.' : ''; return { i: V.idx, id: cur().id, dose: cur().dose, sets: cur().sets, p: o };
  }
  function thaw() { var a = V.sess.at, it = cur(), p = newP(); stopTick(); if (a && a.p && a.i === V.idx && a.id === it.id && a.dose === it.dose && a.sets === it.sets) { Object.keys(p).forEach(function (k) { if (k in a.p) p[k] = a.p[k]; }); V.p = p; } else V.p = newP(); }
  function record() {
    var o = { full: [], part: [] }, r = (V.sess && V.sess.rec) || {}, n = V.sess ? V.sess.items.length : 0;
    Object.keys(r).forEach(function (k) { if (+k < n) o[r[k] === 'full' ? 'full' : 'part'].push(+k); });
    Object.keys((V.sess && V.sess.did) || {}).forEach(function (k) { if (+k < n && !r[k]) o.part.push(+k); });       // workouts begun before this version
    return o;
  }
  /* today's unfinished workout stays on this device until it is finished, replaced, or the day is over */
  var KEEP = 'mlgs-today';
  function dayKey() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function keepSess() { if (V.screen === 'workout') { var at = freeze(); if (at) V.sess.at = at; } if (realS || !V.sess) return; V.sess.day = V.sess.day || dayKey(); try { localStorage.setItem(KEEP, JSON.stringify({ day: V.sess.day, idx: V.idx, sess: V.sess })); } catch (e) {} }
  function dropSess() { V.sess = null; if (realS) return; try { localStorage.removeItem(KEEP); } catch (e) {} }
  function findSess() {
    if (V.sess && V.sess.day && V.sess.day !== dayKey() && V.screen !== 'workout') oldSess();
    if (realS || V.sess) return; var k = null; try { k = JSON.parse(localStorage.getItem(KEEP) || 'null'); } catch (e) {}
    if (!k || !k.sess || !Array.isArray(k.sess.items) || !k.sess.items.length || !k.sess.items.every(function (it) { return it && P.MOVES[it.id] && window.Cues[it.id] && it.dose > 0 && it.sets > 0; })) return;
    V.sess = k.sess; V.sess.day = k.day; V.idx = Math.max(0, Math.min(k.sess.items.length - 1, k.idx | 0)); V.back = true; if (k.day !== dayKey()) oldSess();
  }
  /* yesterday's unfinished workout is saved on its own day, with its flower */
  function oldSess() {
    var d = String(V.sess.day).split('-'), noon = new Date(+d[0], d[1] - 1, +d[2], 12).getTime(), t = V.sess.last || noon; if (!(t > 0)) t = noon;
    if (bank(t)) V.saved = 'Your last workout is saved, and its flower is in your garden.';
  }
  /* A workout she leaves for another one, or for the next day, still gives her the flower she earned: at least a third of the moves, or five minutes */
  function enough(r) {
    var n = r.full.length + r.part.length; if (!n) return false; if (n * 3 >= V.sess.items.length) return true;
    var s = P.sanitize(JSON.parse(JSON.stringify(S))); P.complete(s, JSON.parse(JSON.stringify(V.sess)), 'good', Date.now(), r); return s.sessions[s.sessions.length - 1].mins >= 5;
  }
  function bank(at) {
    if (!V.sess) return false; joinIn(true, true); var r = record(), t = at || Date.now(), ok = !S.sessions.some(function (x) { return x.t === t; }) && !(S.reset >= t) && enough(r);
    if (ok) {
      var last = S.lastT; P.complete(S, V.sess, 'good', t, r); function by(x, y) { return x.t - y.t; } if (last > t) { S.sessions.sort(by); S.flowers.sort(by); S.lastT = last; }
      if (!realS) Store.save(S);
    }
    dropSess(); return ok;
  }
  /* the screen stays awake during the hello, the workout and the garden scene */
  var lock = null, asking = false;
  function wantWake() { return V.screen === 'hello' || V.screen === 'workout' || V.screen === 'planted'; }
  function awake() {
    try {
      if (!navigator.wakeLock) return;
      if (!wantWake()) { if (lock) { var l = lock; lock = null; l.release().catch(function () {}); } return; }
      if ((lock && !lock.released) || asking || document.visibilityState !== 'visible') return; asking = true;
      navigator.wakeLock.request('screen').then(function (l) { asking = false; lock = l; if (!wantWake()) awake(); }, function () { asking = false; });
    } catch (e) { asking = false; }
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden) { if (busy()) hold(); if (V.screen === 'workout' && V.sess) { credit(); keepSess(); } } awake(); });
  window.addEventListener('pagehide', function () { if (V.screen === 'workout' && V.sess) { credit(); keepSess(); } });

  function playerView() {
    var it = cur(), mv = P.MOVES[it.id], n = V.sess.items.length, last = V.idx === n - 1, pct = Math.round(100 * V.idx / n), nm = mv.name.length > 24 ? ' class="long"' : '';
    var kind = mv.style === 'yoga' ? 'Yoga' : mv.style === 'pilates' ? 'Pilates' : mv.ladder === 'mobility' || !P.TRACK_NAMES[mv.ladder] ? 'Mobility' : P.TRACK_NAMES[mv.ladder];
    var h = '<div class="player"><div class="stage" id="stage"><div class="demo" id="demo"><button class="playbig" id="playbig" data-act="play" tabindex="-1" aria-hidden="true"><i></i></button><div class="rest" id="rest" hidden></div><div class="exbar"><i id="exbar"></i></div>' +
      '<button class="edge l' + (V.idx === 0 ? ' dim' : '') + '" data-act="goleft" tabindex="-1" aria-hidden="true"><i></i></button><button class="edge r' + (last ? ' dim' : '') + '" data-act="goright" tabindex="-1" aria-hidden="true"><i></i></button></div>';
    h += '<div class="words info" id="words"><div class="ttl"><p class="eyebrow">' + esc(kind) + (mv.equip && mv.equip !== 'none' ? ' · ' + esc(mv.equip) : '') + '</p><h1' + nm + '>' + esc(mv.name) + '</h1><p class="dose num">' + esc(P.doseText(it)) + '</p></div><div class="capbox"><p class="cap" id="cap"></p></div>';
    h += '<div class="tips"><p class="cue">' + esc(mv.cue) + '</p>' + (it.note ? '<p class="hint">' + esc(it.note) + '</p>' : '') + '<p class="hint">' + esc(pressWord() === 'Press OK' ? P.tempoText(it) : P.tempoText(it).replace('Press OK', pressWord() + ' Done')) + '</p></div>';
    h += '<p class="safe">' + (mv.safe ? '<b>' + esc(mv.safe) + '</b> ' : '') + SAFE + '</p></div></div>';
    h += '<div class="strip"><div class="pbar"><span class="num">Move ' + (V.idx + 1) + ' of ' + n + '</span><div class="track"><i style="width:' + pct + '%"></i></div><p class="lr"><b id="okis"></b><span>Left and right change the exercise</span></p>' + gardenCv(S.total, 'gend') + '</div>';
    h += '<div class="ctl"><button class="count" id="count" data-act="count"><span class="big num" id="big">0</span><span class="lbl" id="lbl"></span><span class="cbtn" id="cbtn"></span></button><button class="btn" id="play" data-act="play"></button><button class="btn" id="main" data-act="main"></button><button class="btn" id="next" data-act="next"></button></div>';
    h += '<div class="ctl2"><button class="btn" data-act="prev"' + (V.idx === 0 ? ' disabled' : '') + '>Back</button><button class="btn" data-act="easier">Easier</button><button class="btn" data-act="harder">Harder</button>';
    if (mv.flags.footLoad) h += '<button class="btn" data-act="feet">Easier on my feet</button>';
    if (mv.loadable) h += '<button class="btn" data-act="light">This is too light</button>';
    return h + leadBtn('leadb') + '<button class="btn homeb" data-go="home">Move to the main screen</button></div></div></div>';
  }
  /* The picture and the words fill everything above the buttons, whatever the shape of the screen. The picture may lose its sides, never Mom or Lucy; the words grow or shrink to fit, once for the whole exercise */
  function fitPlayer() {
    var st = $('#stage'), demo = $('#demo'), w = $('#words'), cap = $('#cap'); if (V.screen !== 'workout' || !st || !cap) return;
    var c = Cues[cur().id] || {}, x = c.x || [.2, .8, .6, .9], a = Math.max(0, Math.min(x[0], x[2]) - .05), b = Math.min(1, Math.max(x[1], x[3]) + .02), least = Math.min(1, b - a), R = 16 / 9;
    var side = isTV() || document.documentElement.classList.contains('wide'), cs = getComputedStyle(st), gap = parseFloat(side ? cs.columnGap : cs.rowGap) || 0, rem = parseFloat(getComputedStyle(document.documentElement).fontSize), W = st.clientWidth, H = st.clientHeight, pw, ph, s, was = cap.textContent, cls = cap.className;
    var longest = [P.MOVES[cur().id].desc].concat(c.t || []).sort(function (m, n) { return n.length - m.length; })[0];
    if (document.documentElement.classList.contains('short')) { ['--pw', '--ph'].forEach(function (n) { st.style.removeProperty(n); }); w.style.removeProperty('--ws'); demo.style.backgroundPosition = '50% 50%'; all('video', demo).forEach(function (v) { v.style.objectPosition = ''; }); return; }
    if (!W || !H) return; w.classList.remove('nohint', 'nocue'); cap.textContent = longest; cap.className = 'cap';
    function size(v) { w.style.setProperty('--ws', v); }
    if (side) {
      pw = Math.min(W - gap - (isTV() ? 17.5 : 15) * rem, H * R); ph = Math.min(H, pw / (least * R)); st.style.setProperty('--pw', Math.floor(pw) + 'px'); st.style.setProperty('--ph', Math.floor(ph) + 'px');
      for (s = 1.6; s > .8; s -= .05) { size(s); if (w.scrollHeight <= w.clientHeight + 1) break; }
      if (s <= .9) { w.classList.add('nohint'); for (s = 1.1; s > .8; s -= .05) { size(s); if (w.scrollHeight <= w.clientHeight + 1) break; } }
      if (s <= .85) { w.classList.add('nocue'); for (s = 1.1; s > .66; s -= .04) { size(s); if (w.scrollHeight <= w.clientHeight + 1) break; } }
    } else {
      var full = W / R, most = W / (least * R), steps = [['', Math.min(most, full * 1.3), 1.6, 1.12], ['', full, 1.5, .98], ['nohint', full, 1.2, .96], ['nohint nocue', full, 1.1, .8]], k, ok = false; st.style.setProperty('--pw', W + 'px'); st.style.setProperty('--ph', '0px'); pw = W;
      for (k = 0; k < steps.length && !ok; k++) { w.classList.remove('nohint', 'nocue'); steps[k][0].split(' ').forEach(function (n) { if (n) w.classList.add(n); }); for (s = steps[k][2]; s >= steps[k][3]; s -= .04) { size(s); if (H - w.offsetHeight - gap >= steps[k][1] - 1) { ok = true; break; } } }
      ph = Math.min(H - w.offsetHeight - gap, most); if (ph < full) { ph = Math.max(ph, 80); pw = Math.min(W, ph * R); }      // never the top or the foot of the picture
      st.style.setProperty('--pw', Math.floor(pw) + 'px'); st.style.setProperty('--ph', Math.floor(ph) + 'px');
    }
    cap.textContent = was; cap.className = cls;
    var f = Math.min(1, pw / ph / R), L = f >= .999 ? 0 : Math.max(0, Math.min(1 - f, Math.max(b - f, Math.min(a, (a + b - f) / 2)))), pos = f >= .999 ? '50% 50%' : (100 * L / (1 - f)).toFixed(1) + '% 50%';
    demo.style.backgroundPosition = pos; all('video, .rest img', demo).forEach(function (v) { v.style.objectPosition = pos; }); demo.setAttribute('data-pos', pos);
  }
  function mountVideo() {
    var it = cur(), demo = $('#demo'), v = document.createElement('video');
    v.muted = true; v.loop = true; v.disablePictureInPicture = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); v.preload = 'auto';
    v.setAttribute('aria-label', 'Demonstration of ' + P.MOVES[it.id].name);
    demo.style.backgroundImage = 'url("media/' + it.id + '.jpg")';           // the first still is always there, whatever the video does
    v.addEventListener('loadeddata', function () { v.classList.add('on'); if (V.p.run && V.x.st !== 'play' ? V.p.ph === 'go' && !V.p.paused : V.x && V.x.moving && V.x.st !== 'pause') roll(V.x.st === 'play' ? V.x.rate : runRate()); });
    v.addEventListener('error', function () { v.remove(); });
    var src = document.createElement('source'); src.src = 'media/' + it.id + '.mp4'; src.type = 'video/mp4';
    src.addEventListener('error', function () { v.remove(); });
    v.appendChild(src); demo.insertBefore(v, demo.firstChild);
    V.unfit = true; if (fitEye) fitEye.disconnect(); if (window.ResizeObserver) { fitEye = new ResizeObserver(fitPlayer); fitEye.observe($('#stage')); } else setTimeout(fitPlayer, 0);
  }
  var fitEye = null; if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', function () { fitPlayer(); });
  /* what changed in today's workout, and why, in the place of the words for the first few seconds of move 1 */
  function whyNow() { return V.why && V.why.t && V.idx === 0 && Date.now() < V.why.till && V.x && V.x.st === 'idle' ? V.why.t : ''; }
  function put(el, t) { if (el && el.textContent !== t) el.textContent = t; }
  function isTap() { return !!P.MOVES[cur().id].tap; }                      // getting down to the floor and up again: never on a clock
  function ticking() { var p = V.p; return isTap() && !p.done && (p.tap > 0 || p.side === 2 || p.fin === 'tap'); }      // she chose to press for each one
  function leadAsks() { var L = V.L; return leading() && !L.paused && L.ph === 'tap'; }      // led, and waiting for her one OK for the set
  function sideOn() { var L = V.L; return leadOn && L ? L : null; }
  function updatePlayer() {
    if (V.screen !== 'workout') return;
    var it = cur(), mv = P.MOVES[it.id], p = V.p, big = $('#big'), main = $('#main'), play = $('#play'), cap = $('#cap'), x = V.x, L = sideOn(), lastMove = V.idx === V.sess.items.length - 1;
    if (!big) return;
    var tap = isTap(), reps = mv.type === 'reps', more = p.set < it.sets, live = !!p.run || (tap && p.tap > 0 && !p.done), tick = ticking(), side = mv.perSide ? (live || p.side === 2 ? (p.side === 1 ? ', first side' : ', second side') : ' each side') : '';
    var setTxt = it.sets > 1 ? (p.fin && !p.done && !live ? 'Next: set ' : 'Set ') + p.set + ' of ' + it.sets + (p.done ? ', all done' : '') : p.done ? 'All done' : '';
    var rest = L && L.on && L.ph === 'rest';
    var show = tap ? (live || p.tap ? p.tap : it.dose) : p.run === 'timer' ? Math.max(0, Math.ceil(it.dose - p.el)) : p.run === 'count' ? p.n : p.fin === 'timer' ? 0 : it.dose;
    put(big, String(show));
    var lbl = $('#lbl'), lt = esc(((tap ? live || p.tap : p.run === 'count') ? 'of ' + it.dose + ' ' : '') + (reps ? (it.dose === 1 ? 'rep' : 'reps') : 'seconds') + side) + (setTxt ? '<small>' + esc(setTxt) + '</small>' : ''); if (V.lblHtml !== lt || !lbl.firstChild) { lbl.innerHTML = lt; V.lblHtml = lt; }
    var ct = tap ? ['tick', p.done ? 'Count again' : 'I did one'] : p.run ? (p.paused ? ['play', 'Resume'] : ['pause', 'Pause']) : ['play', p.done ? 'Count again' : p.fin ? 'Count set ' + p.set : 'Count out loud'];
    ct = '<i class="ic ' + ct[0] + '"></i><span>' + ct[1] + '</span>'; var cb = $('#cbtn'); if (V.cbHtml !== ct || !cb.firstChild) { cb.innerHTML = ct; V.cbHtml = ct; }
    main.hidden = L && L.on ? !leadAsks() : reps && !more; play.classList.toggle('solo', main.hidden);
    put(main, L && L.on ? 'Done with this set' : reps ? 'Done, next set' : p.run === 'timer' ? (p.paused ? 'Resume the timer' : 'Pause the timer') : p.done ? 'Start the timer again' : p.set > 1 ? 'Start set ' + p.set : 'Start the timer');
    var press = pressWord(), st0 = x.st;
    /* the words under the picture: what she is saying, else what comes next, else how the move goes */
    var say = rest ? L.say : x.cap || p.msg || whyNow() || (tick ? press + ' after each one. Take all the time you need.' : tap && !p.done && !L && (st0 === 'done' || p.used) ? 'Take all the time you need. ' + press + ' when this set is done.' : ''), idle = !say;
    put(cap, say || mv.desc); cap.className = 'cap' + (idle ? ' tip' : '');
    var st = x.st, lab = L ? (!L.on ? ['play', 'Lead me through it'] : L.paused ? ['play', 'Carry on'] : ['pause', 'Pause']) : { idle: ['play', 'Play exercise'], play: ['pause', 'Pause'], pause: ['play', 'Resume'], done: ['play', 'Play again'] }[st];
    var pl = '<i class="ic ' + lab[0] + '"></i>' + lab[1]; if (V.plHtml !== pl || !play.firstChild) { play.innerHTML = pl; V.plHtml = pl; }
    var fin = selfDone() ? it.sets > 1 ? 'Set ' + it.sets + ' done, next' : 'Finished, next' : ''; put($('#next'), lastMove ? 'Finish the workout' : fin ? fin + ' exercise' : 'Next exercise');
    var k = nextKey(); [['play', play], ['main', main], ['next', $('#next')]].forEach(function (b) { b[1].classList.toggle('primary', b[0] === k); }); $('#count').classList.toggle('on', k === 'count');
    var pb = $('#playbig'); pb.className = 'playbig' + (st === 'play' || k !== 'play' || (L && L.on && !L.paused) ? ' off' : '');
    var rb = $('#rest'); if (!rest) { if (!rb.hidden) rb.hidden = true; } else { if (rb.hidden) { rb.innerHTML = L.card; rb.hidden = false; } put($('#restn'), String(Math.max(0, Math.ceil(L.left)))); }
    okLine(); tell(); if (V.unfit) { V.unfit = false; fitPlayer(); }
  }
  /* the line under the picture on the TV: what OK does right now */
  function okLine() {
    var el = $('#okis'); if (!el || !isTV()) return; var a = hasFocus() && modal.hidden ? document.activeElement : $('#' + nextKey()); put(el, hands === 'keys' && a ? 'OK: ' + (a.id === 'count' ? $('#cbtn') : a).textContent.trim() : '');
  }
  document.addEventListener('focusin', function () { if (V.screen === 'workout' && modal.hidden) okLine(); });
  /* she did the last set on her own, so the natural next press says so */
  function selfDone() { var it = cur(), p = V.p, st = V.x.st; return P.MOVES[it.id].type === 'reps' && !ticking() && !leading() && !p.done && !p.run && p.set >= it.sets && (st === 'done' || p.used); }
  function nextKey() {          // which button is the natural next press
    var it = cur(), p = V.p, st = V.x ? V.x.st : 'idle', reps = P.MOVES[it.id].type === 'reps', L = sideOn();
    if (L) return leadAsks() ? (ticking() ? 'count' : 'main') : p.done && !L.on ? 'next' : 'play';
    if (st === 'play' || (st === 'pause' && !p.run)) return 'play';
    if (p.run) return p.run === 'timer' ? 'main' : 'count';
    if (p.done) return 'next';
    if (ticking()) return 'count';
    if (p.fin) return p.fin === 'timer' ? 'main' : 'count';
    if (st === 'done' || p.used) return reps && p.set >= it.sets ? 'next' : 'main';
    return 'play';
  }
  /* The highlight goes to the natural next button by itself, but never away from where she put it with the arrows since her last press. After it has moved by itself, OK waits a second, so a press meant for the old button is not taken by the new one */
  function toNext(force) {
    if (V.screen !== 'workout' || !modal.hidden || (!force && arrowAt > didAt)) return; var el = $('#' + nextKey()); if (!el || document.activeElement === el) return;
    el.focus({ preventScroll: !isTV() }); if (Date.now() - didAt > TWICE) keyFrom = Date.now() + 1000;
  }

  /* ---------- the timer, and the version that counts out loud. Both start on a press, end with "Finished, well done", and then stop completely ---------- */
  function stopTick() { if (timer) { clearInterval(timer); timer = null; } }
  function stopRun() { stopTick(); var p = V.p; if (p) { p.run = null; p.ph = ''; p.el = 0; p.n = 0; p.side = 1; p.tap = 0; p.paused = false; p.msg = ''; } }
  function stopAll() { stopEx(); stopRun(); hush(); }
  function beat(it) { return P.MOVES[it.id].pace || 4; }           // seconds between numbers
  /* Counting out loud: one round of the clip is one number, and the number is said when she reaches the working end of the movement.
     TOP is where that is in the clip, in thirtieths of a second. Nearly every clip gets there at 60 */
  var TOP = { squat_sts: 44, squat_sts_slow: 25, squat_touch: 30, squat_body: 27, squat_pause: 22, squat_goblet: 24, squat_split_chair: 32, squat_split: 32, squat_goblet_slow: 40, squat_single: 34, push_wall: 33, push_wall_low: 31, push_counter: 33, push_chair: 33, push_knee: 28, grip_wring: 34, grip_hang_shrug: 36, pull_apart: 36, pull_shrug_feet: 34, pull_slow_lower: 54, core_march: 36, core_deadbug_arms: 32, core_deadbug: 35, core_bird: 24, core_balance_reach: 28, mob_hip_circles: 34, mob_bridge: 34, mob_arm_circles: 34, mob_reach: 28, mob_wall_slide: 32, mob_catcow: 33, mob_sidebend: 35, mob_ankle: 30, mob_toes: 35, mob_heel_raise: 35, yoga_cobra: 31, pil_leg_stretch: 34, pil_side_leg: 34, pil_swim: 34, pil_leg_circles: 22 };
  function clipLen() { var v = $('#demo video'); return v && v.duration > 0 && v.duration < 60 ? v.duration : LOOP; }
  function counting() { var p = V.p; return p && p.run === 'count' && P.MOVES[cur().id].type === 'reps'; }
  function runRate() { return counting() ? clipLen() / beat(cur()) : 1; }
  function numberAt(it, el) { return P.MOVES[it.id].type === 'reps' ? Math.max(0, Math.min(it.dose, Math.floor((el + .08) / beat(it) - (TOP[it.id] || 60) / 30 / clipLen()) + 1)) : Math.floor(el) + 1; }
  function inStep(p, b) {      // small drifts are taken up by the speed, a big one by a jump
    var v = $('#demo video'), d, e, r; if (!v || v.paused || v.seeking || !(v.readyState > 2) || p.last - (p.sync || 0) < 240) return; p.sync = p.last; d = clipLen();
    e = (p.el % b) / b * d - v.currentTime; if (e > d / 2) e -= d; else if (e < -d / 2) e += d;
    if (Math.abs(e) > .7) { try { v.currentTime = (p.el % b) / b * d; } catch (x) {} e = 0; }
    r = d / b * (1 + Math.max(-.2, Math.min(.2, e * .6))); if (Math.abs(v.playbackRate - r) > .02) v.playbackRate = r;
  }
  function startRun(mode) {
    var p = V.p; stopEx(); stopRun(); hush(); still(); V.x.moving = false; p.played = true;
    var bar = $('#exbar'); if (bar) bar.style.transform = 'scaleX(0)';
    p.run = mode; p.ph = 'lead'; p.pt = 0; p.fin = ''; p.done = false; p.half = false; p.msg = 'Starting now.'; p.last = Date.now(); if (mode === 'count') unlockNums();
    speak('t_start'); timer = setInterval(tickRun, 40); updatePlayer();
  }
  function pauseRun() { var p = V.p, v = $('#demo video'); stopTick(); p.paused = true; hush(); if (v) v.pause(); p.keep = p.msg; p.msg = 'Paused. Take your time.'; updatePlayer(); }
  function resumeRun() {
    var p = V.p; stopEx(); hush(); p.paused = false; p.msg = p.ph === 'go' ? '' : p.keep; p.last = Date.now();
    if (p.ph === 'go') roll(runRate()); else { still(); speak(p.ph === 'lead' ? 't_start' : 't_switch'); p.pt = 0; }
    timer = setInterval(tickRun, 40); updatePlayer();
  }
  function lineOver() { return !soundOn || blocked || !!snd.error || snd.ended; }
  function tickRun() {
    if (V.screen !== 'workout') { stopTick(); return; }
    var it = cur(), mv = P.MOVES[it.id], p = V.p, now = Date.now(), dt = (now - p.last) / 1000, b = beat(it), len = p.run === 'timer' ? it.dose : it.dose * b; p.last = now;
    if (p.ph === 'lead') { p.pt += dt; if (lineOver() || p.pt >= 2) startClock(); return; }
    if (p.ph === 'switch') { p.pt += dt; if (p.pt >= 3) startClock(); return; }       // a moment to change sides before the clock goes on
    p.el += dt; p.frac = Math.max(p.frac, ((p.side - 1) * len + Math.min(p.el, len)) / (len * (mv.perSide ? 2 : 1)));
    if (p.msg && p.el > 1.5 && !p.half) { p.msg = ''; updatePlayer(); }
    if (p.el >= len) {
      if (mv.perSide && p.side === 1) { p.side = 2; p.el = 0; p.n = 0; p.half = false; p.ph = 'switch'; p.pt = 0; p.msg = 'Switch sides.'; hush(); still(); speak('t_switch'); if (soundOn && p.run === 'count') { readyNum(1); readyNum(2); } updatePlayer(); return; }
      endRun(); return;
    }
    if (p.run === 'count') { if (mv.type === 'reps') inStep(p, b); var n = numberAt(it, p.el); if (n !== p.n) { p.n = n; if (n) sayNum(n); updatePlayer(); } return; }
    if (leading() && !p.half && it.dose >= 20 && p.el >= it.dose / 2) { p.half = true; p.msg = 'Halfway there.'; speak('l_half'); setTimeout(function () { if (V.p === p && p.msg === 'Halfway there.') { p.msg = ''; updatePlayer(); } }, 2200); }
    var left = Math.ceil(it.dose - p.el); if (left !== p.n) { p.n = left; updatePlayer(); }
  }
  function startClock() { var p = V.p; p.ph = 'go'; p.el = 0; p.n = 0; p.msg = p.side === 2 ? 'Second side.' : ''; if (counting()) still(); roll(runRate()); updatePlayer(); }
  function endRun() { var mode = V.p.run; stopRun(); hush(); setDone(mode); }
  function setDone(mode) {      // one set really finished
    var it = cur(), p = V.p; stopEx(); still(); V.x.moving = false; p.fin = mode === 'self' ? '' : mode; p.used = true; p.sets = Math.max(p.sets, p.set); p.tap = 0; p.side = 1;
    if (p.set < it.sets) p.set += 1; else p.done = true;
    credit(); keepSess(); p.msg = 'Finished. Well done.'; speak('t_done'); if (leading()) leadSetDone(); updatePlayer(); toNext();
  }
  /* the box beside a floor move is only there if she likes to tick them off. One press for the whole set is enough */
  function tapOne() {
    var it = cur(), mv = P.MOVES[it.id], p = V.p; if (p.wait) return; stopEx(); if (p.done) { p.done = false; p.tap = 0; p.side = 1; }
    if (p.tap === 0 && p.side === 1) unlockNums(); hush(); p.fin = ''; p.msg = ''; p.used = p.played = true; p.tap += 1; sayNum(p.tap); roll(1);
    p.frac = Math.max(p.frac, ((p.side - 1) * it.dose + p.tap) / (it.dose * (mv.perSide ? 2 : 1)));
    if (p.tap >= it.dose) {
      p.wait = true; setTimeout(function () {
        if (V.p !== p || V.screen !== 'workout') return; p.wait = false;
        if (mv.perSide && p.side === 1) { p.side = 2; p.tap = 0; p.msg = 'Switch sides.'; speak('t_switch'); updatePlayer(); } else setDone('tap');
      }, 1100);
    }
    updatePlayer(); toNext(true);
  }
  function mainAction() {
    var it = cur(), p = V.p; if (leadAsks()) { if (!p.wait) { stopRun(); setDone('self'); } return; }
    if (P.MOVES[it.id].type === 'reps') { if (p.set < it.sets) { stopAll(); still(); V.x.moving = false; p.sets = Math.max(p.sets, p.set); p.set += 1; p.fin = ''; p.used = true; credit(); keepSess(); p.msg = 'Set ' + (p.set - 1) + ' done. Rest a moment, then go again.'; updatePlayer(); toNext(true); } return; }
    toggleRun('timer');
  }
  function toggleRun(mode) { var p = V.p; if (p.run === mode) { if (p.paused) resumeRun(); else pauseRun(); } else startRun(mode); }
  function nextMove(how) {
    var L = V.L, keep = leading() && !L.paused; credit(how); stopAll(); keepSess(); clearLead(); if (V.idx >= V.sess.items.length - 1) { plant(); return; } V.idx += 1; resetP(); V.press = keep; render();
  }
  function prevMove() { if (V.idx > 0) { var keep = leading() && !V.L.paused; credit(); stopAll(); clearLead(); V.idx -= 1; resetP(); V.press = keep; render(); } }

  /* ---------- Lead me: she chose it, so the whole workout runs by itself. OK pauses and carries on ---------- */
  var REST = { set: 30, move: 15 };
  function leading() { return leadOn && !!V.L && V.L.on; }
  function clearLead() { var L = V.L; if (L && L.iv) clearInterval(L.iv); V.L = null; }
  function leadStart() {        // from wherever this move is now
    var L = V.L = V.L || {}, p = V.p, x = V.x; L.on = true; L.paused = false;
    if (p.done) leadSetDone(); else if (p.run) { L.ph = 'work'; if (p.paused) resumeRun(); } else if (x.st === 'pause' || x.st === 'idle') { L.ph = 'talk'; if (whyNow() && x.st === 'idle') { V.why.till = Date.now() + 5600; leadWait('talk', 5.5, function () { playEx(); }); } else playEx(); } else if (x.st === 'play') L.ph = 'talk'; else leadWork();
  }
  function leadWait(ph, secs, fn) {
    var L = V.L; if (L.iv) clearInterval(L.iv); L.ph = ph; L.left = secs; L.said = 0; L.last = Date.now();
    L.iv = setInterval(function () {
      if (V.L !== L) { clearInterval(L.iv); return; } var now = Date.now(), dt = (now - L.last) / 1000, was = Math.ceil(L.left); L.last = now; if (L.paused) return; L.left -= dt;
      if (ph === 'rest') { if (L.said < 1 && secs - L.left > .3) { L.said = 1; speak('l_rest'); } if (L.said < 2 && L.to === 'move' && L.left <= 3.2) { L.said = 2; var one = V.idx === V.sess.items.length - 2; L.say = one ? 'Last one.' : 'Here comes the next one.'; speak(one ? 'l_last' : 'l_next'); updatePlayer(); } if (Math.ceil(L.left) !== was) updatePlayer(); }
      if (L.left <= 0) { clearInterval(L.iv); L.iv = null; fn(); }
    }, 100);
  }
  function allOf(it) { return (it.dose === 1 ? 'Do one' : it.dose === 2 ? 'Do 2' : 'Do all ' + it.dose) + (P.MOVES[it.id].perSide ? ' on each side. ' : '. ') + (pressWord() === 'Press OK' ? 'Press OK' : pressWord() + ' Done') + ' when you are done.'; }
  function leadWork() { leadWait('gap', 1.2, function () { var tap = isTap(); if (tap) { V.L.ph = 'tap'; V.p.msg = 'Starting now. ' + allOf(cur()); speak('t_start'); roll(1); updatePlayer(); toNext(true); } else { V.L.ph = 'work'; startRun(P.MOVES[cur().id].type === 'reps' ? 'count' : 'timer'); } }); }
  function leadSetDone() {      // "Finished, well done", then a rest she can see, then on
    var it = cur(), more = !V.p.done, last = V.idx >= V.sess.items.length - 1;
    leadWait('well', 2.6, function () {
      if (!more && last) { nextMove(); return; }
      var nx = more ? it : V.sess.items[V.idx + 1], L = V.L; L.to = more ? 'set' : 'move'; L.say = 'Take a little rest.'; V.p.msg = '';
      L.card = '<img src="media/' + nx.id + '.jpg" alt=""><div class="restin"><span class="rl">Rest</span><b class="num" id="restn"></b><span class="rn">' + (more ? 'Then set ' + V.p.set + ' of ' + it.sets : 'Next: ' + esc(P.MOVES[nx.id].name)) + '</span>' + (P.MOVES[nx.id].safe ? '<span class="rs">' + esc(P.MOVES[nx.id].safe) + '</span>' : '') + '</div>';
      leadWait('rest', REST[L.to], function () { if (more) { L.ph = 'work'; if (isTap()) { leadWork(); updatePlayer(); } else startRun(P.MOVES[it.id].type === 'reps' ? 'count' : 'timer'); } else nextMove(); });
      updatePlayer();
    });
  }
  function leadToggle() {       // OK while she is being led
    var L = V.L; if (!L || !L.on) { leadStart(); updatePlayer(); return; }
    if (!L.paused) { hold(); return; }
    L.paused = false; L.last = Date.now(); var p = V.p, x = V.x;
    if (x.st === 'pause') playEx(); else if (p.run && p.paused) resumeRun(); else if (!L.iv && L.ph !== 'tap') leadStart(); else if (L.ph === 'tap') roll(1);
    updatePlayer(); toNext();
  }
  /* everything holds still and stays where it was */
  function hold() {
    if (V.screen !== 'workout') return false; var p = V.p, x = V.x, L = leading() ? V.L : null, did = false;
    if (L && !L.paused) { L.paused = true; did = true; }
    if (x.st === 'play') { playEx(); did = true; } if (p.run && !p.paused) { pauseRun(); did = true; }
    if (did) { hush(); var v = $('#demo video'); if (v) v.pause(); updatePlayer(); } return did;
  }
  function setLead(on) {
    leadOn = on; setPref('lead', on ? '1' : '0'); all('#lead').forEach(function (b) { b.setAttribute('aria-pressed', on); put(b, 'Lead me: ' + (on ? 'on' : 'off')); });
    if (V.screen !== 'workout') { tell(); return; }
    clearLead(); if (on) { V.L = { on: false }; leadStart(); } updatePlayer(); if (on) toNext(true);
  }

  /* ---------- the end of a workout: straight into her garden ---------- */
  var FINISH = ['Congratulations, Mom. You did it. Come and see your beautiful garden.', 'You finished, Mom. I am so proud of you. Look at what you are growing.', 'That is another workout done. Well done, Mom. Lucy is waiting for you in the garden.', 'Beautiful work, Mom. Your garden is blooming, and so are you.'], FINISH_OLD = 'Nice work, Mom. That is one more flower in the garden. Lucy says well done.';
  var EMPTY = ['Your garden is waiting for you, Mom.', 'Play one exercise and a flower opens.'];
  function plant() {            // a finished workout always ends in the garden
    joinIn(true, true); var r = record(), was = S.total, res = r.full.length + r.part.length ? P.complete(S, V.sess, 'good', Date.now(), r) : null; dropSess();
    if (res && !realS) Store.save(S);
    V.result = { none: !res, was: was, now: S.total, wins: (res && res.wins) || [] }; go('planted');
  }
  /* what opens: a new patch in the same picture, or the whole next picture */
  function newPatch(r) { var i = stageOf(r.was), k = opened(r.was); return !r.none && r.now === r.was + 1 && stageOf(r.now) === i && opened(r.now) > k ? PATCH[i][k] : null; }
  function plantedView() {
    var r = V.result, np = newPatch(r), grew = !np && !r.none && (stageOf(r.was) !== stageOf(r.now) || opened(r.was) !== opened(r.now)), petals = '', wins = r.wins.map(function (w) { return P.WINS[w]; }).filter(Boolean).slice(0, 2), n = S.flowers.length;
    for (var i = 0; i < 9; i++) petals += '<i style="left:' + (4 + i * 11.3 + (i % 3) * 2).toFixed(1) + '%;animation-delay:' + (i * 1.27 % 7).toFixed(2) + 's;animation-duration:' + (8 + i * 1.7 % 5).toFixed(1) + 's"></i>';
    return '<div class="scenewrap' + (grew ? ' grew' : '') + (np ? ' one' : '') + (np && np[1] < 400 ? ' high' : '') + (r.none ? ' none' : '') + '" id="bloom"><div class="pan" id="pan">' + gardenCv(r.was, 'g0') + (grew ? gardenCv(r.now, 'g1') : '') + (np ? '<i class="glow" id="glow"></i><canvas class="gx" id="gx" aria-hidden="true"></canvas>' : '') + '</div><div class="petals" aria-hidden="true">' + petals + '</div>' +
      '<div class="wtop"><h1 id="cheer">' + (r.none ? EMPTY[0] : 'Congratulations, Mom. <br>You did it!') + '</h1><p class="say" id="say" aria-live="polite">' + (r.none ? EMPTY[1] : '') + '</p></div>' +
      '<div class="wend"><div class="wcount"><b class="num">' + (n ? many(n, 'flower') + ' and growing' : 'Ready when you are') + '</b><span>' + (wins.length ? 'Big win: ' + esc(wins.join('. ')) : gardenNext()) + '</span></div><button class="btn primary big" data-act="scene-done" data-af>Done</button></div></div>';
  }
  /* The picture is laid out by hand, so a patch sits exactly on it whatever the screen. On a tall phone the view first drifts to the new flower, then on to Lucy */
  function placePan(fx, secs, zoom) {
    var o = $('#bloom'), p = $('#pan'); if (!o || !p) return; var W = o.clientWidth, H = o.clientHeight, k = Math.max(W / 1280, H / 720), w = 1280 * k, h = 720 * k, tall = w > W * 1.5, np = V.result && newPatch(V.result), at = np || [720, 600, 0];
    if (fx === undefined) fx = V.panAt[0]; if (zoom === undefined) zoom = V.panAt[1]; V.panAt = [fx, zoom];
    var x = tall ? Math.max(W - w, Math.min(0, W / 2 - fx * w)) : (W - w) * .7;
    p.style.width = w + 'px'; p.style.height = h + 'px'; p.style.top = (H - h) / 2 + 'px'; p.style.transformOrigin = at[0] / 10 + '% ' + at[1] / 10 + '%';
    p.style.transition = secs ? 'transform ' + secs + 's ease-in-out' : 'none'; p.style.transform = 'translate(' + x.toFixed(1) + 'px,0) scale(' + zoom + ')';
    if (np) { ['#gx', '#glow'].forEach(function (q, i) { var e = $(q), r = np[2] / 1000 * w * (i ? 2.1 : 1); e.style.width = e.style.height = 2 * r + 'px'; e.style.left = np[0] / 1000 * w - r + 'px'; e.style.top = np[1] / 1000 * h - r + 'px'; }); }
  }
  /* the newest patch opens from its middle outwards */
  function openPatch(now) {
    var c = $('#gx'), np = V.result && newPatch(V.result); if (!c || !np) return; var i = stageOf(V.result.was), R = np[2] * 1.28, n = Math.round(2 * R);
    gardenPic(i + 1, function (b) {
      if (!document.contains(c)) return; var x = c.getContext('2d'), t0 = 0, len = now || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) ? 1 : 4200; c.width = c.height = n;
      function draw(t) {
        if (!document.contains(c)) return; t0 = t0 || t; var q = Math.min(1, (t - t0) / len), e = len === 1 ? 1 : 1 - Math.pow(1 - q, 2.2), r = R * (.12 + .88 * e);
        x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, n, n); x.globalAlpha = Math.min(1, q * 3 + (len === 1 ? 1 : 0)); soft(x, R, R, r); x.globalAlpha = 1; x.globalCompositeOperation = 'source-in'; x.drawImage(b, np[0] * 1.28 - R, np[1] * .72 - R, n, n, 0, 0, n, n);
        if (q < 1 && len > 1) requestAnimationFrame(draw);
      }
      if (len === 1) draw(1); else requestAnimationFrame(draw);
    });
  }
  function runScene() {
    var o = $('#bloom'), res = V.result, np = newPatch(res), line = $('#say'); V.panAt = [.3, 1]; placePan(np ? Math.max(.12, Math.min(.88, np[0] / 1000 + (np[0] > 500 ? -.22 : .22))) : .3, 0, 1); void o.offsetWidth;
    if (res.none) { V.scene = { step: 2 }; okFrom = Date.now() + 900; o.classList.add('ready'); placePan(.72, 9, 1); return; }
    var n = res.was % 4, t0 = Date.now(), text = FINISH[n], sc = V.scene = { t: 0, step: 0, till: 0 }, parts, marks, shown = -1; if (np) gardenPic(stageOf(res.was) + 1, function () {});
    placePan(np ? np[0] / 1000 : .72, np ? 6 : 13, 1);
    function cut() { var at = 0, len; parts = text.match(/[^.?!]+[.?!]+/g).map(function (x) { return x.trim(); }); len = parts.reduce(function (a, b) { return a + b.length; }, 0); marks = parts.map(function (x) { var m = at / len; at += x.length; return m; }); }
    function bare(t) { return t.toLowerCase().replace(/[^a-z]+/g, ' ').trim(); }
    cut(); speak('finish_' + n, function () { text = FINISH_OLD; cut(); shown = -1; t0 = Date.now(); speak('finish'); });
    sc.t = setInterval(function () {
      if (V.scene !== sc || !document.contains(o)) { clearInterval(sc.t); return; }
      var now = Date.now();
      if (sc.step === 0) {
        var live = soundOn && !snd.error && !blocked && snd.duration > 0, dur = live ? snd.duration : 6.5, t = live ? snd.currentTime : (now - t0) / 1000, over = live ? snd.ended : t >= dur, i = 0;
        while (i + 1 < parts.length && t / dur >= marks[i + 1] - .01) i += 1; if (i !== shown) { shown = i; words(line, bare($('#cheer').textContent).indexOf(bare(parts[i])) >= 0 ? '' : parts[i]); }      // the headline already says those words
        if (over || (now - t0) / 1000 > dur + 6) bloom(sc, o);
      } else if (sc.step === 1 && now >= sc.till) sceneEnd();
    }, 100);
  }
  function bloom(sc, o) {
    var np = newPatch(V.result); sc.step = 1; sc.till = Date.now() + (np ? 5400 : o.classList.contains('grew') ? 4600 : 2600); o.classList.add('bloom');
    if (np) { placePan(np[0] / 1000, 3, 1.35); openPatch(); } else if (isTV()) placePan(.72, 12, 1.05);
  }
  function sceneEnd() {
    var o = $('#bloom'), sc = V.scene; if (!o || !sc || sc.step === 2) return false; var early = sc.step === 0; sc.step = 2; clearInterval(sc.t); hush(); o.classList.add('bloom'); o.classList.add('ready');
    if (newPatch(V.result)) { if (early) openPatch(); placePan(early ? undefined : .72, early ? 1 : 8, early ? 1 : isTV() ? 1.05 : 1); } tell(); return true;
  }
  function endScene() { if (V.scene) clearInterval(V.scene.t); V.scene = null; V.result = null; }

  /* ---------- choose a specific workout ---------- */
  var SUB = { strength: 'Legs, arms, grip and middle', movement: 'Loosen up, light and easy', gentle: 'For a tired day', long: 'When you have the time', yoga: 'Slow, stretchy and calm', pilates: 'Slow, strong and steady', floor: 'Getting up with ease', pushups: 'Chest, arms and middle', hands: 'For jars, bags and the bar', hips: 'After a day on your feet', shoulders: 'Open, loose and light', feet: 'Mostly sitting down' };
  function lastText(t) { if (!t) return 'Not done yet'; var d = new Date(t); return 'Last done ' + MON[d.getMonth()] + ' ' + d.getDate(); }
  function chooseView() {
    var list = V.list = P.workouts(S);
    return '<div class="screen chooser"><div class="page">' + (isTV() ? '' : '<div class="hrow"><h1>Choose a workout</h1><button class="btn sm" data-go="home">Back</button></div>') + '<div class="tiles">' + list.map(function (w, i) {
      var first = i === 0;
      return '<button class="tile' + (first ? ' pick' : '') + '"' + (first ? ' data-af data-say="Start today\'s pick"' : '') + ' data-act="pick" data-key="' + esc(w.key) + '">' + th(w.still) + '<span class="tt"><b>' + esc(w.name) + '</b><small>' + esc(first ? w.sub : SUB[w.key] || w.sub) + '</small><span class="tm num">' + w.mins + ' minutes</span><span class="tl">' + lastText(w.last) + '</span></span>' + (first ? '<span class="go">Start</span>' : '') + '</button>';
    }).join('') + '</div></div></div>';
  }

  /* ---------- week ---------- */
  function weekView() {
    var wk = V.week = P.week(S), g = P.weekGoal(S), open = liveSess(), h = '<div class="screen"><div class="page weekpage"><div class="hrow"><h1>Your week</h1><div class="wgoal">' + goalDots(g) + '<span><b class="num">' + g.count + ' of ' + g.goal + '</b> this week</span></div><button class="btn" data-go="home" data-af>Main screen</button></div><div class="week">';
    wk.forEach(function (d, i) {
      if (d.today && open && !d.done) { d.name = nameOf(open); d.mins = open.mins; d.rest = false; d.key = d.key || open.key; }
      var dt = new Date(d.date), rest = d.rest || !d.key, dn = DAYS[dt.getDay()], tag = d.today && open ? 'Continue' : d.done ? 'Done' : d.today ? 'Start' : rest || d.past ? '' : 'Planned';
      h += '<button class="day' + (d.today ? ' today' : '') + (d.done ? ' done' : '') + (rest && !d.done ? ' isrest' : '') + '" data-act="day" data-day="' + i + '" aria-label="' + dn + ' ' + dt.getDate() + '. ' + esc(d.name) + (d.done ? ', done' : '') + '"><span class="dh"><span class="dn">' + (d.today ? 'Today' : dn.slice(0, 3)) + '</span><span class="dd num">' + dt.getDate() + '</span></span><span class="dp">' + (d.still ? th(d.still) : '<span class="leaf">' + ICON.garden + '</span>') + (d.done ? flowerSvg((i + S.total) % 7, 'fl') : '') + '</span><span class="dt"><b>' + esc(d.name) + '</b><small class="num">' + (d.mins ? d.mins + ' minutes' : rest ? 'Rest helps you grow' : '') + '</small></span><span class="st">' + tag + '</span></button>';
    });
    return h + '</div><p class="soft wkhint">' + weekHint() + '</p></div></div>';
  }
  function weekHint() { var w = pressWord(); return (w === 'Press OK' ? 'Press OK on today to ' : w + ' today to ') + (liveSess() ? 'carry on with it' : 'start it') + ', or ' + (w === 'Press OK' ? 'on ' : '') + 'any other day to do that one today. Rest days never cost you anything.'; }
  function dayPress(d) {
    if (d.today && liveSess()) { V.press = true; go('workout'); return; }
    if (d.today && !d.done) { begin(today()); return; }
    var dn = DAYS[new Date(d.date).getDay()], soft = '<div class="row"><button class="btn primary big" data-act="pick" data-key="gentle" data-af>Short and gentle</button><button class="btn big" data-act="close">Back</button></div>';
    if (d.today) openModal('<h2>You moved today. Lovely.</h2><p>If you still feel like it, here is something short and soft.</p>' + soft);
    else if ((d.rest && !d.done) || !d.key) openModal('<h2>' + dn + ' is a rest day</h2><p>Rest is when you get stronger. If you feel like moving now, here is something short and soft.</p>' + soft);
    else openModal('<h2>' + esc(d.name) + '</h2><p>' + (d.done ? 'You did this one on ' + dn + '. Would you like to do it again today?' : 'This one is planned for ' + dn + '. Would you like to do it today?') + '</p><div class="row"><button class="btn primary big" data-act="pick" data-key="' + esc(d.key) + '" data-af>Do it today</button><button class="btn big" data-act="close">Back</button></div>');
  }

  /* ---------- garden ---------- */
  function gardenView() {
    var n = S.flowers.length, g = P.weekGoal(S);
    return '<div class="gwrap"><div class="gpicw" data-act="woof">' + gardenCv(S.total, '', 'Your garden, with Lucy on the lawn') + '<span class="lucyat" id="lucyat"></span></div><div class="gbar"><div class="gtext"><h1>' + (n ? many(n, 'flower') + ' in your garden' : 'Your garden is ready') + '</h1><p>' + gardenNext() + '</p>' + (Store.failing() && !realS ? '<p class="lost">This device could not save today. Please tell Alexander.</p>' : '') + '</div>' +
      '<div class="ggoal">' + goalDots(g) + '<span>' + (isTV() ? '<b class="num">' + g.count + ' of ' + g.goal + '</b> this week' : goalWords(g)) + '</span></div><div class="gbtn"><button class="btn primary" id="ghome" data-go="home" data-af>Main screen</button><button class="btn" data-act="woof">Say hello to Lucy</button></div>' + (isTV() ? '' : '<p class="soft">Every workout plants one flower, and they never wilt. Take a week off and the garden simply waits for you.</p>') + '</div></div>';
  }
  function woof() {
    var box = $('#lucyat'); if (!box) return; box.innerHTML = '<span class="woof">Woof!</span>'; clearTimeout(V.woofT); V.woofT = setTimeout(function () { box.innerHTML = ''; }, 1900);
    if (isTV()) { var b = $('#ghome'); if (b) b.focus({ preventScroll: true }); }      // the next OK goes home
  }

  /* ---------- progress ---------- */
  function progressView() {
    var mins = S.sessions.reduce(function (a, x) { return a + x.mins; }, 0), g = P.weekGoal(S);
    var h = '<div class="screen"><div class="page prog"><div class="hrow"><h1>Your progress</h1><button class="btn" data-go="home" data-af>Main screen</button></div><div class="stats">';
    [[S.total, S.total === 1 ? 'workout' : 'workouts'], [g.count, 'this week'], [mins, mins === 1 ? 'minute moved' : 'minutes moved'], [S.flowers.length, S.flowers.length === 1 ? 'flower' : 'flowers']].forEach(function (s) { h += '<div class="card stat"><b class="num">' + s[0] + '</b><span>' + s[1] + '</span></div>'; });
    h += '</div><div class="ladders">' + P.ladderView(S).map(function (l) {
      var r = ''; for (var i = 1; i <= l.of; i++) r += '<i' + (i <= l.rung ? ' class="on"' : '') + '></i>';
      return '<div class="card ladder"><h3>' + esc(l.name) + '</h3><div class="rungs" role="img" aria-label="Step ' + l.rung + ' of ' + l.of + '">' + r + '</div><p class="now">' + esc(l.move) + '</p><p class="num">' + esc(l.dose) + '</p><p class="nx">Next: ' + esc(l.next) + '</p></div>';
    }).join('') + '</div><div class="winbox"><h2>Big wins</h2><div class="wins">' + Object.keys(P.WINS).map(function (k) { return '<span class="' + (S.wins[k] ? '' : 'off') + '">' + esc(P.WINS[k]) + '</span>'; }).join('') + '</div></div></div></div>';
    return h;
  }

  /* ---------- sheets ---------- */
  function openModal(html, cls, onBack) { if (modal.hidden) V.lastFocus = document.activeElement; modal.innerHTML = '<div class="sheet ' + (cls || '') + '" role="dialog" aria-modal="true">' + html + '</div>'; modal.hidden = false; V.onBack = onBack || null; okFrom = Date.now() + 350; var f = $('[data-af]', modal) || $('button', modal); if (f) f.focus(); tell(); }
  function closeModal(silent) { if (modal.hidden) return; modal.hidden = true; modal.innerHTML = ''; V.onBack = null; if (!silent && V.lastFocus && document.contains(V.lastFocus)) V.lastFocus.focus({ preventScroll: true }); tell(); }
  function takeBreak() {      // Back during a workout holds everything and asks once. Back again goes to the main screen, where Continue is waiting
    V.wasBusy = busy(); hold();
    openModal('<h2>Taking a break?</h2><p>Everything is waiting right where you left it.</p><div class="row"><button class="btn primary big" data-act="keepgoing" data-af>Keep going</button><button class="btn big" data-go="home">Move to the main screen</button></div>', '', function () { go('home'); });
  }
  function keepGoing() { closeModal(true); if (V.wasBusy) unhold(); toNext(true); }
  function menu(alex, sure) {
    function opt(k, v, label, on) { return '<button class="btn" data-act="set" data-k="' + k + '" data-val="' + v + '" aria-pressed="' + on + '">' + label + '</button>'; }
    function grp(name, row, hint) { return '<div class="grp"><h3>' + name + '</h3>' + (hint ? '<p class="hint">' + hint + '</p>' : '') + '<div class="row">' + row + '</div></div>'; }
    var h = '<h2>' + (alex ? 'For Alexander' : 'Settings') + '</h2>';
    if (!alex) {
    h += grp('Voice', opt('voice', 1, 'On', soundOn) + opt('voice', 0, 'Off', !soundOn));
    h += grp('Lead me', opt('lead', 1, 'On', leadOn) + opt('lead', 0, 'Off', !leadOn), 'When it is on, the whole workout runs by itself.');
    h += grp('Text size', opt('text', 'large', 'Large', textPref !== 'larger') + opt('text', 'larger', 'Larger', textPref === 'larger'));
    h += grp('Pull-up bar', opt('bar', 1, 'It is up', S.hasBar) + opt('bar', 0, 'Not yet', !S.hasBar), 'Hanging moves appear once the bar is up.');
    h += grp('Practice', opt('practice', 1, 'On', !!realS) + opt('practice', 0, 'Off', !realS), 'Try anything while it is on. Nothing counts.');
    h += sure ? '<div class="grp sure"><h3>Start over?</h3><p class="hint">Clears every workout and flower. It cannot be undone.</p><div class="row"><button class="btn" data-act="keep">Keep it</button><button class="btn" data-act="reset-yes">Yes, start over</button></div></div>' : grp('Progress', '<button class="btn" data-act="reset">Start over</button>', 'Back to the first workout and a new garden.');
    h += '<button class="btn quiet holdme" data-hold="alex"><i></i><span>For Alexander: hold for 3 seconds</span></button>';
    } else {
      h += '<div class="alex"><p class="hint">Look ahead with pretend workouts. Nothing is saved, and Stop practicing brings the real progress back.</p><div class="row">' + [[6, '+6 workouts'], [26, '+26'], [78, '+78, about 6 months']].map(function (o) { return '<button class="btn" data-act="sim" data-n="' + o[0] + '">' + o[1] + '</button>'; }).join('') + (realS ? '<button class="btn" data-act="exit-preview">Stop practicing</button>' : '') + '</div>';
      h += grp('Screen', opt('layout', 'auto', 'Automatic', layoutPref === 'auto') + opt('layout', 'tv', 'TV', layoutPref === 'tv') + opt('layout', 'phone', 'Phone', layoutPref === 'phone'));
      h += '</div>';
    }
    var ver = '<p class="hint ver" style="flex:1 1 0;min-width:0">' + esc(window.TV && window.TV.version ? window.TV.version(VERSION) : 'Version ' + VERSION) + (window.Together && window.Together.line() ? '<span class="sh"><br>' + esc(window.Together.line()) + '</span>' : '') + '</p>';
    openModal(h + '<div class="row end">' + ver + '<button class="btn primary big" data-act="close" data-af>Close</button></div>', 'settings');
  }
  function setting(k, v) {
    if (k === 'voice') setVoice(v === '1'); else if (k === 'lead') setLead(v === '1');
    else if (k === 'text') { textPref = v; setPref('text', v); applyLayout(); } else if (k === 'layout') { layoutPref = v; setPref('layout', v); applyLayout(); } else if (k === 'bar') { S.hasBar = v === '1'; persist(); } else if (k === 'practice') { practice(v === '1'); return; }
    closeModal(true); if (V.screen !== 'workout') render(); menu(k === 'layout'); var b = $('[data-k="' + k + '"][data-val="' + v + '"]', modal); if (b) b.focus({ preventScroll: false });
  }
  /* Practice: everything works, nothing is saved. It stays on across a reload until it is switched off */
  function practice(on) {
    if (on && !realS) { bank(); dropSess(); realS = JSON.parse(JSON.stringify(S)); } else if (!on && realS) { S = P.sanitize(realS); realS = null; V.sess = null; }
    setPref('practice', on ? '1' : '0'); V.saved = ''; closeModal(true); if (V.screen !== 'home') go('home'); else render();
  }
  function setVoice(on) { soundOn = on; setPref('sound', on ? '1' : '0'); if (!on) { hush(); if (V.x) V.x.voice = false; } all('[data-act="sound"]').forEach(function (b) { b.setAttribute('aria-pressed', on); put(b, 'Voice: ' + (on ? 'on' : 'off')); }); tell(); }
  function tooLight() {
    var txt = P.tooLightText(cur()), link = 'sms:?&body=' + encodeURIComponent(txt), sq = isTV() ? qr(link) : '';
    if (sq) openModal('<h2>Time for something heavier</h2><div class="qrrow"><div class="qr">' + sq + '</div><div class="qrt"><p><b>Point your phone\'s camera at the square</b> and tap the link. This message opens on your phone, ready to send to your son.</p><p class="msg" id="msgtxt">' + esc(txt) + '</p><p class="hint">Nothing is sent until you press send.</p></div></div><div class="row end"><button class="btn primary big" data-act="close" data-af>Done</button></div>', 'wide');
    else openModal('<h2>Time for something heavier</h2><p>Here is a message for your son. Nothing is sent until you send it yourself.</p><p class="msg" id="msgtxt">' + esc(txt) + '</p><div class="row"><a class="btn primary" href="' + esc(link) + '" data-af>Open in Messages</a><button class="btn" data-act="copy">Copy the message</button><button class="btn quiet" data-act="close">Close</button></div><p class="hint" id="copied"></p>');
  }
  /* A small QR square: text as bytes, low error correction, versions 1 to 10 */
  function qr(text) {
    var EC = [7, 10, 15, 20, 26, 18, 20, 24, 30, 18], BL = [1, 1, 1, 1, 1, 2, 2, 2, 2, 4], TOT = [26, 44, 70, 100, 134, 172, 196, 242, 292, 346], bytes = unescape(encodeURIComponent(text)).split('').map(function (c) { return c.charCodeAt(0); }), v = 0, i, j, x, y, bits = '';
    while (v < 10 && TOT[v] - EC[v] * BL[v] < bytes.length + (v >= 9 ? 3 : 2)) v += 1; if (v === 10) return ''; v += 1;
    var cap = TOT[v - 1] - EC[v - 1] * BL[v - 1], N = 17 + 4 * v, ec = EC[v - 1], nb = BL[v - 1];
    function bin(n, k) { var s = n.toString(2); while (s.length < k) s = '0' + s; return s; }
    bits = '0100' + bin(bytes.length, v > 9 ? 16 : 8) + bytes.map(function (b) { return bin(b, 8); }).join(''); bits += '0000'.slice(0, Math.max(0, cap * 8 - bits.length)); while (bits.length % 8) bits += '0';
    var data = bits.match(/.{8}/g).map(function (b) { return parseInt(b, 2); }); for (i = 0; data.length < cap; i++) data.push(i % 2 ? 17 : 236);
    var EXP = [], LOG = []; for (i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x > 255) x ^= 285; } function mul(a, b) { return a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0; }
    var gen = [1]; for (i = 0; i < ec; i++) { var ng = gen.concat(0); for (j = 0; j < gen.length; j++) ng[j + 1] ^= mul(gen[j], EXP[i]); gen = ng; }
    var D = [], E = [], at = 0, base = Math.floor(cap / nb), longer = cap % nb;
    for (i = 0; i < nb; i++) { var d = data.slice(at, at += base + (i >= nb - longer ? 1 : 0)), rem = d.concat(gen.slice(1).map(function () { return 0; })); for (j = 0; j < d.length; j++) { var f = rem[j]; if (f) for (x = 0; x < gen.length; x++) rem[j + x] ^= mul(gen[x], f); } D.push(d); E.push(rem.slice(d.length)); }
    var out = []; for (j = 0; j <= base; j++) for (i = 0; i < nb; i++) if (j < D[i].length) out.push(D[i][j]); for (j = 0; j < ec; j++) for (i = 0; i < nb; i++) out.push(E[i][j]);
    var g = [], fix = []; for (y = 0; y < N; y++) { g.push([]); fix.push([]); for (x = 0; x < N; x++) { g[y].push(0); fix[y].push(0); } }
    function set(xx, yy, b) { if (xx >= 0 && yy >= 0 && xx < N && yy < N) { g[yy][xx] = b ? 1 : 0; fix[yy][xx] = 1; } }
    [[3, 3], [N - 4, 3], [3, N - 4]].forEach(function (c) { for (var a = -4; a <= 4; a++) for (var b = -4; b <= 4; b++) { var m = Math.max(Math.abs(a), Math.abs(b)); set(c[0] + a, c[1] + b, m !== 2 && m !== 4); } });
    for (i = 8; i < N - 8; i++) { set(i, 6, i % 2 === 0); set(6, i, i % 2 === 0); }
    var al = v === 1 ? [] : v < 7 ? [6, N - 7] : [6, { 7: 22, 8: 24, 9: 26, 10: 28 }[v], N - 7];
    al.forEach(function (cx) { al.forEach(function (cy) { if ((cx === 6 && cy === 6) || (cx === 6 && cy === N - 7) || (cx === N - 7 && cy === 6)) return; for (var a = -2; a <= 2; a++) for (var b = -2; b <= 2; b++) set(cx + a, cy + b, Math.max(Math.abs(a), Math.abs(b)) !== 1); }); });
    var fm = 1 << 3, r = fm; for (i = 0; i < 10; i++) r = (r << 1) ^ ((r >> 9) * 1335); fm = ((fm << 10) | r) ^ 21522;       // low correction, mask 0
    for (i = 0; i < 15; i++) { var k = fm >> i & 1; if (i < 6) set(8, i, k); else if (i < 8) set(8, i + 1, k); else set(8, N - 15 + i, k); if (i < 8) set(N - 1 - i, 8, k); else if (i === 8) set(7, 8, k); else set(14 - i, 8, k); } set(8, N - 8, 1);
    if (v > 6) { r = v; for (i = 0; i < 12; i++) r = (r << 1) ^ ((r >> 11) * 7973); var vi = (v << 12) | r; for (i = 0; i < 18; i++) { set(N - 11 + i % 3, Math.floor(i / 3), vi >> i & 1); set(Math.floor(i / 3), N - 11 + i % 3, vi >> i & 1); } }
    var n = 0, up = true, stream = out.map(function (b) { return bin(b, 8); }).join('');
    for (x = N - 1; x > 0; x -= 2) { if (x === 6) x = 5; for (i = 0; i < N; i++) { y = up ? N - 1 - i : i; for (j = 0; j < 2; j++) if (!fix[y][x - j]) { g[y][x - j] = (stream.charAt(n) === '1' ? 1 : 0) ^ ((x - j + y) % 2 === 0 ? 1 : 0); n += 1; } } up = !up; }
    var path = ''; for (y = 0; y < N; y++) for (x = 0; x < N; x++) if (g[y][x]) path += 'M' + (x + 4) + ' ' + (y + 4) + 'h1v1h-1z';
    return '<svg viewBox="0 0 ' + (N + 8) + ' ' + (N + 8) + '" shape-rendering="crispEdges" role="img" aria-label="Square for your phone\'s camera"><path fill="#fff" d="M0 0h' + (N + 8) + 'v' + (N + 8) + 'H0z"/><path fill="#4a2530" d="' + path + '"/></svg>';
  }

  /* ---------- actions ---------- */
  function act(a, el) {
    var it, d = el.dataset;
    switch (a) {
      case 'menu': menu(); break;
      case 'close': closeModal(); break;
      case 'keepgoing': keepGoing(); break;
      case 'keep': closeModal(true); menu(false); break;
      case 'set': setting(d.k, d.val); break;
      case 'start': case 'restart': begin(today()); break;
      case 'adjust': V.ci = { energy: 'ok', ache: 'none', mins: P.defaultTime(S) }; go('checkin'); break;
      case 'begin': begin(today({ energy: V.ci.energy, ache: V.ci.ache, mins: V.ci.mins })); break;
      case 'resume': V.press = true; go('workout'); break;
      case 'pick': closeModal(true); begin(P.workout(S, d.key)); break;
      case 'day': dayPress(V.week[+d.day]); break;
      case 'sound': setVoice(!soundOn); break;
      case 'lead': setLead(!leadOn); break;
      case 'hello': go('hello'); break;
      case 'feel': helloGo(d.energy, d.ache); break;
      case 'feel-ache': askAche(); break;
      case 'main': mainAction(); break;
      case 'count': if (isTap()) tapOne(); else if (leading()) leadToggle(); else toggleRun(V.p.run || 'count'); break;
      case 'play': if (leadOn) leadToggle(); else playEx(); break;
      case 'next': nextMove(selfDone() ? 'full' : ''); break;
      case 'goleft': step(-1); break;
      case 'goright': step(1); break;
      case 'prev': prevMove(); break;
      case 'easier': case 'harder': case 'feet':
        V.press = leading() && !V.L.paused; stopAll(); clearLead(); it = cur(); if (a === 'feet') P.footSwap(S, it); else { P.shift(S, it, a === 'harder' ? 1 : -1); it.fb = 'good'; persist(); } resetP(true); render(); break;
      case 'light': hold(); tooLight(); break;
      case 'copy': (function () { var t = $('#msgtxt').textContent, done = function (ok) { put($('#copied'), ok ? 'Copied. Paste it into a text to your son.' : 'Press and hold the message above to copy it.'); };
        try { navigator.clipboard.writeText(t).then(function () { done(true); }, function () { done(false); }); } catch (e) { done(false); } })(); break;
      case 'woof': woof(); break;
      case 'scene-done': if (!sceneEnd()) go('home'); break;      // an early OK jumps to the full garden, the next one goes home
      case 'sim': if (!realS) realS = JSON.parse(JSON.stringify(S)); P.simulate(S, +d.n, 2.3); V.sess = null; closeModal(true); go('garden'); break;
      case 'exit-preview': practice(false); break;
      case 'reset': closeModal(true); menu(false, true); var kp = $('[data-act="keep"]', modal); if (kp) kp.focus(); break;
      case 'reset-yes': realS = null; setPref('practice', '0'); var rv = S.rev; S = P.newState(); S.rev = rv + 1; S.reset = Date.now(); held = null; V.saved = ''; dropSess(); Store.save(S); closeModal(true); go('home'); break;
    }
  }
  function askAche() { clearTimeout(V.helloT); V.greeting = false; hush(); words($('#hline'), 'Where does it ache? I will go easy on it.'); var cv = $('#cover'); if (cv) cv.setAttribute('data-hold', '1'); helloChips(true); }
  document.addEventListener('click', function (e) {
    lastPress = Date.now(); document.documentElement.classList.remove('resting');
    if (e.isTrusted && e.detail > 0) { var tn = Date.now(), dbl = tn - tapAt < TWICE || tn < okFrom; tapAt = tn; if (dbl) { e.preventDefault(); return; } }      // a double tap never skips ahead, and lifting the finger after a hold presses nothing
    didAt = Date.now();
    var el = e.target.closest('button, a, [data-act]'); if (!el || el.disabled) { if (e.target === modal) { if ($('[data-act="keepgoing"]', modal)) keepGoing(); else closeModal(); } return; }
    if (el.dataset.hold) return;
    if (el.dataset.go) { go(el.dataset.go); return; }
    if (el.dataset.act) { act(el.dataset.act, el); return; }
    if (el.dataset.ci) { var k = el.dataset.ci, v = el.dataset.val; V.ci[k] = k === 'mins' ? +v : v; render(); var b = $('[data-ci="' + k + '"][data-val="' + v + '"]'); if (b) b.focus(); }
  });
  /* the part for Alexander opens only after a real three-second hold */
  var holdT = null, holdEl = null, finger = false, heldDown = false;      // lifting the finger afterwards presses nothing
  function holdStart(el) { if (holdT) return; holdEl = el; el.classList.add('holding'); holdT = setTimeout(function () { holdEnd(); closeModal(true); menu(true); heldDown = finger; okFrom = Date.now() + (finger ? 60000 : 900); }, 3000); }
  function holdEnd() { clearTimeout(holdT); holdT = null; if (holdEl) holdEl.classList.remove('holding'); holdEl = null; }
  document.addEventListener('pointerdown', function (e) { finger = true; var h = e.target.closest && e.target.closest('[data-hold]'); if (h) holdStart(h); });
  ['pointerup', 'pointercancel', 'blur'].forEach(function (n) { window.addEventListener(n, function () { finger = false; holdEnd(); if (heldDown) { heldDown = false; okFrom = Date.now() + TWICE; } }); });
  document.addEventListener('contextmenu', function (e) { if (e.target.closest && e.target.closest('[data-hold]')) e.preventDefault(); });

  /* ---------- remote and keyboard ---------- */
  function step(d) {
    if (d < 0 ? V.idx === 0 : V.idx >= V.sess.items.length - 1) { if (d > 0) { arrowAt = Date.now(); $('#next').focus({ preventScroll: isTV() }); } return false; }      // the last one never ends the workout by itself
    if (d > 0) nextMove(selfDone() ? (cur().sets > 1 ? 'full' : 'part') : ''); else prevMove(); okFrom = 0; return true;
  }
  function walk(d) {
    var els = ['#count', '#play', '#main', '#next', '[data-act="prev"]', '[data-act="easier"]', '[data-act="harder"]', '[data-act="feet"]', '[data-act="light"]', '.ctl2 #lead', '.ctl2 [data-go="home"]'].map(function (q) { return $(q, app); }).filter(function (el) { return el && !el.disabled && !el.hidden; });
    var i = els.indexOf(document.activeElement), el = i < 0 ? naturalFocus() : els[Math.max(0, Math.min(els.length - 1, i + d))]; if (el) { el.focus(); if (el.scrollIntoView) el.scrollIntoView({ block: 'nearest' }); }
  }
  var swipe = null;
  document.addEventListener('touchstart', function (e) { var t = e.touches[0]; swipe = V.screen === 'workout' && e.touches.length === 1 && t.target.closest && t.target.closest('#demo') ? { x: t.clientX, y: t.clientY } : null; }, { passive: true });
  document.addEventListener('touchend', function (e) {
    if (!swipe || V.screen !== 'workout') return; var t = e.changedTouches[0], dx = t.clientX - swipe.x, dy = t.clientY - swipe.y; swipe = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > 1.6 * Math.abs(dy)) { if (e.cancelable) e.preventDefault(); step(dx < 0 ? 1 : -1); }
  }, { passive: false });
  var sideAt = 0, okAt = 0, okFrom = 0, keyFrom = 0, spaceOff = 0, tapAt = 0, mediaAt = 0, beatAt = Date.now();
  function focusables() { var rootEl = modal.hidden ? app : modal; return all('button:not([disabled]), a[href]', rootEl).filter(function (el) { return el.offsetParent !== null && el.tabIndex >= 0; }); }
  function naturalFocus() {      // the button OK should press if the highlight ever gets lost
    if (!modal.hidden) return $('[data-af]', modal) || $('button', modal);
    if (V.screen === 'workout' && $('#play')) return $('#' + nextKey());
    if (V.screen === 'hello') return $('#hfeel button');
    return $('[data-af]', app) || focusables()[0];
  }
  function hasFocus() { var a = document.activeElement; return !!a && a !== document.body && /^(BUTTON|A)$/.test(a.tagName) && !a.disabled && a.tabIndex >= 0 && (modal.hidden ? app : modal).contains(a) && a.offsetParent !== null; }
  setInterval(function () {      // a lost highlight comes back, and after ten quiet seconds in a workout it returns to the right button, unless she moved it herself
    var tn = Date.now(), dt = Math.min(1, (tn - beatAt) / 1000); beatAt = tn; if (V.screen === 'workout' && V.p && !document.hidden && modal.hidden) V.p.here += dt;      // how long she has stayed on this move
    if (held && calm()) joinIn();
    if (!isTV() || document.hidden || $('.rt-sheet, .rc-panel')) return;
    if (!hasFocus()) { var n = naturalFocus(); if (n) n.focus({ preventScroll: true }); } else if (V.screen === 'workout' && modal.hidden && Date.now() - lastPress > 10000) toNext();
  }, 400);
  function moveFocus(dir) {
    var els = focusables(), a = document.activeElement; if (!els.length) return scrollBy(dir);
    if (!a || els.indexOf(a) < 0) { var af = naturalFocus(); (af && els.indexOf(af) >= 0 ? af : els[0]).focus(); return true; }
    if (dir === 'down' && V.screen === 'week' && modal.hidden && a.closest('.hrow')) { $('.day.today').focus(); return true; }
    var r = a.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, best = null, bs = 1e9;
    els.forEach(function (el) {
      if (el === a) return; var q = el.getBoundingClientRect(), dx, dy;
      if (dir === 'left' || dir === 'right') { dx = dir === 'left' ? r.left - q.right : q.left - r.right; if (dx < -4) return; dy = Math.max(0, Math.max(q.top - r.bottom, r.top - q.bottom)); if (dy > Math.max(r.height, q.height) * 1.5) return; dx = Math.max(0, dx); var s1 = dx + dy * 3 + Math.abs((q.top + q.height / 2) - cy) * .1; if (s1 < bs) { bs = s1; best = el; } }
      else { dy = dir === 'up' ? r.top - q.bottom : q.top - r.bottom; if (dy < -4) return; dx = Math.max(0, Math.max(q.left - r.right, r.left - q.right)); dy = Math.max(0, dy); var s2 = dy + dx * 2.5 + Math.abs((q.left + q.width / 2) - cx) * .05; if (s2 < bs) { bs = s2; best = el; } }
    });
    if (best && !(dir === 'up' && scrolled() > 4 && best.closest('.top'))) { best.focus(); if (best.scrollIntoView) best.scrollIntoView({ block: 'nearest', inline: 'nearest' }); return true; }
    return scrollBy(dir);
  }
  function scrolled() { var s = modal.hidden && $('.screen', app); return s ? s.scrollTop : 0; }
  function scrollBy(dir) { var s = modal.hidden ? $('.screen', app) : $('.sheet', modal); if (!s || dir === 'left' || dir === 'right') return false; s.scrollTop += (dir === 'down' ? .6 : -.6) * s.clientHeight; return true; }   // pages with more below than buttons
  document.addEventListener('keyup', function (e) { if (e.key === 'Enter' || e.key === ' ' || e.key === 'Select') holdEnd(); if (e.key === ' ' && Date.now() < spaceOff) e.preventDefault(); });
  document.addEventListener('keydown', function (e) {
    lastPress = Date.now(); document.documentElement.classList.remove('resting'); usesHands('keys');
    var k = e.key, code = e.keyCode, media = { MediaPlayPause: 'pp', MediaPlay: 'play', MediaPause: 'pause', MediaStop: 'pause', MediaFastForward: 'next', MediaTrackNext: 'next', MediaRewind: 'previous', MediaTrackPrevious: 'previous' }[k] || { 179: 'pp', 227: 'previous', 228: 'next' }[code];
    if (k === 'Enter' || k === ' ' || k === 'Select') {      // holding OK or pressing it twice is one press
      var fo = document.activeElement; if (fo && fo.dataset && fo.dataset.hold && hasFocus()) { e.preventDefault(); if (!e.repeat) holdStart(fo); return; }
      var t = Date.now(), quick = e.repeat || t - okAt < TWICE || t < okFrom || t < keyFrom; okAt = t;
      if (quick) { if (k === ' ') spaceOff = t + 1500; e.preventDefault(); e.stopPropagation(); return; }
      if (!hasFocus()) { e.preventDefault(); var nf = naturalFocus(); if (nf) nf.focus({ preventScroll: true }); return; }
      if (skipHello()) { if (k === ' ') spaceOff = t + 1500; e.preventDefault(); e.stopPropagation(); return; }
      if (k === 'Select') { e.preventDefault(); document.activeElement.click(); }
      return;
    }
    var dir = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' }[k];
    if (dir) {
      e.preventDefault();
      if (V.screen === 'workout' && modal.hidden) {      // left and right change the exercise from anywhere; up and down walk the buttons in one line
        if (dir === 'left' || dir === 'right') { var ta = Date.now(), fast = e.repeat || ta - sideAt < TWICE; sideAt = ta; if (!fast) step(dir === 'right' ? 1 : -1); return; }
        arrowAt = Date.now(); walk(dir === 'down' ? 1 : -1); return;
      }
      arrowAt = Date.now(); moveFocus(dir); return;
    }
    if (media) { e.preventDefault(); if (e.repeat || Date.now() - mediaAt < TWICE) return; mediaAt = Date.now(); fromMedia(media === 'pp' ? (state().playing ? 'pause' : 'play') : media); return; }
    if (k === 'Escape' || k === 'GoBack' || k === 'BrowserBack' || code === 4 || (k === 'Backspace' && !/INPUT|TEXTAREA/.test(e.target.tagName))) { e.preventDefault(); if (!e.repeat) back(); }
  });
  document.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse' && (e.movementX || e.movementY)) usesHands('mouse'); }, { passive: true });
  document.addEventListener('pointerdown', function (e) { usesHands(e.pointerType === 'mouse' ? 'mouse' : 'touch'); }, { passive: true });
  window.addEventListener('hashchange', route);
  window.addEventListener('resize', function () { if (applyLayout() && ['workout', 'hello', 'planted'].indexOf(V.screen) < 0) { closeModal(true); render(); } else { paintThumbs(app); if (V.screen === 'home' || V.screen === 'hello') { placeCover(false); fitLine(); } else if (V.screen === 'planted' && $('#pan')) placePan(undefined, 0, undefined); else if (V.screen === 'workout') okLine(); } });

  /* ---------- window.App: the plain remote, Alexa and her phone all come through here ---------- */
  function primary() { return naturalFocus(); }
  function labelOf(el) { if (!el) return 'OK'; if (V.screen === 'hello' && V.greeting) return 'Go on'; if (el.id === 'count') return $('#cbtn').textContent.trim(); if (el.dataset.act === 'scene-done' && !(V.scene && V.scene.step === 2)) return 'Show my garden'; return el.dataset.say || el.textContent.trim(); }
  var FEEL = [['Feeling good', 'good'], ['A little tired', 'tired'], ['My hip aches', 'hip'], ['My shoulder aches', 'shoulder'], ['My feet ache', 'feet'], ['My back aches', 'back']];
  function state() {
    var s = V.screen, box = !modal.hidden, o = { screen: s, id: '', title: 'Mom and Lucy', step: 0, steps: 0, dose: '', primary: { label: labelOf(primary()) }, playing: false, timer: null, choices: [], lead: leadOn };
    if (s === 'workout' && V.sess && V.p) {
      var it = cur(), p = V.p, L = leading() ? V.L : null, rest = L && L.ph === 'rest';
      o.id = it.id; o.title = rest ? 'Rest' : P.MOVES[it.id].name; o.step = V.idx + 1; o.steps = V.sess.items.length; o.dose = P.doseText(it); o.playing = busy();
      if (rest) o.timer = { left: Math.max(0, Math.ceil(L.left)), running: !L.paused }; else if (p.run === 'timer') o.timer = { left: Math.max(0, Math.ceil(it.dose - p.el)), running: !p.paused && p.ph === 'go' };
      if (p.run === 'count' || (isTap() && p.tap)) o.count = p.run === 'count' ? p.n : p.tap;
    } else if (s === 'home') { o.title = 'Good to see you, Mom'; o.choices = [{ label: o.primary.label, command: liveSess() ? 'resume' : 'start_day', arg: '' }, { label: 'Choose a specific workout', command: 'choose', arg: '' }]; }
    else if (s === 'hello') { o.title = V.aching ? 'Where does it ache?' : 'How are you feeling today?'; o.choices = FEEL.slice(V.aching ? 2 : 0).map(function (f) { return { label: f[0], command: 'feeling', arg: f[1] }; }); }
    else if (s === 'choose') { o.title = 'Choose a workout'; o.choices = (V.list || []).map(function (w) { return { label: w.name, command: 'choose', arg: w.key }; }); }
    else o.title = { week: 'Your week', garden: 'Your garden', progress: 'Your progress', today: 'Today\'s workout', checkin: 'How are you today?', planted: V.result && V.result.none ? 'Your garden is waiting for you, Mom' : 'Congratulations, Mom' }[s] || o.title;
    if (box) { o.choices = []; var h2 = $('h2', modal); if (h2) o.title = h2.textContent; }
    return o;
  }
  function unhold() {      // carries on with whatever was paused, the exercise or the timer
    if (V.screen !== 'workout' || !V.p) return false; var p = V.p, x = V.x;
    if (leadOn) { if (V.L && V.L.on && !V.L.paused) return false; if (!V.L || !V.L.on) return false; leadToggle(); return true; }
    if (x.st === 'pause') { playEx(); toNext(); return true; } if (p.run && p.paused) { resumeRun(); toNext(); return true; } return false;
  }
  var KEYS = ['today', 'strength', 'movement', 'gentle', 'long', 'yoga', 'pilates', 'floor', 'pushups', 'hands', 'hips', 'shoulders', 'feet'];
  function doIt(name, arg) {
    didAt = Date.now();
    var w = V.screen === 'workout' && !!V.sess && !!V.p, el, box = !modal.hidden;
    if (box && w && $('[data-act="keepgoing"]', modal) && /^(ok|resume|play|next|previous|again|timer|count)$/.test(name)) { keepGoing(); if (/^(ok|resume|play)$/.test(name)) return true; box = false; }
    if (box && name !== 'ok') closeModal(true);
    switch (name) {
      case 'ok': if (!box && skipHello()) { okAt = Date.now(); return true; } el = primary(); if (!el || el.disabled) return false; okAt = Date.now(); el.click(); return true;
      case 'play': if (!w || busy()) return false; if (unhold()) return true; if (leadOn) { leadToggle(); return true; } playEx(); toNext(); return true;
      case 'pause': return hold();
      case 'resume': if (unhold()) return true; if (V.screen === 'home' && liveSess()) { V.press = true; go('workout'); return true; } return false;
      case 'next': if (!w) return false; if (leadAsks()) { mainAction(); toNext(true); return true; } if (V.idx < V.sess.items.length - 1) return step(1); if (nextKey() !== 'next') return step(1); nextMove(selfDone() ? 'full' : ''); return true;
      case 'previous': return w && step(-1);
      case 'again': if (!w) return false; stopAll(); if (leadOn) { clearLead(); newEx(); V.L = { on: false }; V.p.done = false; leadStart(); } else { newEx(); playEx(); } updatePlayer(); toNext(true); return true;
      case 'timer': case 'count':
        if (!w || leading()) return w && leading() && isTap() && V.L.ph === 'tap' ? (tapOne(), true) : false; if (isTap()) { if (name === 'timer') return false; tapOne(); return true; }
        if (V.p.run) return V.p.paused ? unhold() : false; startRun(P.MOVES[cur().id].type === 'reps' || name === 'count' ? 'count' : 'timer'); toNext(true); return true;
      case 'stop': if (!w) return false; if (leading()) return hold(); if (!busy() && !V.p.run) return false; stopAll(); still(); if (V.x) V.x.moving = false; updatePlayer(); toNext(true); return true;
      case 'home': if (V.screen === 'home') return box; go('home'); return true;
      case 'start_day': if (w || V.screen === 'hello' || V.screen === 'planted') return false; if (V.screen !== 'home') { V.after = 'hello'; go('home'); return true; } if (liveSess()) { V.press = true; go('workout'); } else go('hello'); return true;
      case 'feeling': if (['good', 'tired', 'hip', 'shoulder', 'feet', 'back'].indexOf(arg) < 0 || !(V.screen === 'hello' || V.screen === 'checkin' || (V.screen === 'home' && !liveSess()))) return false; helloGo(arg === 'tired' ? 'low' : 'ok', arg === 'good' || arg === 'tired' ? 'none' : arg); return true;
      case 'choose': if (!arg) { if (V.screen === 'choose') return false; go('choose'); return true; } if (KEYS.indexOf(arg) < 0) return false; if (w) { credit(); stopAll(); clearLead(); } begin(P.workout(S, arg)); return true;
      case 'lead': if (arg ? (arg === 'on') === leadOn : false) return false; setLead(arg ? arg === 'on' : !leadOn); return true;
      case 'easier': case 'harder': if (!w) return false; el = $('[data-act="' + name + '"]', app); if (!el) return false; act(name, el); return true;
      case 'voice': if (arg ? (arg === 'on') === soundOn : false) return false; setVoice(arg ? arg === 'on' : !soundOn); return true;
    }
    return false;      // nothing here can clear or reset anything
  }
  var lastCmd = '', lastCmdAt = 0, lastRes = false;
  function command(name, arg) {      // the same press arriving twice, or by two roads, happens once
    var t = Date.now(), k = name + '|' + (arg || ''); if (k === lastCmd && t - lastCmdAt < TWICE) return lastRes; if (name === 'ok' && t - okAt < TWICE) return true;
    lastPress = t; document.documentElement.classList.remove('resting'); lastCmd = k; lastCmdAt = t; try { lastRes = !!doIt(name, arg || ''); } catch (e) { lastRes = false; } tell(); return lastRes;
  }
  var told = '', tellT = 0, ms = !window.TV && navigator.mediaSession;
  function tell() {
    if (tellT) return; tellT = setTimeout(function () {
      tellT = 0; var s = state(), j = JSON.stringify(s); if (j === told) return; told = j;
      try { window.dispatchEvent(new CustomEvent('appstate', { detail: s })); } catch (e) {}
      if (ms) try { ms.playbackState = s.playing ? 'playing' : 'paused'; if (window.MediaMetadata) ms.metadata = new window.MediaMetadata({ title: s.title, artist: s.steps ? 'Move ' + s.step + ' of ' + s.steps : 'Mom and Lucy' }); } catch (e) {}
    }, 0);
  }
  /* media keys and "Alexa, next": play means the natural next thing */
  function fromMedia(what) {
    if (window.Remote && window.Remote.media) return window.Remote.media(what);
    if (what === 'play') return state().playing ? false : command('resume') || (/^(next|finish)/i.test(state().primary.label) ? command('play') : command('ok'));
    return command(what);
  }
  if (ms) [['play', 'play'], ['pause', 'pause'], ['stop', 'pause'], ['nexttrack', 'next'], ['previoustrack', 'previous']].forEach(function (p) { try { ms.setActionHandler(p[0], function () { if (Date.now() - mediaAt < TWICE) return; mediaAt = Date.now(); fromMedia(p[1]); }); } catch (e) {} });
  window.App = { command: command, state: state };

  /* ---------- start ---------- */
  function start(saved) {
    applyLayout();
    if (saved && saved.S) S = P.sanitize(saved.S);
    Store.init(onStored); if (pref('practice', '0') === '1' && !realS) realS = JSON.parse(JSON.stringify(S));
    findSess(); V.back = true; route();
  }
  var hot = window.sharedHost && window.sharedHost.hot;
  if (hot && hot.snapshot) hot.snapshot(function () { return { S: realS || S }; });
  if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {});
})();

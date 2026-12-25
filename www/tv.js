/* The one door every remote uses: the plain remote, "Alexa, next", and keys in a browser. Load it in <head>, before app.css.
   window.TV.command(name): ok, play, pause, playpause, next, previous, again, back. True when it did something.
   It talks to window.App (command, state, 'appstate') when that exists, and presses the buttons on the page until then. */
(function () {
  'use strict';
  var shell = window.MomShell || null, d = document, heard = [];

  /* A Fire TV lays pages out at 960 x 540, where the words are big enough to read from bed. Hold every TV to that. */
  var onTv = false; try { onTv = !!(shell && shell.isTV()); } catch (e) {}
  if (onTv) { var m = d.querySelector('meta[name=viewport]'); if (m) m.setAttribute('content', 'width=960'); }

  /* The app keeps a second copy of her progress. It is read only if this page's own storage is ever found empty, for instance after the system cleared it. */
  var STATE = 'mlgs-state-v1', kept = '';
  if (shell && shell.kept) try { if (localStorage.getItem(STATE) === null) { var copy = JSON.parse(shell.kept() || 'null') || {}; Object.keys(copy).forEach(function (k) { localStorage.setItem(k, copy[k]); }); } } catch (e) {}
  function keep() {
    if (shell && shell.keep) try {
      if (localStorage.getItem(STATE) === null) return; var o = {}, i, k, j;
      for (i = 0; i < localStorage.length; i++) { k = localStorage.key(i); if (/^mlgs-/.test(k) && k !== 'mlgs-state-backup') o[k] = localStorage.getItem(k); }
      j = JSON.stringify(o); if (j !== kept) { shell.keep(j); kept = j; }
    } catch (e) {}
  }

  /* Remember every player, so leaving the app can always silence it. */
  var A = window.Audio;
  if (A) { window.Audio = function (src) { var a = src === undefined ? new A() : new A(src); heard.push(a); return a; }; window.Audio.prototype = A.prototype; }
  function hush() { heard.concat(Array.prototype.slice.call(d.querySelectorAll('audio, video'))).forEach(function (a) { try { a.pause(); } catch (e) {} }); if (shell) { tell(); keep(); } }

  function app() { return window.App && typeof window.App.command === 'function' ? window.App : null; }
  function screen() { return (location.hash || '#home').slice(1); }
  function el(id) { var e = d.getElementById(id); return e && !e.hidden && !e.disabled ? e : null; }
  function txt(id) { var e = el(id); return e ? e.textContent.trim() : ''; }
  function press(e) { if (!e || e.disabled) return false; e.click(); return true; }
  function modalOpen() { var b = d.getElementById('modal'); return !!b && !b.hidden; }
  function running() { return screen() !== 'workout' ? null : /^Pause/.test(txt('play')) ? 'play' : /^Pause/.test(txt('main')) ? 'main' : /^Pause/.test(txt('cbtn')) ? 'count' : null; }
  function paused() { return screen() !== 'workout' ? null : /^Resume/.test(txt('main')) ? 'main' : /^Resume/.test(txt('cbtn')) ? 'count' : /^Resume/.test(txt('play')) ? 'play' : null; }
  function primary() {
    var box = modalOpen() ? d.getElementById('modal') : d.getElementById('app'), a = d.activeElement;
    if (a && a !== d.body && box && box.contains(a) && /^(BUTTON|A)$/.test(a.tagName)) return a;
    var all = Array.prototype.filter.call(box.querySelectorAll('.btn.primary:not([disabled]):not(#topnext), [data-af]'), function (b) { return b.offsetParent !== null; });
    return all[0] || null;
  }
  function now() {
    var a = app(), s = null; if (a && typeof a.state === 'function') try { s = a.state(); } catch (e) {}
    var w = screen() === 'workout' || d.documentElement.classList.contains('remoting');      // a workout is open here, or this phone is the remote for one: no moment for a new version
    if (s) return { playing: !!(s.playing || (s.timer && s.timer.running)), title: s.title || '', sub: s.steps ? 'Move ' + s.step + ' of ' + s.steps : '', workout: w };
    var h = d.querySelector('.info h1'), n = d.querySelector('.pbar .num');
    return { playing: !!running(), title: h && screen() === 'workout' ? h.textContent : '', sub: n && screen() === 'workout' ? n.textContent : '', workout: w };
  }
  function byButtons(name) {
    if (name === 'pause') { var r = running(); return r ? press(el(r)) : false; }
    if (name === 'play') { if (running()) return false; var p = paused(); return press(p ? el(p) : primary()); }
    if (name === 'next') return screen() === 'workout' && !modalOpen() ? press(el('next')) : press(primary());
    if (name === 'previous') return screen() === 'workout' ? press(d.querySelector('[data-act="prev"]')) : false;
    if (name === 'again') { if (screen() !== 'workout') return false; if (running()) byButtons('pause'); return press(el('play')); }
    return name === 'ok' ? press(primary()) : false;
  }
  function command(name) {
    if (name === 'back') return back();
    if (name === 'playpause') name = now().playing ? 'pause' : 'play';
    var a = app(), did;
    if (!a) did = byButtons(name);
    else if (name === 'play') did = a.command('resume') || a.command('play') || a.command('ok');
    else did = a.command(name) || (name === 'next' && screen() !== 'workout' && a.command('ok'));
    tell(); return !!did;
  }
  /* True when the page used the press. False only on the main screen with nothing open. */
  function back() {
    if (screen() === 'home' && !modalOpen()) return false;
    d.dispatchEvent(new KeyboardEvent('keydown', { key: 'GoBack', bubbles: true, cancelable: true })); return true;
  }

  /* Tell the TV what is going on, so "Alexa, pause" and "Alexa, play" reach this app in the right state. */
  var last = '', ms = !shell && navigator.mediaSession;
  function tell() {
    var s = now(), j = JSON.stringify(s); if (j === last) return; last = j;
    if (shell && shell.state) try { shell.state(j); } catch (e) {}
    if (ms) try { ms.playbackState = s.playing ? 'playing' : 'paused'; if (window.MediaMetadata) ms.metadata = new window.MediaMetadata({ title: s.title || 'Mom and Lucy', artist: s.sub || 'Mom and Lucy' }); } catch (e) {}
  }
  if (ms) [['play', 'play'], ['pause', 'pause'], ['stop', 'pause'], ['nexttrack', 'next'], ['previoustrack', 'previous'], ['seekbackward', 'again'], ['seekforward', 'next']].forEach(function (p) { try { ms.setActionHandler(p[0], function () { command(p[1]); }); } catch (e) {} });
  window.addEventListener('appstate', tell); window.addEventListener('hashchange', function () { setTimeout(tell, 0); });
  var iv = setInterval(function () { if (app()) { clearInterval(iv); tell(); return; } if (!d.hidden) tell(); }, 500);   // only until window.App exists

  /* Keys in a browser. The TV app catches these before the page and calls command() itself. */
  var KEYS = { MediaPlayPause: 'playpause', MediaPlay: 'play', MediaPause: 'pause', MediaStop: 'pause', MediaFastForward: 'next', MediaTrackNext: 'next', MediaRewind: 'previous', MediaTrackPrevious: 'previous' }, CODES = { 179: 'playpause', 228: 'next', 227: 'previous' };
  window.addEventListener('keydown', function (e) {
    var n = KEYS[e.key] || CODES[e.keyCode];
    if (n) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) command(n); return; }
    if (e.key === 'Enter' && e.repeat) { e.preventDefault(); e.stopImmediatePropagation(); }      // holding OK is one press
  }, true);

  /* The first screen is drawn and OK would work: tell the app this version is alive. If it never hears so, it goes back to the version before. */
  if (shell && shell.alive) {
    var look = setInterval(function () {
      var box = d.getElementById('app'); if (!app() || !box || box.querySelector('.boot') || !box.querySelector('button')) return; clearInterval(look);
      if (window.Store && window.Store.onSave) window.Store.onSave(keep); keep();
      requestAnimationFrame(function () { requestAnimationFrame(function () { try { shell.alive(); } catch (e) {} }); });
    }, 200);
  }
  /* The small line at the foot of Settings. It says "up to date" only when a check has really come through. */
  function version(name) {
    var t = 'Version ' + name, a = {}, MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    if (!shell || !shell.about) return t; try { a = JSON.parse(shell.about()); } catch (e) {} var on = new Date(a.checked || 0);
    return t + ({ ready: '. New version ready, it opens next time', coming: '. A new version is on its way', room: '. No room here for the new version', app: '. The newest one needs the app installed again', bad: '. The newest one did not start here, so this one stayed',
      same: Date.now() - on < 7 * 86400000 ? ', up to date' : ', last checked ' + MON[on.getMonth()] + ' ' + on.getDate() }[a.state] || ', not checked for a newer one yet');
  }

  window.TV = { version: version, command: command, back: back, hush: hush, state: now, shell: !!shell, tv: onTv };
})();

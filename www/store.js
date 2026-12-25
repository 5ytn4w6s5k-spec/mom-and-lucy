/* Saving and loading. One shared record keeps the phone and the TV in step; the browser's own storage is the fallback.
   In the app on her phone and TV there is no shared record: there the paired phone and TV hand each other the save (remote.js), and the rules for joining two saves are here.
   Nothing here ever puts one save over another: two saves are always joined, so a finished workout is never lost. */
(function (root) {
  'use strict';
  var KEY = 'mlgs-state-v1';      // browser storage key
  var DOC = 'state/main';         // shared record path
  var AT = 'mlgs-saved-at', BACKUP = 'mlgs-state-backup';      // when this device last saved, and the save that was last replaced
  var ref = null, realRead = false, seen = null, queue = Promise.resolve(), tellPage = null, heard = [], inApp = !!root.MomNative, localOk = true, again = 0, againT = null;

  function clone(x) { return JSON.parse(JSON.stringify(x)); }
  function readLocal() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }
  function writeLocal(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch (e) { return false; /* storage may be missing */ } }

  /* "Reset all progress" leaves its own time in the save as `reset`. The cleaning of a save must let it through. */
  function keepReset(P) {
    if (!P || P.keepsReset) return P; var clean = P.sanitize;
    P.sanitize = function (raw) { var s = clean(raw), r = raw && typeof raw === 'object' ? Math.floor(+raw.reset) : 0; if (r > 0 && r < 1e14) s.reset = r; return s; };
    P.keepsReset = true; return P;
  }
  keepReset(root.Program);

  /* init(onState): onState(rawState or null, source) fires for the local copy, then for every shared change, however late the first one comes.
     The promise only says whether the shared record answered within ten seconds. */
  function init(onState) {
    var local = readLocal(); tellPage = onState;
    if (local) onState(local, 'local');
    if (!root.sharedHost || typeof root.sharedHost.use !== 'function') return Promise.resolve(false);
    var on = Promise.resolve().then(function () { return root.sharedHost.use('db'); }).then(function (db) { if (!db) return false; listen(db.doc(DOC), 0); return true; }).catch(function () { return false; });
    return Promise.race([on, new Promise(function (r) { setTimeout(function () { r(false); }, 10000); })]);
  }
  function listen(doc, tries) {
    var stop = null; ref = doc;
    stop = doc.onSnapshot(function (snap) {
      var cached = !!(snap.metadata && snap.metadata.fromCache);
      if (!snap.exists && cached) return;             // not a real answer yet
      if (!cached) realRead = true;                   // an old copy can be shown and joined, but nothing is written until the real one is in
      seen = snap.exists ? clone(snap.data()) : null;
      tellPage(seen, snap.exists ? 'shared' : 'shared-empty');
    }, function () {                                  // stay on the local copy, and try again in a while
      try { if (stop) stop(); } catch (e) { /* already closed */ } if (tries < 20) setTimeout(function () { listen(doc, tries + 1); }, 30000);
    });
  }

  function save(state) {
    var copy = clone(state);
    localOk = writeLocal(copy);
    if (inApp) { stamp(Date.now()); heard.forEach(function (f) { f(); }); }
    push(copy);
  }
  /* What goes to the shared record is always this save joined with the last one seen there. Before a real read has answered nothing is written: the page joins the two when it does. */
  function push(copy) {
    if (!ref || !realRead) return; var P = root.Program, all = seen && P ? merge(P, copy, seen, true) : copy;
    if (seen && P && mark(all) === mark(P.sanitize(seen))) return;      // nothing new to tell
    seen = clone(all); queue = queue.then(function () { return ref.set(all); }).then(function () { again = 0; }, function () {
      if (again++ < 8 && !againT) againT = setTimeout(function () { againT = null; seen = null; var l = readLocal(); if (l) retry(l); }, 20000);
    });
  }
  function retry(l) { queue = queue.then(function () { return ref.get ? ref.get() : null; }).then(function (s) { if (s && s.exists) seen = clone(s.data()); push(l); }, function () { push(l); }); }
  function failing() { return !localOk && !(ref && realRead); }      // neither this device nor the shared record could keep it

  /* ---------- two saves, one garden ---------- */
  function stamp(t) { try { localStorage.setItem(AT, String(Math.round(t))); } catch (e) { /* the session times still tell */ } }
  function savedAt(s) { var t = 0; try { t = +localStorage.getItem(AT) || 0; } catch (e) { /* none */ } return t || (s && s.lastT) || 0; }
  function mine(P) { return keepReset(P).sanitize(readLocal()); }
  /* The same text for the same progress, whatever order it was written in. Counters and settings of one device do not matter. */
  function plain(o) { return Array.isArray(o) ? '[' + o.map(plain).join() + ']' : o && typeof o === 'object' ? '{' + Object.keys(o).sort().map(function (k) { return k + ':' + plain(o[k]); }).join() + '}' : String(o); }
  function mark(s) {
    var c = {}, a = 0xdeadbeef, b = 0x41c6ce57, i, x, t; Object.keys(s).forEach(function (k) { if (!/^(rev|layout|preview)$/.test(k)) c[k] = s[k]; }); t = plain(c);
    for (i = 0; i < t.length; i++) { x = t.charCodeAt(i); a = Math.imul(a ^ x, 2654435761); b = Math.imul(b ^ x, 1597334677); }
    a = Math.imul(a ^ a >>> 16, 2246822507) ^ Math.imul(b ^ b >>> 13, 3266489909); b = Math.imul(b ^ b >>> 16, 2246822507) ^ Math.imul(a ^ a >>> 13, 3266489909); return (b >>> 0).toString(36) + (a >>> 0).toString(36);
  }
  /* A save made before a reset keeps only what she did after it. */
  function cut(P, s, at) {
    if (!at || (s.reset || 0) >= at) return s; var n = P.newState(); function late(x) { return x.t > at; }
    n.sessions = s.sessions.filter(late); n.flowers = s.flowers.filter(late); n.total = n.mobi = n.sessions.length; n.rev = s.rev; n.hasBar = s.hasBar; n.preview = s.preview; n.layout = s.layout; n.reset = at;
    if (n.total) { n.lastT = n.sessions[n.total - 1].t; n.t0 = n.sessions[0].t; n.nextKind = s.nextKind; }
    Object.keys(s.wins).forEach(function (k) { if (s.wins[k] > at) n.wins[k] = s.wins[k]; }); return n;
  }
  /* A reset wins over everything older than it. Then more finished sessions wins; on a tie, the later save. What the other one did meanwhile is added to it, so nothing she did is ever left out. */
  function merge(P, a, b, aLater) {
    keepReset(P); a = P.sanitize(a); b = P.sanitize(b); var reset = Math.max(a.reset || 0, b.reset || 0); a = cut(P, a, reset); b = cut(P, b, reset);
    var aWins = a.total !== b.total ? a.total > b.total : !!aLater, win = aWins ? a : b, lose = aWins ? b : a, out = clone(win);
    function missing(k, most) {
      var have = {}, from = win[k].length >= most ? win[k][0].t : -1; win[k].forEach(function (x) { have[x.t] = 1; });
      var more = lose[k].filter(function (x) { if (have[x.t] || x.t <= from) return false; have[x.t] = 1; return true; });      // a full log drops its oldest lines: those are not missing
      if (more.length) out[k] = win[k].concat(more).map(function (x, i) { return [x, i]; }).sort(function (x, y) { return x[0].t - y[0].t || x[1] - y[1]; }).map(function (x) { return x[0]; });
      return more.length;
    }
    var n = missing('sessions', 400); missing('flowers', 2000); out.total = win.total + n; out.mobi = win.mobi + n;
    if (n && lose.lastT > win.lastT) out.nextKind = lose.nextKind;
    out.lastT = Math.max(a.lastT, b.lastT); if (a.t0 || b.t0) out.t0 = Math.min(a.t0 || Infinity, b.t0 || Infinity);
    Object.keys(lose.wins).forEach(function (k) { out.wins[k] = Math.min(out.wins[k] || Infinity, lose.wins[k]); });
    if (lose.seen) { out.seen = out.seen || {}; Object.keys(lose.seen).forEach(function (k) { if (!(k in out.seen)) out.seen[k] = Math.min(lose.seen[k], out.total); }); }
    if (reset) out.reset = reset;
    out.rev = Math.min(1e9, Math.max(a.rev, b.rev) + 1); return P.sanitize(out);
  }
  /* Puts a joined save in place. The old one is kept first; if that fails, nothing is replaced. */
  function replace(P, s, when) {
    if (ref || !inApp) return false; keepReset(P); var old = readLocal(), next = P.sanitize(s), own = P.sanitize(old); next.layout = own.layout; next.preview = own.preview; next.rev = Math.min(1e9, Math.max(next.rev, own.rev + 1));
    if (old) { try { localStorage.setItem(BACKUP, JSON.stringify({ at: Date.now(), state: old })); } catch (e) { return false; } }
    if (!writeLocal(next)) return false; stamp(when); if (tellPage) tellPage(next, 'linked'); return true;
  }

  root.Store = { init: init, save: save, failing: failing, onSave: function (f) { heard.push(f); }, mine: mine, savedAt: savedAt, mark: mark, merge: merge, replace: replace };
})(window);

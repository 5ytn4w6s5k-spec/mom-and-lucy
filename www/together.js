/* One garden on every screen. Each TV and phone keeps her progress itself; this keeps them all the same through one small shared save online.
   It works like the phone link in remote.js: read the other save, join the two (the rules are in store.js), keep the result here and hand it back.
   Only the installed app can do this: the page itself never touches a network, it asks the app (MomShell.spot), and the answer comes back to Together.answer. */
(function (root) {
  'use strict';
  var shell = root.MomShell || null, ST = root.Store, on = false, busy = false, owed = false, tries = 0, soon = null, last = 0, base = null, wait = null;
  try { on = !!(shell && shell.spot && ST && ST.merge && shell.spotReady()); } catch (e) { on = false; }
  function calm() { try { return !/^(hello|workout|checkin)$/.test(root.App.state().screen); } catch (e) { return false; } }
  function ask() {
    if (!on) return; if (busy || !calm()) { owed = true; return; }
    busy = true; owed = false; clearTimeout(wait); wait = setTimeout(function () { busy = false; }, 40000);
    try { shell.spot('GET', '', ''); } catch (e) { done(); }
  }
  function done() { busy = false; clearTimeout(wait); if (owed) later(1500); }
  function later(ms) { clearTimeout(soon); soon = setTimeout(ask, ms); }
  function hand(s, at, tag) { base = ST.mark(s); shell.spot('PUT', tag, JSON.stringify({ s: JSON.stringify(s), at: Math.round(at) })); }
  /* kind GET or PUT, code 0 = no internet */
  function answer(kind, code, tag, body) {
    var P = root.Program, own, theirs, all, o, a, b;
    if (kind === 'PUT') {
      if (code === 200) { last = Date.now(); tries = 0; } else if (code === 412 && tries++ < 5) owed = true;      // another screen was quicker: read again and join again
      done(); return;
    }
    if (code !== 200) { done(); return; }
    if (!calm()) { owed = true; busy = false; clearTimeout(wait); return; }                                        // a workout began in the meantime: it waits for the end
    own = ST.mine(P); a = ST.savedAt(own);
    try { o = JSON.parse(body); } catch (e) { done(); return; }
    if (!o || typeof o.s !== 'string') { if (own.total || own.reset) { hand(own, a, tag); return; } last = Date.now(); done(); return; }
    try { theirs = P.sanitize(JSON.parse(o.s)); } catch (e) { done(); return; }                                    // not a save we know: leave it alone
    b = +o.at || 0; all = ST.merge(P, own, theirs, a >= b);
    if (ST.mark(all) !== ST.mark(own) && !ST.replace(P, all, Math.max(a, b))) { done(); return; }
    if (ST.mark(all) !== ST.mark(theirs)) { hand(all, Math.max(a, b), tag); return; }
    last = Date.now(); tries = 0; done();
  }
  function line() {
    if (!shell) return ''; if (!on) return 'Progress stays on this device for now'; if (!last) return 'Progress is shared, not matched yet since opening';
    var d = new Date(last), h = d.getHours() % 12 || 12, m = d.getMinutes(); return 'Progress is the same on every screen, matched at ' + h + ':' + (m < 10 ? '0' : '') + m;
  }
  function start() {
    ST.onSave(function () { tries = 0; later(1500); });
    root.addEventListener('appstate', function () { if (owed && !busy && calm()) later(800); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) later(1000); });
    setInterval(function () { if (!document.hidden && calm()) ask(); }, 5 * 60000);
    var first = setInterval(function () { if (!root.App || !root.Program) return; clearInterval(first); ask(); }, 500);
  }
  /* A new device learns the name of her shelf from the app, which asks for it when spotReady is called. It may only come a moment later, or on another day */
  function begin() { if (on || !shell || !shell.spot || !ST || !ST.merge) return; try { on = !!shell.spotReady(); } catch (e) { on = false; } if (on) start(); }
  if (on) start(); else if (shell && shell.spot) document.addEventListener('visibilitychange', function () { if (!document.hidden) begin(); });
  root.Together = { begin: begin, answer: answer, now: ask, line: line, on: function () { return on; } };
})(window);

(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var urlBox = $('url'), frame = $('frame'), home = $('home'), view = $('view'), blocked = $('blocked');
  var SEARCH = 'https://duckduckgo.com/?q=';
  var DEFAULTS = [
    { t: 'DuckDuckGo', u: 'https://duckduckgo.com' },
    { t: 'Wikipedia', u: 'https://wikipedia.org' },
    { t: 'YouTube TV', u: 'https://www.youtube.com/tv' },
    { t: 'Google', u: 'https://www.google.com' },
    { t: 'Reddit', u: 'https://old.reddit.com' },
    { t: 'Hacker News', u: 'https://news.ycombinator.com' }
  ];
  var current = '';
  var MODES = [
    { id: 'frame', label: 'Embedded' },
    { id: 'full', label: 'Full page' },
    { id: 'builtin', label: 'TV browser' }
  ];
  function modeLabel(id) { return MODES.filter(function (m) { return m.id === id; })[0].label; }

  function load(key, def) { try { return JSON.parse(localStorage.getItem(key)) || def; } catch (e) { return def; } }
  function save(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {} }
  var bookmarks = load('jini.bookmarks', DEFAULTS);
  var recent = load('jini.recent', []);
  var defaultMode = load('jini.mode', 'full');
  if (!MODES.some(function (m) { return m.id === defaultMode; })) defaultMode = 'full';

  function toast(msg) {
    var t = $('toast'); t.textContent = msg; t.hidden = false;
    clearTimeout(toast.h); toast.h = setTimeout(function () { t.hidden = true; }, 2500);
  }

  function normalize(input) {
    input = input.trim();
    if (!input) return '';
    if (/^[a-z][a-z0-9+.-]*:\/\//i.test(input)) return input;
    if (/^[^\s]+\.[^\s]{2,}$/.test(input) || /^localhost(:\d+)?/.test(input)) return 'http' + (/^localhost|^\d/.test(input) ? '' : 's') + '://' + input;
    return SEARCH + encodeURIComponent(input);
  }

  function tile(item, parent) {
    var b = document.createElement('button');
    b.className = 'tile';
    b.textContent = item.t || item.u;
    var tag = document.createElement('small');
    tag.textContent = modeLabel(item.m || defaultMode);
    b.appendChild(tag);
    b.onclick = function () { navigate(item.u, item.m); };
    parent.appendChild(b);
  }

  function renderHome() {
    var t = $('tiles'), r = $('recent'); t.innerHTML = ''; r.innerHTML = '';
    bookmarks.forEach(function (b) { tile(b, t); });
    recent.forEach(function (b) { tile(b, r); });
  }

  function showHome() {
    current = ''; frame.src = 'about:blank'; urlBox.value = '';
    view.hidden = true; home.hidden = false; blocked.hidden = true; renderHome();
    focusFirst(home);
  }

  function navigate(input, mode) {
    var url = normalize(input);
    if (!url) return;
    mode = mode || defaultMode;
    recent = [{ t: url.replace(/^https?:\/\/(www\.)?/, '').slice(0, 40), u: url, m: mode }]
      .concat(recent.filter(function (r) { return r.u !== url; })).slice(0, 12);
    save('jini.recent', recent);
    if (mode === 'full') { window.location.href = url; return; }
    if (mode === 'builtin') { launchTvBrowser(url); return; }
    current = url; urlBox.value = url;
    home.hidden = true; view.hidden = false; blocked.hidden = true;
    frame.src = url;
    // Sites sending X-Frame-Options / CSP frame-ancestors never fire a useful load;
    // if nothing loads in a few seconds, offer full-page mode.
    var loaded = false;
    frame.onload = function () { loaded = true; };
    clearTimeout(navigate.h);
    navigate.h = setTimeout(function () { if (!loaded && current === url) blocked.hidden = false; }, 8000);
  }

  // Hand the URL to Samsung's built-in browser. Support varies by model/firmware,
  // so fall back to full-page navigation if the launch is unavailable or fails.
  function launchTvBrowser(url) {
    try {
      var ctl = new tizen.ApplicationControl('http://tizen.org/appcontrol/operation/view', url);
      tizen.application.launchAppControl(ctl, null,
        function () { toast('Opened in TV browser'); },
        function () { toast('TV browser unavailable, opening full page'); window.location.href = url; });
    } catch (e) {
      toast('TV browser unavailable here, opening full page');
      window.location.href = url;
    }
  }

  function cycleMode() {
    var i = MODES.findIndex(function (m) { return m.id === defaultMode; });
    defaultMode = MODES[(i + 1) % MODES.length].id;
    save('jini.mode', defaultMode); updateModeButton(); renderHome();
    toast('Open pages as: ' + modeLabel(defaultMode));
  }
  function updateModeButton() { $('btn-mode').textContent = 'Open as: ' + modeLabel(defaultMode); }

  function fullPage() { if (current) window.location.href = current; else toast('Nothing to open'); }

  function bookmark() {
    var u = current || normalize(urlBox.value);
    if (!u) return toast('Type an address first');
    if (bookmarks.some(function (b) { return b.u === u; })) return toast('Already bookmarked');
    bookmarks.push({ t: u.replace(/^https?:\/\/(www\.)?/, '').slice(0, 40), u: u, m: current ? 'frame' : defaultMode });
    save('jini.bookmarks', bookmarks); toast('Bookmarked');
  }

  function focusFirst(root) { var e = root.querySelector('.tile,.nav'); if (e) e.focus(); }

  // Spatial D-pad navigation for the toolbar and tiles.
  function move(dir) {
    var els = Array.prototype.slice.call(document.querySelectorAll('.nav,.tile')).filter(function (e) { return e.offsetParent; });
    var cur = document.activeElement;
    if (els.indexOf(cur) < 0) { if (els[0]) els[0].focus(); return; }
    var c = cur.getBoundingClientRect(), best = null, bestScore = 1e9;
    els.forEach(function (e) {
      if (e === cur) return;
      var r = e.getBoundingClientRect(), dx = r.left - c.left, dy = r.top - c.top, main, cross;
      if (dir === 'left') { main = -dx; cross = Math.abs(dy); }
      if (dir === 'right') { main = dx; cross = Math.abs(dy); }
      if (dir === 'up') { main = -dy; cross = Math.abs(dx); }
      if (dir === 'down') { main = dy; cross = Math.abs(dx); }
      if (main <= 1) return;
      var score = main + cross * 3;
      if (score < bestScore) { bestScore = score; best = e; }
    });
    if (best) best.focus();
  }

  function goBack() {
    if (document.activeElement === urlBox && urlBox.value && !view.hidden) { urlBox.blur(); focusFirst($('bar')); return; }
    try { frame.contentWindow.history.back(); } catch (e) {
      if (!view.hidden) showHome(); else exitApp();
    }
  }
  function exitApp() { try { tizen.application.getCurrentApplication().exit(); } catch (e) {} }

  var KEYS = { 37: 'left', 38: 'up', 39: 'right', 40: 'down' };
  document.addEventListener('keydown', function (ev) {
    var k = ev.keyCode;
    if (document.activeElement === urlBox && (k === 37 || k === 39)) return; // caret movement
    if (KEYS[k]) { ev.preventDefault(); move(KEYS[k]); }
    else if (k === 10009 || k === 8 && document.activeElement !== urlBox) { ev.preventDefault(); goBack(); } // Return
    else if (k === 403) { bookmark(); }          // Red
    else if (k === 404) { fullPage(); }          // Green
    else if (k === 405) { showHome(); }          // Yellow
    else if (k === 406) { urlBox.focus(); urlBox.select(); } // Blue
  });

  urlBox.addEventListener('keydown', function (ev) { if (ev.keyCode === 13) navigate(urlBox.value); });
  $('btn-go').onclick = function () { navigate(urlBox.value); };
  $('btn-home').onclick = showHome;
  $('btn-back').onclick = function () { try { frame.contentWindow.history.back(); } catch (e) { toast('Back is not available for this page'); } };
  $('btn-fwd').onclick = function () { try { frame.contentWindow.history.forward(); } catch (e) { toast('Forward is not available for this page'); } };
  $('btn-star').onclick = bookmark;
  $('btn-mode').onclick = cycleMode;
  $('btn-full').onclick = fullPage;
  $('btn-open').onclick = fullPage;

  try {
    ['ColorF0Red', 'ColorF1Green', 'ColorF2Yellow', 'ColorF3Blue'].forEach(function (k) { tizen.tvinputdevice.registerKey(k); });
  } catch (e) { /* not running on a TV / emulator without the API */ }

  updateModeButton();
  showHome();
})();

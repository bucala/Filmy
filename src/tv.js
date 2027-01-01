/* Android TV / D-pad support layer.
   Activated ONLY on TV (leanback flag from native, or TV user-agent), so the
   touch experience on phone/tablet is untouched. Provides:
   - spatial (arrow) navigation between focusable elements
   - text-field selection without an IME, explicit OK/click to edit
   - OK/Enter -> click on non-native focusable cards
   - focus trap + auto-focus when a modal/overlay opens, restore on close
   - remote keys forwarded from native: guide -> search, info -> detail,
     menu -> settings
   Focus visibility is handled purely in CSS via :focus-visible + .tv rules. */
import { S } from './state.js';
import { nearestInDirection } from './lib/nav.js';

/* ── Long-press state (Enter held 1.5 s → quick-action overlay) ── */
var _lpCard = null, _lpTimer = null, _lpFired = false;
function clearLp() {
  if (_lpTimer) { clearTimeout(_lpTimer); _lpTimer = null; }
  _lpCard = null; _lpFired = false;
}

var FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),' +
  'textarea:not([disabled]),[tabindex]:not([tabindex="-1"]),[data-id]';

/* Focus selects a text field without opening the IME. Only OK or a pointer
   click starts editing. Remember each field's own input mode and never unlock
   fields that were already read-only. */
var _inputStates = new WeakMap(), _editingInput = null, _inputEnterHeld = false;

function isTextField(el) {
  if (!el) return false;
  var tag = (el.tagName || '').toLowerCase();
  return tag === 'textarea' || (tag === 'input' && /^(text|search|password|email|number|tel|url)$/.test(el.type || 'text'));
}

function prepareInput(el) {
  if (!isTextField(el) || _inputStates.has(el) || el.readOnly) return;
  _inputStates.set(el, { inputMode: el.getAttribute('inputmode') });
  el.readOnly = true;
  el.setAttribute('inputmode', 'none');
  el.classList.add('tv-input-idle');
}

function prepareInputs(root) {
  if (!root || !root.querySelectorAll) return;
  prepareInput(root);
  root.querySelectorAll('input,textarea').forEach(prepareInput);
}

function endInputEdit(refocus) {
  var el = _editingInput;
  if (!el) return false;
  _editingInput = null;
  el.readOnly = true;
  el.setAttribute('inputmode', 'none');
  el.classList.add('tv-input-idle');
  if (refocus && document.contains(el) && isVisible(el)) {
    el.blur();
    focusEl(el);
  }
  return true;
}

function beginInputEdit(el) {
  prepareInput(el);
  var state = _inputStates.get(el);
  if (!state || el.disabled || _editingInput === el) return;
  endInputEdit(false);
  // Refocusing an editable field inside the user gesture lets Android WebView
  // open its keyboard even though the remote had already focused it read-only.
  el.blur();
  _editingInput = el;
  el.readOnly = false;
  if (state.inputMode === null) el.removeAttribute('inputmode');
  else el.setAttribute('inputmode', state.inputMode);
  el.classList.remove('tv-input-idle');
  focusEl(el);
}

function consumeEvent(e) {
  e.preventDefault();
  e.stopImmediatePropagation();
}

function onInputFocus(e) {
  if (!S._tvOn) return;
  var el = e.target;
  var scope = activeScope();
  if ((scope.id && el.closest('#' + scope.id) === scope) ||
      ((scope.id === 'mainSc' || scope.id === 'detSc') && el.closest('#copyDock'))) {
    focusByScope.set(scope, el);
  }
  prepareInput(el);
}

function onInputBlur(e) {
  if (e.target === _editingInput) endInputEdit(false);
  if (e.target === _lpCard) clearLp();
}

function onClick(e) {
  if (!S._tvOn) return;
  // Some WebViews also synthesize a click while OK is held on the new menu.
  if ((_lpFired || _inputEnterHeld) && e.detail === 0) { consumeEvent(e); return; }
  if (isTextField(e.target)) beginInputEdit(e.target);
}

function observeInputs() {
  if (typeof MutationObserver === 'undefined') return;
  var obs = new MutationObserver(function (muts) {
    if (!S._tvOn) return;
    muts.forEach(function (mut) {
      mut.addedNodes.forEach(prepareInputs);
    });
  });
  obs.observe(document.body, { childList: true, subtree: true });
}

/* ── TV detection ── */
function detectTv() {
  if (window.__ANDROID_TV__ === true) return true;
  var ua = navigator.userAgent || '';
  return /\b(Google TV|Android TV|SMART-TV|SmartTV|BRAVIA|AFT[A-Za-z]|CrKey|GoogleTV|Leanback|Web0S|Tizen)\b/i.test(ua);
}

/* ── Element helpers ── */
function isVisible(el) {
  if (el.disabled) return false;
  var box = focusBox(el);
  if (box.getClientRects().length === 0) return false;
  var r = box.getBoundingClientRect();
  return r.width > 0 && r.height > 0;
}

function focusBox(el) {
  return el.closest('.switch') || el;
}

function visibleFocusable(scope) {
  var out = [];
  var dock = document.getElementById('copyDock');
  var roots = (scope.id === 'mainSc' || scope.id === 'detSc') && dock ? [scope, dock] : [scope];
  var list = roots.flatMap(function (root) { return Array.from(root.querySelectorAll(FOCUSABLE)); });
  for (var i = 0; i < list.length; i++) {
    var el = list[i];
    // Treat each movie card as a single focus stop: skip focusable descendants
    // of a [data-id] card (inner play/fav buttons) — OK opens the detail.
    var card = el.closest('[data-id]');
    if (card && card !== el && !el.classList.contains('copy-select')) continue;
    if (!isVisible(el)) continue;
    out.push(el);
  }
  return out;
}

/* Topmost open overlay, else the main screen. */
function activeScope() {
  var dialog = S.openDialog && S.openDialog();
  if (dialog) return dialog;
  var copyOv = document.getElementById('copyOv');
  if (copyOv && !copyOv.classList.contains('hidden')) return copyOv;
  var tvAct = document.getElementById('tvActOv');
  if (tvAct && !tvAct.classList.contains('hidden')) return tvAct;
  var ovs = document.querySelectorAll('.m-ov:not(.hidden), .tr-ov:not(.hidden)');
  if (ovs.length) return ovs[ovs.length - 1];
  var admin = document.getElementById('adminPanelSc');
  if (admin && admin.getClientRects().length) return admin;
  var sett = document.getElementById('settPanel');
  if (sett && !sett.classList.contains('hidden')) return sett;
  var fp = document.getElementById('fpPanel');
  if (fp && fp.classList.contains('open')) return fp;
  var det = document.getElementById('detSc');
  if (det && !det.classList.contains('hidden')) return det;
  var stat = document.getElementById('statSc');
  if (stat && !stat.classList.contains('hidden')) return stat;
  return document.getElementById('mainSc') || document.body;
}

function focusEl(el) {
  if (!el) return;
  try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); }
  try { focusBox(el).scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'auto' }); } catch (e) {}
  // The sticky close button never scrolls its panel, so the tabs below it could stay hidden.
  if (el.id === 'settCloseBtn') document.getElementById('settPanel').scrollTop = 0;
}

/* Opening a screen must not scroll away its header when the first stop is
   already on screen. */
function focusFirst(el) {
  var r = el.getBoundingClientRect();
  if (el.hasAttribute && el.hasAttribute('data-tv-focus') && r.top >= 0 && r.bottom <= window.innerHeight) {
    el.focus({ preventScroll: true });
  } else focusEl(el);
}

/* Segmented toggle rows (.sett-toggle) are a single unit for vertical nav —
   Up/Down should always land on the row's active member and never stop on a
   sibling tab, or a sibling could end up permanently unreachable depending on
   which member last had focus. Left/Right still moves between members. */
function groupOf(el) {
  return el.closest('.sett-toggle');
}

/* Keep only the closest row in a vertical direction, so settings with controls
   aligned to opposite sides are visited one by one instead of being skipped. */
function nearestRow(dir, rect, points) {
  var ahead = points.map(function (p) {
    return { p: p, gap: dir === 'down' ? p.rect.top - rect.top - rect.height : rect.top - p.rect.top - p.rect.height };
  }).filter(function (item) { return item.gap >= -1; });
  if (!ahead.length) return points;
  var first = ahead.reduce(function (a, b) { return b.gap < a.gap ? b : a; }).p.rect;
  return ahead.map(function (item) { return item.p; }).filter(function (p) {
    return p.rect.top < first.top + first.height && p.rect.top + p.rect.height > first.top;
  });
}

/* Pick the nearest focusable element in a direction from the current one. */
function pick(dir, cur, cands) {
  var vertical = (dir === 'up' || dir === 'down');
  var tabs = cur.closest('.sett-tabs');
  var panel = cur.closest('.sett-tab-panel');
  var activeTab = cands.find(function (el) { return el.matches && el.matches('.sett-tab.active'); });
  if (dir === 'down' && cur.id === 'settCloseBtn' && activeTab) return activeTab;
  if (dir === 'up' && tabs) return cands.find(function (el) { return el.id === 'settCloseBtn'; });

  var library = cur.closest('#mlist');
  var settings = cur.closest('#settPanel');
  var curGroup = groupOf(cur);
  var cr = (vertical && curGroup ? curGroup : focusBox(cur)).getBoundingClientRect();
  var cx = cr.left + cr.width / 2, cy = cr.top + cr.height / 2;
  var points = [];
  for (var i = 0; i < cands.length; i++) {
    var el = cands[i];
    if (el === cur) continue;
    var elGroup = groupOf(el);
    if (vertical && elGroup && elGroup === curGroup) continue; // same row — not a vertical target
    var r = (vertical && elGroup ? elGroup : focusBox(el)).getBoundingClientRect();
    var sameLibrary = library && el.closest('#mlist') === library;
    var aligned = vertical
      ? Math.min(cr.left + cr.width, r.left + r.width) > Math.max(cr.left, r.left)
      : Math.min(cr.top + cr.height, r.top + r.height) > Math.max(cr.top, r.top);
    if (!vertical && library && (!sameLibrary || !aligned)) continue;
    if (!vertical && settings && !aligned) continue;
    if (!vertical && tabs && el.closest('.sett-tabs') !== tabs) continue;
    if (dir === 'down' && tabs && !el.closest('.sett-tab-panel')) continue;
    points.push({ x: r.left + r.width / 2, y: r.top + r.height / 2, rect: r,
      el: el, group: elGroup, aligned: aligned, sameColumn: sameLibrary && aligned });
  }
  if (dir === 'up' && panel && activeTab && !points.some(function (p) {
    return p.y < cy - 1 && p.el.closest('.sett-tab-panel') === panel;
  })) return activeTab;
  if (vertical && panel) points = nearestRow(dir, cr, points.filter(function (p) {
    return p.el.closest('.sett-tab-panel') === panel;
  }));
  var winner = dir === 'down' && tabs ? points[0] :
    (vertical && library && nearestInDirection(dir, cx, cy, points.filter(function (p) {
      return p.sameColumn;
    }), cr)) || (!vertical && nearestInDirection(dir, cx, cy, points.filter(function (p) {
      return p.aligned;
    }), cr)) || nearestInDirection(dir, cx, cy, points, cr);
  if (!winner) return null;
  var best = winner.el, bestGroup = winner.group;
  // Entering a toggle group vertically always lands on its active member.
  if (vertical && bestGroup) {
    var onBtn = bestGroup.querySelector('.ttab.on') || bestGroup.querySelector('.ttab');
    if (onBtn && cands.indexOf(onBtn) !== -1) best = onBtn;
  }
  return best;
}

/* Reversing a vertical move returns to where it started; geometry alone can
   pick a different neighbour when rows have different columns. */
var lastMove = null;
function returnTarget(dir, cur, cands) {
  var m = lastMove;
  if (!m || m.to !== cur || !(dir === 'up' && m.dir === 'down' || dir === 'down' && m.dir === 'up')) return null;
  return cands.indexOf(m.from) !== -1 && !groupOf(m.from) ? m.from : null;
}

function onKey(e) {
  if (!S._tvOn) return;
  if (e.isComposing || e.keyCode === 229) return;
  var t = e.target || document.activeElement;
  var tag = (t && t.tagName || '').toLowerCase();
  var editing = isTextField(t) && _editingInput === t;
  var key = e.key;

  if (key === 'Escape') {
    if (endInputEdit(true)) { consumeEvent(e); return; }
    var tvAct = document.getElementById('tvActOv');
    if (tvAct && !tvAct.classList.contains('hidden')) { consumeEvent(e); hideCardActions(); return; }
    clearLp();
    return;
  }

  // Enter on a card: short press → open detail; hold 1.5 s → quick-action menu.
  if (key === 'Enter') {
    // Keep the opening press latched until keyup, even after focus moves to a
    // menu button. Repeats must not activate the newly focused control.
    if (_lpFired || _inputEnterHeld || e.repeat) { consumeEvent(e); return; }
    if (tag === 'input' && t.type === 'checkbox') {
      consumeEvent(e);
      t.click();
      return;
    }
    if (isTextField(t) && !editing && _inputStates.has(t)) {
      consumeEvent(e);
      _inputEnterHeld = true;
      beginInputEdit(t);
      return;
    }
    if (t && t.hasAttribute && t.hasAttribute('data-id') &&
        !t.matches('button,a,input,select,textarea')) {
      consumeEvent(e);
      if (_lpCard !== t) { clearLp(); _lpCard = t; }
      if (!_lpTimer) {
        _lpTimer = setTimeout(function () {
          var card = _lpCard;
          _lpCard = null; _lpTimer = null;
          if (!card || document.activeElement !== card || !document.contains(card) || !isVisible(card)) return;
          _lpFired = true;
          showCardActions(card);
        }, 1500);
      }
      return;
    }
    // Non-native focusable stops (person links, similar-film cards, tag-add)
    // expose role="button" — activate them directly, browsers only do this
    // automatically for real <button>/<a href> elements.
    if (t && t.getAttribute && t.getAttribute('role') === 'button' &&
        !t.matches('button,a[href],input,select,textarea')) {
      consumeEvent(e);
      t.click();
    }
    return;
  }

  if (key !== 'ArrowUp' && key !== 'ArrowDown' && key !== 'ArrowLeft' && key !== 'ArrowRight') return;
  if (editing && (tag === 'textarea' || key === 'ArrowLeft' || key === 'ArrowRight')) return; // caret movement
  if (tag === 'input' && t.type === 'range' && (key === 'ArrowLeft' || key === 'ArrowRight')) return;
  // A closed select is a navigation stop; OK opens its native chooser.
  // Letting every arrow change the closed select would trap the remote there.
  if (_lpCard) clearLp();

  var dir = key === 'ArrowUp' ? 'up' : key === 'ArrowDown' ? 'down' : key === 'ArrowLeft' ? 'left' : 'right';
  var scope = activeScope();

  var cands = visibleFocusable(scope);
  if (!cands.length) return;

  var active = document.activeElement;
  // The nonmodal dock is outside the screen DOM, but belongs to its focus scope.
  var cur = cands.indexOf(active) !== -1 ? active : null;
  if (!cur) { e.preventDefault(); focusEl(cands[0]); return; }

  var next = returnTarget(dir, cur, cands) || pick(dir, cur, cands);
  if (next) { e.preventDefault(); lastMove = { from: cur, to: next, dir: dir }; focusEl(next); }
  else if (scope.id !== 'mainSc' || cur.closest('#mlist')) { e.preventDefault(); }
}

/* ── Focus trap: move focus into a modal when it opens, restore on close ── */
var quickActionOpener = null;
var focusByScope = new WeakMap();
var MODAL_IDS = ['settPanel', 'fpPanel', 'adminPanelSc', 'detSc', 'statSc',
  'trOv', 'mOv', 'matchOv', 'dupOv', 'mapOv', 'timelineOv', 'decadeOv', 'quickAddOv', 'shareOv'];
MODAL_IDS.push('copyOv');

function isOpen(el) {
  if (el.id === 'fpPanel') return el.classList.contains('open');
  if (el.id === 'adminPanelSc') return el.getClientRects().length > 0;
  return !el.classList.contains('hidden');
}

function observeModals() {
  if (typeof MutationObserver === 'undefined') return;
  var obs = new MutationObserver(function (muts) {
    if (!S._tvOn) return;
    for (var i = 0; i < muts.length; i++) {
      var el = muts[i].target;
      var open = isOpen(el);
      if (open && !el._tvOpen) {
        el._tvOpen = true;
        setTimeout(function (node) {
          if (!isOpen(node) || activeScope() !== node) return;
          var stops = visibleFocusable(node);
          var first = stops.find(function (el) { return el.hasAttribute && el.hasAttribute('data-tv-focus'); }) || stops[0];
          if (stops.length && stops.indexOf(document.activeElement) < 0) focusFirst(first);
        }.bind(null, el), 80);
      } else if (!open && el._tvOpen) {
        el._tvOpen = false;
        setTimeout(function () {
          var scope = activeScope();
          var stops = visibleFocusable(scope);
          if (stops.includes(document.activeElement)) return;
          var saved = focusByScope.get(scope);
          var target = stops.includes(saved) ? saved : initialTarget(scope);
          if (target) focusFirst(target);
        }, 40);
      }
    }
  });
  MODAL_IDS.forEach(function (id) {
    var el = document.getElementById(id);
    if (el) obs.observe(el, { attributes: true, attributeFilter: ['class', 'style'] });
  });
}

/* First movie card on the main screen, else first focusable in scope.
   Avoids auto-focusing the search field (which would pop the on-screen IME). */
function initialTarget(scope) {
  if (scope.id === 'mainSc' || scope === document.body) {
    var ml = document.getElementById('mlist');
    if (ml) {
      var card = ml.querySelector('[data-id]');
      if (card && isVisible(card)) return card;
    }
  }
  return visibleFocusable(scope)[0] || null;
}

function applyTvMode() {
  if (S._tvOn) return;
  S._tvOn = true;
  document.documentElement.classList.add('tv', 'low-fx');
  prepareInputs(document);
  setTimeout(function () {
    var f = initialTarget(activeScope());
    if (f) focusEl(f);
  }, 150);
}

/* Called by the native layer once it knows the device is a TV. */
window.__enableTvMode = function () { applyTvMode(); };

/* Back/OK from the TV remote: close the topmost open overlay and report
   whether anything was closed, so native only exits when nothing is open. */
window.__tvBack = function () {
  if (endInputEdit(true)) return true;
  var dialog = S.openDialog && S.openDialog();
  if (dialog) { dialog.close(); return true; }
  var copyOv = document.getElementById('copyOv');
  if (copyOv && !copyOv.classList.contains('hidden')) { S.closeCopyPanel(); return true; }
  var tvAct = document.getElementById('tvActOv');
  if (tvAct && !tvAct.classList.contains('hidden')) { hideCardActions(); return true; }
  var ovs = document.querySelectorAll('.m-ov:not(.hidden), .tr-ov:not(.hidden)');
  if (ovs.length) {
    var top = ovs[ovs.length - 1];
    var closeBtn = top.querySelector('[id$="Close"], [id$="close"], .m-close');
    if (closeBtn) closeBtn.click(); else top.classList.add('hidden');
    return true;
  }
  var admin = document.getElementById('adminPanelSc');
  if (admin && admin.getClientRects().length) { if (S.closeAdmin) S.closeAdmin(); return true; }
  var sett = document.getElementById('settPanel');
  if (sett && !sett.classList.contains('hidden')) { if (S.closeSett) S.closeSett(); return true; }
  var fp = document.getElementById('fpPanel');
  if (fp && fp.classList.contains('open')) { if (S.closeFp) S.closeFp(); return true; }
  var stat = document.getElementById('statSc');
  if (stat && !stat.classList.contains('hidden')) { if (S.closeStat) S.closeStat(); return true; }
  var det = document.getElementById('detSc');
  if (det && !det.classList.contains('hidden')) {
    var back = document.getElementById('btnBack');
    if (back) back.click();
    return true;
  }
  return false;
};

/* Remote keys forwarded from MainActivity (GUIDE/INFO/MENU). */
window.__tvKey = function (name) {
  if (!S._tvOn) applyTvMode();
  if (name === 'guide') {
    var inp = document.getElementById('srchInp');
    if (inp) { focusEl(inp); if (inp.select) inp.select(); }
  } else if (name === 'info') {
    var a = document.activeElement;
    if (a && a.hasAttribute && a.hasAttribute('data-id')) a.click();
    else if (S.curId != null && S.openDet) S.openDet(S.curId);
  } else if (name === 'menu') {
    if (S.openSett) S.openSett();
  }
};

/* ── Quick-action overlay (long-press on card) ── */
function showCardActions(card) {
  var id = parseInt(card.dataset.id, 10);
  var ov = document.getElementById('tvActOv');
  if (!ov) {
    ov = document.createElement('div');
    ov.id = 'tvActOv';
    document.body.appendChild(ov);
  }
  var isFav = S.favs && S.favs.has(id);
  ov.className = 'tv-act-ov';
  ov.innerHTML =
    '<div class="tv-act-menu">' +
    '<button id="tvActPlay" class="tv-act-btn" aria-label="Prehráť">' +
      '<svg viewBox="0 0 24 24" width="32" height="32" fill="currentColor" aria-hidden="true"><polygon points="6,3 20,12 6,21"/></svg>' +
      '<span>Prehráť</span>' +
    '</button>' +
    '<button id="tvActFav" class="tv-act-btn" aria-label="' + (isFav ? 'Odstrániť z obľúbených' : 'Pridať do obľúbených') + '">' +
      (isFav ? S.STAR_ON : S.STAR_OFF) +
      '<span>' + (isFav ? 'Odstrániť' : 'Obľúbené') + '</span>' +
    '</button>' +
    '</div>';
  quickActionOpener = card;
  document.getElementById('tvActPlay').onclick = function () {
    hideCardActions(); if (S.playMovie) S.playMovie(id);
  };
  document.getElementById('tvActFav').onclick = function () {
    if (S.togFav) S.togFav(id, null); hideCardActions();
  };
  ov.addEventListener('click', function (e) {
    if (e.target === ov) hideCardActions();
  }, { once: true });
  setTimeout(function () {
    if (!ov.classList.contains('hidden') && activeScope() === ov) focusEl(document.getElementById('tvActPlay'));
  }, 50);
}

function hideCardActions() {
  var ov = document.getElementById('tvActOv');
  if (!ov) return;
  ov.className = 'tv-act-ov hidden';
  var opener = quickActionOpener;
  quickActionOpener = null;
  if (opener && document.contains(opener) && isVisible(opener)) focusEl(opener);
}

/* Release Enter: short press → click card; long press already handled by timeout. */
function onKeyUp(e) {
  if (!S._tvOn) return;
  var key = e.key;
  if (key === 'Enter') {
    if (_inputEnterHeld) {
      consumeEvent(e);
      _inputEnterHeld = false;
      return;
    }
    var card = _lpCard;
    if (card || _lpFired) consumeEvent(e);
    clearLp();
    if (card && document.activeElement === card && document.contains(card) && isVisible(card)) card.click();
  }
}

S.initTv = function initTv() {
  document.addEventListener('keydown', onKey, true); // capture: run before app handlers
  document.addEventListener('keyup', onKeyUp, true);
  document.addEventListener('focusin', onInputFocus, true);
  document.addEventListener('focusout', onInputBlur, true);
  document.addEventListener('click', onClick, true);
  window.addEventListener('blur', function () {
    clearLp();
    _inputEnterHeld = false;
    endInputEdit(false);
  });
  observeInputs();
  observeModals();
  if (detectTv()) applyTvMode();
  else if (S._tvOn) prepareInputs(document);
};

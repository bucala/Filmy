import { S } from './state.js';
import { esc } from './lib/text.js';
import { buildMovieList } from './lib/copy.js';

S.listMode = false;
S.listSel = new Set();
S.LIST_PROMO_KEY = 'mdb_list_promo_dismissed';
S.listPromoDismissed = localStorage.getItem(S.LIST_PROMO_KEY) === '1';

function isWebOnly() {
  return !window.filmyNative && !window.FilmyCopy && !S._isAndroid && !S._tvOn;
}

function selectionLabel(movie, selected) {
  return (selected ? 'Odstrániť zo zoznamu: ' : 'Pridať do zoznamu: ') + (movie.title || '');
}

function selectionIcon(selected) {
  return '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/>' +
    (selected ? '<path d="m7 12 3 3 7-7"/>' : '') + '</svg>';
}

S.listSelectionHTML = function listSelectionHTML(movie) {
  if (!S.listMode) return '';
  const selected = S.listSel.has(movie.id);
  return `<button class="list-select${selected ? ' selected' : ''}" type="button" aria-pressed="${selected}" aria-label="${esc(selectionLabel(movie, selected))}" title="Pridať do zoznamu">${selectionIcon(selected)}</button>`;
};

S.toggleListCard = function toggleListCard(card) {
  const id = Number(card.dataset.id);
  setListSelected(id, !S.listSel.has(id));
};

function renderDock() {
  const dock = document.getElementById('listDock');
  if (!dock) return;
  dock.classList.toggle('hidden', !S.listMode);
  const title = document.getElementById('listDockTitle');
  if (title) title.textContent = S.listSel.size + ' vybraných filmov';
}

S.toggleListMode = function toggleListMode(force) {
  const next = typeof force === 'boolean' ? force : !S.listMode;
  if (next && S.bulkMode) S.toggleBulkMode();
  if (next && S.copyMode) S.toggleCopyMode(false);
  S.listMode = next;
  if (!next) S.listSel.clear();
  const btn = document.getElementById('btnCreateList');
  if (btn) { btn.setAttribute('aria-pressed', String(next)); btn.classList.toggle('on', next); }
  S.applyFilters();
  renderDock();
  if (next) S.toast('Filmy označ tlačidlom na karte, potom exportuj zoznam.');
};

function setListSelected(id, selected) {
  if (selected) S.listSel.add(id); else S.listSel.delete(id);
  const card = document.querySelector('#mlist [data-id="' + id + '"]');
  if (card) {
    card.classList.toggle('list-sel', selected);
    const button = card.querySelector('.list-select');
    if (button) {
      const movie = S.all.find(movie => movie.id === id) || {};
      button.classList.toggle('selected', selected);
      button.setAttribute('aria-pressed', String(selected));
      button.setAttribute('aria-label', selectionLabel(movie, selected));
      button.innerHTML = selectionIcon(selected);
    }
  }
  renderDock();
}

function renderReviewItems() {
  const movies = S.all.filter(movie => S.listSel.has(movie.id));
  const box = document.getElementById('listReviewItems');
  document.getElementById('listReviewCount').textContent = movies.length + ' filmov';
  box.innerHTML = movies.length ? movies.map(movie =>
    `<li data-id="${movie.id}"><span>${esc(movie.title || '')}${movie.year ? ' (' + esc(movie.year) + ')' : ''}</span><button class="list-review-rm" type="button" aria-label="${esc('Odstrániť: ' + (movie.title || ''))}">✕</button></li>`
  ).join('') : '<li class="copy-preview-empty">Zoznam je prázdny — pridaj filmy nižšie.</li>';
  document.getElementById('listReviewExport').disabled = !movies.length;
}

function renderReviewAddResults(query) {
  const box = document.getElementById('listReviewAddResults');
  const q = (query || '').trim().toLowerCase();
  if (!q) { box.innerHTML = ''; return; }
  const results = S.all.filter(movie => !S.listSel.has(movie.id) && String(movie.title || '').toLowerCase().includes(q)).slice(0, 8);
  box.innerHTML = results.map(movie =>
    `<li data-id="${movie.id}" tabindex="0" role="button">${esc(movie.title || '')}${movie.year ? ' (' + esc(movie.year) + ')' : ''}</li>`
  ).join('');
}

function openListReview() {
  if (!S.listSel.size) { S.toast('Najprv označ filmy, ktoré chceš dať do zoznamu.'); return; }
  document.getElementById('listReviewNameInp').value = 'Zoznam filmov';
  document.getElementById('listReviewAddInp').value = '';
  document.getElementById('listReviewAddResults').innerHTML = '';
  renderReviewItems();
  document.getElementById('listReviewOv').classList.remove('hidden');
}

function closeListReview() {
  document.getElementById('listReviewOv').classList.add('hidden');
}

function confirmExportList() {
  if (!S.listSel.size) { S.toast('Zoznam je prázdny.'); return; }
  const name = (document.getElementById('listReviewNameInp').value || '').trim() || 'Zoznam filmov';
  const movies = S.all.filter(movie => S.listSel.has(movie.id));
  const list = buildMovieList(movies, name);
  const blob = new Blob([JSON.stringify(list, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name.replace(/[\\/:*?"<>|]/g, '_') + '.json';
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1000);
  closeListReview();
  S.toast('Zoznam "' + name + '" exportovaný (' + movies.length + ' filmov).');
}

S.setListPromoDismissed = function setListPromoDismissed(dismissed) {
  S.listPromoDismissed = dismissed;
  localStorage.setItem(S.LIST_PROMO_KEY, dismissed ? '1' : '0');
  const tog = document.getElementById('listPromoTog');
  if (tog) tog.checked = !dismissed;
};

function showListPromo() {
  if (document.getElementById('listPromo')) return;
  const box = document.createElement('div');
  box.id = 'listPromo';
  box.className = 'list-promo';
  box.setAttribute('role', 'status');
  box.innerHTML = '<span>Nové: tlačidlom „Vytvor zoznam“ si uložíš výber filmov a neskôr ho naimportuješ v Kopírovaní.</span>' +
    '<label class="list-promo-chk"><input type="checkbox" id="listPromoChk"> Už nezobrazovať</label>' +
    '<button type="button" class="list-promo-x" aria-label="Zavrieť">✕</button>';
  document.body.appendChild(box);
  requestAnimationFrame(() => box.classList.add('show'));
  let dismissed = false;
  function dismiss() {
    if (dismissed) return;
    dismissed = true;
    box.classList.remove('show');
    setTimeout(() => box.remove(), 250);
  }
  box.querySelector('.list-promo-x').addEventListener('click', dismiss);
  box.querySelector('#listPromoChk').addEventListener('change', e => {
    if (e.target.checked) S.setListPromoDismissed(true);
  });
  setTimeout(dismiss, 3000);
}

document.addEventListener('DOMContentLoaded', () => {
  const promoRow = document.getElementById('listPromoTogWrap');
  if (promoRow) promoRow.style.display = isWebOnly() ? '' : 'none';
  if (isWebOnly() && !S.listPromoDismissed) setTimeout(showListPromo, 1500);

  const btn = document.getElementById('btnCreateList');
  if (btn) btn.addEventListener('click', () => S.toggleListMode());
  const dockExport = document.getElementById('listDockExport');
  if (dockExport) dockExport.addEventListener('click', openListReview);
  const dockExit = document.getElementById('listDockExit');
  if (dockExit) dockExit.addEventListener('click', () => S.toggleListMode(false));
  const promoTog = document.getElementById('listPromoTog');
  if (promoTog) {
    promoTog.checked = !S.listPromoDismissed;
    promoTog.addEventListener('change', e => S.setListPromoDismissed(!e.target.checked));
  }

  document.getElementById('listReviewClose').addEventListener('click', closeListReview);
  document.getElementById('listReviewOv').addEventListener('click', e => { if (e.target.id === 'listReviewOv') closeListReview(); });
  document.getElementById('listReviewExport').addEventListener('click', confirmExportList);
  document.getElementById('listReviewItems').addEventListener('click', e => {
    const rm = e.target.closest('.list-review-rm');
    if (!rm) return;
    const li = rm.closest('[data-id]');
    setListSelected(Number(li.dataset.id), false);
    renderReviewItems();
  });
  const addInp = document.getElementById('listReviewAddInp');
  addInp.addEventListener('input', () => renderReviewAddResults(addInp.value));
  document.getElementById('listReviewAddResults').addEventListener('click', e => {
    const li = e.target.closest('[data-id]');
    if (!li) return;
    setListSelected(Number(li.dataset.id), true);
    addInp.value = '';
    renderReviewAddResults('');
    renderReviewItems();
  });
  document.addEventListener('keydown', e => {
    const overlay = document.getElementById('listReviewOv');
    if (overlay.classList.contains('hidden') || e.key !== 'Escape') return;
    e.preventDefault(); e.stopImmediatePropagation(); closeListReview();
  });

  renderDock();
});

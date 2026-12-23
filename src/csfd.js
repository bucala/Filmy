/* ČSFD matcher: export of films, preview and import of the returned file, undo. */
import { S } from './state.js';
import { applyCsfdChanges, buildCsfdExport, planCsfdUpdate, readCsfdFile, undoCsfdChanges } from './lib/csfd-update.js';
import { csfdName } from './lib/links.js';
import { esc } from './lib/text.js';

const UNDO_KEY = 'mdb_csfd_undo';
const KINDS = {
  new: 'Nové páry', changed: 'Opravené páry', removed: 'Zrušené páry', rating: 'Nové hodnotenie',
  links: 'Odkazy na iné databázy'
};
let scope = 'missing';
let undo = null;

/* 1 film, 2 filmy, 5 filmov */
const plural = (n, one, few, many) => n + ' ' + (n === 1 ? one : n > 1 && n < 5 ? few : many);
const films = n => plural(n, 'film', 'filmy', 'filmov');
const byId = id => document.getElementById(id);

function status(text, type = '') {
  byId('csfdImportSt').textContent = text;
  byId('csfdImportSt').className = 'sett-key-st ' + type;
}

/* ── Export ── */

const EXPORTS = {
  missing: () => S.all.filter(movie => !movie._csfdUrl),
  shown: () => S.filt,
  all: () => S.all
};

S.refreshCsfdPanel = function refreshCsfdPanel() {
  document.querySelectorAll('#csfdScope [data-scope]').forEach(button => {
    const on = button.dataset.scope === scope;
    button.classList.toggle('on', on);
    button.setAttribute('aria-pressed', String(on));
    button.querySelector('b').textContent = EXPORTS[button.dataset.scope]().length;
  });
  byId('csfdOpenMatcher').href = S.csfdMatcherUrl;
  byId('settBtnCsfdUndo').classList.toggle('hidden', !undo);
};

function exportForMatcher() {
  const movies = EXPORTS[scope]();
  if (!movies.length) return S.toast('Vo výbere nie je žiadny film.');
  const data = buildCsfdExport(movies, S.liveCache, movies.length === S.all.length ? 'full' : 'partial');
  const url = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'filmy-pre-parovac-' + data.exportedAt.slice(0, 10) + '.json';
  document.body.appendChild(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  status('Export: ' + films(movies.length) + '. Súbor nahraj do párovača.', 'ok');
}

/** Opens the matcher with this one film already loaded; the data stay in the browser. */
S.csfdMatcherLink = function csfdMatcherLink(movie) {
  return S.csfdMatcherUrl + '#import=' + encodeURIComponent(JSON.stringify(buildCsfdExport([movie], S.liveCache)));
};

/* ── Import ── */

/* "1 film: Ex Machina" or "12 filmov" */
const contents = ({ rows }) => rows.length === 1 ? '1 film: ' + rows[0].title : films(rows.length);

function describe({ movie, kind, set, note }) {
  const percent = pct => pct == null ? 'bez hodnotenia' : pct + '\u00a0%';
  const pair = (link, pct) => link ? esc(csfdName(link)) + ', ' + percent(pct) : 'bez ČSFD';
  if (kind === 'links') return esc(note);
  if (kind === 'rating') return percent(movie._pctCsfd) + ' → ' + percent(set._pctCsfd);
  return pair(movie._csfdUrl, movie._pctCsfd) + ' → ' + pair(set._csfdUrl, set._pctCsfd);
}

const filmLabel = ({ num, title, year }) => `<b>${esc(title)}${year ? ' (' + esc(year) + ')' : ''}</b> <small>#${esc(num)}</small>`;

function changeRow({ change, index }, showWarning) {
  const link = change.set._csfdUrl || change.set._imdbUrl || change.set._rtUrl || change.movie._csfdUrl;
  return `<li><label><input type="checkbox" data-change="${index}"${change.selected ? ' checked' : ''}>
    <span>${filmLabel(change.movie)}<span class="csfd-diff">${describe(change)}</span>${showWarning ? `<span class="csfd-warn">${esc(change.warning)}</span>` : ''}</span></label>
    ${link ? `<a href="${esc(link)}" target="_blank" rel="noopener noreferrer" aria-label="Otvoriť odkaz: ${esc(change.movie.title)}">Otvoriť</a>` : ''}</li>`;
}

function groupHTML(title, count, rows, { open, selectable = true, hint = '' }) {
  const head = `<b>${title}</b> <span class="csfd-count">${count}</span>`;
  return `<section class="csfd-group">
    <div class="csfd-head">${selectable ? `<label><input type="checkbox" class="csfd-all"> ${head}</label>` : `<span>${head}</span>`}
      <button type="button" class="csfd-more" aria-expanded="${open}">${open ? 'Skryť' : 'Zobraziť'}</button></div>
    ${hint ? `<p class="csfd-hint">${hint}</p>` : ''}
    <ul${open ? '' : ' hidden'}>${rows.join('')}</ul></section>`;
}

/** Preview with checkboxes; resolves to the chosen changes, or null when cancelled. */
async function chooseChanges(file, { changes, missing, same }) {
  const numbered = changes.map((change, index) => ({ change, index }));
  const open = changes.length + missing.length <= 30;
  const safe = numbered.filter(({ change }) => !change.warning), risky = numbered.filter(({ change }) => change.warning);
  // One reason for the whole group is said once, above the list.
  const reasons = new Set(risky.map(({ change }) => change.warning));
  const reason = reasons.size === 1 ? ': ' + [...reasons][0] : '';

  const box = document.createElement('div');
  box.className = 'csfd-plan';
  box.innerHTML = [
    ...Object.entries(KINDS).map(([kind, title]) => {
      const items = safe.filter(({ change }) => change.kind === kind);
      return items.length ? groupHTML(title, items.length, items.map(item => changeRow(item, false)), { open }) : '';
    }),
    risky.length ? groupHTML('Skontroluj', risky.length, risky.map(item => changeRow(item, !reason)), {
      open: true, hint: `Neoznačené${reason}. Označ iba to, čo naozaj chceš prepísať.`
    }) : '',
    missing.length ? groupHTML('Vynechané', missing.length, missing.map(row =>
      `<li><span>${filmLabel(row)}<span class="csfd-diff">${esc(row.reason)}</span></span></li>`), { open, selectable: false }) : ''
  ].join('');

  const boxes = root => Array.from(root.querySelectorAll('[data-change]'));
  function refresh(okButton) {
    box.querySelectorAll('.csfd-all').forEach(all => {
      const own = boxes(all.closest('.csfd-group')), checked = own.filter(input => input.checked).length;
      all.checked = checked === own.length;
      all.indeterminate = checked > 0 && checked < own.length;
    });
    const count = boxes(box).filter(input => input.checked).length;
    okButton.disabled = !count;
    okButton.textContent = 'Zapísať ' + plural(count, 'zmenu', 'zmeny', 'zmien');
  }

  const when = file.exportedAt && !isNaN(Date.parse(file.exportedAt)) ? ' z ' + new Date(file.exportedAt).toLocaleDateString('sk') : '';
  const size = file.scope === 'full' ? 'celá databáza' : contents(file);
  const confirmed = await S.contentDialog(box, okButton => {
    box.addEventListener('change', ({ target }) => {
      if (target.matches('.csfd-all')) boxes(target.closest('.csfd-group')).forEach(input => { input.checked = target.checked; });
      refresh(okButton);
    });
    // Enter (OK on the TV remote) must toggle the box, not submit the whole dialog.
    box.addEventListener('keydown', event => {
      if (event.key !== 'Enter' || !event.target.matches('input')) return;
      event.preventDefault();
      event.target.click();
    });
    box.addEventListener('click', ({ target }) => {
      if (!target.matches('.csfd-more')) return;
      const rowsList = target.closest('.csfd-group').querySelector('ul');
      rowsList.hidden = !rowsList.hidden;
      target.textContent = rowsList.hidden ? 'Zobraziť' : 'Skryť';
      target.setAttribute('aria-expanded', String(!rowsList.hidden));
    });
    refresh(okButton);
  }, {
    title: 'Zapísať do databázy?',
    message: `${file.label}${when}, ${size}.${same ? ` Bez zmeny: ${same}.` : ''} Zapíše sa iba to, čo je označené, a nič iné sa pri filmoch nezmení.`
  });
  return confirmed ? boxes(box).filter(input => input.checked).map(input => changes[input.dataset.change]) : null;
}

function storeUndo(value) {
  undo = value;
  try {
    localStorage.removeItem(UNDO_KEY);
    if (value) localStorage.setItem(UNDO_KEY, JSON.stringify(value));
  } catch { /* Storage is full: undo works until the app is closed. */ }
}

S.importCsfdText = async function importCsfdText(content) {
  const file = readCsfdFile(content);
  const library = S.all;
  const plan = planCsfdUpdate(file, library, S.liveCache);
  if (!plan.changes.length) {
    const [first] = plan.missing;
    status(file.label + ', ' + contents(file) + ': nič na zápis.' + (plan.same ? ' Bez zmeny: ' + plan.same + '.' : '') +
      (first ? ' Vynechané: ' + plan.missing.length + ', napríklad ' + first.title + ' (' + first.reason + ').' : ''), first ? 'err' : 'ok');
    return 0;
  }
  const chosen = await chooseChanges(file, plan);
  if (!chosen) { status('Import zrušený, nič sa nezmenilo.'); return 0; }
  // A finished download from GitHub replaces the whole library.
  if (S.all !== library) throw new Error('Databáza sa medzitým načítala z GitHubu. Nahraj súbor ešte raz.');

  const steps = applyCsfdChanges(chosen);
  if (!S.saveMovies()) {
    undoCsfdChanges(steps, library);
    throw new Error('Zmeny sa nepodarilo uložiť, databáza zostala nezmenená.');
  }
  storeUndo({ at: new Date().toISOString(), steps });
  const count = new Set(steps.map(step => step.id)).size;
  status('Zapísané: ' + films(count) + '.', 'ok');
  S.toast('ČSFD import: ' + films(count));
  S.applyFilters();
  S.refreshCsfdPanel();
  S.scheduleAutoPush('csfd-matcher-import');
  return count;
};

async function undoImport() {
  const count = new Set(undo.steps.map(step => step.id)).size;
  const when = new Date(undo.at).toLocaleString('sk', { dateStyle: 'medium', timeStyle: 'short' });
  if (!await S.confirmDialog(`Import ${when}, ${films(count)}. Vrátia sa pôvodné odkazy a hodnotenia; filmy, ktoré si odvtedy zmenil inak, zostanú tak.`,
    { title: 'Vrátiť posledný import ČSFD?', ok: 'Vrátiť' })) return;
  const { restored, kept } = undoCsfdChanges(undo.steps, S.all);
  if (!S.saveMovies()) return status('Zmeny sa nepodarilo uložiť. Uvoľni úložisko a skús to znova.', 'err');
  storeUndo(null);
  status('Import vrátený späť.' + (kept ? ' Medzitým zmenené zostalo: ' + kept + '.' : ''), 'ok');
  if (restored) { S.applyFilters(); S.scheduleAutoPush('csfd-import-undo'); }
  S.refreshCsfdPanel();
}

async function importFile(file) {
  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    // Excel saves "Unicode text" as UTF-16.
    await S.importCsfdText(new TextDecoder(bytes[0] === 0xff && bytes[1] === 0xfe ? 'utf-16le' : 'utf-8').decode(bytes));
  } catch (error) {
    status(error.message, 'err');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  try { undo = JSON.parse(localStorage.getItem(UNDO_KEY)); } catch { undo = null; }
  if (!undo || !Array.isArray(undo.steps)) undo = null;

  byId('csfdScope').addEventListener('click', event => {
    const button = event.target.closest('[data-scope]');
    if (button) { scope = button.dataset.scope; S.refreshCsfdPanel(); }
  });
  byId('settBtnExportCsfd').addEventListener('click', exportForMatcher);
  byId('settBtnImportCsfd').addEventListener('click', () => byId('fileInpCsfd').click());
  byId('settBtnCsfdUndo').addEventListener('click', undoImport);
  byId('fileInpCsfd').addEventListener('change', event => {
    const file = event.target.files[0];
    event.target.value = ''; // the same file can be chosen again
    if (file) importFile(file);
  });
});

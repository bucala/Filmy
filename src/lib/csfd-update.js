/* Exchange with the ČSFD matcher — no DOM, no storage. Unit-tested in test/.
   Reading a file never writes anything: planCsfdUpdate() compares it with the
   library and only the changes passed to applyCsfdChanges() are written. */
import { csfdIdOf, imdbIdOf, isLiveDataOf, movieImdbUrl, movieTmdbId } from './links.js';
import { parseCsfdPercent, parseCsvLine } from './parse.js';

export const CSFD_EXPORT_FORMAT = 'filmy-csfd-export';
export const CSFD_UPDATE_FORMAT = 'filmy-csfd-update';
const FORMAT_VERSION = 1;

/* ── Export for the matcher ── */

/** Only what the matcher needs — never local paths, tags or watch history. */
export function buildCsfdExport(movies, liveCache, scope, now = new Date()) {
  const rows = movies.map(movie => {
    const live = liveCache[movie.id];
    const own = live && isLiveDataOf(movie, live) ? live : null;
    // An IMDb rating read through another film's cached link would only mislead.
    const ratings = [(own || movie._imdbUrl || !live) && movie._pctImdb, own && own.pct].filter(pct => pct > 0);
    return {
      id: movie.id,
      num: movie.num,
      title: movie.title,
      year: movie.year || undefined,
      director: movie.director || undefined,
      cast: movie.cast || undefined,
      duration: movie.duration || undefined,
      tmdbId: movieTmdbId(movie) || undefined,
      csfdUrl: movie._csfdUrl || undefined,
      csfdRating: movie._pctCsfd ?? undefined,
      refRating: ratings.length ? Math.round(ratings.reduce((a, b) => a + b) / ratings.length) : undefined,
      imdbUrl: movieImdbUrl(movie, live) || undefined,
      rtUrl: movie._rtUrl || undefined
    };
  });
  return {
    format: CSFD_EXPORT_FORMAT, version: FORMAT_VERSION, exportedAt: now.toISOString(),
    scope: rows.length === 1 ? 'single' : scope, rows
  };
}

/* ── Reading a file ── */

/** Returns { label, scope, exportedAt, rows }; throws a message for the user when it is not ČSFD data. */
export function readCsfdFile(content) {
  const text = String(content || '').replace(/^\uFEFF/, '').trim();
  if (!text) throw new Error('Súbor je prázdny.');
  const file = /^[[{]/.test(text) ? readJson(text) : readCsv(text);
  const rows = file.rows.map(toRow);
  if (!rows.some(row => row.csfdLink || row.remove || row.imdbUrl || row.rtUrl)) {
    throw new Error('V súbore nie sú žiadne ČSFD údaje.');
  }
  return { ...file, rows, scope: rows.length === 1 ? 'single' : file.scope === 'full' ? 'full' : 'partial' };
}

function readJson(text) {
  let data;
  try { data = JSON.parse(text); }
  catch { throw new Error('Súbor nie je platný JSON, zrejme sa nestiahol celý.'); }

  if (data.format === CSFD_UPDATE_FORMAT) {
    if (data.version > FORMAT_VERSION) throw new Error('Balíček je z novšej verzie párovača. Najprv obnov Filmovú databázu.');
    return { label: 'Aktualizačný balíček', scope: data.scope, exportedAt: data.exportedAt, rows: list(data.rows) };
  }
  if (data.format === CSFD_EXPORT_FORMAT || data.format === 'csfd-matcher-session') {
    throw new Error('Tento súbor patrí do párovača. Nahraj ho tam a sem vlož Balíček pre Filmy, ktorý z neho stiahneš.');
  }
  if (data.format || data.type) throw new Error('Tento súbor neobsahuje ČSFD párovanie.');
  if (Array.isArray(data.movies)) return { label: 'Záloha databázy', scope: 'full', exportedAt: data.exported || data.updated, rows: list(data.movies) };
  return { label: 'Starší export z párovača', rows: list(Array.isArray(data) ? data : data.rows || data.data) };
}

function list(rows) {
  if (!Array.isArray(rows)) throw new Error('V súbore nie je zoznam filmov.');
  return rows.filter(row => row && typeof row === 'object');
}

/* Columns of the app's own CSV (no header) and of the matcher's, in the same order. */
const CSV_COLUMNS = [
  ['num', /^(#|č\.?|poradie|order)/], ['tmdbId', /^tmdb( id)?$/], ['year', /^(rok|year)$/], ['title', /^(n[aá]z[eo]v|title)/],
  ['tmdbUrl', /^tmdb (link|url)$/], ['csfdUrl', /^[čc]sfd( link| url)?$/], ['csfdRating', /hodnotenie|rating|%/]
];

function readCsv(text) {
  const lines = text.split(/\r?\n/).filter(line => line.trim());
  const count = char => lines[0].split(char).length;
  const cells = lines.map(line => parseCsvLine(line, count(';') > count(',') ? ';' : ',').map(cell => cell.trim()));
  const header = cells[0].map(cell => cell.toLowerCase());
  const hasHeader = !/^\d+$/.test(header[0]) && CSV_COLUMNS.filter(([, name]) => header.some(cell => name.test(cell))).length >= 3;
  const at = CSV_COLUMNS.map(([, name], index) => hasHeader ? header.findIndex(cell => name.test(cell)) : index);
  const rows = (hasHeader ? cells.slice(1) : cells).map(line => {
    const row = Object.fromEntries(CSV_COLUMNS.map(([key], index) => [key, line[at[index]] || '']));
    // Shifted columns must never reach the library.
    const readable = /^\d*$/.test(row.num) && /^\d*$/.test(row.tmdbId) && /^(\d{4})?$/.test(row.year);
    return readable ? row : { title: line.join(', ').slice(0, 60), unreadable: true };
  });
  if (rows.every(row => row.unreadable)) throw new Error('CSV nemá očakávané stĺpce: #, TMDB ID, rok, názov, TMDB odkaz, ČSFD odkaz, hodnotenie.');
  return { label: hasHeader ? 'CSV z párovača' : 'CSV z Filmy', rows };
}

function pick(item, ...keys) {
  for (const key of keys) if (item[key] != null && item[key] !== '') return String(item[key]).trim();
  return '';
}

function toRow(item) {
  const row = {
    id: Number(item.id) || 0,
    num: Number(pick(item, 'num', 'orderNumber', 'rowNumber')) || 0,
    tmdbId: pick(item, 'tmdbId', 'tmdbID', 'tmdb_id'),
    title: pick(item, 'title', 'nazov', 'Názov', 'Názov filmu'),
    year: parseInt(pick(item, 'year', 'rok', 'Rok'), 10) || 0,
    csfdLink: pick(item, 'csfdUrl', 'csfdLink', '_csfdUrl', 'ČSFD Link'),
    csfdRating: parseCsfdPercent(pick(item, 'csfdRating', '_pctCsfd', 'ČSFD Hodnotenie', 'ČSFD %')),
    remove: item.remove === true,
    unreadable: item.unreadable === true,
    imdbUrl: imdbIdOf(item.imdbUrl) && item.imdbUrl,
    rtUrl: /^https:\/\/www\.rottentomatoes\.com\/m\/[\w-]+\/?$/.test(item.rtUrl) && item.rtUrl
  };
  // Only a package says what its values replace; older files do not.
  if (typeof item.previousCsfdUrl === 'string') {
    row.previous = { csfd: csfdIdOf(item.previousCsfdUrl), rating: parseCsfdPercent(item.previousCsfdRating) };
  }
  if (typeof item.previousImdbUrl === 'string') row.previousImdb = imdbIdOf(item.previousImdbUrl);
  return row;
}

/* ── Comparing with the library ── */

const plain = title => String(title || '').toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const isSameTitle = (row, movie) => !!row.title && plain(row.title) === plain(movie.title) &&
  (!row.year || !movie.year || row.year === Number(movie.year));

/** The movie a row belongs to. A number alone is not proof: the library may have been
    renumbered, and some films are stored twice under one TMDB number. */
function findMovie(row, movies, used) {
  const numbered = movies.find(movie => row.id ? Number(movie.id) === row.id : row.num && Number(movie.num) === row.num);
  const tmdbId = numbered ? movieTmdbId(numbered) : '';
  const isFree = movie => !used.has(movie);
  if (numbered && isFree(numbered) && (row.tmdbId && tmdbId ? row.tmdbId === tmdbId : isSameTitle(row, numbered))) return { movie: numbered };

  const copies = row.tmdbId ? movies.filter(movie => movieTmdbId(movie) === row.tmdbId) : [];
  const free = copies.filter(isFree);
  if (free.length) return { movie: free.find(copy => isSameTitle(row, copy)) || free[0] };
  if (copies.length || (numbered && !isFree(numbered))) return { reason: 'film je v súbore viackrát' };

  if (numbered && isSameTitle(row, numbered)) return { movie: numbered, warning: 'film má vo Filmy iné TMDB číslo' };
  return { reason: numbered ? 'pod týmto číslom je iný film (' + numbered.title + ')' : 'film nie je v databáze' };
}

/**
 * What the file would change:
 * - changes: { movie, kind, set, note, warning, selected }; `set` holds new values of
 *   movie fields, undefined removes the field. A change with a warning would overwrite
 *   something the file did not know about, so it starts unselected.
 * - missing: rows that cannot be used, with the reason
 * - same: how many rows already match
 */
export function planCsfdUpdate(file, movies, liveCache = {}) {
  const changes = [], missing = [], used = new Set();
  let same = 0;

  for (const row of file.rows) {
    const { movie, warning, reason } = row.unreadable ? { reason: 'riadok má posunuté stĺpce' }
      : row.csfdLink && !csfdIdOf(row.csfdLink) ? { reason: 'odkaz nevedie na film na ČSFD' }
      : findMovie(row, movies, used);
    if (!movie) {
      missing.push({ num: row.num || row.id, title: row.title || 'Film bez názvu', year: row.year, reason });
      continue;
    }
    used.add(movie);
    const found = [pairChange(row, movie), linkChange(row, movie, liveCache[movie.id])].filter(Boolean);
    if (!found.length) same++;
    for (const change of found) {
      change.warning = warning || change.warning || '';
      changes.push({ ...change, movie, selected: !change.warning });
    }
  }
  return { changes, missing, same };
}

/** ČSFD link and rating. No pair in the file means "leave it", never "delete it". */
function pairChange(row, movie) {
  const { previous } = row;
  const now = csfdIdOf(movie._csfdUrl), next = csfdIdOf(row.csfdLink), rating = movie._pctCsfd ?? null;
  const warn = (current, expected) => previous
    ? current !== expected && 'vo Filmy sa medzitým zmenil'
    : !!current && 'starší súbor o terajšom údaji nevie';

  if (row.remove) {
    if (!movie._csfdUrl) return null;
    return { kind: 'removed', set: { _csfdUrl: undefined, _pctCsfd: undefined }, warning: warn(now, previous && previous.csfd) };
  }
  // In a package an untouched pair only accompanies new IMDb or Rotten Tomatoes links.
  const isSamePair = previous && next === previous.csfd;
  if (!next || (isSamePair && row.csfdRating === previous.rating)) return null;
  if (next === now) {
    if (row.csfdRating == null || row.csfdRating === rating) return null;
    return { kind: 'rating', set: { _pctCsfd: row.csfdRating }, warning: warn(rating, previous && previous.rating) };
  }
  if (isSamePair) return null; // a fresh rating of a pair that is no longer used
  return {
    kind: movie._csfdUrl ? 'changed' : 'new',
    // The old percentage belongs to the old pair, so it never survives a new link.
    set: { _csfdUrl: row.csfdLink.replace(/^http:/, 'https:'), _pctCsfd: row.csfdRating ?? undefined },
    warning: warn(now, previous && previous.csfd)
  };
}

/** IMDb and Rotten Tomatoes links, and a missing TMDB number. */
function linkChange(row, movie, live) {
  const set = {}, notes = [];
  let warning = '';
  const next = imdbIdOf(row.imdbUrl);
  const now = imdbIdOf(movieImdbUrl(movie, live));
  if (next && next !== now) {
    set._imdbUrl = row.imdbUrl;
    const replaced = now || imdbIdOf(live && live.imdbUrl);
    if (now && now !== row.previousImdb) warning = 'vo Filmy je iný IMDb odkaz';
    // The stored IMDb rating was read through the link being replaced.
    if (replaced && replaced !== next && movie._pctImdb != null) {
      set._pctImdb = undefined;
      notes.push('oprava IMDb, hodnotenie iného filmu (' + movie._pctImdb + ' %) sa odstráni');
    } else notes.push(replaced && replaced !== next ? 'oprava IMDb' : 'IMDb');
  }
  if (row.rtUrl && row.rtUrl !== movie._rtUrl) { set._rtUrl = row.rtUrl; notes.push('Rotten Tomatoes'); }
  if (/^\d+$/.test(row.tmdbId) && !movieTmdbId(movie)) { set.tmdbId = Number(row.tmdbId); notes.push('TMDB'); }
  return notes.length ? { kind: 'links', set, note: notes.join(', '), warning } : null;
}

/* ── Writing and undoing ── */

/** Writes the chosen changes and returns the steps needed to undo them.
    A field missing from `before` did not exist; null is a stored value. */
export function applyCsfdChanges(changes) {
  return changes.map(({ movie, set }) => {
    const before = {}, after = {};
    for (const [field, value] of Object.entries(set)) {
      if (field in movie) before[field] = movie[field];
      if (value == null) delete movie[field];
      else movie[field] = value;
      after[field] = value ?? null;
    }
    return { id: movie.id, title: movie.title, before, after };
  });
}

/** Puts the original values back, except in movies that have been changed since. */
export function undoCsfdChanges(steps, movies) {
  const byId = new Map(movies.map(movie => [movie.id, movie]));
  let restored = 0;
  for (const { id, title, before, after } of steps) {
    const movie = byId.get(id);
    if (!movie || movie.title !== title || Object.keys(after).some(field => (movie[field] ?? null) !== after[field])) continue;
    for (const field of Object.keys(after)) {
      if (field in before) movie[field] = before[field];
      else delete movie[field];
    }
    restored++;
  }
  return { restored, kept: steps.length - restored };
}

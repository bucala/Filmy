import { describe, expect, it } from 'vitest';
import { applyCsfdChanges, buildCsfdExport, planCsfdUpdate, readCsfdFile, undoCsfdChanges } from '../src/lib/csfd-update.js';

const csfd = slug => 'https://www.csfd.cz/film/' + slug + '/';
const imdb = id => 'https://www.imdb.com/title/' + id + '/';
const tmdb = id => 'https://www.themoviedb.org/movie/' + id;

/* A small library with the real troublemakers: a wrong pair, one film stored
   twice under a single TMDB number, and private fields that must stay put. */
const library = () => [
  { id: 1, num: 1, title: 'Minority Report', year: 2002, tmdbId: 180, _localPath: 'W:\\Movies\\a.mkv' },
  { id: 245, num: 245, title: 'Minority Report', year: 2002, tmdbId: 180, _csfdUrl: csfd('8647-minority-report'), _pctCsfd: 82 },
  { id: 697, num: 697, title: 'Ex Machina', year: 2015, tmdbId: 264660, _csfdUrl: csfd('372802-poslove'), _pctCsfd: 48, _imdbUrl: null, _pctImdb: 77, _tags: ['scifi'] },
  { id: 3, num: 3, title: 'Vetřelec, vůně strachu', year: 1979, tmdbId: 348, _csfdUrl: csfd('1-vetrelec'), _pctCsfd: 90 }
];
const pack = (...rows) => ({ format: 'filmy-csfd-update', version: 1, exportedAt: '2026-12-23T10:00:00.000Z', scope: 'partial', checked: 4, rows });
const machina = {
  id: 697, num: 697, tmdbId: '264660', title: 'Ex Machina', year: '2015',
  csfdUrl: csfd('342222-ex-machina'), csfdRating: 77, previousCsfdUrl: csfd('372802-poslove'), previousCsfdRating: 48
};
const plan = (data, movies = library(), live = {}) =>
  planCsfdUpdate(readCsfdFile(typeof data === 'string' ? data : JSON.stringify(data)), movies, live);
const brief = ({ changes }) => changes.map(c => [c.movie.id, c.kind, c.selected]);

describe('recognizing the file', () => {
  it('names a package and its scope', () => {
    expect(readCsfdFile(JSON.stringify(pack(machina)))).toMatchObject({ label: 'Aktualizačný balíček', scope: 'single', exportedAt: '2026-12-23T10:00:00.000Z' });
    expect(readCsfdFile(JSON.stringify(pack(machina, machina)))).toMatchObject({ scope: 'partial' });
    expect(readCsfdFile(JSON.stringify({ ...pack(machina, machina), scope: 'full' }))).toMatchObject({ scope: 'full' });
    expect(readCsfdFile(JSON.stringify({ version: '7.0.0', exported: 'x', movies: library() }))).toMatchObject({ label: 'Záloha databázy', scope: 'full' });
  });

  it.each([
    ['', 'prázdny'],
    ['{"format":', 'platný JSON'],
    ['{"format":"filmy-settings","settings":{}}', 'neobsahuje ČSFD'],
    ['{"type":"filmy-movie-list","movies":[]}', 'neobsahuje ČSFD'],
    ['{"format":"filmy-csfd-export","rows":[]}', 'patrí do párovača'],
    ['{"format":"csfd-matcher-session","rows":[]}', 'patrí do párovača'],
    ['{"format":"filmy-csfd-update","version":2,"rows":[]}', 'novšej verzie'],
    ['{"version":2,"liveCache":{}}', 'zoznam filmov'],
    ['{"movies":[{"num":1,"title":"A"}]}', 'žiadne ČSFD údaje'],
    ['toto nie je csv', 'očakávané stĺpce']
  ])('explains why %s cannot be used', (content, message) => {
    expect(() => readCsfdFile(content)).toThrow(message);
  });
});

describe('update package', () => {
  it('replaces a wrong pair and touches nothing else', () => {
    const movies = library(), before = structuredClone(movies);
    const { changes, missing, same } = plan(pack(machina), movies);
    expect([changes.length, missing.length, same]).toEqual([1, 0, 0]);
    expect(movies).toEqual(before); // comparing never writes

    applyCsfdChanges(changes);
    expect(movies).toEqual(before.map(m => m.id === 697 ? { ...m, _csfdUrl: machina.csfdUrl, _pctCsfd: 77 } : m));
  });

  it('writes to the right copy of a film stored twice', () => {
    const row = { id: 1, num: 1, tmdbId: '180', title: 'Minority Report', year: '2002', csfdUrl: csfd('8647-minority-report'), csfdRating: 82, previousCsfdUrl: '', previousCsfdRating: null };
    expect(brief(plan(pack(row)))).toEqual([[1, 'new', true]]);
  });

  it('follows a renumbered film by its TMDB number, not by the old position', () => {
    const movies = library().map(m => ({ ...m, id: m.id + 1000, num: m.num + 1000 }));
    movies.push({ id: 697, num: 697, title: 'Iný film', year: 2020, tmdbId: 1 });
    expect(brief(plan(pack(machina), movies))).toEqual([[1697, 'changed', true]]);
  });

  it('never writes to another film that took over the number', () => {
    const movies = [{ id: 697, num: 697, title: 'Iný film', year: 2020, tmdbId: 1 }];
    const { changes, missing } = plan(pack(machina), movies);
    expect(changes).toEqual([]);
    expect(missing[0]).toMatchObject({ num: 697, title: 'Ex Machina', reason: 'pod týmto číslom je iný film (Iný film)' });
    expect(plan(pack(machina), []).missing[0].reason).toBe('film nie je v databáze');
  });

  it('leaves a value changed in the meantime unselected', () => {
    const movies = library();
    movies[2]._csfdUrl = csfd('999-moja-oprava');
    const [change] = plan(pack(machina), movies).changes;
    expect(change).toMatchObject({ kind: 'changed', selected: false, warning: 'vo Filmy sa medzitým zmenil' });

    const retitled = library();
    retitled[2].tmdbId = 5;
    expect(plan(pack(machina), retitled).changes[0]).toMatchObject({ selected: false, warning: 'film má vo Filmy iné TMDB číslo' });
  });

  it('is empty the second time', () => {
    const movies = library();
    applyCsfdChanges(plan(pack(machina), movies).changes);
    expect(plan(pack(machina), movies)).toMatchObject({ changes: [], missing: [], same: 1 });
  });

  it('removes a pair only when told so', () => {
    const movies = library();
    const gone = { ...machina, csfdUrl: '', csfdRating: null };
    expect(plan(pack({ ...gone, imdbUrl: imdb('tt0470752') }), movies).changes.map(c => c.kind)).toEqual(['links']);
    const removal = plan(pack({ ...gone, remove: true }), movies).changes;
    expect(brief({ changes: removal })).toEqual([[697, 'removed', true]]);
    applyCsfdChanges(removal);
    expect(movies[2]).toEqual({ id: 697, num: 697, title: 'Ex Machina', year: 2015, tmdbId: 264660, _imdbUrl: null, _pctImdb: 77, _tags: ['scifi'] });
    expect(plan(pack({ ...gone, remove: true }), movies)).toMatchObject({ changes: [], same: 1 });
  });

  it('updates the rating alone and never keeps the old rating on a new link', () => {
    const rating = { ...machina, csfdUrl: machina.previousCsfdUrl, csfdRating: 50 };
    expect(plan(pack(rating)).changes[0]).toMatchObject({ kind: 'rating', set: { _pctCsfd: 50 }, selected: true });

    const movies = library();
    applyCsfdChanges(plan(pack({ ...machina, csfdRating: null }), movies).changes);
    expect(movies[2]).not.toHaveProperty('_pctCsfd');
  });

  it('ignores the pair in a row that only brings other links', () => {
    const movies = library();
    movies[2]._csfdUrl = csfd('342222-ex-machina');
    const row = { ...machina, csfdUrl: machina.previousCsfdUrl, csfdRating: 48, rtUrl: 'https://www.rottentomatoes.com/m/ex_machina' };
    expect(plan(pack(row), movies).changes.map(c => [c.kind, c.note])).toEqual([['links', 'Rotten Tomatoes']]);
  });

  it('does not accept a dangerous or foreign link', () => {
    const { changes, missing } = plan(pack({ ...machina, csfdUrl: 'javascript:alert(1)' }, { ...machina, csfdUrl: '', imdbUrl: 'javascript:alert(1)', rtUrl: 'https://evil.example/m/x' }));
    expect(changes).toEqual([]);
    expect(missing[0].reason).toBe('odkaz nevedie na film na ČSFD');
  });
});

describe('IMDb and Rotten Tomatoes links', () => {
  const row = { ...machina, csfdUrl: machina.previousCsfdUrl, csfdRating: 48, imdbUrl: imdb('tt0470752'), previousImdbUrl: '' };
  const live = (tmdbId, imdbId) => ({ 697: { tmdbUrl: tmdb(tmdbId), imdbUrl: imdb(imdbId), pct: 60 } });

  it('adds a missing link and keeps the IMDb rating', () => {
    expect(plan(pack(row)).changes).toMatchObject([{ kind: 'links', set: { _imdbUrl: imdb('tt0470752') }, note: 'IMDb', selected: true }]);
    expect(plan(pack(row)).changes[0].set).not.toHaveProperty('_pctImdb');
  });

  it('drops the IMDb rating read from another film', () => {
    const [change] = plan(pack(row), library(), live(1, 'tt9999999')).changes;
    expect(change).toMatchObject({ set: { _imdbUrl: imdb('tt0470752'), _pctImdb: undefined }, selected: true });
    expect(change.note).toContain('77 %');
  });

  it('is silent when Filmy already shows the same link', () => {
    expect(plan(pack(row), library(), live(264660, 'tt0470752'))).toMatchObject({ changes: [], same: 1 });
  });

  it('asks before replacing a link the matcher did not know about', () => {
    const cached = live(264660, 'tt1111111');
    expect(plan(pack(row), library(), cached).changes[0]).toMatchObject({ selected: false, warning: 'vo Filmy je iný IMDb odkaz' });
    expect(plan(pack({ ...row, previousImdbUrl: imdb('tt1111111') }), library(), cached).changes[0]).toMatchObject({ selected: true });
  });
});

describe('older files', () => {
  const csv = '\uFEFF#,TMDb ID,Rok,Názov,TMDb Link,ČSFD Link,ČSFD Hodnotenie\r\n' +
    '1,180,2002,Minority Report,' + tmdb(180) + ',' + csfd('8647-minority-report') + ',82%\r\n' +
    '697,264660,2015,Ex Machina,' + tmdb(264660) + ',' + csfd('342222-ex-machina') + ',77%\r\n' +
    '3,348,1979,"Vetřelec, vůně strachu",' + tmdb(348) + ',' + csfd('1-vetrelec') + ',90%';

  it('fills what is missing and leaves overwriting to the user', () => {
    const result = plan(csv);
    expect(brief(result)).toEqual([[1, 'new', true], [697, 'changed', false]]);
    expect(result.same).toBe(1);
    expect(readCsfdFile(csv)).toMatchObject({ label: 'CSV z párovača', scope: 'partial' });
  });

  it('reads the app\'s own CSV, the JSON of the previous matcher and a backup', () => {
    const own = '\uFEFF1,180,2002,Minority Report,' + tmdb(180) + ',' + csfd('8647-minority-report') + ',82%\n3,348,1979,Vetřelec  vůně strachu,,,\n';
    expect(readCsfdFile(own).label).toBe('CSV z Filmy');
    const json = [{ orderNumber: '1', tmdbId: '180', year: '2002', title: 'Minority Report', tmdbLink: tmdb(180), csfdLink: csfd('8647-minority-report'), csfdRating: '82%', status: 'matched' }];
    const backup = { exported: '2026-01-01', movies: library().map(m => m.id === 1 ? { ...m, _csfdUrl: csfd('8647-minority-report'), _pctCsfd: 82 } : m) };
    for (const file of [own, json, { rows: json }, backup]) expect(brief(plan(file))).toEqual([[1, 'new', true]]);
  });

  it('fills a missing TMDB number, as before', () => {
    const movies = library();
    delete movies[0].tmdbId;
    applyCsfdChanges(plan(csv, movies).changes.filter(c => c.selected));
    expect(movies[0].tmdbId).toBe(180);
  });

  it('reports rows with shifted columns instead of importing them', () => {
    const { missing } = plan(csv + '\r\nx,Film, s čiarkou,2002,' + csfd('5-film') + ',1%');
    expect(missing).toHaveLength(1);
    expect(missing[0].reason).toBe('riadok má posunuté stĺpce');
  });

  it('uses a row only once', () => {
    const line = csv.split('\r\n')[1];
    expect(plan([csv.split('\r\n')[0], line, line].join('\n'))).toMatchObject({
      changes: [{ movie: { id: 1 } }], same: 1, missing: []
    });
    expect(plan([csv.split('\r\n')[0], line, line, line].join('\n')).missing[0].reason).toBe('film je v súbore viackrát');
  });
});

describe('undo', () => {
  it('restores the library exactly', () => {
    const movies = library(), before = structuredClone(movies);
    const row = { ...machina, imdbUrl: imdb('tt0470752'), previousImdbUrl: '', rtUrl: 'https://www.rottentomatoes.com/m/ex_machina' };
    const steps = JSON.parse(JSON.stringify(applyCsfdChanges(plan(pack(row), movies, { 697: { tmdbUrl: tmdb(1), imdbUrl: imdb('tt5') } }).changes)));
    expect(movies).not.toEqual(before);
    expect(undoCsfdChanges(steps, movies)).toEqual({ restored: 2, kept: 0 });
    expect(movies).toEqual(before);
  });

  it('keeps later edits and never writes into another film', () => {
    const movies = library();
    const steps = applyCsfdChanges(plan(pack(machina), movies).changes);
    movies[2]._pctCsfd = 79;
    expect(undoCsfdChanges(steps, movies)).toEqual({ restored: 0, kept: 1 });
    expect(movies[2]).toMatchObject({ _csfdUrl: machina.csfdUrl, _pctCsfd: 79 });

    const removal = [{ id: 697, title: 'Ex Machina', before: { _csfdUrl: csfd('372802-poslove') }, after: { _csfdUrl: null } }];
    const replaced = [{ id: 697, title: 'Iný film' }];
    expect(undoCsfdChanges(removal, replaced)).toEqual({ restored: 0, kept: 1 });
    expect(replaced).toEqual([{ id: 697, title: 'Iný film' }]);
  });
});

describe('export for the matcher', () => {
  it('contains what pairing needs and nothing private', () => {
    const live = { 697: { tmdbUrl: tmdb(264660), imdbUrl: imdb('tt0470752'), pct: 75 } };
    const file = buildCsfdExport(library(), live, 'full', new Date('2026-12-23T10:00:00Z'));
    expect(file).toMatchObject({ format: 'filmy-csfd-export', version: 1, exportedAt: '2026-12-23T10:00:00.000Z', scope: 'full' });
    expect(JSON.parse(JSON.stringify(file.rows[2]))).toEqual({
      id: 697, num: 697, title: 'Ex Machina', year: 2015, tmdbId: '264660',
      csfdUrl: csfd('372802-poslove'), csfdRating: 48, refRating: 76, imdbUrl: imdb('tt0470752')
    });
    expect(JSON.stringify(file)).not.toMatch(/Movies|scifi/);
    expect(buildCsfdExport(library().slice(0, 1), {}, 'partial').scope).toBe('single');
  });

  it('leaves out ratings and links cached from another film', () => {
    const live = { 697: { tmdbUrl: tmdb(1), imdbUrl: imdb('tt5'), pct: 30 } };
    const row = buildCsfdExport(library(), live, 'full').rows[2];
    expect([row.refRating, row.imdbUrl]).toEqual([undefined, undefined]);
  });
});

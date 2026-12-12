import { describe, it, expect } from 'vitest';
import { parseEMDB, parseCsvLine, parseCsfdPercent, parseEmdbCsv, parseEmdbIndexThumbnails } from '../src/lib/parse.js';

describe('parseEMDB', () => {
  it('parses a single entry with meta, director, cast and description', () => {
    const text = [
      '1738: Kouzelná výměna (2026)',
      'Akčný, Sci-Fi - USA, 136 min',
      'Reziser: Jane Doe',
      'Obsadenie: John Smith, Mary Major',
      'Krásny popis filmu.',
      ''
    ].join('\n');
    const out = parseEMDB(text);
    expect(out).toHaveLength(1);
    const m = out[0];
    expect(m.num).toBe(1738);
    expect(m.title).toBe('Kouzelná výměna');
    expect(m.year).toBe(2026);
    expect(m.genres).toEqual(['Akčný', 'Sci-Fi']);
    expect(m.duration).toBe('136 min');
    expect(m.country).toBe('USA');
    expect(m.director).toBe('Jane Doe');
    expect(m.cast).toBe('John Smith, Mary Major');
    expect(m.description).toContain('Krásny popis');
  });

  it('returns empty array when there are no entries', () => {
    expect(parseEMDB('just some prose without entries')).toEqual([]);
  });
});

describe('parseCsvLine', () => {
  it('splits simple comma fields', () => {
    expect(parseCsvLine('1,2,3')).toEqual(['1', '2', '3']);
  });
  it('keeps commas inside quotes and unescapes ""', () => {
    expect(parseCsvLine('"a,b","c""d"')).toEqual(['a,b', 'c"d']);
  });
  it('splits on a custom delimiter', () => {
    expect(parseCsvLine('1;2;3', ';')).toEqual(['1', '2', '3']);
  });
  it('keeps commas intact when the delimiter is ;', () => {
    expect(parseCsvLine('916;Akčný, Dobrodružný;W:\\Movies', ';'))
      .toEqual(['916', 'Akčný, Dobrodružný', 'W:\\Movies']);
  });
});

describe('parseEmdbCsv', () => {
  it('parses EMDB\'s real single-movie CSV export (č.;Obal;Titul;Rok;Štát;Žánre;Umiestnenie)', () => {
    const text = 'č.;Obal;Titul;Rok;Štát;Žánre;Umiestnenie\r\n' +
      '916;Neznámy;Mortal Kombat;2021;Australia;Akčný, Rozprávka, Dobrodružný;W:\\Movies\\2021 - Mortal Kombat.mkv\r\n';
    const out = parseEmdbCsv(text);
    expect(out).toHaveLength(1);
    const m = out[0];
    expect(m.num).toBe(916);
    expect(m.title).toBe('Mortal Kombat');
    expect(m.year).toBe(2021);
    expect(m.country).toBe('Australia');
    expect(m.genres).toEqual(['Akčný', 'Rozprávka', 'Dobrodružný']);
    expect(m._localPath).toBe('W:\\Movies\\2021 - Mortal Kombat.mkv');
    // Fields EMDB's CSV doesn't carry stay blank so the merge never clobbers them.
    expect(m.director).toBe('');
    expect(m.poster_thumb).toBe('');
    expect(m.tmdbId).toBeNull();
  });

  it('parses multiple rows and skips a row with no parseable number', () => {
    const text = [
      'č.;Obal;Titul;Rok;Štát;Žánre;Umiestnenie',
      '1;Neznámy;Alpha;2020;USA;Akčný;C:\\a.mkv',
      ';Neznámy;NoNumber;2021;USA;Dráma;C:\\b.mkv',
      '3;Neznámy;Gamma;2022;;;C:\\c.mkv'
    ].join('\r\n');
    const out = parseEmdbCsv(text);
    expect(out.map(m => m.num)).toEqual([1, 3]);
    // Blank Štát/Žánre columns degrade to empty string / empty array, not a crash.
    expect(out[1].country).toBe('');
    expect(out[1].genres).toEqual([]);
  });

  it('tolerates a comma-delimited variant with the same header names', () => {
    const text = 'Č.,Titul,Rok,Umiestnenie\n42,Beta,2019,D:\\Beta.mkv\n';
    const out = parseEmdbCsv(text);
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({ num: 42, title: 'Beta', year: 2019, _localPath: 'D:\\Beta.mkv' });
  });

  it('falls back to the observed column order when headers are unrecognized', () => {
    const text = '916;Neznámy;Mortal Kombat;2021;Australia;Akčný;W:\\Movies\\mk.mkv';
    const out = parseEmdbCsv(text);
    expect(out).toHaveLength(1);
    expect(out[0].title).toBe('Mortal Kombat');
    expect(out[0]._localPath).toBe('W:\\Movies\\mk.mkv');
  });

  it('returns an empty array for blank input', () => {
    expect(parseEmdbCsv('')).toEqual([]);
    expect(parseEmdbCsv('   \n  \n')).toEqual([]);
  });
});

describe('parseCsfdPercent', () => {
  it('extracts a valid 0-100 percentage', () => {
    expect(parseCsfdPercent('85%')).toBe(85);
    expect(parseCsfdPercent('  0 ')).toBe(0);
  });
  it('rejects out-of-range or empty values', () => {
    expect(parseCsfdPercent('')).toBeNull();
    expect(parseCsfdPercent(null)).toBeNull();
    expect(parseCsfdPercent('abc')).toBeNull();
    expect(parseCsfdPercent('250')).toBeNull();
  });
});

describe('parseEmdbIndexThumbnails', () => {
  // Reproduces the real EMDB export bug: the SAME index.html lists the
  // catalogue twice, in two different views. One view's thumbnail-text is
  // just "Title (Year)"; the other prefixes it with "NUM<br>". A regex that
  // spans from one entry's <a href> to a LATER <div class="thumbnail-text">
  // (instead of staying inside that entry's own <li>) can walk straight
  // past a non-matching entry into the next list's differently-formatted
  // text, pairing the wrong number with the wrong title and silently
  // dropping the real movie (this is exactly what made "Bojovník"
  // vanish from a real update).
  function li(num, text) {
    return '<li class="thumbnail"><a href="movies/' + num + '.html">' +
      '<div class="shiny-container"><img src="covers/x.jpg"></div>' +
      '<div class="thumbnail-text">' + text + '</div></a></li>';
  }

  it('pairs each number with its OWN title even when two list sections use different thumbnail-text formats', () => {
    // Section 1: plain "Title (Year)", no leading number.
    const section1 = [
      li(1778, 'Špatný deň&nbsp;&nbsp;(2026)'),
      li(1779, 'Bojovn&#237;k&nbsp;&nbsp;(2026)'),
      li(1777, 'Clayface&nbsp;&nbsp;(2026)')
    ].join('\n');
    // Section 2: "NUM<br>Title (Year)".
    const section2 = [
      li(1779, '1779<br/>Bojovn&#237;k&nbsp;&nbsp;(2026)'),
      li(1778, '1778<br/>Špatný deň&nbsp;&nbsp;(2026)'),
      li(1777, '1777<br/>Clayface&nbsp;&nbsp;(2026)')
    ].join('\n');
    const html = section1 + section2;

    const movies = parseEmdbIndexThumbnails(html);
    const byNum = Object.fromEntries(movies.map(m => [m.num, m]));

    expect(movies).toHaveLength(3);
    expect(byNum[1779]).toMatchObject({ num: 1779, title: 'Bojovník', year: 2026 });
    expect(byNum[1778]).toMatchObject({ num: 1778, title: 'Špatný deň', year: 2026 });
    expect(byNum[1777]).toMatchObject({ num: 1777, title: 'Clayface', year: 2026 });
  });

  it('dedupes a movie that appears in both list sections, keeping the first pairing', () => {
    const html = li(42, 'Alpha (2020)') + li(42, '42<br/>Alpha (2020)');
    const movies = parseEmdbIndexThumbnails(html);
    expect(movies).toHaveLength(1);
    expect(movies[0]).toMatchObject({ num: 42, title: 'Alpha', year: 2020 });
  });

  it('handles the "NUM<br>Title" format on its own', () => {
    const movies = parseEmdbIndexThumbnails(li(5, '5<br>Gamma (2019)'));
    expect(movies).toEqual([expect.objectContaining({ num: 5, title: 'Gamma', year: 2019 })]);
  });

  it('decodes numeric HTML entities and &nbsp; in titles', () => {
    const movies = parseEmdbIndexThumbnails(li(9, 'Ko&#353;e&#318;a&nbsp;&nbsp;(2021)'));
    expect(movies[0].title).toBe('Košeľa');
  });

  it('falls back to the raw text as the title when no "(Year)" suffix is present', () => {
    const movies = parseEmdbIndexThumbnails(li(3, 'No Year Here'));
    expect(movies[0]).toMatchObject({ num: 3, title: 'No Year Here', year: null });
  });

  it('skips <li> blocks with no href or no thumbnail-text, without throwing', () => {
    const broken = '<li class="thumbnail"><a href="movies/1.html"></a></li>';
    expect(parseEmdbIndexThumbnails(broken)).toEqual([]);
  });

  it('returns an empty array for blank input', () => {
    expect(parseEmdbIndexThumbnails('')).toEqual([]);
    expect(parseEmdbIndexThumbnails(null)).toEqual([]);
  });
});

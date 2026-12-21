import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { countryFlag, countryLabel, countryName, movieCountries } from '../src/lib/countries.js';
import { barRows, needsLowFx, onAccent, ratingClass } from '../src/lib/visual.js';
import { tmdbBackdropSrcset } from '../src/lib/text.js';

describe('countries', () => {
  it('merges ISO codes and names from different sources', () => {
    expect(countryName('US')).toBe('Spojené štáty');
    expect(countryName(' gb ')).toBe('Spojené kráľovstvo');
    expect(countryName('Czechia')).toBe('Česko');
    expect(movieCountries({ country: 'JP, US / United States' })).toEqual(['Japonsko', 'Spojené štáty']);
  });
  it('keeps unknown names and tolerates missing values', () => {
    expect(countryName('Atlantis')).toBe('Atlantis');
    expect(countryName('constructor')).toBe('constructor');
    expect(movieCountries({ country: null })).toEqual([]);
    expect(movieCountries({})).toEqual([]);
  });
  it('builds a flag from either spelling', () => {
    expect(countryFlag('SK')).toBe('🇸🇰');
    expect(countryFlag('Slovakia')).toBe('🇸🇰');
    expect(countryFlag('Slovensko')).toBe('🇸🇰');
    expect(countryLabel('SK')).toBe('🇸🇰 Slovensko');
    expect(countryFlag('Czechoslovakia')).toBe('🏳');
    expect(countryFlag('Atlantis')).toBe('🏳');
  });
  it('covers every country in the shipped library', () => {
    const { movies } = JSON.parse(readFileSync(new URL('../data.json', import.meta.url), 'utf8'));
    expect(movies.flatMap(movieCountries).filter(name => countryFlag(name) === '🏳')).toEqual([]);
  });
});

describe('visual helpers', () => {
  it.each([
    [{ tv: true }, true], [{ software: true }, true], [{ memory: 2 }, true],
    [{ memory: 8 }, false], [{}, false], [undefined, false]
  ])('selects the light effects profile for %o', (input, expected) => {
    expect(needsLowFx(input)).toBe(expected);
  });
  it.each([[70, 'pct-g'], [69, 'pct-a'], [50, 'pct-a'], [49, 'pct-b']])('rates %i%% as %s', (pct, cls) => {
    expect(ratingClass(pct)).toBe(cls);
  });
  it.each([[[238, 98, 98], '#141114'], [[212, 169, 67], '#141114'], [[26, 78, 124], '#ffffff'], [[114, 85, 21], '#ffffff']])('picks readable text on accent %j', (rgb, color) => {
    expect(onAccent(...rgb)).toBe(color);
  });
  it('scales bars to the largest value and keeps small ones visible', () => {
    expect(barRows([['a', 1000], ['b', 1], ['c', 0]]).map(r => r.pct)).toEqual([100, 1, 0]);
    expect(barRows([])).toEqual([]);
  });
  it('offers a smaller backdrop to phones and ignores foreign images', () => {
    expect(tmdbBackdropSrcset('https://image.tmdb.org/t/p/w1280/x.jpg'))
      .toBe('https://image.tmdb.org/t/p/w780/x.jpg 780w, https://image.tmdb.org/t/p/w1280/x.jpg 1280w');
    expect(tmdbBackdropSrcset('https://example.com/x.jpg')).toBe('');
  });
});

describe('navigation order', () => {
  it('keeps the requested order', () => {
    const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
    const ids = [...html.matchAll(/class="hdr-act hdr-act-[^>]*id="(\w+)"/g)].map(m => m[1]);
    expect(ids).toEqual(['btnAll', 'btnRnd', 'btnFav', 'btnWl', 'btnWatched', 'btnStat', 'btnMap',
      'btnTimeline', 'btnDecade', 'btnBulk', 'btnCopy', 'btnCreateList']);
  });
});

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { genreName, movieGenres } from '../src/lib/genres.js';
import { createLibrarySearch, toggleAll } from '../src/lib/browse.js';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

describe('genres', () => {
  it.each([
    ['Horror', 'Horor'], ['horor', 'Horor'], ['Science Fiction', 'Scifi'], ['Sci-Fi', 'Scifi'],
    ['Vědeckofantastický', 'Scifi'], ['Krimi', 'Kriminálny'], ['Válečný', 'Vojnový'], ['TV Movie', 'Televízny film']
  ])('reads %s as %s', (input, expected) => expect(genreName(input)).toBe(expected));

  it('keeps unknown genres and does not change the stored movie', () => {
    const movie = { genres: ['Horror', 'Horor', ' Rozprávka ', ''] };
    expect(movieGenres(movie)).toEqual(['Horor', 'Rozprávka']);
    expect(movie.genres).toHaveLength(4);
    expect(genreName('constructor')).toBe('constructor');
    expect(movieGenres({})).toEqual([]);
  });

  it('leaves no spelling variants in the shipped library', () => {
    const names = new Set(JSON.parse(read('data.json')).movies.flatMap(movieGenres));
    expect(names).not.toContain('Horror');
    expect(names).not.toContain('Science Fiction');
  });

  it('finds a film by either spelling', () => {
    const movies = [{ id: 1, title: 'Ring', genres: ['Horror'] }];
    const search = createLibrarySearch(() => ({ search: () => [] }));
    expect(search.search(movies, movies, 'horor').items).toEqual(movies);
    expect(search.search(movies, movies, 'horror').items).toEqual(movies);
  });
});

describe('bulk selection', () => {
  it('selects every found film, keeps earlier picks and toggles back', () => {
    const selection = new Set([99, 1]);
    expect(toggleAll(selection, [1, 2, 3])).toBe(true);
    expect([...selection].sort((a, b) => a - b)).toEqual([1, 2, 3, 99]);
    expect(toggleAll(selection, [1, 2, 3])).toBe(false);
    expect([...selection]).toEqual([99]);
    expect(toggleAll(selection, [])).toBe(false);
  });
});

describe('bundled resources', () => {
  it('ships every font with the web, offline, desktop and Android builds', () => {
    const fonts = [...read('style.css').matchAll(/url\((fonts\/[^)]+)\)/g)].map(m => m[1]);
    expect(fonts).toHaveLength(3);
    for (const font of fonts) {
      expect(readFileSync(new URL('../' + font, import.meta.url)).subarray(0, 4).toString()).toBe('wOF2');
      expect(read('sw.js')).toContain('./' + font);
    }
    expect(read('desktop/package.json')).toContain('"fonts/*"');
    expect(read('android-app/build.gradle.kts')).toContain('include("fonts/*")');
    expect(read('index.html')).not.toMatch(/fonts\.(googleapis|gstatic)/);
  });

  it('uses no blocking browser dialogs', () => {
    for (const file of ['main', 'render', 'players', 'settings', 'settings-transfer', 'sync', 'copy', 'list', 'tv']) {
      expect(read(`src/${file}.js`)).not.toMatch(/(^|[^.\w])(confirm|prompt|alert)\(/m);
    }
  });
});

import { describe, expect, it } from 'vitest';
import { csfdIdOf, csfdName, imdbIdOf, isLiveDataOf, movieImdbUrl, movieTmdbId } from '../src/lib/links.js';

describe('links to film databases', () => {
  it('reads the ČSFD number and name, including episodes and subpages', () => {
    expect(csfdIdOf('https://www.csfd.cz/film/342222-ex-machina/prehled/')).toBe('342222');
    expect(csfdIdOf('https://www.csfd.sk/film/342222/')).toBe('342222');
    expect(csfdIdOf('https://www.csfd.cz/film/70116-pratele/450123-epizoda-1/')).toBe('450123');
    expect(csfdName('https://www.csfd.cz/film/342222-ex-machina/')).toBe('ex machina');
    expect(csfdName('https://www.csfd.cz/film/342222/')).toBe('342222');
  });

  it('rejects anything that is not a ČSFD film', () => {
    for (const link of ['', null, 'javascript:alert(1)//csfd.cz/film/1-a/', 'https://csfd.cz.evil.example/film/1-a/',
      'https://www.csfd.cz/tvurce/1-a/', 'https://www.imdb.com/title/tt0470752/']) expect(csfdIdOf(link)).toBe('');
  });

  it('reads IMDb numbers', () => {
    expect(imdbIdOf('https://www.imdb.com/title/tt0470752/')).toBe('tt0470752');
    expect(imdbIdOf('https://example.com/title/tt0470752/')).toBe('');
  });
});

describe('cached TMDB data', () => {
  const movie = { tmdbId: 348 };
  const alien = { tmdbUrl: 'https://www.themoviedb.org/movie/348-alien', imdbUrl: 'https://www.imdb.com/title/tt0078748/' };
  const other = { tmdbUrl: 'https://www.themoviedb.org/movie/862', imdbUrl: 'https://www.imdb.com/title/tt0114709/' };

  it('recognizes an entry that describes another film', () => {
    expect(isLiveDataOf(movie, alien)).toBe(true);
    expect(isLiveDataOf(movie, other)).toBe(false);
    // Nothing to compare: keep what older versions saved.
    expect(isLiveDataOf(movie, {})).toBe(true);
    expect(isLiveDataOf(movie, undefined)).toBe(true);
    expect(isLiveDataOf({}, other)).toBe(true);
  });

  it('prefers the movie\'s own IMDb link and never uses another film\'s', () => {
    expect(movieImdbUrl(movie, alien)).toBe(alien.imdbUrl);
    expect(movieImdbUrl(movie, other)).toBe('');
    expect(movieImdbUrl({ ...movie, _imdbUrl: 'https://www.imdb.com/title/tt1/' }, alien)).toBe('https://www.imdb.com/title/tt1/');
    expect(movieImdbUrl(movie, undefined)).toBe('');
  });

  it('finds the TMDB number in any of the stored fields', () => {
    expect([{ tmdbId: 5 }, { tmdb_id: '6' }, { _tmdbUrl: 'https://www.themoviedb.org/movie/7' }, {}].map(movieTmdbId)).toEqual(['5', '6', '7', '']);
  });
});

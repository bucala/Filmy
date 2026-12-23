import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/state.js', () => ({ S: {} }));

import { S } from '../src/state.js';
import '../src/settings.js';

const tmdb = id => 'https://www.themoviedb.org/movie/' + id;
const imdb = id => 'https://www.imdb.com/title/' + id + '/';
const HRA = { id: 111, num: 111, title: 'Hra', year: 1997, tmdbId: 2649 };

let requests;

/* A search for "Hra" returns Toy Story first, although the library film is The Game. */
const FILMS = {
  2649: { title: 'Hra', original_title: 'The Game', release_date: '1997-09-12', vote_count: 6500, external_ids: { imdb_id: 'tt0119174' } },
  862: { title: 'Toy Story', original_title: 'Toy Story', release_date: '1995-11-22', vote_count: 19000, external_ids: { imdb_id: 'tt0114709' } },
  922171: { title: 'Hra', original_title: 'Hra', release_date: '2021-05-01', vote_count: 1, external_ids: {} }
};

function tmdbServer(url) {
  requests.push(url.replace(/api_key=[^&]*&?/, ''));
  const film = id => ({ id: Number(id), vote_average: 7.6, poster_path: '/' + id + '.jpg', ...FILMS[id] });
  if (url.includes('/search/')) return { results: [film(862)] };
  const id = url.match(/\/movie\/(\d+)/)[1];
  return FILMS[id] ? film(id) : { success: false };
}

beforeEach(() => {
  requests = [];
  vi.stubGlobal('fetch', vi.fn(async url => ({ json: async () => tmdbServer(url) })));
  Object.assign(S, {
    tmdbKey: 'key', all: [], liveCache: {}, curId: null,
    saveLiveCache: vi.fn(), adminSaveAll: vi.fn(), toast: vi.fn(), openDet: vi.fn(), renderAll: vi.fn(),
    scheduleAutoPush: vi.fn(), closeMatchPanel: vi.fn(), confirmDialog: vi.fn(async () => true)
  });
});

afterEach(() => vi.unstubAllGlobals());

const load = movie => new Promise(resolve => S.doTMDBFetch(movie, resolve));

describe('TMDB data of a film', () => {
  it('come from the stored number, not from a search by title', async () => {
    const data = await load({ ...HRA });
    expect(data).toMatchObject({ tmdbUrl: tmdb(2649), imdbUrl: imdb('tt0119174'), pct: 76 });
    expect(requests.some(url => url.includes('/search/'))).toBe(false);
  });

  it('are searched by title without a number or when TMDB no longer knows it', async () => {
    expect((await load({ ...HRA, tmdbId: undefined })).tmdbUrl).toBe(tmdb(862));
    expect((await load({ ...HRA, tmdbId: 404 })).tmdbUrl).toBe(tmdb(862));
  });

  it('are loaded again when the cached ones describe another film', async () => {
    const movie = { ...HRA, _pctImdb: 83 };
    S.all = [movie, { id: 2, title: 'Iný', tmdbId: 5 }];
    S.liveCache = { 111: { tmdbUrl: tmdb(862), imdbUrl: imdb('tt0114709') }, 2: { tmdbUrl: tmdb(5) } };
    expect(S.moviesWithForeignData()).toEqual([movie]);

    S.fetchLiveData(111);
    await vi.waitFor(() => expect(S.saveLiveCache).toHaveBeenCalled());
    expect(S.liveCache[111].imdbUrl).toBe(imdb('tt0119174'));
    expect(movie).not.toHaveProperty('_pctImdb'); // rating of Toy Story
    expect(S.moviesWithForeignData()).toEqual([]);
  });

  it('stay untouched when the number itself looks wrong', async () => {
    const movie = { ...HRA, tmdbId: 922171, poster_thumb: '/stary.jpg', _pctImdb: 77 };
    const cached = { tmdbUrl: tmdb(2649), imdbUrl: imdb('tt0119174'), pct: 78 };
    S.all = [movie];
    S.liveCache = { 111: cached };
    const before = structuredClone(movie);

    S.fetchLiveData(111);
    await vi.waitFor(() => expect(requests.length).toBe(2));
    await new Promise(resolve => setTimeout(resolve));
    expect(movie).toEqual(before);
    expect(S.liveCache[111]).toBe(cached);
    expect(S.moviesWithForeignData()).toEqual([movie]); // listed in Settings
  });

  it('keep an IMDb rating that did not come from the other film', () => {
    const own = { ...HRA, _pctImdb: 77, _imdbUrl: imdb('tt0119174') }, unknown = { ...HRA, id: 5, _pctImdb: 77 };
    S.liveCache = { 111: { tmdbUrl: tmdb(862), imdbUrl: imdb('tt0114709') }, 5: { tmdbUrl: tmdb(862) } };
    for (const movie of [own, unknown]) {
      expect(S.setLiveData(movie, { tmdbUrl: tmdb(2649), imdbUrl: imdb('tt0119174'), posterUrl: '/hra.jpg' }, FILMS[2649])).toBe(true);
      expect(movie).toMatchObject({ _pctImdb: 77, poster_thumb: '/hra.jpg' });
    }
  });
});

describe('manual TMDB pairing', () => {
  const pairWith = async (movie, imdbUrl) => {
    S.all = [movie];
    S.matchMovieId = movie.id;
    S.matchPendingData = { tmdbId: 2649, liveData: { tmdbUrl: tmdb(2649), imdbUrl } };
    await S.matchApply();
  };

  it('replaces the IMDb link and rating of the previous film', async () => {
    const movie = { ...HRA, tmdbId: 862, _tmdbUrl: tmdb(862), _imdbUrl: imdb('tt0114709'), _pctImdb: 83, _pctCsfd: 86 };
    await pairWith(movie, imdb('tt0119174'));
    expect(movie).toEqual({ ...HRA, _tmdbUrl: tmdb(2649), _pctCsfd: 86 });
    expect(S.liveCache[111].imdbUrl).toBe(imdb('tt0119174'));
  });

  it('keeps them when the film stays the same or TMDB has no IMDb link', async () => {
    const movie = { ...HRA, _imdbUrl: imdb('tt0119174'), _pctImdb: 77 };
    await pairWith(movie, imdb('tt0119174'));
    expect(movie._pctImdb).toBe(77);
    const other = { ...HRA, _imdbUrl: imdb('tt0119174'), _pctImdb: 77 };
    await pairWith(other, null);
    expect(other).toMatchObject({ _imdbUrl: imdb('tt0119174'), _pctImdb: 77 });
  });
});

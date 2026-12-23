/* Which film a link or a cached TMDB entry belongs to — no DOM. Unit-tested in test/. */
import { removeDiacritics } from './text.js';

const FILM_PATH = /\/film\/(\d+)(?:-([^/]*))?(?:\/(\d+)-([^/]+))?/;

function csfdPath(link) {
  try {
    const url = new URL(String(link || '').trim());
    return /^https?:$/.test(url.protocol) && /(^|\.)csfd\.(cz|sk)$/.test(url.hostname) ? url.pathname.match(FILM_PATH) : null;
  } catch { return null; }
}

/** ČSFD film number (a series episode has its own), '' for any other link. */
export function csfdIdOf(link) {
  const path = csfdPath(link);
  return path ? path[3] || path[1] : '';
}

/** Readable name from the address: ".../film/342222-ex-machina/" → "ex machina". */
export function csfdName(link) {
  const path = csfdPath(link);
  return path ? (path[4] || path[2] || path[1]).replace(/-/g, ' ') : '';
}

export function imdbIdOf(link) {
  const match = String(link || '').match(/^https?:\/\/(?:www\.|m\.)?imdb\.com\/(?:[a-z-]+\/)?title\/(tt\d+)/i);
  return match ? match[1].toLowerCase() : '';
}

const tmdbIdOf = link => (String(link || '').match(/\/movie\/(\d+)/) || [])[1] || '';

/** TMDB number of a library movie, '' when unknown. */
export function movieTmdbId(movie) {
  return String(movie.tmdbId || movie.tmdb_id || tmdbIdOf(movie._tmdbUrl) || '');
}

/** TMDB data used to be looked up by title, so a cached entry can describe another film. */
export function isLiveDataOf(movie, live) {
  const own = movieTmdbId(movie), cached = tmdbIdOf(live && live.tmdbUrl);
  return !own || !cached || own === cached;
}

/** A TMDB film that is clearly this movie. Few votes usually mean an unknown film of the same name. */
export function isSurelyFilm(movie, film) {
  const plain = title => removeDiacritics(String(title || '')).toLowerCase().replace(/[^a-z0-9]/g, '');
  const title = plain(movie.title);
  return film.vote_count >= 10 && (parseInt(film.release_date, 10) === Number(movie.year) ||
    (!!title && [film.title, film.original_title].some(name => plain(name) === title)));
}

/** The movie's own IMDb link, else the one from its TMDB data — never another film's. */
export function movieImdbUrl(movie, live) {
  return movie._imdbUrl || (live && isLiveDataOf(movie, live) && live.imdbUrl) || '';
}

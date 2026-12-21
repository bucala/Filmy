/* EMDB exports Slovak genre names, TMDB returns its own spelling in Slovak,
   Czech or English. Stored movies stay as imported; every list, filter and
   count reads the genres through one canonical name. */
const VARIANTS = {
  'Akčný': 'akcny akcni action',
  'Dobrodružný': 'dobrodruzny adventure',
  'Animovaný': 'animovany animation',
  'Komédia': 'komedia komedie comedy',
  'Kriminálny': 'kriminalny kriminalni krimi crime',
  'Dokumentárny': 'dokumentarny dokumentarni dokument documentary',
  'Dráma': 'drama',
  'Rodinný': 'rodinny family',
  'Fantasy': 'fantasy',
  'Historický': 'historicky historia historie history',
  'Horor': 'horor horror',
  'Hudobný': 'hudobny hudebni hudba music',
  'Mysteriózny': 'mysteriozny mysteriozni mystery',
  'Romantický': 'romanticky romance',
  'Scifi': 'scifi sciencefiction vedeckofantasticky',
  'Televízny film': 'televiznyfilm televiznifilm tvfilm tvmovie',
  'Thriller': 'thriller triler',
  'Vojnový': 'vojnovy valecny war',
  'Western': 'western',
  'Životopisný': 'zivotopisny biography'
};
const CANONICAL = new Map(Object.entries(VARIANTS)
  .flatMap(([name, keys]) => keys.split(' ').map(key => [key, name])));
const cache = new Map();

export function genreName(value) {
  const text = String(value || '').trim();
  let name = cache.get(text);
  if (name === undefined) {
    const key = text.normalize('NFD').toLowerCase().replace(/[^a-z]/g, '');
    name = CANONICAL.get(key) || text;
    cache.set(text, name);
  }
  return name;
}

/* Unique canonical names, so a film tagged "Horor, Horror" counts once. */
export function movieGenres(movie) {
  const genres = movie && Array.isArray(movie.genres) ? movie.genres : [];
  return [...new Set(genres.map(genreName).filter(Boolean))];
}

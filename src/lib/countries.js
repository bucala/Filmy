/* EMDB exports country names, TMDB returns ISO 3166-1 codes. Both spellings end
   up in movie.country, so counting and filtering go through one name. */
const NAMES = {
  AE: 'United Arab Emirates', AR: 'Argentina', AT: 'Austria', AU: 'Australia', BE: 'Belgium',
  BG: 'Bulgaria', BR: 'Brazil', CA: 'Canada', CH: 'Switzerland', CL: 'Chile', CN: 'China',
  CO: 'Colombia', CY: 'Cyprus', CZ: 'Czech Republic', DE: 'Germany', DK: 'Denmark', EE: 'Estonia',
  ES: 'Spain', FI: 'Finland', FR: 'France', GB: 'United Kingdom', GR: 'Greece', GT: 'Guatemala',
  HK: 'Hong Kong', HR: 'Croatia', HU: 'Hungary', IE: 'Ireland', IL: 'Israel', IN: 'India',
  IS: 'Iceland', IT: 'Italy', JP: 'Japan', KR: 'South Korea', LT: 'Lithuania', LU: 'Luxembourg',
  LV: 'Latvia', MT: 'Malta', MU: 'Mauritius', MX: 'Mexico', NL: 'Netherlands', NO: 'Norway',
  NZ: 'New Zealand', PH: 'Philippines', PL: 'Poland', PT: 'Portugal', RO: 'Romania', RS: 'Serbia',
  RU: 'Russia', SE: 'Sweden', SI: 'Slovenia', SK: 'Slovakia', TH: 'Thailand', TR: 'Turkey',
  UA: 'Ukraine', US: 'United States', ZA: 'South Africa'
};
const ALIASES = {
  usa: 'US', 'united states of america': 'US', uk: 'GB', 'great britain': 'GB', czechia: 'CZ',
  'russian federation': 'RU', korea: 'KR'
};
const CODES = Object.fromEntries(Object.entries(NAMES).map(([code, name]) => [name.toLowerCase(), code]));

export function countryCode(value) {
  const text = String(value || '').trim();
  const lower = text.toLowerCase();
  const upper = text.toUpperCase();
  return CODES[lower] || ALIASES[lower] || (Object.hasOwn(NAMES, upper) ? upper : '');
}

export function countryName(value) {
  return NAMES[countryCode(value)] || String(value || '').trim();
}

/* Unique canonical names, so "US, United States" counts once. */
export function movieCountries(movie) {
  return [...new Set(String((movie && movie.country) || '').split(/[,/]/).map(countryName).filter(Boolean))];
}

export function countryFlag(value) {
  const code = countryCode(value);
  return code ? String.fromCodePoint(...[...code].map(c => 0x1F1A5 + c.charCodeAt(0))) : '🏳';
}

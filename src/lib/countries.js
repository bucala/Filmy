/* EMDB exports English country names, TMDB returns ISO 3166-1 codes. Stored
   movies stay as imported; counting, filtering and display go through one
   Slovak name. */
const COUNTRIES = {
  AE: ['United Arab Emirates', 'Spojené arabské emiráty'],
  AL: ['Albania', 'Albánsko'],
  AM: ['Armenia', 'Arménsko'],
  AR: ['Argentina', 'Argentína'],
  AT: ['Austria', 'Rakúsko'],
  AU: ['Australia', 'Austrália'],
  AZ: ['Azerbaijan', 'Azerbajdžan'],
  BA: ['Bosnia and Herzegovina', 'Bosna a Hercegovina'],
  BE: ['Belgium', 'Belgicko'],
  BG: ['Bulgaria', 'Bulharsko'],
  BO: ['Bolivia', 'Bolívia'],
  BR: ['Brazil', 'Brazília'],
  BS: ['Bahamas', 'Bahamy'],
  BY: ['Belarus', 'Bielorusko'],
  CA: ['Canada', 'Kanada'],
  CH: ['Switzerland', 'Švajčiarsko'],
  CL: ['Chile', 'Čile'],
  CN: ['China', 'Čína'],
  CO: ['Colombia', 'Kolumbia'],
  CR: ['Costa Rica', 'Kostarika'],
  CU: ['Cuba', 'Kuba'],
  CY: ['Cyprus', 'Cyprus'],
  CZ: ['Czech Republic', 'Česko'],
  DE: ['Germany', 'Nemecko'],
  DK: ['Denmark', 'Dánsko'],
  DO: ['Dominican Republic', 'Dominikánska republika'],
  DZ: ['Algeria', 'Alžírsko'],
  EC: ['Ecuador', 'Ekvádor'],
  EE: ['Estonia', 'Estónsko'],
  EG: ['Egypt', 'Egypt'],
  ES: ['Spain', 'Španielsko'],
  FI: ['Finland', 'Fínsko'],
  FR: ['France', 'Francúzsko'],
  GB: ['United Kingdom', 'Spojené kráľovstvo'],
  GE: ['Georgia', 'Gruzínsko'],
  GR: ['Greece', 'Grécko'],
  GT: ['Guatemala', 'Guatemala'],
  HK: ['Hong Kong', 'Hongkong'],
  HR: ['Croatia', 'Chorvátsko'],
  HU: ['Hungary', 'Maďarsko'],
  ID: ['Indonesia', 'Indonézia'],
  IE: ['Ireland', 'Írsko'],
  IL: ['Israel', 'Izrael'],
  IN: ['India', 'India'],
  IQ: ['Iraq', 'Irak'],
  IR: ['Iran', 'Irán'],
  IS: ['Iceland', 'Island'],
  IT: ['Italy', 'Taliansko'],
  JM: ['Jamaica', 'Jamajka'],
  JO: ['Jordan', 'Jordánsko'],
  JP: ['Japan', 'Japonsko'],
  KE: ['Kenya', 'Keňa'],
  KH: ['Cambodia', 'Kambodža'],
  KR: ['South Korea', 'Južná Kórea'],
  KZ: ['Kazakhstan', 'Kazachstan'],
  LB: ['Lebanon', 'Libanon'],
  LT: ['Lithuania', 'Litva'],
  LU: ['Luxembourg', 'Luxembursko'],
  LV: ['Latvia', 'Lotyšsko'],
  MA: ['Morocco', 'Maroko'],
  MC: ['Monaco', 'Monako'],
  MD: ['Moldova', 'Moldavsko'],
  ME: ['Montenegro', 'Čierna Hora'],
  MK: ['North Macedonia', 'Severné Macedónsko'],
  MN: ['Mongolia', 'Mongolsko'],
  MT: ['Malta', 'Malta'],
  MU: ['Mauritius', 'Maurícius'],
  MX: ['Mexico', 'Mexiko'],
  MY: ['Malaysia', 'Malajzia'],
  NG: ['Nigeria', 'Nigéria'],
  NL: ['Netherlands', 'Holandsko'],
  NO: ['Norway', 'Nórsko'],
  NZ: ['New Zealand', 'Nový Zéland'],
  PA: ['Panama', 'Panama'],
  PE: ['Peru', 'Peru'],
  PH: ['Philippines', 'Filipíny'],
  PK: ['Pakistan', 'Pakistan'],
  PL: ['Poland', 'Poľsko'],
  PR: ['Puerto Rico', 'Portoriko'],
  PT: ['Portugal', 'Portugalsko'],
  QA: ['Qatar', 'Katar'],
  RO: ['Romania', 'Rumunsko'],
  RS: ['Serbia', 'Srbsko'],
  RU: ['Russia', 'Rusko'],
  SA: ['Saudi Arabia', 'Saudská Arábia'],
  SE: ['Sweden', 'Švédsko'],
  SG: ['Singapore', 'Singapur'],
  SI: ['Slovenia', 'Slovinsko'],
  SK: ['Slovakia', 'Slovensko'],
  SN: ['Senegal', 'Senegal'],
  TH: ['Thailand', 'Thajsko'],
  TN: ['Tunisia', 'Tunisko'],
  TR: ['Turkey', 'Turecko'],
  TW: ['Taiwan', 'Taiwan'],
  UA: ['Ukraine', 'Ukrajina'],
  US: ['United States', 'Spojené štáty'],
  UY: ['Uruguay', 'Uruguaj'],
  VE: ['Venezuela', 'Venezuela'],
  VN: ['Vietnam', 'Vietnam'],
  ZA: ['South Africa', 'Južná Afrika'],
  SU: ['Soviet Union', 'Sovietsky zväz'],
  XC: ['Czechoslovakia', 'Československo'],
  XG: ['East Germany', 'Východné Nemecko'],
  YU: ['Yugoslavia', 'Juhoslávia']
};
const FORMER = new Set(['SU', 'XC', 'XG', 'YU']);
const CODES = new Map(Object.entries({
  usa: 'US', 'united states of america': 'US', uk: 'GB', 'great britain': 'GB', czechia: 'CZ',
  'russian federation': 'RU', korea: 'KR', 'the netherlands': 'NL', macedonia: 'MK', 'türkiye': 'TR'
}));
for (const [code, names] of Object.entries(COUNTRIES)) {
  for (const name of names) CODES.set(name.toLowerCase(), code);
}

export function countryCode(value) {
  const text = String(value || '').trim();
  const upper = text.toUpperCase();
  return CODES.get(text.toLowerCase()) || (Object.hasOwn(COUNTRIES, upper) ? upper : '');
}

export function countryName(value) {
  const code = countryCode(value);
  return code ? COUNTRIES[code][1] : String(value || '').trim();
}

/* Unique canonical names, so "US, United States" counts once. */
export function movieCountries(movie) {
  return [...new Set(String((movie && movie.country) || '').split(/[,/]/).map(countryName).filter(Boolean))];
}

export function countryFlag(value) {
  const code = countryCode(value);
  return code && !FORMER.has(code) ? String.fromCodePoint(...[...code].map(c => 0x1F1A5 + c.charCodeAt(0))) : '🏳';
}

export function countryLabel(value) {
  return countryFlag(value) + ' ' + countryName(value);
}

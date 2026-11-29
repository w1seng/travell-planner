/**
 * Static country reference data.
 *
 * Why static: RestCountries v3 was shut down (v5 requires an API key), and things like
 * plug types, emergency numbers, tipping customs or airport availability are not in any
 * free API anyway. Values are curated from Wikipedia / official travel advisories (2026).
 *
 * priceLevel — consumer price level relative to the EU average (Eurostat PLI, rounded).
 * airports   — false when there is no regular civil air traffic (e.g. Ukraine since 2022).
 */
export interface CountryInfo {
  currency: string;
  priceLevel: number;
  lang: string;
  callingCode: string;
  plugs: string;
  emergency: string;
  /** Typical restaurant tip. */
  tip: { uk: string; en: string };
  airports: boolean;
}

const t = (uk: string, en: string) => ({ uk, en });
const TIP_10 = t('5–10% у ресторанах, округлення в кафе', '5–10% in restaurants, round up in cafés');
const TIP_10_15 = t('10–15%, якщо сервіс не включено в рахунок', '10–15% if service is not included');
const TIP_ROUND = t('Не обов’язково — достатньо округлити суму', 'Not expected — rounding up is enough');

export const COUNTRIES: Record<string, CountryInfo> = {
  UA: { currency: 'UAH', priceLevel: 0.45, lang: 'uk', callingCode: '+380', plugs: 'C, F', emergency: '112 / 101 / 102 / 103', tip: TIP_10, airports: false },
  PL: { currency: 'PLN', priceLevel: 0.62, lang: 'pl', callingCode: '+48', plugs: 'C, E', emergency: '112', tip: TIP_10, airports: true },
  DE: { currency: 'EUR', priceLevel: 1.06, lang: 'de', callingCode: '+49', plugs: 'C, F', emergency: '112 / 110', tip: TIP_10, airports: true },
  FR: { currency: 'EUR', priceLevel: 1.08, lang: 'fr', callingCode: '+33', plugs: 'C, E', emergency: '112', tip: TIP_ROUND, airports: true },
  IT: { currency: 'EUR', priceLevel: 0.98, lang: 'it', callingCode: '+39', plugs: 'C, F, L', emergency: '112', tip: TIP_ROUND, airports: true },
  ES: { currency: 'EUR', priceLevel: 0.9, lang: 'es', callingCode: '+34', plugs: 'C, F', emergency: '112', tip: TIP_ROUND, airports: true },
  PT: { currency: 'EUR', priceLevel: 0.84, lang: 'pt', callingCode: '+351', plugs: 'C, F', emergency: '112', tip: TIP_ROUND, airports: true },
  NL: { currency: 'EUR', priceLevel: 1.12, lang: 'nl', callingCode: '+31', plugs: 'C, F', emergency: '112', tip: TIP_ROUND, airports: true },
  BE: { currency: 'EUR', priceLevel: 1.1, lang: 'fr', callingCode: '+32', plugs: 'C, E', emergency: '112', tip: TIP_ROUND, airports: true },
  AT: { currency: 'EUR', priceLevel: 1.1, lang: 'de', callingCode: '+43', plugs: 'C, F', emergency: '112', tip: TIP_10, airports: true },
  CH: { currency: 'CHF', priceLevel: 1.65, lang: 'de', callingCode: '+41', plugs: 'C, J', emergency: '112', tip: TIP_ROUND, airports: true },
  CZ: { currency: 'CZK', priceLevel: 0.78, lang: 'cs', callingCode: '+420', plugs: 'C, E', emergency: '112', tip: TIP_10, airports: true },
  SK: { currency: 'EUR', priceLevel: 0.8, lang: 'sk', callingCode: '+421', plugs: 'C, E', emergency: '112', tip: TIP_10, airports: true },
  HU: { currency: 'HUF', priceLevel: 0.68, lang: 'hu', callingCode: '+36', plugs: 'C, F', emergency: '112', tip: TIP_10_15, airports: true },
  RO: { currency: 'RON', priceLevel: 0.58, lang: 'ro', callingCode: '+40', plugs: 'C, F', emergency: '112', tip: TIP_10, airports: true },
  MD: { currency: 'MDL', priceLevel: 0.5, lang: 'ro', callingCode: '+373', plugs: 'C, F', emergency: '112', tip: TIP_10, airports: true },
  BG: { currency: 'EUR', priceLevel: 0.55, lang: 'bg', callingCode: '+359', plugs: 'C, F', emergency: '112', tip: TIP_10, airports: true },
  GR: { currency: 'EUR', priceLevel: 0.85, lang: 'el', callingCode: '+30', plugs: 'C, F', emergency: '112', tip: TIP_10, airports: true },
  HR: { currency: 'EUR', priceLevel: 0.78, lang: 'hr', callingCode: '+385', plugs: 'C, F', emergency: '112', tip: TIP_10, airports: true },
  SI: { currency: 'EUR', priceLevel: 0.88, lang: 'sl', callingCode: '+386', plugs: 'C, F', emergency: '112', tip: TIP_10, airports: true },
  RS: { currency: 'RSD', priceLevel: 0.6, lang: 'sr', callingCode: '+381', plugs: 'C, F', emergency: '112 / 192', tip: TIP_10, airports: true },
  ME: { currency: 'EUR', priceLevel: 0.6, lang: 'sr', callingCode: '+382', plugs: 'C, F', emergency: '112', tip: TIP_10, airports: true },
  GB: { currency: 'GBP', priceLevel: 1.15, lang: 'en', callingCode: '+44', plugs: 'G', emergency: '999 / 112', tip: TIP_10_15, airports: true },
  IE: { currency: 'EUR', priceLevel: 1.25, lang: 'en', callingCode: '+353', plugs: 'G', emergency: '112 / 999', tip: TIP_10_15, airports: true },
  DK: { currency: 'DKK', priceLevel: 1.35, lang: 'da', callingCode: '+45', plugs: 'C, E, F, K', emergency: '112', tip: TIP_ROUND, airports: true },
  SE: { currency: 'SEK', priceLevel: 1.18, lang: 'sv', callingCode: '+46', plugs: 'C, F', emergency: '112', tip: TIP_ROUND, airports: true },
  NO: { currency: 'NOK', priceLevel: 1.4, lang: 'no', callingCode: '+47', plugs: 'C, F', emergency: '112 / 113', tip: TIP_ROUND, airports: true },
  FI: { currency: 'EUR', priceLevel: 1.2, lang: 'fi', callingCode: '+358', plugs: 'C, F', emergency: '112', tip: TIP_ROUND, airports: true },
  EE: { currency: 'EUR', priceLevel: 0.92, lang: 'et', callingCode: '+372', plugs: 'C, F', emergency: '112', tip: TIP_10, airports: true },
  LV: { currency: 'EUR', priceLevel: 0.85, lang: 'lv', callingCode: '+371', plugs: 'C, F', emergency: '112', tip: TIP_10, airports: true },
  LT: { currency: 'EUR', priceLevel: 0.8, lang: 'lt', callingCode: '+370', plugs: 'C, F', emergency: '112', tip: TIP_10, airports: true },
  TR: { currency: 'TRY', priceLevel: 0.55, lang: 'tr', callingCode: '+90', plugs: 'C, F', emergency: '112', tip: TIP_10, airports: true },
  GE: { currency: 'GEL', priceLevel: 0.5, lang: 'ka', callingCode: '+995', plugs: 'C, F', emergency: '112', tip: TIP_10, airports: true },
  AM: { currency: 'AMD', priceLevel: 0.55, lang: 'hy', callingCode: '+374', plugs: 'C, F', emergency: '112 / 911', tip: TIP_10, airports: true },
  US: { currency: 'USD', priceLevel: 1.3, lang: 'en', callingCode: '+1', plugs: 'A, B', emergency: '911', tip: t('15–20% — це майже обов’язково', '15–20% — practically mandatory'), airports: true },
  CA: { currency: 'CAD', priceLevel: 1.15, lang: 'en', callingCode: '+1', plugs: 'A, B', emergency: '911', tip: t('15–20% у ресторанах', '15–20% in restaurants'), airports: true },
  JP: { currency: 'JPY', priceLevel: 0.85, lang: 'ja', callingCode: '+81', plugs: 'A, B', emergency: '110 / 119', tip: t('Чайові не прийняті — можуть образити', 'No tipping — it can even be rude'), airports: true },
  AE: { currency: 'AED', priceLevel: 1.05, lang: 'ar', callingCode: '+971', plugs: 'G', emergency: '999 / 112', tip: TIP_10_15, airports: true },
  EG: { currency: 'EGP', priceLevel: 0.35, lang: 'ar', callingCode: '+20', plugs: 'C, F', emergency: '122 / 123', tip: t('5–10% + дрібні “бакшиш” за послуги', '5–10% plus small “baksheesh” for services'), airports: true },
  IL: { currency: 'ILS', priceLevel: 1.3, lang: 'he', callingCode: '+972', plugs: 'C, H', emergency: '100 / 101', tip: TIP_10_15, airports: true },
  CY: { currency: 'EUR', priceLevel: 0.9, lang: 'el', callingCode: '+357', plugs: 'G', emergency: '112', tip: TIP_10, airports: true },
  MT: { currency: 'EUR', priceLevel: 0.85, lang: 'en', callingCode: '+356', plugs: 'G', emergency: '112', tip: TIP_10, airports: true },
  IS: { currency: 'ISK', priceLevel: 1.55, lang: 'is', callingCode: '+354', plugs: 'C, F', emergency: '112', tip: TIP_ROUND, airports: true },
  LU: { currency: 'EUR', priceLevel: 1.25, lang: 'fr', callingCode: '+352', plugs: 'C, F', emergency: '112', tip: TIP_ROUND, airports: true },
  AL: { currency: 'ALL', priceLevel: 0.5, lang: 'sq', callingCode: '+355', plugs: 'C, F', emergency: '112', tip: TIP_10, airports: true },
  TH: { currency: 'THB', priceLevel: 0.45, lang: 'th', callingCode: '+66', plugs: 'A, B, C, O', emergency: '191 / 1155', tip: TIP_ROUND, airports: true },
};

export const DEFAULT_COUNTRY: CountryInfo = {
  currency: 'EUR',
  priceLevel: 1,
  lang: 'en',
  callingCode: '—',
  plugs: 'C, F',
  emergency: '112',
  tip: TIP_10,
  airports: true,
};

export function countryInfo(code: string | undefined): CountryInfo & { known: boolean } {
  const c = code ? COUNTRIES[code.toUpperCase()] : undefined;
  return c ? { ...c, known: true } : { ...DEFAULT_COUNTRY, known: false };
}

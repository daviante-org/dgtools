import type { CountryCode, NumberType } from 'libphonenumber-js/types';
import lookup from 'country-code-lookup';

export { formatTypeToHumanReadable, getFullCountryName, getDefaultCountryCode };

const typeToLabel: Record<NonNullable<NumberType>, string> = {
  MOBILE: 'Mobile',
  FIXED_LINE: 'Fixed line',
  FIXED_LINE_OR_MOBILE: 'Fixed line or mobile',
  PERSONAL_NUMBER: 'Personal number',
  PREMIUM_RATE: 'Premium rate',
  SHARED_COST: 'Shared cost',
  TOLL_FREE: 'Toll free',
  UAN: 'Universal access number',
  VOICEMAIL: 'Voicemail',
  VOIP: 'VoIP',
  PAGER: 'Pager',
};

function formatTypeToHumanReadable(type: NumberType): string | undefined {
  if (!type) {
    return undefined;
  }

  return typeToLabel[type];
}

function getFullCountryName(countryCode: string | undefined) {
  if (!countryCode) {
    return undefined;
  }

  try {
    return lookup.byIso(countryCode)?.country;
  }
  catch {
    return undefined;
  }
}

function getDefaultCountryCode({
  locale = typeof window !== 'undefined' ? window.navigator.language : undefined,
  defaultCode = 'FR',
}: { locale?: string; defaultCode?: CountryCode } = {}): CountryCode {
  if (!locale) {
    return defaultCode;
  }

  try {
    let region: string | undefined;

    if (typeof Intl !== 'undefined' && typeof Intl.Locale === 'function') {
      try {
        region = new Intl.Locale(locale).region;
      }
      catch {
        // Fallback to subtag extraction below
      }
    }

    if (!region || !/^[A-Za-z]{2}$/.test(region)) {
      const subtags = locale.replace(/_/g, '-').split('-').slice(1);
      region = subtags.find(subtag => /^[A-Za-z]{2}$/.test(subtag));
    }

    if (!region) {
      return defaultCode;
    }

    return (lookup.byIso(region.toUpperCase())?.iso2 ?? defaultCode) as CountryCode;
  }
  catch {
    return defaultCode;
  }
}

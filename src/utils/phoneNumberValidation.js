import phoneMetadata from 'libphonenumber-js/metadata.max.json';

const SHARED_NUMBERING_PLAN_REGIONS = {
  AQ: 'NF',
  BV: 'NO',
  TF: 'RE',
  HM: 'NF',
  PN: 'NZ',
  GS: 'FK',
  UM: 'US',
};

const getPossibleLengths = (countryCode, fallbackDigits = 12) => {
  const region = phoneMetadata.countries[countryCode]
    || phoneMetadata.countries[SHARED_NUMBERING_PLAN_REGIONS[countryCode]];
  // The mobile-number description is the second entry in libphonenumber's
  // per-country type metadata. If a region has no mobile-specific rule, use
  // that region's general possible lengths instead.
  const mobileLengths = region?.[11]?.[1]?.[1];
  const lengths = Array.isArray(mobileLengths) && mobileLengths.length
    ? mobileLengths
    : region?.[3];

  const validLengths = [...new Set((lengths || []).filter((length) => Number.isInteger(length) && length > 0 && length <= 15))]
    .sort((a, b) => a - b);

  return validLengths.length ? validLengths : [fallbackDigits];
};

export const getNationalPhoneNumberLengths = (countryCode, fallbackDigits) =>
  getPossibleLengths(countryCode, fallbackDigits);

export const getMaximumNationalPhoneNumberLength = (countryCode, fallbackDigits) =>
  Math.max(...getPossibleLengths(countryCode, fallbackDigits));

export const getNationalPhoneNumberLengthHint = (countryCode, fallbackDigits) => {
  const lengths = getPossibleLengths(countryCode, fallbackDigits);
  if (lengths.length === 1) return `Enter exactly ${lengths[0]} digits`;

  const areConsecutive = lengths.every((length, index) => index === 0 || length === lengths[index - 1] + 1);
  if (areConsecutive) return `Enter ${lengths[0]}–${lengths[lengths.length - 1]} digits`;

  return `Allowed lengths: ${lengths.join(', ')} digits`;
};

export const getNationalPhoneNumberPlaceholder = (countryCode, fallbackDigits, example = '') => {
  const lengths = getPossibleLengths(countryCode, fallbackDigits);
  const exampleDigits = String(example || '').replace(/\D/g, '');
  if (exampleDigits && lengths.includes(exampleDigits.length)) return exampleDigits;

  const sampleLength = Math.max(...lengths);
  return Array.from({ length: sampleLength }, (_, index) => String((index % 9) + 1)).join('');
};

export const isNationalPhoneNumberLengthValid = (digits, countryCode, fallbackDigits) =>
  getPossibleLengths(countryCode, fallbackDigits).includes(String(digits || '').replace(/\D/g, '').length);

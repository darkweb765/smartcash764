import {
  AsYouType,
  parsePhoneNumberFromString,
  type CountryCode,
} from "libphonenumber-js";

export type SupportedCountry = {
  name: string;
  iso2: CountryCode;
  callingCode: string;
  flag: string;
};

export const SUPPORTED_COUNTRIES: SupportedCountry[] = [
  { name: "Senegal", iso2: "SN", callingCode: "221", flag: "🇸🇳" },
  { name: "Côte d'Ivoire", iso2: "CI", callingCode: "225", flag: "🇨🇮" },
  { name: "Mali", iso2: "ML", callingCode: "223", flag: "🇲🇱" },
  { name: "Burkina Faso", iso2: "BF", callingCode: "226", flag: "🇧🇫" },
  { name: "The Gambia", iso2: "GM", callingCode: "220", flag: "🇬🇲" },
  { name: "Uganda", iso2: "UG", callingCode: "256", flag: "🇺🇬" },
  { name: "Guinea", iso2: "GN", callingCode: "224", flag: "🇬🇳" },
  { name: "Sierra Leone", iso2: "SL", callingCode: "232", flag: "🇸🇱" },
  { name: "Niger", iso2: "NE", callingCode: "227", flag: "🇳🇪" },
  { name: "Cameroon", iso2: "CM", callingCode: "237", flag: "🇨🇲" },
  { name: "DR Congo", iso2: "CD", callingCode: "243", flag: "🇨🇩" },
  { name: "Liberia", iso2: "LR", callingCode: "231", flag: "🇱🇷" },
  { name: "Ghana", iso2: "GH", callingCode: "233", flag: "🇬🇭" },
  { name: "Benin Republic", iso2: "BJ", callingCode: "229", flag: "🇧🇯" },
  { name: "Nigeria", iso2: "NG", callingCode: "234", flag: "🇳🇬" },
];

export type PhoneValidation =
  | { valid: true; e164: string; formatted: string }
  | {
      valid: false;
      reason: "country-required" | "invalid-number" | "country-mismatch";
    };

const toInternationalInput = (value: string, country: SupportedCountry) => {
  const trimmed = value.trim();
  if (trimmed.startsWith("+")) return trimmed;
  if (trimmed.startsWith("00")) return `+${trimmed.slice(2)}`;

  const digits = trimmed.replace(/\D/g, "");
  if (digits.startsWith(country.callingCode) && digits.length > country.callingCode.length + 7) {
    return `+${digits}`;
  }
  return trimmed;
};

export const validatePhoneNumber = (
  country: SupportedCountry | null,
  value: string,
): PhoneValidation => {
  if (!country) return { valid: false, reason: "country-required" };

  const input = toInternationalInput(value, country);
  const phone = input.startsWith("+")
    ? parsePhoneNumberFromString(input)
    : parsePhoneNumberFromString(input, country.iso2);

  if (!phone || !phone.isValid()) {
    return { valid: false, reason: "invalid-number" };
  }
  if (phone.countryCallingCode !== country.callingCode) {
    return { valid: false, reason: "country-mismatch" };
  }

  return {
    valid: true,
    e164: phone.number,
    formatted: phone.formatInternational(),
  };
};

export const formatPhoneInput = (value: string, country: SupportedCountry | null) => {
  if (!country) return value.replace(/[^\d+]/g, "").slice(0, 20);

  const input = toInternationalInput(value, country);
  if (input.startsWith("+")) {
    const phone = parsePhoneNumberFromString(input);
    if (phone?.countryCallingCode === country.callingCode) return phone.formatNational();
    return input;
  }

  return new AsYouType(country.iso2).input(input.replace(/\D/g, ""));
};
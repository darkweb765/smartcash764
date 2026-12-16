import { describe, expect, it } from "vitest";
import {
  formatPhoneInput,
  SUPPORTED_COUNTRIES,
  validatePhoneNumber,
} from "@/lib/phoneRegistration";

describe("multi-country phone registration", () => {
  it("offers the 15 countries from the registration brief", () => {
    expect(SUPPORTED_COUNTRIES.map((country) => country.iso2)).toEqual([
      "SN",
      "CI",
      "ML",
      "BF",
      "GM",
      "UG",
      "GN",
      "SL",
      "NE",
      "CM",
      "CD",
      "LR",
      "GH",
      "BJ",
      "NG",
    ]);
  });

  it("maps every supported registration country to its specified currency", () => {
    expect(Object.fromEntries(SUPPORTED_COUNTRIES.map(({ iso2, currencyCode, currencySymbol }) => [
      iso2,
      { currencyCode, currencySymbol },
    ]))).toEqual({
      SN: { currencyCode: "XOF", currencySymbol: "CFA" },
      CI: { currencyCode: "XOF", currencySymbol: "CFA" },
      ML: { currencyCode: "XOF", currencySymbol: "CFA" },
      BF: { currencyCode: "XOF", currencySymbol: "CFA" },
      GM: { currencyCode: "GMD", currencySymbol: "D" },
      UG: { currencyCode: "UGX", currencySymbol: "USh" },
      GN: { currencyCode: "GNF", currencySymbol: "FG" },
      SL: { currencyCode: "SLE", currencySymbol: "Le" },
      NE: { currencyCode: "XOF", currencySymbol: "CFA" },
      CM: { currencyCode: "XAF", currencySymbol: "FCFA" },
      CD: { currencyCode: "CDF", currencySymbol: "FC" },
      LR: { currencyCode: "LRD", currencySymbol: "$" },
      GH: { currencyCode: "GHS", currencySymbol: "GH₵" },
      BJ: { currencyCode: "XOF", currencySymbol: "CFA" },
      NG: { currencyCode: "NGN", currencySymbol: "₦" },
    });
  });

  it("requires a country before accepting a phone number", () => {
    expect(validatePhoneNumber(null, "08031234567")).toEqual({
      valid: false,
      reason: "country-required",
    });
  });

  it("normalizes a valid Nigerian local number to international format", () => {
    const nigeria = SUPPORTED_COUNTRIES.find((country) => country.iso2 === "NG") ?? null;
    expect(validatePhoneNumber(nigeria, "0803 123 4567")).toMatchObject({
      valid: true,
      e164: "+2348031234567",
    });
  });

  it("rejects numbers that do not match the selected country's numbering rules", () => {
    const nigeria = SUPPORTED_COUNTRIES.find((country) => country.iso2 === "NG") ?? null;
    expect(validatePhoneNumber(nigeria, "123")).toEqual({
      valid: false,
      reason: "invalid-number",
    });
  });

  it("formats phone input using the selected country's national format", () => {
    const nigeria = SUPPORTED_COUNTRIES.find((country) => country.iso2 === "NG") ?? null;
    expect(formatPhoneInput("08031234567", nigeria)).toBe("0803 123 4567");
  });
});
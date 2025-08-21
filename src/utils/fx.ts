import { config } from "../config/config";

// Default rates: units per USD (1 USD = rate[currency] units)
// Example: 1 USD = 83 INR
const defaultRates: Record<string, number> = {
  USD: 1,
  INR: 83,
  EUR: 0.92,
  GBP: 0.78,
  AED: 3.67
};

function loadRates(): Record<string, number> {
  try {
    if (process.env.FX_RATES_JSON) {
      const parsed = JSON.parse(process.env.FX_RATES_JSON);
      // Uppercase all keys for consistency
      const normalized: Record<string, number> = {};
      Object.entries(parsed).forEach(([k, v]) => {
        if (typeof v === "number" && isFinite(v) && v > 0) {
          normalized[k.toUpperCase()] = v;
        }
      });
      return { ...defaultRates, ...normalized };
    }
  } catch (e) {
    console.warn("Invalid FX_RATES_JSON, falling back to defaults:", e);
  }
  return { ...defaultRates };
}

const rates = loadRates();

export function getFxRate(toCurrency: string): number | undefined {
  return rates[toCurrency.toUpperCase()];
}

export function convert(amount: number, from: string, to: string): number {
  const fromCode = from.toUpperCase();
  const toCode = to.toUpperCase();
  const fromRate = rates[fromCode];
  const toRate = rates[toCode];
  if (!fromRate || !toRate) {
    // If unknown currency, return original amount to avoid false positives
    return amount;
  }
  // Convert using USD as intermediate: amount_in_usd = amount / rate[from]
  // then amount_in_to = amount_in_usd * rate[to]
  const amountInUsd = amount / fromRate;
  return amountInUsd * toRate;
}

export function convertToBase(amount: number, currency: string): number {
  return convert(amount, currency, config.RISK_BASE_CURRENCY);
}

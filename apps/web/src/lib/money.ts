/**
 * Money on screen. Amounts arrive as integer minor units with their currency; Intl knows
 * each currency's decimals (JPY has none, KWD has three), so nothing here divides by 100.
 */
import type { Money } from "@open-lms/types";

const EXPONENTS: Record<string, number> = { IDR: 0, JPY: 0, KRW: 0, VND: 0, CLP: 0, ISK: 0, UGX: 0, BHD: 3, KWD: 3, OMR: 3, JOD: 3, TND: 3 };

const formatters = new Map<string, Intl.NumberFormat>();

function formatter(currency: string, compact: boolean): Intl.NumberFormat {
  const code = currency.toUpperCase();
  const key = `${code}:${compact}`;
  let f = formatters.get(key);
  if (!f) {
    const exp = exponentOf(code);
    const locale = code === "IDR" ? "id-ID" : undefined;
    f = new Intl.NumberFormat(locale, {
      style: "currency",
      currency: code,
      ...(code === "IDR"
        ? { minimumFractionDigits: 0, maximumFractionDigits: 0 }
        : compact
          ? { minimumFractionDigits: 0, maximumFractionDigits: exp }
          : { minimumFractionDigits: exp, maximumFractionDigits: exp }),
    });
    formatters.set(key, f);
  }
  return f;
}

/** Minor-unit exponent of a currency, deterministic across browsers (2 for USD/INR, 0 for IDR/JPY, 3 for KWD). */
export function exponentOf(currency: string): number {
  return EXPONENTS[currency.toUpperCase()] ?? 2;
}

/** "$49.00", "₹4,999". `compact` drops ".00" on whole amounts (cards, plan prices). */
export function formatMoney(m: Money | null | undefined, opts: { compact?: boolean } = {}): string {
  if (!m) return "";
  const value = m.amountMinor / 10 ** exponentOf(m.currency);
  const compact = !!opts.compact && Number.isInteger(value);
  return formatter(m.currency, compact).format(value);
}

/** Major-unit input ("49.99") to minor units (4999) for a currency; null when not a number. */
export function toMinor(input: string, currency: string): number | null {
  const n = Number(input.replace(/[^\d.]/g, ""));
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n * 10 ** exponentOf(currency));
}

/** Minor units back to a major-unit string for an input field. */
export function toMajorString(amountMinor: number, currency: string): string {
  const e = exponentOf(currency);
  return (amountMinor / 10 ** e).toFixed(e);
}

/** "-25%" style saving between a price and its struck-through compare-at price. */
export function savingPercent(price: Money | null | undefined, compareAt: Money | null | undefined): number | null {
  if (!price || !compareAt || compareAt.amountMinor <= price.amountMinor || compareAt.currency !== price.currency) return null;
  return Math.round(((compareAt.amountMinor - price.amountMinor) * 100) / compareAt.amountMinor);
}

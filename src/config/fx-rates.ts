export type FxSourceCurrency = "MYR" | "THB" | "IDR" | "VND" | "SGD";

/**
 * Static demo FX rates for GROUP aggregation.
 * Production should source live rates from treasury/market data.
 */
export const FX_TO_SGD: Record<FxSourceCurrency, number> = {
  MYR: 0.285,
  THB: 0.037,
  IDR: 0.000083,
  VND: 0.000053,
  SGD: 1,
};

export function convertToSgd(
  amount: number,
  sourceCurrency: FxSourceCurrency,
): number {
  return amount * FX_TO_SGD[sourceCurrency];
}

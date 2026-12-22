export type Tokens = { input: number; cacheWrite5m: number; cacheWrite1h: number; cacheRead: number; output: number };

export type PriceEntry = {
  input: number; cache_write_5m: number; cache_write_1h: number; cache_read: number; output: number;
  long_threshold?: number;
};

export type Prices = { checked: string; source: string; models: Record<string, PriceEntry> };

export const zeroTokens = (): Tokens => ({ input: 0, cacheWrite5m: 0, cacheWrite1h: 0, cacheRead: 0, output: 0 });

export const promptTokens = (t: Tokens): number => t.input + t.cacheWrite5m + t.cacheWrite1h + t.cacheRead;

// Dollars per million tokens; null when the key has no price.
export function dollars(key: string, t: Tokens, prices: Prices): number | null {
  const p = prices.models[key];
  if (!p) return null;
  return (
    (t.input * p.input + t.cacheWrite5m * p.cache_write_5m + t.cacheWrite1h * p.cache_write_1h +
      t.cacheRead * p.cache_read + t.output * p.output) / 1_000_000
  );
}

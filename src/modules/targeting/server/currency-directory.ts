import "server-only"
import { asc } from "drizzle-orm"
import type { Database } from "@/db"
import { currency } from "@/db/targeting-schema"
import type { CurrencyDirectory, CurrencyRecord } from "@/modules/targeting/@types"
import { CURRENCY_CACHE_TTL_MS } from "@/modules/targeting/constants/objectives"

export class CurrencyDataEmptyError extends Error {
  constructor() {
    super("The currency table is empty; run npm run currencies:sync")
    this.name = "CurrencyDataEmptyError"
  }
}

export function createDrizzleCurrencyDirectory(db: Database): CurrencyDirectory {
  return {
    async list() {
      const rows = await db
        .select({
          code: currency.code,
          name: currency.name,
          minorUnits: currency.minorUnits,
          countryCodes: currency.countryCodes,
        })
        .from(currency)
        .orderBy(asc(currency.code))
      return rows
    },
  }
}

type CacheOptions = { ttlMs?: number; now?: () => number }

export function withCurrencyCache(
  directory: CurrencyDirectory,
  { ttlMs = CURRENCY_CACHE_TTL_MS, now = Date.now }: CacheOptions = {},
): CurrencyDirectory {
  let cached: { value: readonly CurrencyRecord[]; expiresAt: number } | null = null
  let inFlight: Promise<readonly CurrencyRecord[]> | null = null

  return {
    async list() {
      if (cached !== null && cached.expiresAt > now()) return cached.value
      inFlight ??= directory
        .list()
        .then((value) => {
          if (value.length === 0) throw new CurrencyDataEmptyError()
          cached = { value, expiresAt: now() + ttlMs }
          return value
        })
        .finally(() => {
          inFlight = null
        })
      return inFlight
    },
  }
}

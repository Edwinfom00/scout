import "server-only"
import { createHash } from "node:crypto"

export type AssistResultCacheOptions = {
  ttlMs: number
  maxEntries: number
  clock?: () => number
}

export function assistCacheKey(scope: string, value: unknown) {
  return `${scope}:${createHash("sha256").update(JSON.stringify(value)).digest("base64url")}`
}

export function createAssistResultCache<T>({ ttlMs, maxEntries, clock = Date.now }: AssistResultCacheOptions) {
  const entries = new Map<string, { value: T; expiresAt: number }>()
  const pending = new Map<string, Promise<T>>()

  function get(key: string): T | undefined {
    const entry = entries.get(key)
    if (entry === undefined) return undefined
    if (entry.expiresAt <= clock()) {
      entries.delete(key)
      return undefined
    }
    entries.delete(key)
    entries.set(key, entry)
    return entry.value
  }

  function set(key: string, value: T) {
    entries.delete(key)
    entries.set(key, { value, expiresAt: clock() + ttlMs })
    while (entries.size > maxEntries) {
      const oldest = entries.keys().next()
      if (oldest.done) break
      entries.delete(oldest.value)
    }
  }

  async function share(key: string, load: () => Promise<T>): Promise<T> {
    const running = pending.get(key)
    if (running !== undefined) return running
    const promise = load().finally(() => pending.delete(key))
    pending.set(key, promise)
    return promise
  }

  return { get, set, share }
}

export type AssistResultCache<T> = ReturnType<typeof createAssistResultCache<T>>

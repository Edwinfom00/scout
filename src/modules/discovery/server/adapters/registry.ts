import type { SourceAdapter, SourceAdapterKey } from "@/modules/discovery/@types"
import { ashbyAdapter } from "@/modules/discovery/server/adapters/ashby"
import { greenhouseAdapter } from "@/modules/discovery/server/adapters/greenhouse"
import { leverAdapter } from "@/modules/discovery/server/adapters/lever"

export type AdapterRegistry = {
  get(key: SourceAdapterKey): SourceAdapter
  keys(): readonly SourceAdapterKey[]
}

export function createAdapterRegistry(adapters: readonly SourceAdapter[]): AdapterRegistry {
  const byKey = new Map(adapters.map((adapter) => [adapter.key, adapter]))
  return {
    get(key) {
      const adapter = byKey.get(key)
      if (!adapter) throw new Error(`No adapter registered for ${key}`)
      return adapter
    },
    keys: () => [...byKey.keys()],
  }
}

export const defaultAdapters: readonly SourceAdapter[] = [greenhouseAdapter, leverAdapter, ashbyAdapter]

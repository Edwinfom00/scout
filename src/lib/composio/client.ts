import "server-only"
import { Composio } from "@composio/core"
import type { CatalogToolkit, ComposioAccount, ComposioGateway } from "@/lib/composio/connections"
import { getComposioEnv } from "@/lib/server-env"

const ACCOUNT_PAGE_LIMIT = 50

const CATALOG_CACHE_MS = 10 * 60 * 1000

const CATALOG_CACHE_ENTRIES = 200

type CatalogItem = {
  slug: string
  name: string
  type?: string
  no_auth?: boolean
  composio_managed_auth_schemes?: string[]
  meta?: { logo?: string; description?: string; categories?: { name: string }[] }
}

function isConnectable(item: CatalogItem) {
  return item.type !== "custom" && !item.no_auth && (item.composio_managed_auth_schemes?.length ?? 0) > 0
}

function toCatalogToolkit(item: CatalogItem): CatalogToolkit {
  return {
    slug: item.slug,
    name: item.name,
    logo: item.meta?.logo?.startsWith("https://") ? item.meta.logo : null,
    description: item.meta?.description?.trim() || null,
    categories: (item.meta?.categories ?? []).map((category) => category.name).slice(0, 3),
  }
}

function createCache<T>() {
  const entries = new Map<string, { at: number; value: T }>()
  return async (key: string, load: () => Promise<T>): Promise<T> => {
    const hit = entries.get(key)
    if (hit && Date.now() - hit.at < CATALOG_CACHE_MS) return hit.value
    const value = await load()
    if (entries.size >= CATALOG_CACHE_ENTRIES) entries.delete(entries.keys().next().value as string)
    entries.set(key, { at: Date.now(), value })
    return value
  }
}

function isNotFound(error: unknown) {
  return typeof error === "object" && error !== null && "status" in error && (error.status === 404 || error.status === 400)
}

let composio: Composio | undefined
let gateway: ComposioGateway | undefined

export function getComposio(): Composio | null {
  const env = getComposioEnv()
  if (!env) return null
  composio ??= new Composio({ apiKey: env.COMPOSIO_API_KEY })
  return composio
}

export function createComposioGateway(client: Composio): ComposioGateway {
  const searches = createCache<readonly CatalogToolkit[]>()
  const lookups = createCache<CatalogToolkit | null>()

  return {
    async listAccounts(userId, toolkit) {
      const response = await client.connectedAccounts.list({
        userIds: [userId],
        toolkitSlugs: [toolkit],
        orderBy: "updated_at",
        limit: ACCOUNT_PAGE_LIMIT,
      })
      return response.items.map((account): ComposioAccount => ({ id: account.id, status: account.status }))
    },

    async createConnectLink(userId, toolkit, callbackUrl) {
      const session = await client.create(userId, { manageConnections: false })
      const request = await session.authorize(toolkit, { callbackUrl })
      return request.redirectUrl ?? null
    },

    async deleteAccount(accountId) {
      await client.connectedAccounts.delete(accountId)
    },

    searchToolkits(query, limit) {
      return searches(`${limit}:${query.toLowerCase()}`, async () => {
        const response = await client.getClient().toolkits.list({ search: query, limit: limit * 3, sort_by: "usage", type: "native" })
        const items = response.items as CatalogItem[]
        return items.filter(isConnectable).slice(0, limit).map(toCatalogToolkit)
      })
    },

    findToolkit(slug) {
      return lookups(slug, async () => {
        try {
          const item = (await client.getClient().toolkits.retrieve(slug)) as CatalogItem
          return isConnectable(item) ? toCatalogToolkit(item) : null
        } catch (error) {
          if (isNotFound(error)) return null
          throw error
        }
      })
    },
  }
}

export function getComposioGateway(): ComposioGateway | null {
  const client = getComposio()
  if (!client) return null
  gateway ??= createComposioGateway(client)
  return gateway
}

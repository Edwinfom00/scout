import "server-only"
import { Composio } from "@composio/core"
import type { ComposioAccount, ComposioGateway } from "@/lib/composio/connections"
import { getComposioEnv } from "@/lib/server-env"

const ACCOUNT_PAGE_LIMIT = 50

let composio: Composio | undefined
let gateway: ComposioGateway | undefined

export function getComposio(): Composio | null {
  const env = getComposioEnv()
  if (!env) return null
  composio ??= new Composio({ apiKey: env.COMPOSIO_API_KEY })
  return composio
}

export function createComposioGateway(client: Composio): ComposioGateway {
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
  }
}

export function getComposioGateway(): ComposioGateway | null {
  const client = getComposio()
  if (!client) return null
  gateway ??= createComposioGateway(client)
  return gateway
}

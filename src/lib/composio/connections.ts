import type { ComposioConnectionStatus, ToolkitSlug } from "@/lib/composio/toolkits"

export type ComposioAccountStatus =
  | "INITIALIZING"
  | "INITIATED"
  | "ACTIVE"
  | "FAILED"
  | "EXPIRED"
  | "INACTIVE"
  | "REVOKED"

export type ComposioAccount = {
  id: string
  status: ComposioAccountStatus
}

export type CatalogToolkit = {
  slug: ToolkitSlug
  name: string
  logo: string | null
  description: string | null
  categories: readonly string[]
}

export interface ComposioGateway {
  listAccounts(userId: string, toolkit: ToolkitSlug): Promise<readonly ComposioAccount[]>
  createConnectLink(userId: string, toolkit: ToolkitSlug, callbackUrl: string): Promise<string | null>
  deleteAccount(accountId: string): Promise<void>
  searchToolkits(query: string, limit: number): Promise<readonly CatalogToolkit[]>
  findToolkit(slug: ToolkitSlug): Promise<CatalogToolkit | null>
}

export type ComposioFailure = "unconfigured" | "unavailable"

export type ComposioResult<T> = { ok: true; value: T } | { ok: false; error: ComposioFailure }

const PENDING_STATUSES: ReadonlySet<ComposioAccountStatus> = new Set(["INITIALIZING", "INITIATED"])

const REMOVABLE_STATUSES: ReadonlySet<ComposioAccountStatus> = new Set([
  "INITIALIZING",
  "INITIATED",
  "ACTIVE",
])

export function toConnectionStatus(accounts: readonly ComposioAccount[]): ComposioConnectionStatus {
  if (accounts.some((account) => account.status === "ACTIVE")) return "connected"
  if (accounts.some((account) => PENDING_STATUSES.has(account.status))) return "pending"
  return "disconnected"
}

async function attempt<T>(gateway: ComposioGateway | null, run: (gateway: ComposioGateway) => Promise<T>): Promise<ComposioResult<T>> {
  if (!gateway) return { ok: false, error: "unconfigured" }
  try {
    return { ok: true, value: await run(gateway) }
  } catch {
    return { ok: false, error: "unavailable" }
  }
}

export function getConnectionStatus(
  gateway: ComposioGateway | null,
  userId: string,
  toolkit: ToolkitSlug,
): Promise<ComposioResult<ComposioConnectionStatus>> {
  return attempt(gateway, async (client) => toConnectionStatus(await client.listAccounts(userId, toolkit)))
}

export function startConnection(
  gateway: ComposioGateway | null,
  userId: string,
  toolkit: ToolkitSlug,
  callbackUrl: string,
): Promise<ComposioResult<string>> {
  return attempt(gateway, async (client) => {
    const redirectUrl = await client.createConnectLink(userId, toolkit, callbackUrl)
    if (!redirectUrl) throw new Error("Composio returned no Connect Link")
    return redirectUrl
  })
}

export function disconnect(
  gateway: ComposioGateway | null,
  userId: string,
  toolkit: ToolkitSlug,
): Promise<ComposioResult<ComposioConnectionStatus>> {
  return attempt(gateway, async (client) => {
    const accounts = await client.listAccounts(userId, toolkit)
    const removable = accounts.filter((account) => REMOVABLE_STATUSES.has(account.status))
    await Promise.all(removable.map((account) => client.deleteAccount(account.id)))
    return "disconnected" as const
  })
}

export function searchCatalog(
  gateway: ComposioGateway | null,
  query: string,
  limit: number,
): Promise<ComposioResult<readonly CatalogToolkit[]>> {
  return attempt(gateway, (client) => client.searchToolkits(query, limit))
}

export function findCatalogToolkit(
  gateway: ComposioGateway | null,
  slug: ToolkitSlug,
): Promise<ComposioResult<CatalogToolkit | null>> {
  return attempt(gateway, (client) => client.findToolkit(slug))
}

import "server-only";
import {
  findCatalogToolkit,
  getConnectionStatus,
  searchCatalog,
  type CatalogToolkit,
  type ComposioFailure,
  type ComposioGateway,
} from "@/lib/composio/connections";
import { isCuratedToolkit, type ToolkitSlug } from "@/lib/composio/toolkits";
import type {
  ConnectionAccess,
  ConnectionCheck,
  ConnectionsChange,
  ConnectionsChangeSink,
  ConnectionsError,
  ConnectionsResult,
  ConnectionsSubject,
  ToolConnectionDecision,
  ToolConnectionRecord,
  ToolConnectionsStatus,
  ToolConnectionState,
} from "@/modules/connections/@types";
import {
  CATALOG_SEARCH_LIMIT,
  OFFERED_TOOLS,
  TOOL_CONNECTION_CATALOG_VERSION,
  TOOL_CONNECTION_RESOLVED_DECISIONS,
} from "@/modules/connections/constants/connections";
import type { ToolConnectionRepository } from "@/modules/connections/server/connection-repository";
import {
  authorizeConnectionSchema,
  catalogSearchSchema,
  catalogTool,
  orderedAccess,
  setAsideConnectionSchema,
  toolkitInputSchema,
} from "@/modules/connections/validators/tool-connection";

export type ConnectionsServiceOptions = {
  repository: ToolConnectionRepository;
  getGateway: () => ComposioGateway | null;
  onChange?: ConnectionsChangeSink;
  onChangeFailure?: (change: ConnectionsChange, error: unknown) => void;
};

const RESOLVED: ReadonlySet<ToolConnectionDecision> = new Set(
  TOOL_CONNECTION_RESOLVED_DECISIONS,
);

const LIVE: ReadonlySet<ToolConnectionDecision> = new Set([
  "authorized",
  "connected",
]);

const PROVIDER_ERRORS: Record<ComposioFailure, ConnectionsError> = {
  unconfigured: "connections_unavailable",
  unavailable: "provider_unavailable",
};

function latestFor(
  records: readonly ToolConnectionRecord[],
  toolkit: ToolkitSlug,
) {
  return records.findLast((record) => record.toolkit === toolkit) ?? null;
}

export function statusFromRecords(
  records: readonly ToolConnectionRecord[],
): ToolConnectionsStatus {
  const catalogSlugs = [...new Set(records.map((record) => record.toolkit))].filter(
    (toolkit) => !isCuratedToolkit(toolkit),
  );
  const offered = [...OFFERED_TOOLS, ...catalogSlugs.map(catalogTool)];
  const tools: ToolConnectionState[] = offered.map((tool) => {
    const latest = latestFor(records, tool.toolkit);
    return {
      tool,
      latest,
      resolved: latest !== null && RESOLVED.has(latest.decision),
    };
  });
  const state = tools.every((tool) => tool.resolved)
    ? "decided"
    : tools.some((tool) => tool.latest !== null)
      ? "in_progress"
      : "not_decided";
  return { state, catalogVersion: TOOL_CONNECTION_CATALOG_VERSION, tools };
}

function sameAccess(
  left: readonly ConnectionAccess[],
  right: readonly ConnectionAccess[],
) {
  return (
    left.length === right.length && left.every((value) => right.includes(value))
  );
}

export function createConnectionsService({
  repository,
  getGateway,
  onChange = () => undefined,
  onChangeFailure = () => undefined,
}: ConnectionsServiceOptions) {
  async function loadRecords(
    userId: string,
  ): Promise<ToolConnectionRecord[] | null> {
    try {
      const records = await repository.listRecords(userId);
      return [...records].sort((a, b) => a.sequence - b.sequence);
    } catch {
      return null;
    }
  }

  async function publish(change: ConnectionsChange) {
    try {
      await onChange(change);
    } catch (error) {
      onChangeFailure(change, error);
    }
  }

  async function insert(
    subject: ConnectionsSubject,
    toolkit: ToolkitSlug,
    decision: ToolConnectionDecision,
    access: readonly ConnectionAccess[],
  ): Promise<ToolConnectionRecord | null> {
    try {
      return await repository.insertRecord({
        userId: subject.userId,
        toolkit,
        decision,
        access: orderedAccess(access),
        catalogVersion: TOOL_CONNECTION_CATALOG_VERSION,
        sessionId: subject.sessionId,
      });
    } catch {
      return null;
    }
  }

  function isConfigured() {
    return getGateway() !== null;
  }

  async function getStatus(
    userId: string,
  ): Promise<ConnectionsResult<ToolConnectionsStatus>> {
    const records = await loadRecords(userId);
    if (records === null)
      return { ok: false, error: "connections_store_unavailable" };
    return { ok: true, value: statusFromRecords(records) };
  }

  async function authorize(
    subject: ConnectionsSubject,
    input: unknown,
  ): Promise<ConnectionsResult<ToolConnectionRecord>> {
    const parsed = authorizeConnectionSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: "invalid_input" };
    if (!isConfigured()) return { ok: false, error: "connections_unavailable" };
    const { toolkit, access } = parsed.data;
    const records = await loadRecords(subject.userId);
    if (records === null)
      return { ok: false, error: "connections_store_unavailable" };
    const latest = latestFor(records, toolkit);
    if (latest?.decision === "connected")
      return { ok: false, error: "already_connected" };
    if (latest?.decision === "authorized" && sameAccess(latest.access, access))
      return { ok: true, value: latest };
    if (!isCuratedToolkit(toolkit)) {
      const found = await findCatalogToolkit(getGateway(), toolkit);
      if (!found.ok) return { ok: false, error: PROVIDER_ERRORS[found.error] };
      if (found.value === null) return { ok: false, error: "toolkit_unavailable" };
    }

    const recorded = await insert(subject, toolkit, "authorized", access);
    if (recorded === null)
      return { ok: false, error: "connections_store_unavailable" };
    await publish({
      type: "connections.authorized",
      userId: subject.userId,
      recordId: recorded.id,
      toolkit,
      access: recorded.access,
    });
    return { ok: true, value: recorded };
  }

  async function setAside(
    subject: ConnectionsSubject,
    input: unknown,
  ): Promise<ConnectionsResult<ToolConnectionRecord>> {
    const parsed = setAsideConnectionSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: "invalid_input" };
    const { toolkit, decision } = parsed.data;
    const records = await loadRecords(subject.userId);
    if (records === null)
      return { ok: false, error: "connections_store_unavailable" };
    const latest = latestFor(records, toolkit);
    if (latest === null && !isCuratedToolkit(toolkit))
      return { ok: false, error: "invalid_input" };
    if (latest?.decision === "connected")
      return { ok: false, error: "already_connected" };
    if (latest?.decision === decision) return { ok: true, value: latest };

    const recorded = await insert(subject, toolkit, decision, []);
    if (recorded === null)
      return { ok: false, error: "connections_store_unavailable" };
    await publish({
      type: "connections.set_aside",
      userId: subject.userId,
      recordId: recorded.id,
      toolkit,
      decision,
    });
    return { ok: true, value: recorded };
  }

  async function deferRemaining(
    subject: ConnectionsSubject,
  ): Promise<ConnectionsResult<ToolConnectionsStatus>> {
    const records = await loadRecords(subject.userId);
    if (records === null)
      return { ok: false, error: "connections_store_unavailable" };
    const open = statusFromRecords(records).tools.filter((tool) => tool.latest === null || !(tool.resolved || LIVE.has(tool.latest.decision)))
    for (const { tool } of open) {
      const recorded = await insert(subject, tool.toolkit, "deferred", []);
      if (recorded === null)
        return { ok: false, error: "connections_store_unavailable" };
      records.push(recorded);
      await publish({
        type: "connections.set_aside",
        userId: subject.userId,
        recordId: recorded.id,
        toolkit: tool.toolkit,
        decision: "deferred",
      });
    }
    return { ok: true, value: statusFromRecords(records) };
  }

  async function verify(
    subject: ConnectionsSubject,
    input: unknown,
  ): Promise<ConnectionsResult<ConnectionCheck>> {
    const parsed = toolkitInputSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: "invalid_input" };
    const { toolkit } = parsed.data;
    const records = await loadRecords(subject.userId);
    if (records === null)
      return { ok: false, error: "connections_store_unavailable" };
    const latest = latestFor(records, toolkit);
    if (latest === null || !LIVE.has(latest.decision))
      return { ok: false, error: "authorization_required" };

    const status = await getConnectionStatus(
      getGateway(),
      subject.userId,
      toolkit,
    );
    if (!status.ok) return { ok: false, error: PROVIDER_ERRORS[status.error] };
    if (status.value !== "connected" || latest.decision === "connected")
      return { ok: true, value: status.value };

    const recorded = await insert(subject, toolkit, "connected", latest.access);
    if (recorded === null)
      return { ok: false, error: "connections_store_unavailable" };
    await publish({
      type: "connections.connected",
      userId: subject.userId,
      recordId: recorded.id,
      toolkit,
      access: recorded.access,
    });
    return { ok: true, value: "connected" };
  }

  async function canStartConnection(
    userId: string,
    toolkit: ToolkitSlug,
  ): Promise<boolean> {
    const records = await loadRecords(userId);
    return (
      records !== null && latestFor(records, toolkit)?.decision === "authorized"
    );
  }

  async function recordDisconnection(
    subject: ConnectionsSubject,
    toolkit: ToolkitSlug,
  ): Promise<ConnectionsResult<ToolConnectionRecord | null>> {
    const records = await loadRecords(subject.userId);
    if (records === null)
      return { ok: false, error: "connections_store_unavailable" };
    const latest = latestFor(records, toolkit);
    if (latest === null || !LIVE.has(latest.decision))
      return { ok: true, value: null };
    const recorded = await insert(subject, toolkit, "disconnected", []);
    if (recorded === null)
      return { ok: false, error: "connections_store_unavailable" };
    await publish({
      type: "connections.disconnected",
      userId: subject.userId,
      recordId: recorded.id,
      toolkit,
      access: latest.access,
    });
    return { ok: true, value: recorded };
  }

  async function search(
    input: unknown,
  ): Promise<ConnectionsResult<readonly CatalogToolkit[]>> {
    const parsed = catalogSearchSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: "invalid_input" };
    const found = await searchCatalog(
      getGateway(),
      parsed.data.query,
      CATALOG_SEARCH_LIMIT + OFFERED_TOOLS.length,
    );
    if (!found.ok) return { ok: false, error: PROVIDER_ERRORS[found.error] };
    return {
      ok: true,
      value: found.value
        .filter((toolkit) => !isCuratedToolkit(toolkit.slug))
        .slice(0, CATALOG_SEARCH_LIMIT),
    };
  }

  async function describeCatalogToolkits(
    slugs: readonly ToolkitSlug[],
  ): Promise<Readonly<Record<ToolkitSlug, CatalogToolkit>>> {
    const gateway = getGateway();
    const entries = await Promise.all(
      slugs
        .filter((slug) => !isCuratedToolkit(slug))
        .map(async (slug) => {
          const found = await findCatalogToolkit(gateway, slug);
          return found.ok && found.value ? ([slug, found.value] as const) : null;
        }),
    );
    return Object.fromEntries(entries.filter((entry) => entry !== null));
  }

  return {
    search,
    describeCatalogToolkits,
    isConfigured,
    getStatus,
    authorize,
    setAside,
    deferRemaining,
    verify,
    canStartConnection,
    recordDisconnection,
  };
}

export type ConnectionsService = ReturnType<typeof createConnectionsService>;

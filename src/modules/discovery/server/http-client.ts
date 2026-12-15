import type { FetchResult, SourceHttpClient, SourceOutcome } from "@/modules/discovery/@types"
import { SOURCE_HTTP_POLICY } from "@/modules/discovery/constants/sources"

type FetchFailureOutcome = Exclude<SourceOutcome, "success" | "partial">

export type HttpClientOptions = {
  fetchImpl?: typeof fetch
  sleep?: (ms: number) => Promise<void>
  random?: () => number
  policy?: Partial<typeof SOURCE_HTTP_POLICY>
}

class ResponseTooLargeError extends Error {
  constructor() {
    super("Response exceeds the source size limit")
    this.name = "ResponseTooLargeError"
  }
}

export function classifyStatus(status: number): FetchFailureOutcome {
  if (status === 404 || status === 410) return "not_found"
  if (status === 401 || status === 403 || status === 451) return "policy_blocked"
  if (status === 429) return "rate_limited"
  if (status === 408 || status === 425 || status >= 500) return "retryable"
  return "terminal"
}

export function parseRetryAfter(value: string | null, now: number, maxMs: number): number | null {
  if (!value) return null
  const seconds = Number(value)
  if (Number.isFinite(seconds) && seconds >= 0) return Math.min(seconds * 1000, maxMs)
  const date = Date.parse(value)
  if (Number.isNaN(date)) return null
  return Math.min(Math.max(0, date - now), maxMs)
}

function isRetryable(outcome: FetchFailureOutcome) {
  return outcome === "retryable" || outcome === "rate_limited"
}

async function readBounded(response: Response, maxBytes: number): Promise<{ text: string; bytes: number }> {
  const declared = Number(response.headers.get("content-length"))
  if (Number.isFinite(declared) && declared > maxBytes) throw new ResponseTooLargeError()
  if (response.body === null) return { text: "", bytes: 0 }
  const reader = response.body.getReader()
  const chunks: Uint8Array[] = []
  let bytes = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    bytes += value.byteLength
    if (bytes > maxBytes) {
      await reader.cancel()
      throw new ResponseTooLargeError()
    }
    chunks.push(value)
  }
  const merged = new Uint8Array(bytes)
  let offset = 0
  for (const chunk of chunks) {
    merged.set(chunk, offset)
    offset += chunk.byteLength
  }
  return { text: new TextDecoder().decode(merged), bytes }
}

export function createSourceHttpClient({
  fetchImpl = fetch,
  sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  random = Math.random,
  policy: overrides = {},
}: HttpClientOptions = {}): SourceHttpClient {
  const policy = { ...SOURCE_HTTP_POLICY, ...overrides }

  async function attempt(url: string, allowedOrigin: string): Promise<FetchResult> {
    let response: Response
    try {
      response = await fetchImpl(url, {
        method: "GET",
        headers: { accept: "application/json", "user-agent": policy.userAgent },
        redirect: "follow",
        signal: AbortSignal.timeout(policy.timeoutMs),
      })
    } catch {
      return { ok: false, outcome: "retryable", status: null, requests: 1, bytes: 0, retryAfterMs: null }
    }
    if (response.url && new URL(response.url).origin !== allowedOrigin) {
      await response.body?.cancel()
      return { ok: false, outcome: "policy_blocked", status: response.status, requests: 1, bytes: 0, retryAfterMs: null }
    }
    if (!response.ok) {
      await response.body?.cancel()
      return {
        ok: false,
        outcome: classifyStatus(response.status),
        status: response.status,
        requests: 1,
        bytes: 0,
        retryAfterMs: parseRetryAfter(response.headers.get("retry-after"), Date.now(), policy.maxRetryAfterMs),
      }
    }
    try {
      const { text, bytes } = await readBounded(response, policy.maxResponseBytes)
      try {
        return { ok: true, body: JSON.parse(text), bytes, requests: 1 }
      } catch {
        return { ok: false, outcome: "schema_drift", status: response.status, requests: 1, bytes, retryAfterMs: null }
      }
    } catch (error) {
      const outcome = error instanceof ResponseTooLargeError ? "terminal" : "retryable"
      return { ok: false, outcome, status: response.status, requests: 1, bytes: 0, retryAfterMs: null }
    }
  }

  return {
    async getJson(url, allowedOrigin) {
      if (new URL(url).origin !== allowedOrigin) {
        return { ok: false, outcome: "policy_blocked", status: null, requests: 0, bytes: 0, retryAfterMs: null }
      }
      let requests = 0
      let bytes = 0
      let last: FetchResult | null = null
      for (let index = 0; index < policy.maxAttempts; index += 1) {
        const result = await attempt(url, allowedOrigin)
        requests += result.requests
        bytes += result.bytes
        if (result.ok) return { ...result, requests, bytes }
        last = result
        if (!isRetryable(result.outcome) || index === policy.maxAttempts - 1) break
        if (result.retryAfterMs !== null && result.retryAfterMs >= policy.maxRetryAfterMs) break
        const backoff = Math.min(policy.maxBackoffMs, policy.baseBackoffMs * 2 ** index)
        await sleep(result.retryAfterMs ?? Math.round(backoff / 2 + (random() * backoff) / 2))
      }
      return { ...(last as Extract<FetchResult, { ok: false }>), requests, bytes }
    },
  }
}

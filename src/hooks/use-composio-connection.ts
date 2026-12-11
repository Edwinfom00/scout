"use client"

import { useCallback, useEffect, useState } from "react"
import {
  ComposioConnectionError,
  fetchConnectionStatus,
  removeConnection,
  requestConnectLink,
} from "@/lib/composio/connection-client"
import {
  COMPOSIO_ERRORS,
  type ComposioConnectionStatus,
  type ComposioErrorCode,
  type ToolkitSlug,
} from "@/lib/composio/toolkits"

type ConnectionState = {
  status: ComposioConnectionStatus | "loading"
  error: ComposioErrorCode | null
  isBusy: boolean
}

const INITIAL_STATE: ConnectionState = { status: "loading", error: null, isBusy: false }

function toErrorCode(error: unknown): ComposioErrorCode {
  return error instanceof ComposioConnectionError ? error.code : COMPOSIO_ERRORS.unavailable
}

function currentPath(): string {
  return `${window.location.pathname}${window.location.search}`
}

type UseComposioConnectionOptions = {
  enabled?: boolean
}

export function useComposioConnection(toolkit: ToolkitSlug, { enabled = true }: UseComposioConnectionOptions = {}) {
  const [state, setState] = useState<ConnectionState>(INITIAL_STATE)

  const load = useCallback(async () => {
    try {
      const status = await fetchConnectionStatus(toolkit)
      setState({ status, error: null, isBusy: false })
    } catch (error) {
      setState({ status: "disconnected", error: toErrorCode(error), isBusy: false })
    }
  }, [toolkit])

  useEffect(() => {
    if (!enabled) return
    let active = true
    fetchConnectionStatus(toolkit)
      .then((status) => active && setState({ status, error: null, isBusy: false }))
      .catch((error: unknown) => active && setState({ status: "disconnected", error: toErrorCode(error), isBusy: false }))
    return () => {
      active = false
    }
  }, [toolkit, enabled])

  const refresh = useCallback(async () => {
    setState((previous) => ({ ...previous, isBusy: true }))
    await load()
  }, [load])

  const connect = useCallback(
    async (returnTo: string = currentPath()) => {
      setState((previous) => ({ ...previous, isBusy: true, error: null }))
      try {
        window.location.assign(await requestConnectLink(toolkit, returnTo))
      } catch (error) {
        setState((previous) => ({ ...previous, isBusy: false, error: toErrorCode(error) }))
      }
    },
    [toolkit],
  )

  const disconnect = useCallback(async () => {
    setState((previous) => ({ ...previous, isBusy: true, error: null }))
    try {
      const status = await removeConnection(toolkit)
      setState({ status, error: null, isBusy: false })
    } catch (error) {
      setState((previous) => ({ ...previous, isBusy: false, error: toErrorCode(error) }))
    }
  }, [toolkit])

  return {
    toolkit,
    status: enabled ? state.status : "disconnected",
    error: state.error,
    isLoading: enabled && state.status === "loading",
    isConnected: enabled && state.status === "connected",
    isBusy: state.isBusy,
    connect,
    disconnect,
    refresh,
  }
}

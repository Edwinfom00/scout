"use client"

import { createContext, useContext } from "react"
import { catchError, type ErrorInfo } from "next/error"

type ErrorBoundaryState = {
  error: unknown
  retry: () => void
}

const ErrorBoundaryContext = createContext<ErrorBoundaryState | null>(null)

export function useErrorBoundary() {
  return useContext(ErrorBoundaryContext)
}

type ErrorBoundaryProps = {
  fallback: React.ReactNode
}

function ErrorBoundaryFallback({ fallback }: ErrorBoundaryProps, { error, retry }: ErrorInfo) {
  return <ErrorBoundaryContext.Provider value={{ error, retry }}>{fallback}</ErrorBoundaryContext.Provider>
}

export const ErrorBoundary = catchError(ErrorBoundaryFallback)

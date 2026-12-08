"use client"

import { createContext, useContext, useState, type ReactNode } from "react"
import { useStore } from "zustand"
import { createStore, type StateCreator, type StoreApi } from "zustand/vanilla"

type StoreProviderProps<TState> = {
  children: ReactNode
  initialState?: Partial<TState>
}

export function createStoreContext<TState>(
  name: string,
  initializer: StateCreator<TState>,
) {
  const StoreContext = createContext<StoreApi<TState> | null>(null)

  function StoreProvider({ children, initialState }: StoreProviderProps<TState>) {
    const [store] = useState(() =>
      createStore<TState>()((set, get, api) => ({
        ...initializer(set, get, api),
        ...initialState,
      })),
    )

    return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>
  }

  function useStoreApi() {
    const store = useContext(StoreContext)
    if (!store) {
      throw new Error(`${name} store hook must be used within its StoreProvider`)
    }
    return store
  }

  function useBoundStore<TSelected>(selector: (state: TState) => TSelected) {
    return useStore(useStoreApi(), selector)
  }

  return { StoreProvider, useStore: useBoundStore, useStoreApi }
}

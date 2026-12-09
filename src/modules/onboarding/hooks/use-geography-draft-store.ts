"use client"

import { create } from "zustand"
import { createJSONStorage, persist } from "zustand/middleware"
import { GEOGRAPHY_DRAFT_STORAGE_KEY } from "@/modules/onboarding/constants/geography"
import type { GeographyDraftValues } from "@/modules/onboarding/hooks/geography-draft"

export type GeographyDraft = {
  ownerKey: string
  baseVersion: number | null
  values: GeographyDraftValues
  savedAt: number
}

type GeographyDraftState = {
  draft: GeographyDraft | null
  saveDraft: (draft: GeographyDraft) => void
  clearDraft: () => void
}

export const useGeographyDraftStore = create<GeographyDraftState>()(
  persist(
    (set) => ({
      draft: null,
      saveDraft: (draft) => set({ draft }),
      clearDraft: () => set({ draft: null }),
    }),
    {
      name: GEOGRAPHY_DRAFT_STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ draft: state.draft }),
      skipHydration: true,
    },
  ),
)

export function geographyDraftFor(draft: GeographyDraft | null, ownerKey: string, baseVersion: number | null) {
  return draft !== null && draft.ownerKey === ownerKey && draft.baseVersion === baseVersion ? draft : null
}

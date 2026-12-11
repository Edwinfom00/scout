"use client"

import { create } from "zustand"
import { createJSONStorage, persist } from "zustand/middleware"
import { CAREER_OBJECTIVES_DRAFT_STORAGE_KEY } from "@/modules/onboarding/constants/career-objectives"
import type { CareerObjectivesDraftValues } from "@/modules/onboarding/hooks/career-objectives-draft"

export type CareerObjectivesDraft = {
  ownerKey: string
  baseVersion: number | null
  values: CareerObjectivesDraftValues
  savedAt: number
}

type CareerObjectivesDraftState = {
  draft: CareerObjectivesDraft | null
  saveDraft: (draft: CareerObjectivesDraft) => void
  clearDraft: () => void
}

export const useCareerObjectivesDraftStore = create<CareerObjectivesDraftState>()(
  persist(
    (set) => ({
      draft: null,
      saveDraft: (draft) => set({ draft }),
      clearDraft: () => set({ draft: null }),
    }),
    {
      name: CAREER_OBJECTIVES_DRAFT_STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ draft: state.draft }),
      skipHydration: true,
    },
  ),
)

export function careerObjectivesDraftFor(
  draft: CareerObjectivesDraft | null,
  ownerKey: string,
  baseVersion: number | null,
) {
  return draft !== null && draft.ownerKey === ownerKey && draft.baseVersion === baseVersion ? draft : null
}

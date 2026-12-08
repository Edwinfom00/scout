"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { ProfileDialogKind } from "@/modules/onboarding/@types";
import type {
  CertificationInput,
  EducationInput,
  ExperienceInput,
  ProfessionalProfileInput,
  ProjectInput,
} from "@/modules/professional-profile/validators/profile";

export const PROFILE_DRAFT_STORAGE_KEY = "scout.onboarding.profile-draft";

export type ProfileDraft = {
  ownerKey: string;
  baseVersion: number | null;
  values: ProfessionalProfileInput;
  savedAt: number;
};

export type EntryDraftValues = {
  experience: ExperienceInput;
  education: EducationInput;
  project: ProjectInput;
  certification: CertificationInput;
};

type EntryDrafts = {
  [Kind in ProfileDialogKind]?: {
    ownerKey: string;
    values: EntryDraftValues[Kind];
  };
};

type ProfileDraftState = {
  draft: ProfileDraft | null;
  entryDrafts: EntryDrafts;
  saveDraft: (draft: ProfileDraft) => void;
  clearDraft: () => void;
  saveEntryDraft: <Kind extends ProfileDialogKind>(
    kind: Kind,
    ownerKey: string,
    values: EntryDraftValues[Kind],
  ) => void;
  clearEntryDraft: (kind: ProfileDialogKind) => void;
};

export const useProfileDraftStore = create<ProfileDraftState>()(
  persist(
    (set) => ({
      draft: null,
      entryDrafts: {},
      saveDraft: (draft) => set({ draft }),
      clearDraft: () => set({ draft: null, entryDrafts: {} }),
      saveEntryDraft: (kind, ownerKey, values) =>
        set((state) => ({
          entryDrafts: { ...state.entryDrafts, [kind]: { ownerKey, values } },
        })),
      clearEntryDraft: (kind) =>
        set((state) => ({
          entryDrafts: { ...state.entryDrafts, [kind]: undefined },
        })),
    }),
    {
      name: PROFILE_DRAFT_STORAGE_KEY,
      version: 2,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        draft: state.draft,
        entryDrafts: state.entryDrafts,
      }),
      migrate: () => ({ draft: null, entryDrafts: {} }),
      skipHydration: true,
    },
  ),
);

export function draftFor(
  draft: ProfileDraft | null,
  ownerKey: string,
  baseVersion: number | null,
) {
  return draft !== null &&
    draft.ownerKey === ownerKey &&
    draft.baseVersion === baseVersion
    ? draft
    : null;
}

export function entryDraftFor<Kind extends ProfileDialogKind>(
  kind: Kind,
  ownerKey: string,
) {
  const stored = useProfileDraftStore.getState().entryDrafts[kind];
  return stored && stored.ownerKey === ownerKey
    ? (stored.values as EntryDraftValues[Kind])
    : null;
}

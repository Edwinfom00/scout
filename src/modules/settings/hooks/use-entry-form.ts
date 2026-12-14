"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"
import type { Resolver } from "react-hook-form"
import type { ProfileDialogKind } from "@/modules/onboarding/@types"
import { useEntryEditor, type EntrySaveOutcome } from "@/modules/onboarding/hooks/use-entry-editor"
import type { EntryDraftValues } from "@/modules/onboarding/hooks/use-profile-draft-store"
import type { EntryPersistence } from "@/modules/onboarding/ui/components/entry-dialog-footer"
import {
  entryIssues,
  removeEntry,
  upsertEntry,
  type ProfileEntrySection,
} from "@/modules/settings/hooks/profile-values"
import type { ProfileSave, ProfileSaveError } from "@/modules/settings/hooks/use-profile-save"

const SECTION_OF = {
  experience: "experiences",
  education: "education",
  project: "projects",
  certification: "certifications",
} as const satisfies Record<ProfileDialogKind, ProfileEntrySection>

type UseSettingsEntryOptions<Kind extends ProfileDialogKind, TOutput> = {
  kind: Kind
  resolver: Resolver<EntryDraftValues[Kind], unknown, TOutput>
  blank: () => EntryDraftValues[Kind]
  profile: ProfileSave
  ownerKey: string
}

export function useSettingsEntry<Kind extends ProfileDialogKind, TOutput>({
  kind,
  resolver,
  blank,
  profile,
  ownerKey,
}: UseSettingsEntryOptions<Kind, TOutput>) {
  type Entry = EntryDraftValues[Kind]
  const t = useTranslations("settings.form")
  const section = SECTION_OF[kind]
  const [error, setError] = useState<ProfileSaveError | null>(null)
  const [editedIndex, setEditedIndex] = useState<number | null>(null)
  const entries = () => profile.values()[section] as unknown as readonly Entry[]

  const persist = async (next: (current: readonly Entry[]) => Entry[], at: number): Promise<EntrySaveOutcome> => {
    setError(null)
    const result = await profile.save((values) => ({
      ...values,
      [section]: next(values[section] as unknown as readonly Entry[]),
    }))
    if (result.ok) return { ok: true }
    setError(result.error)
    return { ok: false, issues: entryIssues(result.issues, section, at) }
  }

  const editor = useEntryEditor<Kind, TOutput>({
    kind,
    resolver,
    blank,
    ownerKey,
    onSave: (values, index) => persist((current) => upsertEntry(current, values, index), index ?? entries().length),
  })

  const remove = async () => {
    if (editedIndex === null) return
    const outcome = await persist((current) => removeEntry(current, editedIndex), editedIndex)
    if (outcome.ok) editor.close()
  }

  const persistence: EntryPersistence = {
    isPending: profile.isPending,
    error: error ? t(`errors.${error}`) : null,
    savingLabel: t("saving"),
    deleteLabel: t("delete"),
    onDelete: editor.isOpen && !editor.isNew ? () => void remove() : undefined,
  }

  return {
    editor,
    persistence,
    openNew: () => {
      setError(null)
      setEditedIndex(null)
      editor.openNew()
    },
    openEdit: (index: number) => {
      const values = entries()[index]
      if (values === undefined) return
      setError(null)
      setEditedIndex(index)
      editor.openEdit(index, values)
    },
  }
}

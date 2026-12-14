"use client"

import { useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm, type DefaultValues, type FieldPath, type FieldValues } from "react-hook-form"
import type { ZodType } from "zod"
import {
  BLANK_ENTRIES,
  entryIssues,
  removeEntry,
  upsertEntry,
  type ProfileEntrySection,
  type ProfileEntryValues,
} from "@/modules/settings/hooks/profile-values"
import type { ProfileSave, ProfileSaveError } from "@/modules/settings/hooks/use-profile-save"

type EntryTarget = { index: number | null } | null

export function useEntryForm<Section extends ProfileEntrySection>(
  section: Section,
  schema: ZodType<unknown, ProfileEntryValues[Section]>,
  profile: ProfileSave,
) {
  type Values = ProfileEntryValues[Section] & FieldValues
  const [target, setTarget] = useState<EntryTarget>(null)
  const [error, setError] = useState<ProfileSaveError | null>(null)
  const form = useForm<Values>({
    resolver: zodResolver(schema as never) as never,
    mode: "onTouched",
  })

  const open = (index: number | null) => {
    const values = index === null ? BLANK_ENTRIES[section]() : profile.values()[section][index]
    if (!values) return
    setError(null)
    form.reset(values as DefaultValues<Values>)
    setTarget({ index })
  }

  const close = () => setTarget(null)

  const persist = async (next: (entries: readonly Values[]) => Values[], at: number) => {
    setError(null)
    const result = await profile.save((values) => ({
      ...values,
      [section]: next(values[section] as unknown as readonly Values[]),
    }))
    if (result.ok) {
      close()
      return
    }
    setError(result.error)
    for (const { field, code } of entryIssues(result.issues, section, at)) {
      form.setError(field as FieldPath<Values>, { type: "server", message: code })
    }
  }

  const onSubmit = form.handleSubmit(async () => {
    if (target === null) return
    const entry = form.getValues()
    const at = target.index ?? profile.values()[section].length
    await persist((entries) => upsertEntry(entries, entry, target.index), at)
  })

  const remove = async () => {
    if (target?.index === null || target === null) return
    const index = target.index
    await persist((entries) => removeEntry(entries, index), index)
  }

  return {
    form,
    isOpen: target !== null,
    isNew: target?.index === null,
    openNew: () => open(null),
    openEdit: (index: number) => open(index),
    close,
    onSubmit,
    remove,
    error,
    isPending: profile.isPending,
  }
}

export type EntryForm<Section extends ProfileEntrySection> = ReturnType<typeof useEntryForm<Section>>

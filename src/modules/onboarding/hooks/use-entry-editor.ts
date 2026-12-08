"use client"

import { useState } from "react"
import { useForm, type DefaultValues, type Resolver } from "react-hook-form"
import {
  entryDraftFor,
  useProfileDraftStore,
  type EntryDraftValues,
} from "@/modules/onboarding/hooks/use-profile-draft-store"
import type { ProfileEntryKind } from "@/modules/professional-profile/@types"

type EditorTarget = { index: number | null } | null

type UseEntryEditorOptions<Kind extends ProfileEntryKind, TOutput> = {
  kind: Kind
  resolver: Resolver<EntryDraftValues[Kind], unknown, TOutput>
  blank: () => EntryDraftValues[Kind]
  ownerKey: string
  onSave: (values: EntryDraftValues[Kind], index: number | null) => void
}

export function useEntryEditor<Kind extends ProfileEntryKind, TOutput>({
  kind,
  resolver,
  blank,
  ownerKey,
  onSave,
}: UseEntryEditorOptions<Kind, TOutput>) {
  const [target, setTarget] = useState<EditorTarget>(null)
  const [isExpanded, setIsExpanded] = useState(false)
  const [isConfirmOpen, setIsConfirmOpen] = useState(false)
  const [createMore, setCreateMore] = useState(false)
  const saveEntryDraft = useProfileDraftStore((state) => state.saveEntryDraft)
  const clearEntryDraft = useProfileDraftStore((state) => state.clearEntryDraft)

  const form = useForm<EntryDraftValues[Kind], unknown, TOutput>({ resolver, mode: "onTouched" })
  const isNew = target !== null && target.index === null

  const load = (values: EntryDraftValues[Kind], fresh: EntryDraftValues[Kind]) => {
    form.reset(fresh as DefaultValues<EntryDraftValues[Kind]>)
    if (values !== fresh) form.reset(values as DefaultValues<EntryDraftValues[Kind]>, { keepDefaultValues: true })
  }

  const openNew = () => {
    const fresh = blank()
    load(entryDraftFor(kind, ownerKey) ?? fresh, fresh)
    setTarget({ index: null })
  }

  const openEdit = (index: number, values: EntryDraftValues[Kind]) => {
    load(values, values)
    setTarget({ index })
  }

  const close = () => {
    setTarget(null)
    setIsConfirmOpen(false)
  }

  const requestClose = () => {
    if (form.formState.isDirty) setIsConfirmOpen(true)
    else close()
  }

  const saveDraftAndClose = () => {
    if (isNew) saveEntryDraft(kind, ownerKey, form.getValues())
    close()
  }

  const discardAndClose = () => {
    if (isNew) clearEntryDraft(kind)
    close()
  }

  const apply = (values: Partial<EntryDraftValues[Kind]>) => {
    form.reset({ ...form.getValues(), ...values } as DefaultValues<EntryDraftValues[Kind]>, { keepDefaultValues: true })
  }

  const onSubmit = form.handleSubmit(() => {
    if (target === null) return
    onSave(form.getValues(), target.index)
    if (target.index === null) clearEntryDraft(kind)
    if (target.index === null && createMore) {
      form.reset(blank() as DefaultValues<EntryDraftValues[Kind]>)
      return
    }
    close()
  })

  return {
    form,
    isOpen: target !== null,
    isNew,
    openNew,
    openEdit,
    requestClose,
    isConfirmOpen,
    setIsConfirmOpen,
    saveDraftAndClose,
    discardAndClose,
    isExpanded,
    toggleExpanded: () => setIsExpanded((expanded) => !expanded),
    createMore,
    setCreateMore,
    apply,
    onSubmit,
  }
}

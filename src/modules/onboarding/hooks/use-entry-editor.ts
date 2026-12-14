"use client"

import { useState } from "react"
import { useForm, type DefaultValues, type FieldPath, type Resolver } from "react-hook-form"
import {
  entryDraftFor,
  useProfileDraftStore,
  type EntryDraftValues,
} from "@/modules/onboarding/hooks/use-profile-draft-store"
import type { ProfileDialogKind } from "@/modules/onboarding/@types"

type EditorTarget = { index: number | null } | null

type KnownIssue = { field: string; code: string }

export type EntrySaveOutcome = { ok: true } | { ok: false; issues: readonly KnownIssue[] }

type UseEntryEditorOptions<Kind extends ProfileDialogKind, TOutput> = {
  kind: Kind
  resolver: Resolver<EntryDraftValues[Kind], unknown, TOutput>
  blank: () => EntryDraftValues[Kind]
  ownerKey: string
  onSave: (values: EntryDraftValues[Kind], index: number | null) => void | Promise<EntrySaveOutcome>
}

export function useEntryEditor<Kind extends ProfileDialogKind, TOutput>({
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

  const revealIssues = async (issues: readonly KnownIssue[]) => {
    await form.handleSubmit(
      () => undefined,
      () => undefined,
    )()
    for (const { field, code } of issues) {
      const path = field as FieldPath<EntryDraftValues[Kind]>
      if (!form.getFieldState(path).error) form.setError(path, { type: "server", message: code })
    }
  }

  const openEdit = (index: number, values: EntryDraftValues[Kind], issues: readonly KnownIssue[] = []) => {
    load(values, values)
    setTarget({ index })
    if (issues.length > 0) void revealIssues(issues)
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

  const onSubmit = form.handleSubmit(async () => {
    if (target === null) return
    const outcome = await onSave(form.getValues(), target.index)
    if (outcome && !outcome.ok) {
      for (const { field, code } of outcome.issues) {
        form.setError(field as FieldPath<EntryDraftValues[Kind]>, { type: "server", message: code })
      }
      return
    }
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
    close,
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

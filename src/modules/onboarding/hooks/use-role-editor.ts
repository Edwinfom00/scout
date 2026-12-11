"use client"

import { useState } from "react"
import type { CareerObjectivesIssue } from "@/modules/targeting/@types"
import { foldTerm } from "@/modules/targeting/validators/term-text"
import { createRole, type DraftRole } from "@/modules/onboarding/hooks/career-objectives-draft"

type RoleEditorTarget = { index: number | null; values: DraftRole; initial: DraftRole }

export type RoleFieldIssues = Partial<Record<"title" | "seniority", CareerObjectivesIssue>>

type UseRoleEditorOptions = {
  roles: readonly DraftRole[]
  onSave: (role: DraftRole, index: number | null) => void
}

function sameRole(a: DraftRole, b: DraftRole) {
  return JSON.stringify(a) === JSON.stringify(b)
}

export function validateRole(role: DraftRole, others: readonly DraftRole[]): RoleFieldIssues {
  const issues: RoleFieldIssues = {}
  const title = role.title.trim()
  if (title === "") issues.title = "required"
  else if (others.some((other) => foldTerm(other.title) === foldTerm(title))) issues.title = "duplicate_role"
  if (role.seniority.length === 0) issues.seniority = "seniority_required"
  return issues
}

export function useRoleEditor({ roles, onSave }: UseRoleEditorOptions) {
  const [target, setTarget] = useState<RoleEditorTarget | null>(null)
  const [pendingNew, setPendingNew] = useState<DraftRole | null>(null)
  const [issues, setIssues] = useState<RoleFieldIssues>({})
  const [submitted, setSubmitted] = useState(false)
  const [isExpanded, setIsExpanded] = useState(false)
  const [isConfirmOpen, setIsConfirmOpen] = useState(false)
  const [createMore, setCreateMore] = useState(false)
  const isNew = target !== null && target.index === null
  const others = (index: number | null) => roles.filter((_, position) => position !== index)

  const open = (index: number | null, values: DraftRole, initial = values) => {
    setTarget({ index, values, initial })
    setIssues({})
    setSubmitted(false)
  }

  const openNew = (preset?: Partial<Omit<DraftRole, "id">>) => {
    const fresh = createRole(crypto.randomUUID())
    if (preset) open(null, { ...fresh, ...preset }, fresh)
    else open(null, pendingNew ?? fresh, fresh)
  }

  const openEdit = (index: number) => {
    const role = roles[index]
    if (!role) return
    open(index, role)
    const known = validateRole(role, others(index))
    if (Object.keys(known).length > 0) {
      setIssues(known)
      setSubmitted(true)
    }
  }

  const change = (patch: Partial<DraftRole>) => {
    if (target === null) return
    const values = { ...target.values, ...patch }
    setTarget({ ...target, values })
    if (submitted) setIssues(validateRole(values, others(target.index)))
  }

  const close = () => {
    setTarget(null)
    setIsConfirmOpen(false)
  }

  const requestClose = () => {
    if (target !== null && !sameRole(target.values, target.initial)) setIsConfirmOpen(true)
    else close()
  }

  const saveDraftAndClose = () => {
    if (target !== null && isNew) setPendingNew(target.values)
    close()
  }

  const discardAndClose = () => {
    if (isNew) setPendingNew(null)
    close()
  }

  const submit = (event?: React.FormEvent) => {
    event?.preventDefault()
    event?.stopPropagation()
    if (target === null) return
    const found = validateRole(target.values, others(target.index))
    setSubmitted(true)
    setIssues(found)
    if (Object.keys(found).length > 0) {
      document.getElementById(found.title ? "career-role-dialog-title" : "career-role-dialog-levels")?.focus()
      return
    }
    onSave({ ...target.values, title: target.values.title.trim() }, target.index)
    if (target.index === null) setPendingNew(null)
    if (target.index === null && createMore) {
      open(null, createRole(crypto.randomUUID()))
      return
    }
    close()
  }

  return {
    isOpen: target !== null,
    isNew,
    values: target?.values ?? null,
    issues,
    openNew,
    openEdit,
    change,
    requestClose,
    isConfirmOpen,
    setIsConfirmOpen,
    saveDraftAndClose,
    discardAndClose,
    isExpanded,
    toggleExpanded: () => setIsExpanded((expanded) => !expanded),
    createMore,
    setCreateMore,
    submit,
  }
}

export type RoleEditor = ReturnType<typeof useRoleEditor>

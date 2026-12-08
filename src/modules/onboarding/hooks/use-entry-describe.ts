"use client"

import { useState, useTransition } from "react"
import type { ProfileAssistError } from "@/modules/onboarding/@types"
import { proposeProfileEntry } from "@/modules/onboarding/server/actions"
import type { EntryProposal, ProfileEntryKind } from "@/modules/professional-profile/@types"
import { ENTRY_PROPOSAL_LIMITS } from "@/modules/professional-profile/constants/profile"

type DescribeError = ProfileAssistError | "description_too_short" | "generic"

type ProposalFor<Kind extends ProfileEntryKind> = Extract<EntryProposal, { kind: Kind }>["entry"]

export function useEntryDescribe<Kind extends ProfileEntryKind>(
  kind: Kind,
  onProposal: (entry: ProposalFor<Kind>) => void,
) {
  const [isOpen, setIsOpen] = useState(false)
  const [description, setDescription] = useState("")
  const [error, setError] = useState<DescribeError | null>(null)
  const [unknownFields, setUnknownFields] = useState<readonly string[] | null>(null)
  const [isPending, startTransition] = useTransition()

  const reset = () => {
    setIsOpen(false)
    setDescription("")
    setError(null)
    setUnknownFields(null)
  }

  const openPanel = () => {
    reset()
    setIsOpen(true)
  }

  const toggle = () => {
    if (isPending) return
    setError(null)
    setIsOpen((open) => !open)
  }

  const generate = () => {
    const text = description.trim()
    if (text.length < ENTRY_PROPOSAL_LIMITS.descriptionMin) {
      setError("description_too_short")
      return
    }
    setError(null)
    startTransition(async () => {
      try {
        const result = await proposeProfileEntry({ kind, description: text })
        if (!result.ok) {
          setError(result.error)
          return
        }
        if (result.proposal.kind !== kind) {
          setError("nothing_found")
          return
        }
        onProposal(result.proposal.entry as ProposalFor<Kind>)
        setUnknownFields(result.proposal.entry.unknownFields)
        setIsOpen(false)
      } catch {
        setError("generic")
      }
    })
  }

  return {
    isOpen,
    toggle,
    openPanel,
    description,
    setDescription,
    error,
    isPending,
    generate,
    unknownFields,
    dismissResult: () => setUnknownFields(null),
    reset,
    limits: ENTRY_PROPOSAL_LIMITS,
  }
}

export type EntryDescribe = ReturnType<typeof useEntryDescribe>

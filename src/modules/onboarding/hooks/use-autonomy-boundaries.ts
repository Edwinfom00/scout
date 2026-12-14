"use client"

import { useCallback, useState, useTransition } from "react"
import { useLocale } from "next-intl"
import { useRouter } from "@/i18n/navigation"
import type {
  ActionClassDecisionKind,
  ActionClassKey,
  ActionConnection,
  DelegationMode,
  PolicyMaterialSection,
} from "@/modules/delegation/@types"
import type {
  AutonomyStageError,
  AutonomyStageOverview,
  AutonomyStageResult,
  AutonomyStageView,
} from "@/modules/onboarding/@types"
import {
  approvePolicyStage,
  confirmTemplateStage,
  decideActionClassStage,
  generatePolicyStage,
  selectDelegationModeStage,
} from "@/modules/onboarding/server/actions"
import type { TemplateIssues, TemplateKey, TemplateLanguage, TemplateMode } from "@/modules/templates/@types"

export type AutonomyErrorCode = AutonomyStageError | "generic"

export type AutonomyBusyTarget =
  | "mode"
  | "policy:generate"
  | "policy:approve"
  | `${ActionClassKey}:${ActionConnection}`
  | TemplateKey
  | null

export type AutonomyFailure = { target: Exclude<AutonomyBusyTarget, null>; code: AutonomyErrorCode }

export type TemplateSubmission = {
  templateKey: TemplateKey
  language: TemplateLanguage
  subject: string
  body: string
  allowedModes: readonly TemplateMode[]
}

export type TemplateSubmitOutcome = { ok: true } | { ok: false; issues: TemplateIssues; code: AutonomyErrorCode | null }

type UseAutonomyBoundariesOptions = {
  stage: AutonomyStageOverview
  onDone?: () => void
}

export function actionClassTarget(actionClass: ActionClassKey, connection: ActionConnection) {
  return `${actionClass}:${connection}` as const
}

export function useAutonomyBoundaries({ stage, onDone }: UseAutonomyBoundariesOptions) {
  const router = useRouter()
  const locale = useLocale()
  const [view, setView] = useState<AutonomyStageView>(stage.view)
  const [busy, setBusy] = useState<AutonomyBusyTarget>(null)
  const [failure, setFailure] = useState<AutonomyFailure | null>(null)
  const [isFinishing, startFinishing] = useTransition()

  const run = useCallback(
    async (target: Exclude<AutonomyBusyTarget, null>, action: () => Promise<AutonomyStageResult>) => {
      setBusy(target)
      setFailure(null)
      try {
        const result = await action()
        if (result.ok) {
          setView(result.value)
          return true
        }
        setFailure({ target, code: result.error })
        return false
      } catch {
        setFailure({ target, code: "generic" })
        return false
      } finally {
        setBusy(null)
      }
    },
    [],
  )

  const selectMode = useCallback(
    (mode: DelegationMode) => run("mode", () => selectDelegationModeStage({ mode })),
    [run],
  )

  const decideActionClass = useCallback(
    (actionClass: ActionClassKey, connection: ActionConnection, decision: ActionClassDecisionKind, dailyLimit: number | null) =>
      run(actionClassTarget(actionClass, connection), () =>
        decideActionClassStage({
          actionClass,
          connection,
          decision,
          dailyLimit: decision === "granted" ? dailyLimit : null,
        }),
      ),
    [run],
  )

  const confirmTemplate = useCallback(async (submission: TemplateSubmission): Promise<TemplateSubmitOutcome> => {
    setBusy(submission.templateKey)
    setFailure(null)
    try {
      const result = await confirmTemplateStage({ ...submission, allowedModes: [...submission.allowedModes] })
      if (result.ok) {
        setView(result.value)
        return { ok: true }
      }
      if (result.error === "invalid_input") return { ok: false, issues: result.issues, code: null }
      return { ok: false, issues: {}, code: result.error }
    } catch {
      return { ok: false, issues: {}, code: "generic" }
    } finally {
      setBusy(null)
    }
  }, [])

  const generatePolicy = useCallback(
    () => run("policy:generate", () => generatePolicyStage({ language: locale === "fr" ? "fr" : "en" })),
    [run, locale],
  )

  const approvePolicy = useCallback(
    (policyVersionId: string, contentHash: string, acknowledgedSections: readonly PolicyMaterialSection[]) =>
      run("policy:approve", () =>
        approvePolicyStage({ policyVersionId, contentHash, acknowledgedSections: [...acknowledgedSections] }),
      ),
    [run],
  )

  const finish = () => {
    startFinishing(() => {
      onDone?.()
      router.refresh()
    })
  }

  return {
    view,
    busy,
    failure,
    isFinishing,
    selectMode,
    decideActionClass,
    confirmTemplate,
    generatePolicy,
    approvePolicy,
    finish,
  }
}

export type AutonomyBoundariesController = ReturnType<typeof useAutonomyBoundaries>

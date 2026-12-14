import { z } from "zod"
import type { ActionClassKey, ActionConnection } from "@/modules/delegation/@types"
import {
  ACTION_CLASS_DAILY_LIMITS,
  ACTION_CLASS_DECISIONS,
  ACTION_CLASS_KEYS,
  ACTION_CLASSES,
  ACTION_CONNECTIONS,
  DELEGATION_MODES,
} from "@/modules/delegation/constants/delegation"
import { POLICY_LANGUAGES, POLICY_MATERIAL_SECTIONS } from "@/modules/delegation/constants/policy"

export function connectionsOf(actionClass: ActionClassKey): readonly ActionConnection[] {
  return ACTION_CLASSES.find((entry) => entry.actionClass === actionClass)?.connections ?? []
}

export function isActionConnection(value: string): value is ActionConnection {
  return (ACTION_CONNECTIONS as readonly string[]).includes(value)
}

export const selectModeSchema = z.object({ mode: z.enum(DELEGATION_MODES) }).strict()

export const decideActionClassSchema = z
  .object({
    actionClass: z.enum(ACTION_CLASS_KEYS),
    connection: z.enum(ACTION_CONNECTIONS),
    decision: z.enum(ACTION_CLASS_DECISIONS),
    dailyLimit: z.number().int().nullable().optional(),
  })
  .strict()
  .refine((input) => connectionsOf(input.actionClass).includes(input.connection), { path: ["connection"] })
  .refine(
    (input) =>
      input.decision === "granted"
        ? (ACTION_CLASS_DAILY_LIMITS as readonly number[]).includes(input.dailyLimit ?? -1)
        : input.dailyLimit === null || input.dailyLimit === undefined,
    { path: ["dailyLimit"] },
  )

export const policyVersionIdSchema = z.uuid()

export const generatePolicySchema = z.object({ language: z.enum(POLICY_LANGUAGES) }).strict()

export const approvePolicySchema = z
  .object({
    policyVersionId: policyVersionIdSchema,
    contentHash: z.string().regex(/^[0-9a-f]{64}$/),
    acknowledgedSections: z.array(z.enum(POLICY_MATERIAL_SECTIONS)).max(POLICY_MATERIAL_SECTIONS.length),
  })
  .strict()

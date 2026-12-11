import { z } from "zod"
import type {
  TemplateIssueCode,
  TemplateIssues,
  TemplateMode,
  TemplatePreviewValues,
  TemplateVariable,
} from "@/modules/templates/@types"
import {
  TEMPLATE_ISSUE_CODES,
  TEMPLATE_KEYS,
  TEMPLATE_LANGUAGES,
  TEMPLATE_LIMITS,
  TEMPLATE_MODES,
  TEMPLATE_VARIABLE_PATTERN,
  TEMPLATE_VARIABLES,
} from "@/modules/templates/constants/templates"

const ISSUE_FIELDS = [
  "templateKey",
  "language",
  "subject",
  "body",
  "allowedModes",
] as const

type IssueField = (typeof ISSUE_FIELDS)[number]

export function normalizeTemplateText(value: string) {
  return value
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+$/gm, "")
    .trim()
}

export function variablesIn(text: string): string[] {
  return [
    ...new Set(
      [...text.matchAll(TEMPLATE_VARIABLE_PATTERN)].map((match) => match[1]),
    ),
  ]
}

export function isTemplateVariable(name: string): name is TemplateVariable {
  return (TEMPLATE_VARIABLES as readonly string[]).includes(name)
}

export function unknownVariablesIn(text: string): string[] {
  return variablesIn(text).filter((name) => !isTemplateVariable(name))
}

export function renderTemplate(
  text: string,
  values: Partial<TemplatePreviewValues>,
): string {
  return text.replace(TEMPLATE_VARIABLE_PATTERN, (match, name: string) =>
    isTemplateVariable(name) && values[name] ? values[name] : match,
  )
}

export function orderedModes(modes: readonly TemplateMode[]): TemplateMode[] {
  return TEMPLATE_MODES.filter((mode) => modes.includes(mode))
}

function templateText(min: number, max: number) {
  return z
    .string()
    .transform(normalizeTemplateText)
    .pipe(
      z
        .string()
        .min(1, "required")
        .min(min, "too_short")
        .max(max, "too_long")
        .refine(
          (value) => unknownVariablesIn(value).length === 0,
          "unknown_variable",
        ),
    )
}

export const templateInputSchema = z
  .object({
    templateKey: z.enum(TEMPLATE_KEYS),
    language: z.enum(TEMPLATE_LANGUAGES),
    subject: templateText(
      TEMPLATE_LIMITS.subjectMin,
      TEMPLATE_LIMITS.subjectMax,
    ).refine((value) => !value.includes("\n"), "invalid_value"),
    body: templateText(TEMPLATE_LIMITS.bodyMin, TEMPLATE_LIMITS.bodyMax),
    allowedModes: z
      .array(z.enum(TEMPLATE_MODES))
      .max(TEMPLATE_MODES.length)
      .refine((modes) => new Set(modes).size === modes.length, "invalid_value"),
  })
  .strict()

export type TemplateInput = z.output<typeof templateInputSchema>

function isIssueField(value: unknown): value is IssueField {
  return (ISSUE_FIELDS as readonly unknown[]).includes(value)
}

function isIssueCode(value: string): value is TemplateIssueCode {
  return (TEMPLATE_ISSUE_CODES as readonly string[]).includes(value)
}

export function toTemplateIssues(error: z.ZodError): TemplateIssues {
  const issues: TemplateIssues = {}
  for (const { path, message } of error.issues) {
    const field = isIssueField(path[0]) ? path[0] : "templateKey"
    issues[field] ??= isIssueCode(message) ? message : "invalid_value"
  }
  return issues
}

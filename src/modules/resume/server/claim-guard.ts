import "server-only"
import type { ResumeClaimRejection } from "@/modules/resume/@types"
import { RESUME_LIMITS } from "@/modules/resume/constants/resume"
import { RESUME_CLAIM_ESCALATION_GROUPS } from "@/modules/resume/constants/templates"

export type ClaimSource = {
  text: string
  vocabulary: readonly string[]
}

export type ClaimCheck = { ok: true } | { ok: false; reason: ResumeClaimRejection }

const EMAIL_PATTERN = /[\w.+-]+@[\w-]+\.[\w.-]+/u
const URL_PATTERN = /\b(?:https?:\/\/|www\.)\S+/iu
const PHONE_PATTERN = /(?:\+\d[\d\s().-]{7,}\d)|(?:\b\d{2}[\s.-]\d{2}[\s.-]\d{2}[\s.-]\d{2}[\s.-]\d{2}\b)/u
const NUMBER_PATTERN = /\d+(?:[.,]\d+)?/gu

export function normalizeClaimText(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[’`]/gu, "'")
    .replace(/\s+/gu, " ")
    .trim()
}

function numbersIn(value: string) {
  return new Set([...value.matchAll(NUMBER_PATTERN)].map((match) => match[0].replace(",", ".")))
}

function escapeTerm(term: string) {
  return term.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&")
}

export function containsTerm(normalizedText: string, term: string) {
  const normalizedTerm = normalizeClaimText(term)
  if (normalizedTerm === "") return false
  return new RegExp(`(?<![\\p{L}\\p{N}])${escapeTerm(normalizedTerm)}(?![\\p{L}\\p{N}])`, "u").test(normalizedText)
}

function hasEscalation(proposal: string, source: string) {
  return RESUME_CLAIM_ESCALATION_GROUPS.some(
    (group) => group.some((term) => containsTerm(proposal, term)) && !group.some((term) => containsTerm(source, term)),
  )
}

function hasContactDetail(text: string) {
  return EMAIL_PATTERN.test(text) || URL_PATTERN.test(text) || PHONE_PATTERN.test(text)
}

export function maxClaimLength(sourceText: string, limit: number) {
  return Math.min(
    limit,
    Math.max(
      sourceText.length * RESUME_LIMITS.claimGrowthFactor,
      sourceText.length + RESUME_LIMITS.claimGrowthAllowance,
    ),
  )
}

export function checkClaim(proposal: string, source: ClaimSource, limit: number = RESUME_LIMITS.text): ClaimCheck {
  const trimmed = proposal.trim()
  if (trimmed === "") return { ok: false, reason: "empty" }
  if (trimmed.length > maxClaimLength(source.text, limit)) return { ok: false, reason: "too_long" }

  const claim = normalizeClaimText(trimmed)
  const origin = normalizeClaimText(source.text)

  if (hasContactDetail(trimmed) && !hasContactDetail(source.text)) return { ok: false, reason: "contact_detail" }

  const sourceNumbers = numbersIn(origin)
  for (const number of numbersIn(claim)) {
    if (!sourceNumbers.has(number)) return { ok: false, reason: "unsupported_number" }
  }

  if (hasEscalation(claim, origin)) return { ok: false, reason: "inflated_claim" }

  for (const term of source.vocabulary) {
    if (containsTerm(claim, term) && !containsTerm(origin, term)) return { ok: false, reason: "unsupported_term" }
  }

  return { ok: true }
}

import { createHash } from "node:crypto"
import type { GeographicTargetVersionRecord } from "@/modules/geography/@types"
import type { FeedbackSignal, MatchProfile } from "@/modules/matching/@types"
import { RELEVANCE_VERSION } from "@/modules/matching/constants/matching"
import type { ProfileVersionRecord } from "@/modules/professional-profile/@types"
import type { CareerObjectivesVersionRecord } from "@/modules/targeting/@types"

const MONTH = /^(\d{4})-(\d{2})$/

function monthIndex(value: string | null, fallback: number | null): number | null {
  if (value === null) return fallback
  const match = value.match(MONTH)
  if (!match) return null
  return Number(match[1]) * 12 + Number(match[2]) - 1
}

export function experienceMonths(experiences: ProfileVersionRecord["facts"]["experiences"], now: Date): number {
  const current = now.getUTCFullYear() * 12 + now.getUTCMonth()
  const intervals = experiences
    .map((experience) => {
      const start = monthIndex(experience.startMonth, null)
      const end = experience.current ? current : monthIndex(experience.endMonth, null)
      return start === null || end === null || end < start ? null : ([start, Math.min(end, current)] as const)
    })
    .filter((interval): interval is readonly [number, number] => interval !== null)
    .sort((a, b) => a[0] - b[0])
  let total = 0
  let cursorStart: number | null = null
  let cursorEnd = 0
  for (const [start, end] of intervals) {
    if (cursorStart === null || start > cursorEnd + 1) {
      if (cursorStart !== null) total += cursorEnd - cursorStart + 1
      cursorStart = start
      cursorEnd = end
    } else cursorEnd = Math.max(cursorEnd, end)
  }
  if (cursorStart !== null) total += cursorEnd - cursorStart + 1
  return total
}

export function buildMatchProfile(
  profile: ProfileVersionRecord,
  objectives: CareerObjectivesVersionRecord,
  geography: GeographicTargetVersionRecord,
  now: Date,
): MatchProfile {
  const skills = [
    ...profile.facts.skills.map((skill) => skill.name),
    ...profile.facts.projects.flatMap((project) => project.skills),
    ...objectives.objectives.skills,
  ]
  const seen = new Set<string>()
  const unique = skills.filter((skill) => {
    const key = skill.trim().toLowerCase()
    if (key === "" || seen.has(key)) return false
    seen.add(key)
    return true
  })
  return {
    userId: profile.userId,
    profileVersionId: profile.id,
    profileHash: profile.contentHash,
    objectivesVersionId: objectives.id,
    objectivesHash: objectives.contentHash,
    geographyVersionId: geography.id,
    geographyHash: geography.contentHash,
    skills: unique,
    languages: profile.facts.languages.map((language) => language.name),
    experienceMonths: experienceMonths(profile.facts.experiences, now),
    objectives: objectives.objectives,
    geography: geography.target,
  }
}

export function signalsFingerprint(signals: readonly FeedbackSignal[]): string {
  return signals
    .map((signal) => `${signal.code}:${signal.key}:${signal.adjustment}`)
    .sort()
    .join("|")
}

export function inputFingerprint(profile: MatchProfile, signals: readonly FeedbackSignal[]): string {
  return createHash("sha256")
    .update([RELEVANCE_VERSION, profile.profileHash, profile.objectivesHash, profile.geographyHash, signalsFingerprint(signals)].join("::"))
    .digest("hex")
}

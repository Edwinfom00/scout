import { PROFILE_LIMITS } from "@/modules/professional-profile/constants/profile"

export type SkillAddOutcome = "added" | "empty" | "duplicate" | "full" | "too_long"

export function foldSkill(name: string) {
  return name.normalize("NFKD").replace(/\p{M}/gu, "").trim().toLocaleLowerCase()
}

export function normalizeSkill(name: string) {
  return name.replace(/\s+/g, " ").trim()
}

export function skillAddOutcome(existing: readonly string[], candidate: string): SkillAddOutcome {
  const name = normalizeSkill(candidate)
  if (name === "") return "empty"
  if (name.length > PROFILE_LIMITS.skill) return "too_long"
  if (existing.length >= PROFILE_LIMITS.skills) return "full"
  if (existing.some((skill) => foldSkill(skill) === foldSkill(name))) return "duplicate"
  return "added"
}

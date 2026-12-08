import "server-only"
import { createHash } from "node:crypto"
import type { ProfileFacts } from "@/modules/professional-profile/@types"
import { OPTIONAL_PROFILE_SECTIONS } from "@/modules/professional-profile/constants/profile"

function canonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonical)
  if (value !== null && typeof value === "object") {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, canonical((value as Record<string, unknown>)[key])]),
    )
  }
  return value
}

function isEmptySection(value: unknown) {
  return value === null || value === undefined || (Array.isArray(value) && value.length === 0)
}

function withoutEmptyOptionalSections(facts: ProfileFacts) {
  return Object.fromEntries(
    Object.entries(facts).filter(
      ([section, value]) => !(OPTIONAL_PROFILE_SECTIONS as readonly string[]).includes(section) || !isEmptySection(value),
    ),
  )
}

export function computeProfileContentHash(facts: ProfileFacts): string {
  return createHash("sha256")
    .update(JSON.stringify(canonical(withoutEmptyOptionalSections(facts))), "utf8")
    .digest("hex")
}

export function withProfileSections(stored: Partial<ProfileFacts>): ProfileFacts {
  return {
    headline: stored.headline ?? null,
    summary: stored.summary ?? null,
    experiences: stored.experiences ?? [],
    education: stored.education ?? [],
    skills: stored.skills ?? [],
    projects: stored.projects ?? [],
    languages: stored.languages ?? [],
    certifications: stored.certifications ?? [],
    links: stored.links ?? [],
  }
}

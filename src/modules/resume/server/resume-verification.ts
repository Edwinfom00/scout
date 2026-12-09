import "server-only"
import type {
  ResumeContent,
  ResumeIssues,
  ResumeProfileFacts,
  ResumeText,
} from "@/modules/resume/@types"
import { RESUME_LIMITS } from "@/modules/resume/constants/resume"
import { RESUME_TEMPLATES } from "@/modules/resume/constants/templates"
import { checkClaim, normalizeClaimText } from "@/modules/resume/server/claim-guard"
import { claimSourceText, claimVocabulary, factRef } from "@/modules/resume/server/resume-content"

type Verifier = {
  issues: ResumeIssues
  vocabulary: readonly string[]
  facts: ResumeProfileFacts
}

function same(left: unknown, right: unknown) {
  return JSON.stringify(left) === JSON.stringify(right)
}

function verifyText(verifier: Verifier, path: string, text: ResumeText, expectedRef: string, limit: number) {
  if (text.ref !== expectedRef) {
    verifier.issues[path] = "unknown_fact"
    return
  }
  const source = claimSourceText(verifier.facts, text.ref)
  if (source === null) {
    verifier.issues[path] = "unknown_fact"
    return
  }
  if (text.origin === "fact") {
    if (!normalizeClaimText(source).includes(normalizeClaimText(text.text)) || text.text.trim() === "") {
      verifier.issues[path] = "unknown_fact"
    }
    return
  }
  const check = checkClaim(text.text, { text: source, vocabulary: verifier.vocabulary }, limit)
  if (!check.ok) verifier.issues[path] = check.reason
}

function verifyUnique(verifier: Verifier, section: string, refs: readonly string[]) {
  const seen = new Set<string>()
  refs.forEach((ref, index) => {
    if (seen.has(ref)) verifier.issues[`${section}.${index}`] = "duplicate"
    seen.add(ref)
  })
}

function verifyExperiences(verifier: Verifier, content: ResumeContent) {
  verifyUnique(verifier, "experiences", content.experiences.map((item) => item.ref))
  content.experiences.forEach((item, index) => {
    const path = `experiences.${index}`
    const fact = verifier.facts.experiences.find((candidate) => factRef.experience(candidate.id) === item.ref)
    if (fact === undefined) {
      verifier.issues[path] = "unknown_fact"
      return
    }
    const structural = [item.title, item.organization, item.location, item.employmentType, item.startMonth, item.endMonth, item.current]
    const expected = [fact.title, fact.organization, fact.location, fact.employmentType, fact.startMonth, fact.endMonth, fact.current]
    if (!same(structural, expected)) verifier.issues[path] = "unknown_fact"
    if (item.description !== null) {
      verifyText(verifier, `${path}.description`, item.description, item.ref, RESUME_LIMITS.description)
    }
    if (item.bullets.length > RESUME_LIMITS.bullets) verifier.issues[`${path}.bullets`] = "too_long"
    item.bullets.forEach((bullet, bulletIndex) =>
      verifyText(verifier, `${path}.bullets.${bulletIndex}`, bullet, item.ref, RESUME_LIMITS.bullet),
    )
  })
}

function verifyProjects(verifier: Verifier, content: ResumeContent) {
  verifyUnique(verifier, "projects", content.projects.map((item) => item.ref))
  content.projects.forEach((item, index) => {
    const path = `projects.${index}`
    const fact = verifier.facts.projects.find((candidate) => factRef.project(candidate.id) === item.ref)
    if (fact === undefined) {
      verifier.issues[path] = "unknown_fact"
      return
    }
    const structural = [item.name, item.role, item.url, item.startMonth, item.endMonth, item.skills]
    const expected = [fact.name, fact.role, fact.url, fact.startMonth, fact.endMonth, fact.skills]
    if (!same(structural, expected)) verifier.issues[path] = "unknown_fact"
    if (item.description !== null) {
      verifyText(verifier, `${path}.description`, item.description, item.ref, RESUME_LIMITS.description)
    }
  })
}

function verifyMatching<Item extends { ref: string }, Fact>(
  verifier: Verifier,
  section: string,
  items: readonly Item[],
  facts: readonly Fact[],
  refOf: (fact: Fact) => string,
  project: (value: Item | Fact) => unknown,
) {
  verifyUnique(verifier, section, items.map((item) => item.ref))
  items.forEach((item, index) => {
    const fact = facts.find((candidate) => refOf(candidate) === item.ref)
    if (fact === undefined || !same(project(item), project(fact))) verifier.issues[`${section}.${index}`] = "unknown_fact"
  })
}

export function verifyResumeContent(content: ResumeContent, facts: ResumeProfileFacts): ResumeIssues {
  const verifier: Verifier = { issues: {}, facts, vocabulary: claimVocabulary(facts) }

  const template = RESUME_TEMPLATES[content.template.key]
  if (template === undefined || template.version !== content.template.version) verifier.issues.template = "unknown_fact"
  if (content.headline !== null) verifyText(verifier, "headline", content.headline, factRef.headline(), RESUME_LIMITS.text)
  if (content.summary !== null) verifyText(verifier, "summary", content.summary, factRef.summary(), RESUME_LIMITS.text)

  verifyExperiences(verifier, content)
  verifyProjects(verifier, content)

  verifyMatching(
    verifier,
    "education",
    content.education,
    facts.education,
    (fact) => factRef.education(fact.id),
    (value) => [value.institution, value.qualification, value.fieldOfStudy, value.startYear, value.endYear],
  )
  verifyMatching(
    verifier,
    "certifications",
    content.certifications,
    facts.certifications,
    (fact) => factRef.certification(fact.id),
    (value) => [value.name, value.issuer, value.issueMonth, value.expiryMonth, value.credentialUrl],
  )
  verifyMatching(verifier, "skills", content.skills, facts.skills, (fact) => factRef.skill(fact.name), (value) => value.name)
  verifyMatching(
    verifier,
    "languages",
    content.languages,
    facts.languages,
    (fact) => factRef.language(fact.name),
    (value) => [value.name, value.level],
  )
  verifyMatching(
    verifier,
    "links",
    content.links,
    facts.links,
    (fact) => factRef.link(fact.url),
    (value) => [value.kind, value.url],
  )

  return verifier.issues
}

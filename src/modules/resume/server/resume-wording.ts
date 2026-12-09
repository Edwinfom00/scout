import "server-only"
import type {
  ResumeClaimRejection,
  ResumeContent,
  ResumeFactRef,
  ResumeProfileFacts,
  ResumeText,
  ResumeWordingRequest,
} from "@/modules/resume/@types"
import { RESUME_LIMITS } from "@/modules/resume/constants/resume"
import { checkClaim } from "@/modules/resume/server/claim-guard"
import { claimSourceText, claimVocabulary } from "@/modules/resume/server/resume-content"
import { resumeWordingOutputSchema } from "@/modules/resume/validators/resume"

export type WordingRejection = { ref: ResumeFactRef; reason: ResumeClaimRejection }

export type WordingOutcome = { content: ResumeContent; rejected: readonly WordingRejection[] }

export function wordingRequestOf(content: ResumeContent, facts: ResumeProfileFacts): ResumeWordingRequest {
  return {
    language: content.language,
    headline: facts.headline,
    summary: facts.summary,
    experiences: facts.experiences
      .filter((fact) => fact.summary !== null && fact.summary.trim() !== "")
      .map((fact) => ({
        ref: `experience:${fact.id}`,
        title: fact.title,
        organization: fact.organization,
        summary: fact.summary ?? "",
      })),
    projects: facts.projects
      .filter((fact) => fact.summary !== null && fact.summary.trim() !== "")
      .map((fact) => ({ ref: `project:${fact.id}`, name: fact.name, summary: fact.summary ?? "" })),
  }
}

export function applyWordingProposal(
  content: ResumeContent,
  facts: ResumeProfileFacts,
  output: unknown,
): WordingOutcome | null {
  const parsed = resumeWordingOutputSchema.safeParse(output)
  if (!parsed.success) return null

  const proposal = parsed.data
  const vocabulary = claimVocabulary(facts)
  const rejected: WordingRejection[] = []

  function accept(ref: ResumeFactRef, text: string | null | undefined, limit: number): ResumeText | null {
    if (text === null || text === undefined || text.trim() === "") return null
    const source = claimSourceText(facts, ref)
    if (source === null) return null
    const check = checkClaim(text, { text: source, vocabulary }, limit)
    if (!check.ok) {
      rejected.push({ ref, reason: check.reason })
      return null
    }
    return { text: text.trim(), ref, origin: "assisted" }
  }

  const experiences = content.experiences.map((item) => {
    const suggestion = proposal.experiences.find((candidate) => candidate.ref === item.ref)
    if (suggestion === undefined) return item
    const description = accept(item.ref, suggestion.description, RESUME_LIMITS.description)
    const bullets = suggestion.bullets
      .slice(0, RESUME_LIMITS.bullets)
      .map((bullet) => accept(item.ref, bullet, RESUME_LIMITS.bullet))
    const allBulletsAccepted = bullets.length > 0 && bullets.every((bullet) => bullet !== null)
    return {
      ...item,
      description: description ?? item.description,
      bullets: allBulletsAccepted ? (bullets as ResumeText[]) : item.bullets,
    }
  })

  const projects = content.projects.map((item) => {
    const suggestion = proposal.projects.find((candidate) => candidate.ref === item.ref)
    if (suggestion === undefined) return item
    return { ...item, description: accept(item.ref, suggestion.description, RESUME_LIMITS.description) ?? item.description }
  })

  return {
    content: {
      ...content,
      headline: content.headline && (accept(content.headline.ref, proposal.headline, RESUME_LIMITS.text) ?? content.headline),
      summary: content.summary && (accept(content.summary.ref, proposal.summary, RESUME_LIMITS.text) ?? content.summary),
      experiences,
      projects,
    },
    rejected,
  }
}

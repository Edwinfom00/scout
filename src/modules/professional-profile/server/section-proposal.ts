import "server-only"
import type { z } from "zod"
import type {
  AboutProposal,
  CertificationProposal,
  EntryProposal,
  EntryProposalResult,
  LanguagesProposal,
  ProjectProposal,
  SectionEntryKind,
  SectionModel,
} from "@/modules/professional-profile/@types"
import {
  ABOUT_PROPOSAL_FIELDS,
  CERTIFICATION_PROPOSAL_FIELDS,
  PROFILE_LIMITS,
  PROJECT_PROPOSAL_FIELDS,
  SECTION_ENTRY_KINDS,
} from "@/modules/professional-profile/constants/profile"
import {
  createCvSource,
  groundCvCertifications,
  groundCvLanguages,
  groundCvProjects,
  type CvSource,
} from "@/modules/professional-profile/server/cv-grounding"
import { redactCvText } from "@/modules/professional-profile/server/cv-redaction"
import { groundedSummary, groundedText } from "@/modules/professional-profile/server/entry-proposal"
import {
  cvCertificationsModelSchema,
  cvLanguagesModelSchema,
  cvProjectsModelSchema,
  type CvModelOutput,
} from "@/modules/professional-profile/validators/cv-import"
import {
  entryProposalRequestSchema,
  modelAboutSchema,
  type ModelAbout,
} from "@/modules/professional-profile/validators/entry-proposal"

export function groundProjectProposal(source: CvSource, output: CvModelOutput<"projects">): ProjectProposal | null {
  const first = output.projects[0]
  if (first === undefined) return null
  const [project] = groundCvProjects(source, { projects: [first] })
  if (project === undefined) return null
  const entry = { ...project, summary: project.summary || groundedSummary(source.raw, first.summary) }
  const unknownFields = PROJECT_PROPOSAL_FIELDS.filter((field) =>
    field === "skills" ? entry.skills.length === 0 : entry[field] === "",
  )
  return { ...entry, unknownFields }
}

export function groundCertificationProposal(
  source: CvSource,
  output: CvModelOutput<"certifications">,
): CertificationProposal | null {
  const [certification] = groundCvCertifications(source, { certifications: output.certifications.slice(0, 1) })
  if (certification === undefined) return null
  return {
    ...certification,
    unknownFields: CERTIFICATION_PROPOSAL_FIELDS.filter((field) => certification[field] === ""),
  }
}

export function groundLanguagesProposal(source: CvSource, output: CvModelOutput<"languages">): LanguagesProposal | null {
  const languages = groundCvLanguages(source, output)
  if (languages.length === 0) return null
  return { languages, unknownFields: languages.some((language) => language.level === "") ? ["level"] : [] }
}

export function groundAboutProposal(source: CvSource, output: ModelAbout): AboutProposal | null {
  const fields = {
    headline: groundedText(source.folded, output.headline, PROFILE_LIMITS.headline),
    summary: groundedSummary(source.raw, output.summary, PROFILE_LIMITS.profileSummary),
  }
  if (fields.headline === "" && fields.summary === "") return null
  return { ...fields, unknownFields: ABOUT_PROPOSAL_FIELDS.filter((field) => fields[field] === "") }
}

export function isSectionEntryKind(kind: string): kind is SectionEntryKind {
  return (SECTION_ENTRY_KINDS as readonly string[]).includes(kind)
}

export type SectionProposalServiceOptions = {
  model: SectionModel
  clock?: () => Date
  onFailure?: (error: unknown) => void
}

export function createSectionProposalService({
  model,
  clock = () => new Date(),
  onFailure = () => undefined,
}: SectionProposalServiceOptions) {
  async function extract<Output>(
    run: () => Promise<unknown>,
    schema: z.ZodType<Output>,
    ground: (output: Output) => EntryProposal | null,
  ): Promise<EntryProposalResult> {
    let output: unknown
    try {
      output = await run()
    } catch (error) {
      onFailure(error)
      return { ok: false, error: "assist_unavailable" }
    }
    const parsed = schema.safeParse(output)
    const proposal = parsed.success ? ground(parsed.data) : null
    return proposal ? { ok: true, value: proposal } : { ok: false, error: "nothing_found" }
  }

  async function proposeSection(input: unknown): Promise<EntryProposalResult> {
    const request = entryProposalRequestSchema.safeParse(input)
    if (!request.success || !isSectionEntryKind(request.data.kind)) return { ok: false, error: "invalid_input" }
    const redacted = redactCvText(request.data.description)
    const source = createCvSource(redacted.text, redacted.urls, clock())

    switch (request.data.kind) {
      case "project":
        return extract(
          () => model.extractCvSection("projects", redacted.text),
          cvProjectsModelSchema,
          (output) => {
            const entry = groundProjectProposal(source, output)
            return entry ? { kind: "project", entry } : null
          },
        )
      case "certification":
        return extract(
          () => model.extractCvSection("certifications", redacted.text),
          cvCertificationsModelSchema,
          (output) => {
            const entry = groundCertificationProposal(source, output)
            return entry ? { kind: "certification", entry } : null
          },
        )
      case "languages":
        return extract(
          () => model.extractCvSection("languages", redacted.text),
          cvLanguagesModelSchema,
          (output) => {
            const entry = groundLanguagesProposal(source, output)
            return entry ? { kind: "languages", entry } : null
          },
        )
      case "about":
        return extract(
          () => model.extractAbout(redacted.text),
          modelAboutSchema,
          (output) => {
            const entry = groundAboutProposal(source, output)
            return entry ? { kind: "about", entry } : null
          },
        )
    }
  }

  return { proposeSection }
}

export type SectionProposalService = ReturnType<typeof createSectionProposalService>

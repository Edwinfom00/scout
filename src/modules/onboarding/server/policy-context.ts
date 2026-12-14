import "server-only"
import { ComposioToolkit, isCuratedToolkit, type CuratedToolkit } from "@/lib/composio/toolkits"
import type { ToolConnectionsStatus } from "@/modules/connections/@types"
import type { PolicyContext } from "@/modules/delegation/@types"
import type { GeographyStatus } from "@/modules/geography/@types"
import type { AiConsentState } from "@/modules/onboarding/@types"
import type { ProfileStatus } from "@/modules/professional-profile/@types"
import type { ResumeGate } from "@/modules/resume/@types"
import type { CareerObjectivesStatus } from "@/modules/targeting/@types"
import type { TemplatesStatus } from "@/modules/templates/@types"

export type PolicyContextSources = {
  holderName: string | null
  aiConsent: AiConsentState
  profile: ProfileStatus
  resumeGate: ResumeGate
  objectives: CareerObjectivesStatus
  geography: GeographyStatus
  connections: ToolConnectionsStatus
  templates: TemplatesStatus
}

const TEMPLATE_NAMES: Record<string, string> = {
  recruiter_outreach: "Recruiter outreach",
  application_cover_note: "Application cover note",
  follow_up: "Application follow-up",
  interview_thank_you: "Interview thank-you",
}

const TOOLKIT_NAMES: Record<CuratedToolkit, string> = {
  [ComposioToolkit.Gmail]: "Gmail",
  [ComposioToolkit.Outlook]: "Outlook",
  [ComposioToolkit.GoogleCalendar]: "Google Calendar",
  [ComposioToolkit.GitHub]: "GitHub",
  [ComposioToolkit.Slack]: "Slack",
  [ComposioToolkit.LinkedIn]: "LinkedIn",
}

export function toolkitName(slug: string) {
  if (isCuratedToolkit(slug)) return TOOLKIT_NAMES[slug]
  return slug.split(/[_-]/).map((part) => (part ? part[0].toUpperCase() + part.slice(1) : part)).join(" ")
}

function holderNameOf(name: string | null) {
  const trimmed = name?.trim()
  return trimmed ? trimmed : null
}

export function toPolicyContext(sources: PolicyContextSources): PolicyContext | null {
  const { profile, objectives, geography, templates, connections, resumeGate } = sources
  if (profile.state !== "confirmed" || objectives.state !== "confirmed" || geography.state !== "confirmed") return null
  if (templates.state !== "reviewed") return null
  if (sources.aiConsent !== "granted" && sources.aiConsent !== "declined") return null

  const facts = profile.current.facts
  const career = objectives.current.objectives
  const target = geography.current.target

  return {
    holder: { name: holderNameOf(sources.holderName) },
    aiProcessing: sources.aiConsent,
    evidence: {
      profileVersion: profile.current.version,
      headline: facts.headline,
      experienceCount: facts.experiences.length,
      educationCount: facts.education.length,
      certificationCount: facts.certifications.length,
      languageCount: facts.languages.length,
      skills: facts.skills.map((skill) => skill.name),
      resume: resumeGate.state === "approved" && resumeGate.approval ? { contentHash: resumeGate.approval.contentHash } : null,
    },
    career: {
      version: objectives.current.version,
      roles: career.roles.map((role) => ({
        title: role.title,
        alternativeTitles: role.alternativeTitles,
        seniority: role.seniority,
        priority: role.priority,
      })),
      employmentTypes: career.employmentTypes,
      industries: career.industries,
      skills: career.skills,
      compensation: career.compensation
        ? {
            currency: career.compensation.currency,
            period: career.compensation.period,
            minimum: career.compensation.minimum,
            target: career.compensation.target,
            unpublished: career.compensation.unpublished,
          }
        : null,
      exclusions: {
        keywords: career.exclusions.keywords,
        organizations: career.exclusions.organizations,
        industries: career.exclusions.industries,
      },
    },
    geography: {
      version: geography.current.version,
      workArrangements: target.workArrangements,
      destinations: target.includes.map((entry) => ({
        name: entry.place.name,
        countryCode: entry.place.countryCode,
        radiusKm: entry.radiusKm,
        priority: entry.priority,
        arrangements: entry.arrangements,
      })),
      avoided: target.excludes.map((entry) => ({ name: entry.place.name, radiusKm: entry.radiusKm })),
      remoteCountries: target.remote?.eligibleCountries ?? [],
      relocation: { stance: target.relocation.stance, countries: target.relocation.countries },
      workAuthorizations: target.workAuthorizations.map((entry) => ({ countryCode: entry.countryCode, status: entry.status })),
      unknownSponsorship: target.unknownSponsorship,
    },
    tools: connections.tools
      .filter((entry) => entry.latest !== null)
      .map((entry) => ({
        toolkit: entry.tool.toolkit,
        name: toolkitName(entry.tool.toolkit),
        decision: entry.latest!.decision,
        access: entry.latest!.access,
      })),
    templates: templates.templates.flatMap((template) =>
      template.current
        ? [
            {
              templateKey: template.templateKey,
              name: TEMPLATE_NAMES[template.templateKey] ?? template.templateKey,
              purpose: template.purpose,
              version: template.current.version,
              language: template.current.language,
              allowedModes: template.current.allowedModes,
              contentHash: template.current.contentHash,
            },
          ]
        : [],
    ),
  }
}

import "server-only"
import { loadActionPrompt } from "@/lib/ai/actions/load-prompt"
import { wrapUntrusted } from "@/lib/ai/untrusted-input"

export type ResumeWordingLimits = {
  bullets: number
  bullet: number
  description: number
  text: number
}

export type ResumeWordingPromptInput = {
  language: string
  headline: string | null
  summary: string | null
  experiences: readonly { ref: string; title: string; organization: string; summary: string }[]
  projects: readonly { ref: string; name: string; summary: string }[]
}

const LANGUAGE_NAMES: Record<string, string> = { en: "English", fr: "French" }

export function buildResumeWordingInstructions(limits: ResumeWordingLimits) {
  return loadActionPrompt("resume-wording", {
    bullets: String(limits.bullets),
    bullet: String(limits.bullet),
    description: String(limits.description),
    text: String(limits.text),
  })
}

function entriesBlock(entries: readonly { ref: string; heading: string; summary: string }[]) {
  return entries.map((entry) => [`ref: ${entry.ref}`, `heading: ${entry.heading}`, entry.summary].join("\n")).join("\n\n")
}

export function buildResumeWordingPrompt(input: ResumeWordingPromptInput) {
  return [
    `Target language: ${LANGUAGE_NAMES[input.language] ?? input.language}`,
    wrapUntrusted("headline", input.headline ?? ""),
    wrapUntrusted("summary", input.summary ?? ""),
    wrapUntrusted(
      "experiences",
      entriesBlock(
        input.experiences.map((entry) => ({
          ref: entry.ref,
          heading: `${entry.title}, ${entry.organization}`,
          summary: entry.summary,
        })),
      ),
    ),
    wrapUntrusted(
      "projects",
      entriesBlock(input.projects.map((entry) => ({ ref: entry.ref, heading: entry.name, summary: entry.summary }))),
    ),
  ].join("\n")
}

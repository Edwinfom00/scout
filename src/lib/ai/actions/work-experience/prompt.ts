import "server-only"
import { loadActionPrompt } from "@/lib/ai/actions/load-prompt"
import { wrapUntrusted } from "@/lib/ai/untrusted-input"

export function buildWorkExperienceInstructions(employmentTypes: readonly string[]) {
  return loadActionPrompt("work-experience", { employmentTypes: employmentTypes.join(", ") })
}

export function buildWorkExperiencePrompt(description: string) {
  return wrapUntrusted("description", description)
}

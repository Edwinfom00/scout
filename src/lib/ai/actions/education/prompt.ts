import "server-only"
import { loadActionPrompt } from "@/lib/ai/actions/load-prompt"
import { wrapUntrusted } from "@/lib/ai/untrusted-input"

export function buildEducationInstructions() {
  return loadActionPrompt("education")
}

export function buildEducationPrompt(description: string) {
  return wrapUntrusted("description", description)
}

import "server-only"
import { loadActionPrompt } from "@/lib/ai/actions/load-prompt"
import { wrapUntrusted } from "@/lib/ai/untrusted-input"

export function buildProfileAboutInstructions() {
  return loadActionPrompt("profile-about")
}

export function buildProfileAboutPrompt(description: string) {
  return wrapUntrusted("description", description)
}

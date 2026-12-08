import type { OnboardingProgress, OnboardingStage } from "@/modules/onboarding/@types"

export type StageStatus = "completed" | "current" | "invalidated" | "upcoming" | "unavailable"

export function stageStatusOf(
  stage: OnboardingStage,
  currentStage: OnboardingProgress["currentStage"],
): StageStatus {
  if (stage.state === "completed" || stage.state === "skipped") return "completed"
  if (stage.state === "invalidated") return "invalidated"
  if (stage.key === currentStage) return "current"
  return stage.available ? "upcoming" : "unavailable"
}

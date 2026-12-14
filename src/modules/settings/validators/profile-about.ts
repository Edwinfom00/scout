import { z } from "zod"
import { PROFILE_LIMITS } from "@/modules/professional-profile/constants/profile"

export const profileAboutSchema = z.object({
  headline: z.string().max(PROFILE_LIMITS.headline, "text_too_long"),
  summary: z.string().max(PROFILE_LIMITS.profileSummary, "text_too_long"),
})

export type ProfileAboutValues = z.infer<typeof profileAboutSchema>

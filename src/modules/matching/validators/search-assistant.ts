import { z } from "zod"
import { SEARCH_ASSISTANT_SCOPES } from "@/modules/matching/constants/search-assistant"

export const searchAssistantRequestSchema = z.object({
  messages: z.array(z.unknown()).min(1).max(200),
})

export const searchAssistantOptionsSchema = z.strictObject({
  scope: z.enum(SEARCH_ASSISTANT_SCOPES).default("all"),
  remoteOnly: z.boolean().default(false),
})

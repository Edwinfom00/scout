import type { Provenance } from "@/modules/opportunity-index/@types"
import { SOURCE_ID_CHANNELS } from "@/modules/opportunity-index/constants/opportunity"

export function provenanceOf(sourceId: string): Provenance {
  const [channel, provider, ...rest] = sourceId.split(":")
  const mapped = SOURCE_ID_CHANNELS[channel as keyof typeof SOURCE_ID_CHANNELS]
  return {
    channel: mapped ?? "public_ats",
    provider: provider ?? "unknown",
    boardToken: rest.length > 0 ? rest.join(":") : null,
    private: false,
  }
}

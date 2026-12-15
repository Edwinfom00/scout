import { respondWithSearchAssistant } from "@/modules/matching/server/search-assistant"

export async function POST(request: Request) {
  return respondWithSearchAssistant(request)
}

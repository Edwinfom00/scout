import "server-only"
import type {
  PlaceDirectory,
  PlaceDirectorySearchResult,
} from "@/modules/geography/@types"
import { logPlaceDataFailure } from "@/modules/geography/server/geography-events"
import { placeDirectorySearchSchema } from "@/modules/geography/validators/place-search"

export async function searchDirectoryPlaces(
  directory: PlaceDirectory,
  input: unknown,
): Promise<PlaceDirectorySearchResult> {
  const parsed = placeDirectorySearchSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "invalid_input" }
  try {
    return { ok: true, value: await directory.search(parsed.data) }
  } catch (error) {
    logPlaceDataFailure("search", error)
    return { ok: false, error: "place_data_unavailable" }
  }
}

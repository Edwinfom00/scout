import "server-only"
import { getCurrentSession } from "@/modules/identity/server/queries"
import type {
  GeographicFeatureCollection,
  GeographyGate,
  GeographyResult,
  GeographyStatus,
  PlaceDirectorySearchResult,
  PlaceSearchResult,
} from "@/modules/geography/@types"
import { toGeographySubject } from "@/modules/geography/server/auth-contract"
import { getGeographyService } from "@/modules/geography/server/geography"
import { getPlaceDirectory, getPlaceIndex } from "@/modules/geography/server/place-data"
import { searchPlaceIndex } from "@/modules/geography/server/place-search"
import { searchDirectoryPlaces } from "@/modules/geography/server/place-directory-search"
import { toGeographicFeatureCollection } from "@/modules/geography/server/target-geojson"

export function searchPlaces(query: unknown): PlaceSearchResult {
  return searchPlaceIndex(getPlaceIndex(), query)
}

export function searchGeographicPlaces(input: unknown): Promise<PlaceDirectorySearchResult> {
  return searchDirectoryPlaces(getPlaceDirectory(), input)
}

export async function getMyGeographyStatus(): Promise<GeographyResult<GeographyStatus>> {
  const session = await getCurrentSession()
  if (!session) return { ok: false, error: "unauthenticated" }
  return getGeographyService().getStatus(toGeographySubject(session).userId)
}

export async function getMyGeographicTargetFeatures(): Promise<GeographyResult<GeographicFeatureCollection | null>> {
  const status = await getMyGeographyStatus()
  if (!status.ok) return status
  const current = status.value.current
  return { ok: true, value: current ? toGeographicFeatureCollection(current.target) : null }
}

export function getGeographyGate(userId: string): Promise<GeographyResult<GeographyGate>> {
  return getGeographyService().getGate(userId)
}

export function getGeographyStatus(userId: string): Promise<GeographyResult<GeographyStatus>> {
  return getGeographyService().getStatus(userId)
}

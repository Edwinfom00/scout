import { describe, expect, it } from "vitest"
import type { GeographicTargetContent, ResolvedPlace } from "@/modules/geography/@types"
import {
  addPlace,
  toggleArrangement,
  toggleRemoteCountry,
  toPlacesDraft,
  toTargetInput,
} from "@/modules/settings/hooks/places-values"

const city = (placeId: string, name: string): ResolvedPlace => ({
  placeId,
  kind: "city",
  name,
  countryCode: "DE",
  regionCode: null,
  latitude: 52,
  longitude: 9,
})

const target: GeographicTargetContent = {
  schemaVersion: 1,
  workArrangements: ["hybrid", "onsite"],
  includes: [{ id: "a", place: city("p1", "Hannover"), radiusKm: null, priority: "primary", arrangements: ["hybrid", "onsite"] }],
  excludes: [],
  remote: null,
  relocation: { stance: "unknown", countries: [] },
  workAuthorizations: [],
  unknownSponsorship: "review",
}

describe("places draft", () => {
  it("sends place ids, not resolved places, and no remote block without remote work", () => {
    const input = toTargetInput(toPlacesDraft(target))
    expect(input.includes[0]?.place).toEqual({ placeId: "p1" })
    expect(input.remote).toBeNull()
  })

  it("sends remote countries only when remote work is on", () => {
    const draft = toggleRemoteCountry(toggleArrangement(toPlacesDraft(target), "remote"), "CM")
    expect(toTargetInput(draft).remote).toEqual({ eligibleCountries: ["CM"] })
  })

  it("drops a turned-off arrangement from every destination", () => {
    const draft = toggleArrangement(toPlacesDraft(target), "onsite")
    expect(draft.includes[0]?.arrangements).toEqual(["hybrid"])
  })

  it("adds a destination once, with the accepted physical arrangements", () => {
    const once = addPlace(toPlacesDraft(target), "includes", city("p2", "Berlin"), "b")
    const twice = addPlace(once, "includes", city("p2", "Berlin"), "c")
    expect(twice.includes).toHaveLength(2)
    expect(twice.includes[1]).toMatchObject({ priority: "preferred", arrangements: ["onsite", "hybrid"] })
  })

  it("clears relocation countries when the stance does not allow them", () => {
    const draft = { ...toPlacesDraft(target), relocation: { stance: "unwilling" as const, countries: ["FR"] } }
    expect(toTargetInput(draft).relocation).toEqual({ stance: "unwilling", countries: [] })
  })
})

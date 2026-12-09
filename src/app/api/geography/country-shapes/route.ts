import { respondWithCountryShapes } from "@/modules/geography/server/country-shapes"

export function GET() {
  return respondWithCountryShapes()
}

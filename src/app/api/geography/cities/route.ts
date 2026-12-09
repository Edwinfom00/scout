import { respondWithCityPoints } from "@/modules/geography/server/city-points"

export function GET() {
  return respondWithCityPoints()
}

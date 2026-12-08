import { redirectToStart } from "@/modules/onboarding/server/queries"

export const instant = false

export default async function HomePage() {
  return redirectToStart()
}

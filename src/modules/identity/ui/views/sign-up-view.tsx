import { redirectIfAuthenticated } from "@/modules/identity/server/queries"
import { SignUpSection } from "@/modules/identity/ui/components/sign-up-section"

export async function SignUpView() {
  await redirectIfAuthenticated()
  return <SignUpSection />
}

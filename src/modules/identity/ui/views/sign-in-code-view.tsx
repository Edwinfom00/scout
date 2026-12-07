import { redirectIfAuthenticated } from "@/modules/identity/server/queries"
import { SignInCodeSection } from "@/modules/identity/ui/components/sign-in-code-section"

export async function SignInCodeView() {
  await redirectIfAuthenticated()
  return <SignInCodeSection />
}

import { getSignedInAccountOrRedirect } from "@/modules/identity/server/queries";
import { UserButton } from "@/modules/identity/ui/components/user-button";

export async function SignedInUserButton() {
  const account = await getSignedInAccountOrRedirect();
  return <UserButton account={account} />;
}

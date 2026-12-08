"use client"

import { LogOutIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { useSignOut } from "@/modules/identity/hooks/use-sign-out"

type SignOutButtonProps = {
  label: string
  pendingLabel: string
}

export function SignOutButton({ label, pendingLabel }: SignOutButtonProps) {
  const { signOut, isPending } = useSignOut()

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className="text-muted-foreground"
      disabled={isPending}
      aria-busy={isPending}
      onClick={signOut}
    >
      {isPending ? <Spinner data-icon="inline-start" /> : <LogOutIcon data-icon="inline-start" />}
      {isPending ? pendingLabel : label}
    </Button>
  )
}

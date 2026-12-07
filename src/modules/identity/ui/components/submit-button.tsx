import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"

type SubmitButtonProps = {
  isPending: boolean
  label: string
  pendingLabel: string
}

export function SubmitButton({ isPending, label, pendingLabel }: SubmitButtonProps) {
  return (
    <Button type="submit" className="h-10 w-full rounded-md" disabled={isPending} aria-busy={isPending}>
      {isPending ? <Spinner data-icon="inline-start" /> : null}
      {isPending ? pendingLabel : label}
    </Button>
  )
}

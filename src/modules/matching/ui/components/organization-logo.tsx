import { cn } from "@/lib/utils"
import { monogramOf } from "@/modules/matching/hooks/opportunity-display"

export function OrganizationLogo({ organization, className }: { organization: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-12 shrink-0 items-center justify-center rounded-md bg-brand/10 text-base font-semibold text-brand",
        className,
      )}
    >
      {monogramOf(organization)}
    </span>
  )
}

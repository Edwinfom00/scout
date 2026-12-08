import { useTranslations } from "next-intl"
import { Skeleton } from "@/components/ui/skeleton"

export function OnboardingSkeleton() {
  const t = useTranslations("onboarding.state")

  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-10">
      <span className="sr-only">{t("loading")}</span>
      <div className="flex flex-col gap-3">
        <Skeleton className="h-3 w-36" />
        <Skeleton className="h-9 w-4/5" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
      </div>
      <Skeleton className="h-52 w-full rounded-lg" />
      <Skeleton className="h-88 w-full rounded-lg" />
      <Skeleton className="h-10 w-full rounded-md" />
    </div>
  )
}

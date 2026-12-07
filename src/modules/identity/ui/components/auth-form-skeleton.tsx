import { useTranslations } from "next-intl"
import { Skeleton } from "@/components/ui/skeleton"

type AuthFormSkeletonProps = {
  fields?: number
}

export function AuthFormSkeleton({ fields = 2 }: AuthFormSkeletonProps) {
  const t = useTranslations("auth.state")

  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-8">
      <span className="sr-only">{t("loading")}</span>
      <div className="flex flex-col gap-3">
        <Skeleton className="h-3 w-32" />
        <Skeleton className="h-9 w-4/5" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
      </div>
      <div className="flex flex-col gap-4">
        {Array.from({ length: fields }, (_, index) => (
          <div key={index} className="flex flex-col gap-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-10 w-full rounded-md" />
          </div>
        ))}
        <Skeleton className="h-10 w-full rounded-md" />
      </div>
      <Skeleton className="mx-auto h-4 w-48" />
    </div>
  )
}

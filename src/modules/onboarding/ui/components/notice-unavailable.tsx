import { FileClockIcon } from "lucide-react"
import { useTranslations } from "next-intl"

export function NoticeUnavailable() {
  const t = useTranslations("onboarding.notice")

  return (
    <section className="flex items-start gap-3 rounded-lg border border-dashed p-5">
      <FileClockIcon aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
      <div className="flex flex-col gap-1">
        <h2 className="text-sm font-medium">{t("unavailableTitle")}</h2>
        <p className="text-sm text-pretty text-muted-foreground">{t("unavailableDescription")}</p>
      </div>
    </section>
  )
}

import { CirclePauseIcon, HistoryIcon, ListChecksIcon, type LucideIcon } from "lucide-react"
import { useTranslations } from "next-intl"

const EXPECTATIONS = [
  { key: "resumable", icon: HistoryIcon },
  { key: "inactive", icon: CirclePauseIcon },
  { key: "separate", icon: ListChecksIcon },
] as const satisfies readonly { key: string; icon: LucideIcon }[]

export function WelcomeExpectations() {
  const t = useTranslations("onboarding.welcome")

  return (
    <section aria-labelledby="welcome-expectations" className="flex flex-col gap-3">
      <h2 id="welcome-expectations" className="font-mono text-[11px] tracking-[0.2em] text-muted-foreground uppercase">
        {t("expectationsLabel")}
      </h2>
      <ul className="divide-y rounded-lg border bg-card">
        {EXPECTATIONS.map(({ key, icon: Icon }) => (
          <li key={key} className="flex items-start gap-3 p-4">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-md border bg-muted/40 text-muted-foreground">
              <Icon aria-hidden="true" className="size-4" />
            </span>
            <div className="flex flex-col gap-0.5">
              <p className="text-sm font-medium">{t(`expectations.${key}.title`)}</p>
              <p className="text-sm text-pretty text-muted-foreground">{t(`expectations.${key}.description`)}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

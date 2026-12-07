import { useFormatter, useTranslations } from "next-intl"
import { ScoutMark } from "@/components/brand"
import { AUTH_FIELD_FUNNEL } from "@/modules/identity/constants/showcase"
import { FieldRadar } from "@/modules/identity/ui/components/field-radar"

function FieldHeader() {
  const t = useTranslations("auth.field")

  return (
    <div className="flex items-center justify-between gap-4">
      <span className="flex items-center gap-2.5">
        <ScoutMark className="size-6 rounded-md shadow-[0_4px_14px_-4px_rgb(0_0_0/0.35)]" />
        <span className="font-mono text-[11px] tracking-[0.2em] text-foreground/70 uppercase">{t("label")}</span>
      </span>
      <span className="flex items-center gap-2 rounded-full bg-foreground/6 px-2.5 py-1 font-mono text-[11px] tracking-[0.14em] text-foreground uppercase ring-1 ring-foreground/12">
        <span className="relative flex size-1.5">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-brand/70 motion-reduce:animate-none" />
          <span className="relative size-1.5 rounded-full bg-brand" />
        </span>
        {t("status")}
      </span>
    </div>
  )
}

function FieldFunnel() {
  const t = useTranslations("auth.field.funnel")
  const format = useFormatter()

  return (
    <dl className="grid grid-cols-3 border-t border-foreground/12">
      {AUTH_FIELD_FUNNEL.map((step) => (
        <div
          key={step.id}
          className="flex flex-col-reverse justify-end gap-1.5 border-foreground/12 pt-5 pr-4 not-first:border-l not-first:pl-5"
        >
          <dt className="text-xs text-foreground/55">{t(step.id)}</dt>
          <dd className="font-mono text-2xl leading-none font-medium tracking-tight text-foreground tabular-nums">
            {format.number(step.value)}
          </dd>
        </div>
      ))}
    </dl>
  )
}

export function AuthFieldPanel() {
  const t = useTranslations("auth.field")

  return (
    <aside className="hidden h-svh p-3 lg:flex">
      <div className="relative isolate flex flex-1 flex-col gap-8 overflow-hidden rounded-[1.75rem] bg-muted px-10 py-9 text-foreground ring-1 ring-foreground/6 xl:px-14 xl:py-11 dark:ring-0">
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[radial-gradient(120%_80%_at_80%_0%,color-mix(in_oklch,var(--background)_70%,transparent),transparent_55%),radial-gradient(70%_60%_at_50%_45%,color-mix(in_oklch,var(--brand)_10%,transparent),transparent_70%)] dark:bg-[radial-gradient(120%_80%_at_80%_0%,rgb(255_255_255/0.07),transparent_55%),radial-gradient(70%_60%_at_50%_45%,color-mix(in_oklch,var(--brand)_14%,transparent),transparent_70%)]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[radial-gradient(color-mix(in_oklch,var(--foreground)_10%,transparent)_1px,transparent_1px)] bg-size-[22px_22px] mask-[radial-gradient(ellipse_at_center,black_15%,transparent_70%)] dark:bg-[radial-gradient(rgb(255_255_255/0.08)_1px,transparent_1px)]"
        />
        <FieldHeader />
        <div className="flex min-h-0 flex-1 items-center justify-center">
          <FieldRadar />
        </div>
        <div className="flex flex-col gap-7">
          <h2 className="max-w-xl text-[clamp(28px,2.6vw,42px)] leading-[1.05] font-semibold tracking-[-0.035em] text-balance text-foreground">
            {t("headline")} <span className="text-brand dark:text-[#6b95ff]">{t("accent")}</span>
          </h2>
          <FieldFunnel />
        </div>
      </div>
    </aside>
  )
}

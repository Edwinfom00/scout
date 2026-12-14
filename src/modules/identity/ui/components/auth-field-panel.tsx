import { useFormatter, useTranslations } from "next-intl"
import { ScoutMark } from "@/components/brand"
import { AUTH_FIELD_FUNNEL } from "@/modules/identity/constants/showcase"
import { FieldConstellation } from "@/modules/identity/ui/components/field-constellation"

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
    <aside className="hidden h-svh lg:flex">
      <div className="relative isolate flex flex-1 flex-col gap-8 overflow-hidden bg-linear-to-b from-[#fbfcff] to-[#eef3ff] px-10 py-9 text-foreground xl:px-14 xl:py-11 dark:from-[#0f1626] dark:to-[#0b1120]">
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[radial-gradient(55%_45%_at_80%_15%,rgb(47_107_255/0.16),transparent_70%),radial-gradient(50%_42%_at_50%_46%,rgb(107_149_255/0.14),transparent_70%),radial-gradient(70%_50%_at_10%_100%,rgb(255_255_255/0.9),transparent_70%)] dark:bg-[radial-gradient(55%_45%_at_80%_15%,rgb(47_107_255/0.22),transparent_70%),radial-gradient(50%_42%_at_50%_46%,rgb(91_139_255/0.12),transparent_70%)]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[linear-gradient(rgb(47_107_255/0.06)_1px,transparent_1px),linear-gradient(90deg,rgb(47_107_255/0.06)_1px,transparent_1px)] dark:bg-[linear-gradient(rgb(255_255_255/0.04)_1px,transparent_1px),linear-gradient(90deg,rgb(255_255_255/0.04)_1px,transparent_1px)] bg-size-[48px_48px] mask-[radial-gradient(ellipse_60%_55%_at_50%_45%,black,transparent_75%)]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-y-0 left-0 -z-10 w-px bg-linear-to-b from-transparent via-[#2f6bff]/15 to-transparent dark:via-white/10"
        />
        <FieldHeader />
        <div className="flex min-h-0 flex-1 items-center justify-center">
          <FieldConstellation />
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

import type { CSSProperties } from "react"
import { useTranslations } from "next-intl"
import { cn } from "@/lib/utils"
import type { FieldSignal, StrongFieldSignal } from "@/modules/identity/@types"

type FieldSignalPointProps = {
  signal: FieldSignal
  position: CSSProperties
  pingDelay: string
}

function SignalChip({ signal }: { signal: StrongFieldSignal }) {
  const t = useTranslations("auth.field")

  return (
    <span
      data-placement={signal.chipPlacement}
      className="absolute left-1/2 flex w-max max-w-52 -translate-x-1/2 flex-col gap-1 rounded-lg bg-foreground px-3 py-2 shadow-[0_18px_40px_-16px_rgb(0_0_0/0.45)] backdrop-blur-md data-[placement=above]:bottom-full data-[placement=above]:mb-3 data-[placement=below]:top-full data-[placement=below]:mt-3"
    >
      <span className="flex items-center justify-between gap-3">
        <span className="truncate text-[13px] leading-tight font-medium text-background">
          {t(`signals.${signal.id}.role`)}
        </span>
        <span className="shrink-0 rounded-sm bg-brand/15 px-1.5 py-0.5 font-mono text-[10px] leading-none text-[#6b95ff] tabular-nums dark:bg-brand/10 dark:text-brand">
          {t("fit", { fit: signal.fit })}
        </span>
      </span>
      <span className="text-[11px] leading-tight text-background/60">{t(`signals.${signal.id}.place`)}</span>
    </span>
  )
}

export function FieldSignalPoint({ signal, position, pingDelay }: FieldSignalPointProps) {
  const isStrong = signal.strength === "strong"

  return (
    <span className="absolute -translate-x-1/2 -translate-y-1/2" style={position}>
      <span className="relative flex size-3 items-center justify-center">
        {isStrong ? (
          <span
            className="absolute inline-flex size-full animate-ping rounded-full bg-brand/60 animation-duration-[2.4s] motion-reduce:animate-none"
            style={{ animationDelay: pingDelay }}
          />
        ) : null}
        <span
          className={cn(
            "relative rounded-full",
            isStrong
              ? "size-2 bg-brand shadow-[0_0_12px_2px_rgb(47_107_255/0.45)] dark:bg-[#6b95ff] dark:shadow-[0_0_12px_2px_rgb(107_149_255/0.55)]"
              : "size-1 bg-foreground/35",
          )}
        />
      </span>
      {isStrong ? <SignalChip signal={signal} /> : null}
    </span>
  )
}

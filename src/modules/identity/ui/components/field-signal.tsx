import type { CSSProperties } from "react"
import { cn } from "@/lib/utils"
import type { FieldSignal, StrongFieldSignal } from "@/modules/identity/@types"
import { AUTH_FIELD_COPY } from "@/modules/identity/constants/showcase"

type FieldSignalPointProps = {
  signal: FieldSignal
  position: CSSProperties
  pingDelay: string
}

function SignalChip({ signal }: { signal: StrongFieldSignal }) {
  return (
    <span
      data-placement={signal.chipPlacement}
      className="absolute left-1/2 flex w-max max-w-52 -translate-x-1/2 flex-col gap-1 rounded-lg bg-white px-3 py-2 shadow-[0_18px_40px_-16px_rgb(0_0_0/0.45)] backdrop-blur-md data-[placement=above]:bottom-full data-[placement=above]:mb-3 data-[placement=below]:top-full data-[placement=below]:mt-3"
    >
      <span className="flex items-center justify-between gap-3">
        <span className="truncate text-[13px] leading-tight font-medium text-neutral-950">{signal.role}</span>
        <span className="shrink-0 rounded-sm bg-brand/10 px-1.5 py-0.5 font-mono text-[10px] leading-none text-brand tabular-nums">
          {signal.fit}% {AUTH_FIELD_COPY.fitSuffix}
        </span>
      </span>
      <span className="text-[11px] leading-tight text-neutral-500">{signal.place}</span>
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
              ? "size-2 bg-[#6b95ff] shadow-[0_0_12px_2px_rgb(107_149_255/0.55)]"
              : "size-1 bg-white/35",
          )}
        />
      </span>
      {isStrong ? <SignalChip signal={signal} /> : null}
    </span>
  )
}

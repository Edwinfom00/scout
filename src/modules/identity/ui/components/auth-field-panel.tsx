import { ScoutMark } from "@/components/brand"
import { AUTH_FIELD_COPY } from "@/modules/identity/constants/showcase"
import { FieldRadar } from "@/modules/identity/ui/components/field-radar"

function FieldHeader() {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="flex items-center gap-2.5">
        <ScoutMark className="size-6 rounded-md shadow-[0_4px_14px_-4px_rgb(0_0_0/0.35)]" />
        <span className="font-mono text-[11px] tracking-[0.2em] text-white/70 uppercase">
          {AUTH_FIELD_COPY.label}
        </span>
      </span>
      <span className="flex items-center gap-2 rounded-full bg-white/8 px-2.5 py-1 font-mono text-[11px] tracking-[0.14em] text-white uppercase ring-1 ring-white/15">
        <span className="relative flex size-1.5">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-brand/70 motion-reduce:animate-none" />
          <span className="relative size-1.5 rounded-full bg-brand" />
        </span>
        {AUTH_FIELD_COPY.status}
      </span>
    </div>
  )
}

function FieldFunnel() {
  return (
    <dl className="grid grid-cols-3 border-t border-white/12">
      {AUTH_FIELD_COPY.funnel.map((step) => (
        <div
          key={step.label}
          className="flex flex-col-reverse justify-end gap-1.5 border-white/12 pt-5 pr-4 not-first:border-l not-first:pl-5"
        >
          <dt className="text-xs text-white/55">{step.label}</dt>
          <dd className="font-mono text-2xl leading-none font-medium tracking-tight text-white tabular-nums">
            {step.value}
          </dd>
        </div>
      ))}
    </dl>
  )
}

export function AuthFieldPanel() {
  return (
    <aside className="hidden h-svh p-3 lg:flex">
      <div className="relative isolate flex flex-1 flex-col gap-8 overflow-hidden rounded-[1.75rem] bg-[#2a2a2a] px-10 py-9 text-white xl:px-14 xl:py-11">
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[radial-gradient(120%_80%_at_80%_0%,rgb(255_255_255/0.07),transparent_55%),radial-gradient(70%_60%_at_50%_45%,color-mix(in_oklch,var(--brand)_14%,transparent),transparent_70%)]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[radial-gradient(rgb(255_255_255/0.08)_1px,transparent_1px)] bg-size-[22px_22px] mask-[radial-gradient(ellipse_at_center,black_15%,transparent_70%)]"
        />
        <FieldHeader />
        <div className="flex min-h-0 flex-1 items-center justify-center">
          <FieldRadar />
        </div>
        <div className="flex flex-col gap-7">
          <h2 className="max-w-xl text-[clamp(28px,2.6vw,42px)] leading-[1.05] font-semibold tracking-[-0.035em] text-balance text-white">
            {AUTH_FIELD_COPY.headline}{" "}
            <span className="text-[#6b95ff]">{AUTH_FIELD_COPY.accent}</span>
          </h2>
          <FieldFunnel />
        </div>
      </div>
    </aside>
  )
}

import type { CSSProperties } from "react"
import Image from "next/image"
import { useTranslations } from "next-intl"
import { ScoutMark } from "@/components/brand"
import { composioLogoOf } from "@/lib/composio/toolkits"
import type { FieldOpportunity, FieldSource } from "@/modules/identity/@types"
import {
  AUTH_FIELD_OPPORTUNITIES,
  AUTH_FIELD_ORBIT_RADIUS,
  AUTH_FIELD_SOURCES,
} from "@/modules/identity/constants/showcase"

type Point = { x: number; y: number }

const CENTER: Point = { x: 50, y: 50 }
const INNER_RING_RADIUS = 22

const VISION_CONE_STYLE: CSSProperties = {
  background:
    "conic-gradient(from 0deg, color-mix(in oklch, var(--brand) 22%, transparent), color-mix(in oklch, var(--brand) 6%, transparent) 90deg, transparent 100deg)",
  maskImage: "radial-gradient(circle, black 30%, transparent 70%)",
}

function pointAt(angle: number, distance: number): Point {
  const radians = (angle * Math.PI) / 180

  return {
    x: CENTER.x + Math.sin(radians) * distance * 50,
    y: CENTER.y - Math.cos(radians) * distance * 50,
  }
}

function positionOf(point: Point): CSSProperties {
  return { left: `${point.x}%`, top: `${point.y}%` }
}

function ConstellationLinks() {
  return (
    <svg viewBox="0 0 100 100" className="absolute inset-0 size-full overflow-visible">
      <defs>
        <linearGradient id="field-vision-beam" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%" stopColor="var(--brand)" stopOpacity="0.2" />
          <stop offset="100%" stopColor="var(--brand)" stopOpacity="1" />
        </linearGradient>
      </defs>
      <circle
        cx={CENTER.x}
        cy={CENTER.y}
        r={AUTH_FIELD_ORBIT_RADIUS * 50}
        fill="none"
        className="stroke-[#2f6bff]/25 dark:stroke-white/15"
        strokeDasharray="1 3"
        vectorEffect="non-scaling-stroke"
      />
      <circle
        cx={CENTER.x}
        cy={CENTER.y}
        r={INNER_RING_RADIUS}
        fill="none"
        className="stroke-[#2f6bff]/12 dark:stroke-white/8"
        vectorEffect="non-scaling-stroke"
      />
      {AUTH_FIELD_SOURCES.map((source) => {
        const point = pointAt(source.angle, AUTH_FIELD_ORBIT_RADIUS)

        return (
          <line
            key={source.id}
            x1={point.x}
            y1={point.y}
            x2={CENTER.x}
            y2={CENTER.y}
            className="animate-field-flow stroke-[#2f6bff]/30 dark:stroke-white/25 motion-reduce:animate-none"
            strokeDasharray="2 4"
            vectorEffect="non-scaling-stroke"
          />
        )
      })}
      {AUTH_FIELD_OPPORTUNITIES.map((opportunity) => {
        const point = pointAt(opportunity.angle, opportunity.distance)

        return (
          <g key={opportunity.id}>
            <line
              x1={CENTER.x}
              y1={CENTER.y}
              x2={point.x}
              y2={point.y}
              stroke="url(#field-vision-beam)"
              strokeWidth="1.5"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
            <line
              x1={CENTER.x}
              y1={CENTER.y}
              x2={point.x}
              y2={point.y}
              className="animate-field-flow stroke-white motion-reduce:animate-none"
              strokeWidth="1.5"
              strokeDasharray="1 11"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          </g>
        )
      })}
    </svg>
  )
}

function SourceNode({ source, index }: { source: FieldSource; index: number }) {
  return (
    <span
      className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1.5"
      style={positionOf(pointAt(source.angle, AUTH_FIELD_ORBIT_RADIUS))}
    >
      <span
        className="relative flex size-11 animate-field-drift items-center justify-center rounded-2xl bg-white shadow-[0_0_0_6px_rgb(47_107_255/0.05),0_14px_30px_-14px_rgb(20_40_100/0.35)] ring-1 ring-[#2f6bff]/12 dark:shadow-[0_0_0_6px_rgb(255_255_255/0.03),0_16px_32px_-12px_rgb(0_0_0/0.8)] dark:ring-white/20 motion-reduce:animate-none"
        style={{ animationDelay: `${(index * -0.9).toFixed(1)}s` }}
      >
        <Image
          src={composioLogoOf(source.id)}
          alt=""
          width={22}
          height={22}
          unoptimized
          className="size-5.5 object-contain"
        />
        <span className="absolute -top-0.5 -right-0.5 size-2.5 rounded-full bg-brand ring-2 ring-[#f4f7ff] dark:ring-[#0d1424]" />
      </span>
      <span className="font-mono text-[10px] tracking-[0.08em] whitespace-nowrap text-foreground/50 uppercase">
        {source.name}
      </span>
    </span>
  )
}

function OpportunityNode({ opportunity, index }: { opportunity: FieldOpportunity; index: number }) {
  const t = useTranslations("auth.field")

  return (
    <span
      className="absolute -translate-x-1/2 -translate-y-1/2"
      style={positionOf(pointAt(opportunity.angle, opportunity.distance))}
    >
      <span className="relative flex size-3 items-center justify-center">
        <span
          className="absolute inline-flex size-full animate-ping rounded-full bg-brand/60 animation-duration-[2.4s] motion-reduce:animate-none"
          style={{ animationDelay: `${(index * 0.9).toFixed(1)}s` }}
        />
        <span className="relative size-2.5 rounded-full bg-brand shadow-[0_0_14px_3px_rgb(47_107_255/0.45)]" />
      </span>
      <span
        data-placement={opportunity.chipPlacement}
        className="absolute right-0 flex w-max max-w-56 translate-x-6 flex-col gap-1 rounded-xl bg-[#121212] px-3 py-2 shadow-[0_18px_40px_-16px_rgb(20_40_100/0.5)] ring-1 ring-white/10 dark:bg-white/[0.07] dark:backdrop-blur-md data-[placement=above]:bottom-full data-[placement=above]:mb-3 data-[placement=below]:top-full data-[placement=below]:mt-3"
      >
        <span className="flex items-center justify-between gap-3">
          <span className="truncate text-[13px] leading-tight font-medium text-white">
            {t(`opportunities.${opportunity.id}.role`)}
          </span>
          <span className="shrink-0 rounded-sm bg-brand/20 px-1.5 py-0.5 font-mono text-[10px] leading-none text-[#8fb0ff] tabular-nums">
            {t("fit", { fit: opportunity.fit })}
          </span>
        </span>
        <span className="text-[11px] leading-tight text-white/55">
          {t(`opportunities.${opportunity.id}.place`)}
        </span>
      </span>
    </span>
  )
}

function ScoutCore() {
  const t = useTranslations("auth.field")

  return (
    <span className="absolute top-1/2 left-1/2 flex -translate-x-1/2 -translate-y-[34%] flex-col items-center gap-3">
      <span className="relative flex">
        <span className="absolute -inset-10 rounded-full bg-[radial-gradient(circle,rgb(47_107_255/0.3),transparent_68%)]" />
        <span className="absolute -inset-2.5 animate-ping rounded-[1.6rem] bg-brand/15 animation-duration-[3s] motion-reduce:animate-none" />
        <ScoutMark className="relative size-18 rounded-[1.25rem] shadow-[0_24px_48px_-16px_rgb(0_0_0/0.6)] ring-1 ring-white/15" />
      </span>
      <span className="rounded-full bg-white/80 px-2.5 py-1 font-mono text-[10px] tracking-[0.14em] whitespace-nowrap text-foreground uppercase ring-1 ring-[#2f6bff]/15 backdrop-blur dark:bg-white/[0.06] dark:ring-white/12">
        {t("agent")}
      </span>
    </span>
  )
}

export function FieldConstellation() {
  return (
    <div aria-hidden="true" className="relative aspect-square w-full max-w-lg">
      <div className="absolute inset-[8%] rounded-full" style={VISION_CONE_STYLE} />
      <div className="absolute inset-[11%] animate-[spin_36s_linear_infinite] motion-reduce:animate-none">
        <span className="absolute top-0 left-1/2 size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand shadow-[0_0_10px_2px_rgb(47_107_255/0.5)]" />
      </div>
      <ConstellationLinks />
      {AUTH_FIELD_SOURCES.map((source, index) => (
        <SourceNode key={source.id} source={source} index={index} />
      ))}
      {AUTH_FIELD_OPPORTUNITIES.map((opportunity, index) => (
        <OpportunityNode key={opportunity.id} opportunity={opportunity} index={index} />
      ))}
      <ScoutCore />
    </div>
  )
}

import type { CSSProperties } from "react"
import Image from "next/image"
import { useTranslations } from "next-intl"
import { ScoutMark } from "@/components/brand"
import { composioLogoOf } from "@/lib/composio/toolkits"
import type { FieldSource } from "@/modules/identity/@types"
import { AUTH_FIELD_SOURCES } from "@/modules/identity/constants/showcase"

const ORBIT_RADIUS = 37
const INNER_RING_RADIUS = 22
const CORE_REACH = 9
const START_ANGLE = -90

type Point = { x: number; y: number }

function orbitPoint(index: number, radius: number): Point {
  const angle = START_ANGLE + (360 / AUTH_FIELD_SOURCES.length) * index
  const radians = (angle * Math.PI) / 180

  return { x: 50 + Math.cos(radians) * radius, y: 50 + Math.sin(radians) * radius }
}

function positionOf(point: Point): CSSProperties {
  return { left: `${point.x}%`, top: `${point.y}%` }
}

function OrbitLines() {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className="absolute inset-0 size-full overflow-visible">
      <circle
        cx="50"
        cy="50"
        r={ORBIT_RADIUS}
        fill="none"
        className="stroke-foreground/15"
        strokeDasharray="1 2"
        vectorEffect="non-scaling-stroke"
      />
      <circle
        cx="50"
        cy="50"
        r={INNER_RING_RADIUS}
        fill="none"
        className="stroke-foreground/8"
        vectorEffect="non-scaling-stroke"
      />
      {AUTH_FIELD_SOURCES.map((source, index) => {
        const from = orbitPoint(index, ORBIT_RADIUS)
        const to = orbitPoint(index, CORE_REACH)

        return (
          <line
            key={source.id}
            x1={from.x}
            y1={from.y}
            x2={to.x}
            y2={to.y}
            className="animate-field-flow stroke-brand/55 motion-reduce:animate-none"
            strokeWidth="1.25"
            strokeDasharray="3 5"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        )
      })}
    </svg>
  )
}

function OrbitTracer() {
  return (
    <div
      aria-hidden="true"
      className="absolute animate-[spin_36s_linear_infinite] motion-reduce:animate-none"
      style={{ inset: `${50 - ORBIT_RADIUS}%` }}
    >
      <span className="absolute top-1/2 left-0 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand shadow-[0_0_12px_2px_rgb(47_107_255/0.5)]" />
    </div>
  )
}

function SourceNode({ source, index }: { source: FieldSource; index: number }) {
  return (
    <li
      className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-2"
      style={positionOf(orbitPoint(index, ORBIT_RADIUS))}
    >
      <span className="flex size-14 items-center justify-center rounded-2xl bg-background shadow-[0_14px_32px_-14px_rgb(0_0_0/0.5)] ring-1 ring-foreground/10">
        <Image
          src={composioLogoOf(source.id)}
          alt=""
          width={28}
          height={28}
          unoptimized
          className="size-7 object-contain"
        />
      </span>
      <span className="rounded-full bg-background/80 px-2 py-0.5 text-[11px] font-medium whitespace-nowrap text-foreground/80 ring-1 ring-foreground/8 backdrop-blur">
        {source.name}
      </span>
    </li>
  )
}

function ScoutCore() {
  const t = useTranslations("auth.field")

  return (
    <div className="absolute top-1/2 left-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-3">
      <span className="relative flex">
        <span className="absolute -inset-12 rounded-full bg-[radial-gradient(circle,rgb(47_107_255/0.32),transparent_68%)]" />
        <span className="absolute -inset-3 animate-ping rounded-[2rem] ring-2 ring-brand/30 animation-duration-[2.8s] motion-reduce:animate-none" />
        <ScoutMark className="relative size-24 rounded-[1.6rem] shadow-[0_28px_60px_-18px_rgb(0_0_0/0.6)] ring-1 ring-white/10" />
      </span>
      <span className="flex items-center gap-1.5 rounded-full bg-background px-3 py-1 font-mono text-[10px] tracking-[0.16em] whitespace-nowrap text-foreground uppercase ring-1 ring-foreground/10">
        <span className="size-1.5 rounded-full bg-brand" />
        {t("agent")}
      </span>
    </div>
  )
}

export function FieldConstellation() {
  return (
    <div aria-hidden="true" className="relative aspect-square h-full max-h-[40rem] max-w-full">
      <div className="absolute inset-[8%] rounded-full bg-[radial-gradient(circle,rgb(91_139_255/0.1),transparent_65%)]" />
      <OrbitLines />
      <OrbitTracer />
      <ul>
        {AUTH_FIELD_SOURCES.map((source, index) => (
          <SourceNode key={source.id} source={source} index={index} />
        ))}
      </ul>
      <ScoutCore />
    </div>
  )
}

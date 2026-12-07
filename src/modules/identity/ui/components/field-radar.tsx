import type { CSSProperties } from "react"
import { useTranslations } from "next-intl"
import {
  AUTH_FIELD_CARDINALS,
  AUTH_FIELD_RINGS,
  AUTH_FIELD_SIGNALS,
  AUTH_FIELD_TICK_COUNT,
} from "@/modules/identity/constants/showcase"
import { FieldSignalPoint } from "@/modules/identity/ui/components/field-signal"

const VIEWBOX_CENTER = 100
const OUTER_RADIUS = 96
const SIGNAL_SPREAD_PERCENT = 48
const TICK_STEP_DEGREES = 360 / AUTH_FIELD_TICK_COUNT
const MAJOR_TICK_EVERY = 6
const CARDINAL_INSET = 15

const SWEEP_STYLE: CSSProperties = {
  background:
    "conic-gradient(from 0deg, transparent 0deg, transparent 280deg, rgb(91 139 255 / 0.06) 320deg, rgb(91 139 255 / 0.38) 359deg, transparent 360deg)",
  maskImage: "radial-gradient(circle, black 62%, transparent 72%)",
}

function toRadians(degrees: number) {
  return (degrees * Math.PI) / 180
}

function roundTo(value: number) {
  return Math.round(value * 1000) / 1000
}

function signalPosition(angle: number, distance: number): CSSProperties {
  const radius = SIGNAL_SPREAD_PERCENT * distance
  return {
    left: `${roundTo(50 + radius * Math.sin(toRadians(angle)))}%`,
    top: `${roundTo(50 - radius * Math.cos(toRadians(angle)))}%`,
  }
}

function cardinalPoint(angle: number) {
  const radius = OUTER_RADIUS - CARDINAL_INSET
  return {
    x: roundTo(VIEWBOX_CENTER + radius * Math.sin(toRadians(angle))),
    y: roundTo(VIEWBOX_CENTER - radius * Math.cos(toRadians(angle))),
  }
}

function RadarDial() {
  const t = useTranslations("auth.field.cardinals")

  return (
    <svg viewBox="0 0 200 200" aria-hidden="true" className="absolute inset-0 size-full">
      {AUTH_FIELD_RINGS.map((ring) => (
        <circle
          key={ring}
          cx={VIEWBOX_CENTER}
          cy={VIEWBOX_CENTER}
          r={OUTER_RADIUS * ring}
          fill="none"
          className="stroke-foreground/15"
          strokeWidth={ring === 1 ? 0.6 : 0.4}
          strokeDasharray={ring === 1 ? undefined : "1 2.2"}
        />
      ))}
      <line x1="100" y1="4" x2="100" y2="196" className="stroke-foreground/12" strokeWidth="0.3" />
      <line x1="4" y1="100" x2="196" y2="100" className="stroke-foreground/12" strokeWidth="0.3" />
      {Array.from({ length: AUTH_FIELD_TICK_COUNT }, (_, index) => {
        const isMajor = index % MAJOR_TICK_EVERY === 0
        return (
          <line
            key={index}
            x1={VIEWBOX_CENTER}
            y1={VIEWBOX_CENTER - OUTER_RADIUS}
            x2={VIEWBOX_CENTER}
            y2={VIEWBOX_CENTER - OUTER_RADIUS + (isMajor ? 5 : 2.5)}
            className={isMajor ? "stroke-foreground/55" : "stroke-foreground/20"}
            strokeWidth={isMajor ? 0.6 : 0.4}
            transform={`rotate(${index * TICK_STEP_DEGREES} ${VIEWBOX_CENTER} ${VIEWBOX_CENTER})`}
          />
        )
      })}
      {AUTH_FIELD_CARDINALS.map(({ id, angle }) => {
        const point = cardinalPoint(angle)
        return (
          <text
            key={id}
            x={point.x}
            y={point.y}
            textAnchor="middle"
            dominantBaseline="central"
            className="fill-foreground/50 font-mono text-[5px] tracking-widest"
          >
            {t(id)}
          </text>
        )
      })}
    </svg>
  )
}

function RadarNeedle() {
  return (
    <svg viewBox="0 0 200 200" aria-hidden="true" className="absolute inset-0 size-full">
      <g transform="translate(100 100) scale(2.6) translate(-16 -16)">
        <path d="M24 8 L19.25 19.25 L16 16 Z" className="fill-brand" />
        <path d="M24 8 L12.75 12.75 L16 16 Z" className="fill-[#6b95ff]" />
        <path d="M8 24 L12.75 12.75 L16 16 Z" className="fill-foreground" />
        <path d="M8 24 L19.25 19.25 L16 16 Z" className="fill-foreground/70" />
        <circle cx="16" cy="16" r="1.5" className="fill-muted" />
      </g>
    </svg>
  )
}

export function FieldRadar() {
  return (
    <div className="relative aspect-square w-full max-w-lg">
      <div
        aria-hidden="true"
        className="absolute inset-[4%] rounded-full bg-[radial-gradient(circle,rgb(91_139_255/0.12),transparent_65%)]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-[2%] animate-[spin_9s_linear_infinite] rounded-full motion-reduce:animate-none"
        style={SWEEP_STYLE}
      />
      <RadarDial />
      <RadarNeedle />
      {AUTH_FIELD_SIGNALS.map((signal, index) => (
        <FieldSignalPoint
          key={signal.id}
          signal={signal}
          position={signalPosition(signal.angle, signal.distance)}
          pingDelay={`${(index * 0.7).toFixed(1)}s`}
        />
      ))}
    </div>
  )
}

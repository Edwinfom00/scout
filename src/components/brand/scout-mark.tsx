import { useId } from "react"

import { cn } from "@/lib/utils"

type ScoutMarkProps = {
  className?: string
  label?: string
}

const SLICES = [
  { d: "M9.99 22.44 L22.44 9.99", width: 1.4 },
  { d: "M5.68 19.06 L19.06 5.68", width: 1.2 },
  { d: "M4.2 15.9 L15.9 4.2", width: 1.2 },
]

export function ScoutMark({ className, label }: ScoutMarkProps) {
  const decorative = label === undefined
  const id = useId()
  const lensId = `${id}-lens`
  const glassId = `${id}-glass`

  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("size-8 shrink-0", className)}
      role={decorative ? undefined : "img"}
      aria-hidden={decorative ? true : undefined}
      aria-label={label}
    >
      <defs>
        <clipPath id={lensId}>
          <circle cx="13.5" cy="13.5" r="8.6" />
        </clipPath>
        <clipPath id={glassId}>
          <circle cx="13.5" cy="13.5" r="6.6" />
        </clipPath>
      </defs>
      <rect width="32" height="32" rx="9" fill="#121212" />
      <g clipPath={`url(#${lensId})`}>
        <circle cx="13.5" cy="13.5" r="8.6" fill="#f5f2ea" />
        <path d="M21.66 10.77 A8.6 8.6 0 0 1 10.77 21.66 Z" fill="#2f6bff" />
      </g>
      <path
        d="M18.5 18.5 L25.6 25.6"
        stroke="#2f6bff"
        strokeWidth={3.8}
        strokeLinecap="round"
      />
      <g clipPath={`url(#${glassId})`} stroke="#121212">
        {SLICES.map((slice) => (
          <path key={slice.d} d={slice.d} strokeWidth={slice.width} />
        ))}
      </g>
      <circle cx="13.5" cy="13.5" r="6.6" stroke="#121212" strokeWidth={1.1} />
    </svg>
  )
}

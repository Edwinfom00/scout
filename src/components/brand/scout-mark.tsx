import { cn } from "@/lib/utils"

type ScoutMarkProps = {
  className?: string
  label?: string
}

const STRIPES = [
  { d: "M8.5 2.5 L29.5 23.5", width: 1.6 },
  { d: "M4.25 6.75 L25.25 27.75", width: 1.2 },
  { d: "M1.69 9.31 L22.69 30.31", width: 1.2 },
  { d: "M-0.16 11.16 L20.84 32.16", width: 1.2 },
]

export function ScoutMark({ className, label }: ScoutMarkProps) {
  const decorative = label === undefined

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
      <rect width="32" height="32" rx="9" fill="#121212" />
      <circle cx="16" cy="16" r="9.5" fill="#f5f2ea" />
      <path d="M12.99 6.99 A9.5 9.5 0 0 1 25.01 19.01 Z" fill="#2f6bff" />
      <g stroke="#121212" strokeLinecap="round">
        {STRIPES.map((stripe) => (
          <path key={stripe.d} d={stripe.d} strokeWidth={stripe.width} />
        ))}
      </g>
    </svg>
  )
}

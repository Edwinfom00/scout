import { cn } from "@/lib/utils"

type ScoutMarkProps = {
  className?: string
  label?: string
}

const INK = "#121212"
const CREAM = "#f5f2ea"
const BLUE = "#2f6bff"
const LOUPE_HANDLE = "M23.6 23.6L26.4 26.4"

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
      <rect width="32" height="32" rx="9" fill={INK} />
      <path
        d="M10.5 9V7.2a1.4 1.4 0 0 1 1.4-1.4h4.2a1.4 1.4 0 0 1 1.4 1.4V9"
        stroke={CREAM}
        strokeWidth={1.8}
      />
      <rect x="4.5" y="9" width="19" height="13" rx="2.6" fill={CREAM} />
      <path d="M4.5 13.6Q14 18.6 23.5 13.6" stroke={INK} strokeWidth={1.2} />
      <rect x="13" y="15.2" width="2" height="1.8" rx="0.5" fill={INK} />
      <circle cx="20" cy="20" r="7.2" fill={INK} />
      <path
        d={LOUPE_HANDLE}
        stroke={INK}
        strokeWidth={5.6}
        strokeLinecap="round"
      />
      <circle cx="20" cy="20" r="4.9" stroke={BLUE} strokeWidth={2.2} />
      <path
        d="M17.6 19.2a2.6 2.6 0 0 1 1.6-1.6"
        stroke={CREAM}
        strokeWidth={1.1}
        strokeLinecap="round"
      />
      <path
        d={LOUPE_HANDLE}
        stroke={BLUE}
        strokeWidth={3.2}
        strokeLinecap="round"
      />
    </svg>
  )
}

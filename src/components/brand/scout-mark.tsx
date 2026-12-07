import { cn } from "@/lib/utils"

type ScoutMarkProps = {
  className?: string
  label?: string
}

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
      <rect width="32" height="32" rx="8" fill="#121212" />
      <path d="M24 8 L19.25 19.25 L16 16 Z" fill="#2f6bff" />
      <path d="M24 8 L12.75 12.75 L16 16 Z" fill="#6b95ff" />
      <path d="M8 24 L12.75 12.75 L16 16 Z" fill="#f5f2ea" />
      <path d="M8 24 L19.25 19.25 L16 16 Z" fill="#cfcac0" />
      <circle cx="16" cy="16" r="1.5" fill="#121212" />
    </svg>
  )
}

import { useId } from "react"
import { cn } from "@/lib/utils"

export const COUNTRY_FLAG_CODES = ["GB", "FR"] as const

export type CountryFlagCode = (typeof COUNTRY_FLAG_CODES)[number]

type CountryFlagProps = {
  country: CountryFlagCode
  className?: string
}

function UnitedKingdomFlag() {
  const id = useId()
  const frame = `${id}-frame`
  const diagonals = `${id}-diagonals`

  return (
    <>
      <clipPath id={frame}>
        <path d="M0 0v30h60V0z" />
      </clipPath>
      <clipPath id={diagonals}>
        <path d="M30 15h30v15zv15H0zH0V0zV0h30z" />
      </clipPath>
      <g clipPath={`url(#${frame})`}>
        <path d="M0 0v30h60V0z" fill="#012169" />
        <path d="M0 0l60 30m0-30L0 30" stroke="#fff" strokeWidth="6" />
        <path d="M0 0l60 30m0-30L0 30" clipPath={`url(#${diagonals})`} stroke="#c8102e" strokeWidth="4" />
        <path d="M30 0v30M0 15h60" stroke="#fff" strokeWidth="10" />
        <path d="M30 0v30M0 15h60" stroke="#c8102e" strokeWidth="6" />
      </g>
    </>
  )
}

function FranceFlag() {
  return (
    <>
      <path d="M0 0h20v30H0z" fill="#002654" />
      <path d="M20 0h20v30H20z" fill="#fff" />
      <path d="M40 0h20v30H40z" fill="#ce1126" />
    </>
  )
}

const FLAGS: Record<CountryFlagCode, () => React.ReactNode> = {
  GB: UnitedKingdomFlag,
  FR: FranceFlag,
}

export function CountryFlag({ country, className }: CountryFlagProps) {
  const Flag = FLAGS[country]

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 60 30"
      preserveAspectRatio="xMidYMid slice"
      className={cn("shrink-0 overflow-hidden rounded-[3px] ring-1 ring-foreground/10", className)}
    >
      <Flag />
    </svg>
  )
}

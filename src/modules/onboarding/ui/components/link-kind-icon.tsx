import { GlobeIcon, PaletteIcon } from "lucide-react"
import { FaGithub, FaLinkedin } from "react-icons/fa"
import { cn } from "@/lib/utils"
import type { LinkKind } from "@/modules/professional-profile/@types"

type LinkKindIconProps = {
  kind: LinkKind
  className?: string
}

export function LinkKindIcon({ kind, className }: LinkKindIconProps) {
  const classes = cn("size-3.5 shrink-0", className)
  if (kind === "linkedin") return <FaLinkedin aria-hidden="true" className={cn(classes, "text-[#0a66c2]")} />
  if (kind === "github") return <FaGithub aria-hidden="true" className={classes} />
  if (kind === "portfolio") return <PaletteIcon aria-hidden="true" className={classes} />
  return <GlobeIcon aria-hidden="true" className={classes} />
}

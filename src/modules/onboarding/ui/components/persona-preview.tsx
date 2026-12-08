import Image from "next/image"
import { useTranslations } from "next-intl"
import { cn } from "@/lib/utils"
import type { PersonaCatalog } from "@/modules/agent-persona/@types"
import type { PersonaChoicesInput } from "@/modules/agent-persona/validators/persona"
import { PERSONA_ACCENT_CLASS, personaAccentStyle } from "@/modules/onboarding/ui/components/persona-accent"

type PersonaPreviewProps = {
  values: Partial<PersonaChoicesInput>
  catalog: PersonaCatalog
}

export function PersonaPreview({ values, catalog }: PersonaPreviewProps) {
  const t = useTranslations("onboarding.persona")
  const name = values.displayName?.trim().replace(/\s+/g, " ") || catalog.defaults.displayName
  const avatar =
    catalog.avatars.find((candidate) => candidate.key === values.avatarKey) ??
    catalog.avatars.find((candidate) => candidate.key === catalog.defaults.avatarKey)
  const personality = catalog.personalityPresets.find((key) => key === values.personalityPresetKey)

  return (
    <section
      aria-labelledby="persona-preview-heading"
      style={personaAccentStyle(catalog, values.accentColorKey)}
      className={cn(PERSONA_ACCENT_CLASS, "relative overflow-hidden rounded-xl border bg-card")}
    >
      <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-(--persona-accent)" />
      <div className="flex flex-col gap-5 p-5 sm:p-6">
        <div className="flex items-center gap-4">
          <span className="flex size-18 shrink-0 items-center justify-center rounded-full bg-muted/40 ring-2 ring-(--persona-accent) ring-offset-2 ring-offset-card">
            {avatar ? (
              <Image src={avatar.image} alt="" width={64} height={64} unoptimized className="size-16" />
            ) : null}
          </span>
          <div className="flex min-w-0 flex-col gap-1">
            <h2 id="persona-preview-heading" className="truncate text-xl font-semibold tracking-tight">
              {name}
            </h2>
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className="size-1.5 rounded-full bg-muted-foreground/60" />
                {t("preview.inactive")}
              </span>
              {personality ? (
                <span>· {t(`personality.options.${personality}.title`)}</span>
              ) : null}
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <p className="font-mono text-[11px] tracking-[0.2em] text-muted-foreground uppercase">
            {t("preview.introductionLabel")}
          </p>
          <ul className="flex flex-col gap-2 text-sm text-pretty">
            {catalog.introductionStatements.map((statement) => (
              <li key={statement} className="flex gap-2.5">
                <span aria-hidden="true" className="mt-2 size-1 shrink-0 rounded-full bg-(--persona-accent)" />
                <span>{t(`introduction.${statement}`, { name })}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

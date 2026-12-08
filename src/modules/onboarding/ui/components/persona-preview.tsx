import Image from "next/image"
import { ShuffleIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { PersonaCatalog } from "@/modules/agent-persona/@types"
import type { PersonaChoicesInput } from "@/modules/agent-persona/validators/persona"
import { PERSONA_ACCENT_CLASS, personaAccentStyle } from "@/modules/onboarding/ui/components/persona-accent"

type PersonaPreviewProps = {
  values: Partial<PersonaChoicesInput>
  catalog: PersonaCatalog
  onShuffle?: () => void
  disabled?: boolean
}

export function PersonaPreview({ values, catalog, onShuffle, disabled }: PersonaPreviewProps) {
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
      {onShuffle ? (
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          className="group/shuffle absolute top-4 right-4 sm:top-5 sm:right-5"
          aria-label={t("preview.shuffle")}
          title={t("preview.shuffle")}
          disabled={disabled}
          onClick={onShuffle}
        >
          <ShuffleIcon className="transition-transform duration-300 group-active/shuffle:rotate-180" />
        </Button>
      ) : null}
      <div className="flex flex-col gap-5 p-5 sm:p-6">
        <div className="flex items-center gap-4">
          <span className="flex size-18 shrink-0 items-center justify-center rounded-full bg-muted/40 ring-2 ring-(--persona-accent) ring-offset-2 ring-offset-card transition-shadow">
            {avatar ? (
              <span key={avatar.key} className="motion-safe:animate-agent-pop">
                <Image
                  src={avatar.image}
                  alt=""
                  width={64}
                  height={64}
                  unoptimized
                  className="size-16 motion-safe:animate-agent-float"
                />
              </span>
            ) : null}
          </span>
          <div className={cn("flex min-w-0 flex-1 flex-col gap-1", onShuffle && "pr-10")}>
            <h2 id="persona-preview-heading" className="truncate text-xl font-semibold tracking-tight">
              {name}
            </h2>
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span aria-hidden="true" className="size-1.5 rounded-full bg-muted-foreground/60" />
                {t("preview.inactive")}
              </span>
              {personality ? (
                <span className="whitespace-nowrap">· {t(`personality.options.${personality}.title`)}</span>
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

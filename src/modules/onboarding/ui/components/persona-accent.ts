import type { PersonaCatalog } from "@/modules/agent-persona/@types"

export const PERSONA_ACCENT_CLASS =
  "[--persona-accent:var(--persona-accent-light)] dark:[--persona-accent:var(--persona-accent-dark)]"

export function personaAccentStyle(catalog: PersonaCatalog, key: string | undefined): React.CSSProperties {
  const color =
    catalog.accentColors.find((candidate) => candidate.key === key) ??
    catalog.accentColors.find((candidate) => candidate.key === catalog.defaults.accentColorKey)

  return {
    "--persona-accent-light": color?.light,
    "--persona-accent-dark": color?.dark,
  } as React.CSSProperties
}

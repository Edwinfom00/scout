export type RenderedEmail = {
  subject: string
  html: string
  text: string
}

export type EmailTemplateProps = Record<never, never>

export type EmailTemplateName = keyof EmailTemplateProps

export type EmailTemplate<Name extends EmailTemplateName = EmailTemplateName> = {
  [Key in Name]: { name: Key; props: EmailTemplateProps[Key] }
}[Name]

type EmailTemplateRenderers = {
  [Name in EmailTemplateName]: (props: EmailTemplateProps[Name]) => RenderedEmail
}

const HTML_ENTITIES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
}

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => HTML_ENTITIES[character])
}

const renderers: EmailTemplateRenderers = {}

export function renderEmailTemplate<Name extends EmailTemplateName>(
  template: EmailTemplate<Name>,
): RenderedEmail {
  const render = renderers[template.name] as (props: EmailTemplateProps[Name]) => RenderedEmail
  return render(template.props)
}

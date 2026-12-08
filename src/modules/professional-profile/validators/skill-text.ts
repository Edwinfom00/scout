export function foldText(value: string) {
  return value
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLocaleLowerCase("en")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
}

export function mentionedIn(foldedSource: string, value: string) {
  const folded = foldText(value)
  return folded !== "" && ` ${foldedSource} `.includes(` ${folded} `)
}

export type SkillContextText = {
  headline: string
  roles: readonly { title: string; summary: string }[]
  education: readonly { qualification: string; fieldOfStudy: string }[]
}

export function skillContextSource({ headline, roles, education }: SkillContextText) {
  return foldText(
    [
      headline,
      ...roles.flatMap((role) => [role.title, role.summary]),
      ...education.flatMap((entry) => [entry.qualification, entry.fieldOfStudy]),
    ].join("\n"),
  )
}

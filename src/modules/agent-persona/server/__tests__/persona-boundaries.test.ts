import { readdirSync, readFileSync } from "node:fs"
import { join, relative, sep } from "node:path"
import { describe, expect, it } from "vitest"

const MODULES_ROOT = join(process.cwd(), "src", "modules")

const PERSONA_READERS = ["agent-persona", "onboarding", "workspace"]

const PERSONA_FORBIDDEN_DEPENDENCIES = [
  "consent",
  "delegation",
  "budget",
  "execution",
  "matching",
  "notifications",
  "readiness",
  "onboarding",
]

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) return entry.name === "__tests__" ? [] : sourceFiles(path)
    return /\.(ts|tsx)$/.test(entry.name) ? [path] : []
  })
}

function importedModules(file: string) {
  const source = readFileSync(file, "utf8")
  return [...source.matchAll(/from\s+"@\/modules\/([^/"]+)/g)].map((match) => match[1])
}

function moduleOf(file: string) {
  return relative(MODULES_ROOT, file).split(sep)[0]
}

describe("agent persona boundaries", () => {
  it("has no dependency on consent or any decision module", () => {
    const violations = sourceFiles(join(MODULES_ROOT, "agent-persona")).flatMap((file) =>
      importedModules(file)
        .filter((imported) => PERSONA_FORBIDDEN_DEPENDENCIES.includes(imported))
        .map((imported) => `${relative(MODULES_ROOT, file)} -> ${imported}`),
    )
    expect(violations).toEqual([])
  })

  it("is read only by onboarding and the workspace overview, never by a decision module", () => {
    const readers = sourceFiles(MODULES_ROOT)
      .filter((file) => importedModules(file).includes("agent-persona"))
      .map(moduleOf)
    expect([...new Set(readers)].filter((reader) => !PERSONA_READERS.includes(reader))).toEqual([])
  })

  it("keeps persona out of onboarding progress derivation", () => {
    const progress = readFileSync(join(MODULES_ROOT, "onboarding", "server", "onboarding-progress.ts"), "utf8")
    expect(progress).not.toMatch(/displayName|personalityPreset|accentColor|avatarKey/)
  })
})

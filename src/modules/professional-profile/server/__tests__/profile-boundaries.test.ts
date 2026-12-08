import { readdirSync, readFileSync } from "node:fs"
import { join, relative, sep } from "node:path"
import { describe, expect, it } from "vitest"

const MODULES_ROOT = join(process.cwd(), "src", "modules")

const PROFILE_ALLOWED_DEPENDENCIES = ["professional-profile", "identity"]

const PROFILE_READERS = ["professional-profile", "onboarding"]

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

describe("professional profile boundaries", () => {
  it("depends only on identity", () => {
    const violations = sourceFiles(join(MODULES_ROOT, "professional-profile")).flatMap((file) =>
      importedModules(file)
        .filter((imported) => !PROFILE_ALLOWED_DEPENDENCIES.includes(imported))
        .map((imported) => `${relative(MODULES_ROOT, file)} -> ${imported}`),
    )
    expect(violations).toEqual([])
  })

  it("is read only through onboarding", () => {
    const readers = sourceFiles(MODULES_ROOT)
      .filter((file) => importedModules(file).includes("professional-profile"))
      .map(moduleOf)
    expect([...new Set(readers)].filter((reader) => !PROFILE_READERS.includes(reader))).toEqual([])
  })

  it("exposes inference only through a server-only module, never a server action", () => {
    const actions = readFileSync(join(MODULES_ROOT, "professional-profile", "server", "actions.ts"), "utf8")
    expect(actions).not.toMatch(/propose|suggest|deepseek|profile-assist/i)
    const assist = readFileSync(join(MODULES_ROOT, "professional-profile", "server", "profile-assist.ts"), "utf8")
    expect(assist.startsWith('import "server-only"')).toBe(true)
  })

  it("checks private inference consent before every assist call", () => {
    const actions = readFileSync(join(MODULES_ROOT, "onboarding", "server", "actions.ts"), "utf8")
    for (const [entrypoint, call] of [
      ["export async function proposeProfileEntry", "proposeProfileEntryFromDescription("],
      ["export async function suggestSkills", "suggestProfileSkills("],
    ]) {
      const body = actions.slice(actions.indexOf(entrypoint))
      expect(body.indexOf("privateInferenceSubject()")).toBeGreaterThan(-1)
      expect(body.indexOf("privateInferenceSubject()")).toBeLessThan(body.indexOf(call))
    }
    const gate = actions.slice(actions.indexOf("async function privateInferenceSubject"))
    expect(gate.indexOf("getMyPrivateInferenceDecision")).toBeGreaterThan(-1)
  })

  it("keeps persona out of the model instructions", () => {
    const actions = readFileSync(join(MODULES_ROOT, "professional-profile", "server", "profile-ai-actions.ts"), "utf8")
    expect(actions).not.toMatch(/persona|displayName|personality/i)
  })

  it("calls AI only through the assistant AI center", () => {
    const actions = readFileSync(join(MODULES_ROOT, "professional-profile", "server", "profile-ai-actions.ts"), "utf8")
    expect(actions).toMatch(/from\s+"@\/lib\/ai\/assistant-ai"/)
    expect(actions).not.toMatch(/deepseek/i)
  })
})

import { readdirSync, readFileSync } from "node:fs"
import { join, relative, sep } from "node:path"
import { describe, expect, it } from "vitest"

const MODULES_ROOT = join(process.cwd(), "src", "modules")

const PROFILE_ALLOWED_DEPENDENCIES = ["professional-profile", "identity"]

const PROFILE_READERS = ["professional-profile", "onboarding", "resume", "workspace", "settings", "matching"]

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

  it("is read by the resume module only through its trusted reads", () => {
    const resumeImports = sourceFiles(join(MODULES_ROOT, "resume")).flatMap((file) => [
      ...readFileSync(file, "utf8").matchAll(/from\s+"@\/modules\/professional-profile\/([^"]+)"/g),
    ])
    expect(resumeImports.map((match) => match[1])).toEqual(["server/profile-reads"])
  })

  it("is read only through onboarding, the resume module, the workspace overview, settings, and Matching", () => {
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

  it("checks CV consent before reading the uploaded file or starting an import", () => {
    const actions = readFileSync(join(MODULES_ROOT, "onboarding", "server", "actions.ts"), "utf8")
    const body = actions.slice(actions.indexOf("export async function startCvImport"))
    const gate = body.indexOf("privateInferenceSubject(CV_IMPORT_INFERENCE)")
    expect(gate).toBeGreaterThan(-1)
    expect(gate).toBeLessThan(body.indexOf("arrayBuffer()"))
    expect(gate).toBeLessThan(body.indexOf("startProfileCvImport("))
    const messages = readFileSync(join(MODULES_ROOT, "onboarding", "constants", "messages.ts"), "utf8")
    expect(messages).toMatch(/CV_IMPORT_INFERENCE = \{[^}]*dataClasses: \["cv_text"\]/)
  })

  it("keeps CV import prompts free of persona and runs them through the center", () => {
    const root = join(process.cwd(), "src", "lib", "ai", "actions", "cv-import")
    const prompts = readdirSync(root, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => readFileSync(join(entry.parentPath, entry.name), "utf8"))
    expect(prompts.length).toBeGreaterThan(8)
    for (const prompt of prompts) expect(prompt).not.toMatch(/\bpersona\b|displayName|personality/i)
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

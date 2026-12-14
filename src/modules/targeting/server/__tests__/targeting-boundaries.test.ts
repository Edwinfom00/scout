import { readdirSync, readFileSync } from "node:fs"
import { join, relative, sep } from "node:path"
import { describe, expect, it } from "vitest"

const ROOT = process.cwd()
const MODULES_ROOT = join(ROOT, "src", "modules")
const TARGETING_ROOT = join(MODULES_ROOT, "targeting")

const TARGETING_READERS = ["targeting", "onboarding", "workspace"]

const TARGETING_DEPENDENCIES = ["targeting", "identity"]

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) return entry.name === "__tests__" ? [] : sourceFiles(path)
    return /\.(ts|tsx)$/.test(entry.name) ? [path] : []
  })
}

function importedModules(file: string) {
  return [...readFileSync(file, "utf8").matchAll(/from\s+"@\/modules\/([^/"]+)/g)].map((match) => match[1])
}

describe("targeting boundaries", () => {
  it("is read only by onboarding and the workspace overview until Discovery and Matching exist", () => {
    const readers = sourceFiles(MODULES_ROOT)
      .filter((file) => importedModules(file).includes("targeting"))
      .map((file) => relative(MODULES_ROOT, file).split(sep)[0])
    expect([...new Set(readers)].filter((reader) => !TARGETING_READERS.includes(reader))).toEqual([])
  })

  it("depends only on identity", () => {
    const dependencies = sourceFiles(TARGETING_ROOT).flatMap(importedModules)
    expect([...new Set(dependencies)].filter((name) => !TARGETING_DEPENDENCIES.includes(name))).toEqual([])
  })

  it("marks every server file as server-only or a server action", () => {
    for (const file of sourceFiles(join(TARGETING_ROOT, "server"))) {
      expect(readFileSync(file, "utf8")).toMatch(/^(import "server-only"|"use server")/)
    }
  })

  it("authenticates before every targeting server action", () => {
    const actions = readFileSync(join(TARGETING_ROOT, "server", "actions.ts"), "utf8")
    const body = actions.slice(actions.indexOf("export async function confirmCareerObjectives"))
    expect(body.indexOf("getCurrentSession()")).toBeGreaterThan(-1)
    expect(body.indexOf("getCurrentSession()")).toBeLessThan(body.indexOf(".confirm("))
  })

  it("gates the onboarding stage write on session and unlocked progress", () => {
    const actions = readFileSync(join(MODULES_ROOT, "onboarding", "server", "actions.ts"), "utf8")
    const body = actions.slice(actions.indexOf("export async function confirmCareerObjectivesStage"))
    expect(body.indexOf("careerObjectivesStageSubject()")).toBeLessThan(
      body.indexOf("confirmCareerObjectivesForSubject("),
    )
    const gate = actions.slice(actions.indexOf("async function careerObjectivesStageSubject"))
    expect(gate).toMatch(/isStageUnlocked\(progress, "career_objectives"\)/)
  })

  it("calls no network or exchange-rate service and reaches a model only through the assistant AI center", () => {
    for (const file of sourceFiles(TARGETING_ROOT)) {
      const source = readFileSync(file, "utf8")
      expect(source).not.toMatch(/fetch\(|from "ai"|@ai-sdk|exchange|forex/i)
      if (/@\/lib\/ai/.test(source)) expect(relative(TARGETING_ROOT, file).split(sep).join("/")).toBe("server/objectives-assist.ts")
    }
  })

  it("keeps persona out of targeting", () => {
    for (const file of sourceFiles(TARGETING_ROOT)) {
      expect(readFileSync(file, "utf8")).not.toMatch(/persona|personality/i)
    }
  })
})

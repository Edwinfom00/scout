import { readdirSync, readFileSync } from "node:fs"
import { join, relative, sep } from "node:path"
import { describe, expect, it } from "vitest"

const MODULES_ROOT = join(process.cwd(), "src", "modules")
const DELEGATION_ROOT = join(MODULES_ROOT, "delegation")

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

function exportedFunction(source: string, name: string) {
  const body = source.slice(source.indexOf(`export async function ${name}`))
  const end = body.indexOf("\nexport ", 1)
  return end === -1 ? body : body.slice(0, end)
}

describe("delegation boundaries", () => {
  it("depends on no other module", () => {
    const dependencies = sourceFiles(DELEGATION_ROOT).flatMap(importedModules)
    expect([...new Set(dependencies)].filter((name) => name !== "delegation")).toEqual([])
  })

  it("is read only by onboarding and the workspace overview", () => {
    const readers = sourceFiles(MODULES_ROOT)
      .filter((file) => importedModules(file).includes("delegation"))
      .map((file) => relative(MODULES_ROOT, file).split(sep)[0])
    expect([...new Set(readers)].filter((reader) => !["delegation", "onboarding", "workspace"].includes(reader))).toEqual([])
  })

  it("marks every server file as server-only", () => {
    for (const file of sourceFiles(join(DELEGATION_ROOT, "server"))) {
      expect(readFileSync(file, "utf8")).toMatch(/^import "server-only"/)
    }
  })

  it("never reads persona", () => {
    for (const file of sourceFiles(DELEGATION_ROOT)) {
      expect(readFileSync(file, "utf8")).not.toMatch(/persona|personality/i)
    }
  })

  it("keeps persona out of the policy context", () => {
    const context = readFileSync(join(MODULES_ROOT, "onboarding", "server", "policy-context.ts"), "utf8")
    expect(context).not.toMatch(/persona|displayName|personality|avatar|accent/i)
  })

  it("serves policy files only for the signed-in owner", () => {
    const file = readFileSync(join(MODULES_ROOT, "onboarding", "server", "policy-file.ts"), "utf8")
    expect(file.indexOf("getCurrentSession()")).toBeLessThan(file.indexOf("getPolicyFile(session.user.id"))
  })

  it("gates every stage write on session and unlocked progress", () => {
    const actions = readFileSync(join(MODULES_ROOT, "onboarding", "server", "actions.ts"), "utf8")
    for (const name of [
      "selectDelegationModeStage",
      "decideActionClassStage",
      "confirmTemplateStage",
      "generatePolicyStage",
      "approvePolicyStage",
    ]) {
      const fn = exportedFunction(actions, name)
      expect(fn.indexOf("autonomyStageSubject()")).toBeGreaterThan(-1)
      expect(fn.indexOf("autonomyStageSubject()")).toBeLessThan(fn.indexOf("ForSubject("))
    }
    const gate = actions.slice(actions.indexOf("async function autonomyStageSubject"))
    expect(gate).toMatch(/isStageUnlocked\(progress, "autonomy_boundaries"\)/)
  })
})

import { readdirSync, readFileSync } from "node:fs"
import { join, relative, sep } from "node:path"
import { describe, expect, it } from "vitest"

const ROOT = process.cwd()
const MODULES_ROOT = join(ROOT, "src", "modules")
const CONNECTIONS_ROOT = join(MODULES_ROOT, "connections")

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

describe("connections boundaries", () => {
  it("depends on no other module", () => {
    const dependencies = sourceFiles(CONNECTIONS_ROOT).flatMap(importedModules)
    expect([...new Set(dependencies)].filter((name) => name !== "connections")).toEqual([])
  })

  it("is read only by onboarding and the workspace overview", () => {
    const readers = sourceFiles(MODULES_ROOT)
      .filter((file) => importedModules(file).includes("connections"))
      .map((file) => relative(MODULES_ROOT, file).split(sep)[0])
    expect([...new Set(readers)].filter((reader) => !["connections", "onboarding", "workspace"].includes(reader))).toEqual([])
  })

  it("marks every server file as server-only", () => {
    for (const file of sourceFiles(join(CONNECTIONS_ROOT, "server"))) {
      expect(readFileSync(file, "utf8")).toMatch(/^import "server-only"/)
    }
  })

  it("reaches Composio only through the shared gateway and never imports the SDK", () => {
    for (const file of sourceFiles(CONNECTIONS_ROOT)) {
      expect(readFileSync(file, "utf8")).not.toMatch(/@composio\/core|fetch\(/)
    }
  })

  it("keeps persona out of connections", () => {
    for (const file of sourceFiles(CONNECTIONS_ROOT)) {
      expect(readFileSync(file, "utf8")).not.toMatch(/persona|personality/i)
    }
  })

  it("gates every stage write on session and unlocked progress", () => {
    const actions = readFileSync(join(MODULES_ROOT, "onboarding", "server", "actions.ts"), "utf8")
    for (const name of [
      "authorizeToolConnectionStage",
      "setAsideToolConnectionStage",
      "deferRemainingToolConnectionsStage",
      "verifyToolConnectionStage",
    ]) {
      const body = actions.slice(actions.indexOf(`export async function ${name}`))
      const end = body.indexOf("\nexport ", 1)
      const fn = end === -1 ? body : body.slice(0, end)
      expect(fn.indexOf("toolConnectionsStageSubject()")).toBeGreaterThan(-1)
      expect(fn.indexOf("toolConnectionsStageSubject()")).toBeLessThan(fn.indexOf("ForSubject("))
    }
    const gate = actions.slice(actions.indexOf("async function toolConnectionsStageSubject"))
    expect(gate).toMatch(/isStageUnlocked\(progress, "tool_connections"\)/)
  })
})

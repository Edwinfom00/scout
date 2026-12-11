import { readdirSync, readFileSync } from "node:fs"
import { join, relative, sep } from "node:path"
import { describe, expect, it } from "vitest"

const MODULES_ROOT = join(process.cwd(), "src", "modules")
const TEMPLATES_ROOT = join(MODULES_ROOT, "templates")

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

describe("templates boundaries", () => {
  it("depends on no other module", () => {
    const dependencies = sourceFiles(TEMPLATES_ROOT).flatMap(importedModules)
    expect([...new Set(dependencies)].filter((name) => name !== "templates")).toEqual([])
  })

  it("is read only by onboarding", () => {
    const readers = sourceFiles(MODULES_ROOT)
      .filter((file) => importedModules(file).includes("templates"))
      .map((file) => relative(MODULES_ROOT, file).split(sep)[0])
    expect([...new Set(readers)].filter((reader) => !["templates", "onboarding"].includes(reader))).toEqual([])
  })

  it("marks every server file as server-only", () => {
    for (const file of sourceFiles(join(TEMPLATES_ROOT, "server"))) {
      expect(readFileSync(file, "utf8")).toMatch(/^import "server-only"/)
    }
  })

  it("keeps persona out of templates", () => {
    for (const file of sourceFiles(TEMPLATES_ROOT)) {
      expect(readFileSync(file, "utf8")).not.toMatch(/persona|personality/i)
    }
  })
})

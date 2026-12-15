import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

const MATCHING_ROOT = join(process.cwd(), "src", "modules", "matching")

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) return entry.name === "__tests__" ? [] : sourceFiles(path)
    return /\.(ts|tsx)$/.test(entry.name) ? [path] : []
  })
}

function serverImports(source: string) {
  return [...source.matchAll(/from\s+"(@\/modules\/[^"]+\/server\/[^"]+|@\/db[^"]*|server-only)"/g)].map((match) => match[1])
}

describe("matching interface boundaries", () => {
  it("reads screen data only in server-only queries that take identity from the session", () => {
    const queries = readFileSync(join(MATCHING_ROOT, "server", "queries.ts"), "utf8")
    expect(queries).toMatch(/^import "server-only"/)
    expect(queries).toMatch(/await getCurrentSession\(\)/)
    expect(queries).not.toMatch(/userId\s*[:=]\s*(?!subject)/)
    for (const exported of queries.matchAll(/export async function \w+\(([^)]*)\)/g)) {
      expect(exported[1]).not.toMatch(/userId|subject/)
    }
  })

  it("lets client code reach the server only through server actions", () => {
    const clientFiles = [...sourceFiles(join(MATCHING_ROOT, "hooks")), ...sourceFiles(join(MATCHING_ROOT, "ui", "components"))].filter(
      (file) => readFileSync(file, "utf8").startsWith('"use client"'),
    )
    expect(clientFiles.length).toBeGreaterThan(5)
    for (const file of clientFiles) {
      const imports = serverImports(readFileSync(file, "utf8"))
      expect(imports.filter((specifier) => specifier !== "@/modules/matching/server/actions")).toEqual([])
    }
  })

  it("never sends a user id from the client", () => {
    for (const file of sourceFiles(join(MATCHING_ROOT, "hooks"))) {
      const source = readFileSync(file, "utf8")
      expect(source).not.toMatch(/userId/)
    }
  })

  it("keeps routes thin", () => {
    const routes = join(process.cwd(), "src", "app", "[locale]", "(workspace)", "opportunities")
    for (const file of sourceFiles(routes)) {
      const source = readFileSync(file, "utf8")
      expect(source).not.toMatch(/server\/(actions|queries|matching)/)
      expect(source.split("\n").length).toBeLessThan(40)
    }
  })
})

import { readdirSync, readFileSync } from "node:fs"
import { join, relative, sep } from "node:path"
import { describe, expect, it } from "vitest"

const ROOT = process.cwd()
const MODULES_ROOT = join(ROOT, "src", "modules")

const SHARED_MODULES = ["discovery", "opportunity-index"]

const SHARED_ALLOWED_PRIVATE_IMPORTS = ["@/modules/geography/server/place-data"]

const MATCHING_PUBLIC_CONTRACTS = [
  "@/modules/budget/@types",
  "@/modules/budget/server/budget",
  "@/modules/consent/server/inference-queries",
  "@/modules/discovery/server/discovery-commands",
  "@/modules/geography/@types",
  "@/modules/geography/server/geography-reads",
  "@/modules/geography/server/target-fit",
  "@/modules/identity/server/agent-commands",
  "@/modules/identity/server/queries",
  "@/modules/opportunity-index/@types",
  "@/modules/opportunity-index/constants/opportunity",
  "@/modules/opportunity-index/server/normalization/classification",
  "@/modules/opportunity-index/server/normalization/organization",
  "@/modules/opportunity-index/server/normalization/text",
  "@/modules/opportunity-index/server/normalization/title",
  "@/modules/opportunity-index/server/opportunity-queries",
  "@/modules/professional-profile/@types",
  "@/modules/professional-profile/server/profile-reads",
  "@/modules/targeting/@types",
  "@/modules/targeting/server/career-fit",
  "@/modules/targeting/server/targeting-reads",
]

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) return entry.name === "__tests__" ? [] : sourceFiles(path)
    return /\.(ts|tsx)$/.test(entry.name) ? [path] : []
  })
}

function moduleImports(file: string) {
  return [...readFileSync(file, "utf8").matchAll(/from\s+"(@\/modules\/[^"]+)"/g)].map((match) => match[1])
}

function owner(specifier: string) {
  return specifier.split("/")[2]
}

describe("shared discovery boundaries", () => {
  it("never imports private modules except the tenant-free place directory", () => {
    for (const moduleName of SHARED_MODULES) {
      const foreign = sourceFiles(join(MODULES_ROOT, moduleName))
        .flatMap(moduleImports)
        .filter((specifier) => !SHARED_MODULES.includes(owner(specifier)))
      expect([...new Set(foreign)].filter((specifier) => !SHARED_ALLOWED_PRIVATE_IMPORTS.includes(specifier))).toEqual([])
    }
  })

  it("keeps tenant identity out of the shared tables", () => {
    for (const schema of ["discovery-schema.ts", "opportunity-index-schema.ts"]) {
      const source = readFileSync(join(ROOT, "src", "db", schema), "utf8")
      expect(source).not.toMatch(/user_id|userId|auth-schema|tenant/)
    }
  })

  it("is read by Matching only through the published query and command contracts", () => {
    const readers = sourceFiles(MODULES_ROOT)
      .filter((file) => moduleImports(file).some((specifier) => SHARED_MODULES.includes(owner(specifier))))
      .map((file) => relative(MODULES_ROOT, file).split(sep)[0])
    expect([...new Set(readers)].filter((reader) => !SHARED_MODULES.includes(reader)).sort()).toEqual(["matching"])
  })

  it("lets Matching use only public contracts of other modules", () => {
    const foreign = sourceFiles(join(MODULES_ROOT, "matching"))
      .flatMap(moduleImports)
      .filter((specifier) => owner(specifier) !== "matching")
    expect([...new Set(foreign)].filter((specifier) => !MATCHING_PUBLIC_CONTRACTS.includes(specifier))).toEqual([])
  })

  it("marks every server file as server-only or a server action, except pure rules", () => {
    for (const moduleName of ["discovery", "opportunity-index", "matching", "budget"]) {
      for (const file of sourceFiles(join(MODULES_ROOT, moduleName, "server"))) {
        const source = readFileSync(file, "utf8")
        const importsInfrastructure = /from "@\/db|from "@\/lib\/(server-env|trigger\/dispatcher|ai\/assistant-ai-center)"|getDb\(|getTransactionalDb\(/.test(source)
        if (importsInfrastructure) expect(source).toMatch(/^(import "server-only"|"use server")/)
      }
    }
  })

  it("authenticates before every matching server action", () => {
    const actions = readFileSync(join(MODULES_ROOT, "matching", "server", "actions.ts"), "utf8").replace(/\r\n/g, "\n")
    const exported = [...actions.matchAll(/export async function (\w+)/g)].map((match) => match[1])
    expect(exported.length).toBeGreaterThan(10)
    for (const name of exported) {
      const body = actions.slice(actions.indexOf(`export async function ${name}`))
      expect(body.slice(0, body.indexOf("\n}\n") + 1)).toMatch(/withSubject\(/)
    }
    expect(actions).toMatch(/const session = await getCurrentSession\(\)\n\s+if \(!session\) return \{ ok: false, error: "unauthenticated" \}/)
  })
})

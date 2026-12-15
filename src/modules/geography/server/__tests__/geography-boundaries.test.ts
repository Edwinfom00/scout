import { readdirSync, readFileSync } from "node:fs"
import { join, relative, sep } from "node:path"
import { describe, expect, it } from "vitest"

const ROOT = process.cwd()
const MODULES_ROOT = join(ROOT, "src", "modules")
const GEOGRAPHY_ROOT = join(MODULES_ROOT, "geography")

const GEOGRAPHY_READERS = ["geography", "onboarding", "workspace", "settings", "matching", "opportunity-index"]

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

describe("geography boundaries", () => {
  it("is read only by onboarding, the workspace overview, settings, Matching, and the Opportunity Index place resolver", () => {
    const readers = sourceFiles(MODULES_ROOT)
      .filter((file) => importedModules(file).includes("geography"))
      .map((file) => relative(MODULES_ROOT, file).split(sep)[0])
    expect([...new Set(readers)].filter((reader) => !GEOGRAPHY_READERS.includes(reader))).toEqual([])
  })

  it("marks every server file as server-only or a server action", () => {
    for (const file of sourceFiles(join(GEOGRAPHY_ROOT, "server"))) {
      expect(readFileSync(file, "utf8")).toMatch(/^(import "server-only"|"use server")/)
    }
  })

  it("authenticates before every geography server action", () => {
    const actions = readFileSync(join(GEOGRAPHY_ROOT, "server", "actions.ts"), "utf8")
    const body = actions.slice(actions.indexOf("export async function confirmGeographicTarget"))
    expect(body.indexOf("getCurrentSession()")).toBeGreaterThan(-1)
    expect(body.indexOf("getCurrentSession()")).toBeLessThan(body.indexOf(".confirm("))
  })

  it("gates the onboarding stage write on session and unlocked progress", () => {
    const actions = readFileSync(join(MODULES_ROOT, "onboarding", "server", "actions.ts"), "utf8")
    const body = actions.slice(actions.indexOf("export async function confirmGeographyStage"))
    expect(body.indexOf("geographyStageSubject()")).toBeLessThan(body.indexOf("confirmGeographicTargetForSubject("))
    const gate = actions.slice(actions.indexOf("async function geographyStageSubject"))
    expect(gate).toMatch(/isStageUnlocked\(progress, "geography"\)/)
  })

  it("never calls a public geocoding or tile server and adds no paid provider", () => {
    const sources = sourceFiles(GEOGRAPHY_ROOT).map((file) => readFileSync(file, "utf8"))
    for (const source of sources) {
      expect(source).not.toMatch(/nominatim|tile\.openstreetmap|mapbox|googleapis|fetch\(/i)
    }
    const manifest = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"))
    const dependencies = Object.keys({ ...manifest.dependencies, ...manifest.devDependencies })
    expect(dependencies.filter((name) => /mapbox|geocod|turf|postgis/i.test(name))).toEqual([])
    expect(dependencies.filter((name) => /maplibre/i.test(name))).toEqual(["maplibre-gl"])
  })

  it("renders MapLibre only in client onboarding components and never in geography", () => {
    const importers = sourceFiles(join(ROOT, "src"))
      .filter((file) => /from "maplibre-gl"|import\("maplibre-gl"\)/.test(readFileSync(file, "utf8")))
      .map((file) => relative(ROOT, file).split(sep).join("/"))
    expect(importers.length).toBeGreaterThan(0)
    for (const file of importers) {
      expect(file.startsWith("src/modules/onboarding/ui/components/")).toBe(true)
      expect(readFileSync(join(ROOT, file), "utf8")).toMatch(/^"use client"/)
    }
  })

  it("keeps persona out of geography", () => {
    for (const file of sourceFiles(GEOGRAPHY_ROOT)) {
      expect(readFileSync(file, "utf8")).not.toMatch(/persona|personality/i)
    }
  })
})

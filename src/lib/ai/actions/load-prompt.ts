import "server-only"
import { readFileSync } from "node:fs"
import { join } from "node:path"

const ACTIONS_ROOT = join(process.cwd(), "src", "lib", "ai", "actions")

const templates = new Map<string, string>()

const cacheTemplates = process.env.NODE_ENV === "production"

function readTemplate(folder: string) {
  const cached = templates.get(folder)
  if (cached !== undefined) return cached
  const template = readFileSync(join(ACTIONS_ROOT, folder, "prompt.md"), "utf8")
  if (cacheTemplates) templates.set(folder, template)
  return template
}

export function loadActionPrompt(folder: string, values: Record<string, string> = {}) {
  return Object.entries(values).reduce(
    (prompt, [key, value]) => prompt.replaceAll(`{{${key}}}`, value),
    readTemplate(folder),
  )
}

import { readdirSync, readFileSync } from "node:fs"
import { join, relative } from "node:path"
import { describe, expect, it } from "vitest"
import { RESUME_KINDS, RESUME_TASK_IDS } from "@/modules/resume/constants/resume"
import { resumeGenerationPayload } from "@/trigger/resume/generate"
import { resumeRenderPayload } from "@/trigger/resume/render"

const ROOT = process.cwd()
const MODULE_ROOT = join(ROOT, "src", "modules", "resume")

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) return entry.name === "__tests__" ? [] : sourceFiles(path)
    return /\.(ts|tsx)$/.test(entry.name) ? [path] : []
  })
}

function read(path: string) {
  return readFileSync(join(ROOT, path), "utf8")
}

describe("resume module boundaries", () => {
  it("reads other modules only through their trusted public reads", () => {
    const imports = sourceFiles(MODULE_ROOT).flatMap((file) =>
      [...readFileSync(file, "utf8").matchAll(/from\s+"@\/modules\/([^"]+)"/g)]
        .map((match) => match[1])
        .filter((path) => !path.startsWith("resume/"))
        .map((path) => `${relative(MODULE_ROOT, file)} -> ${path}`),
    )
    expect(imports.map((line) => line.split(" -> ")[1]).sort()).toEqual([
      "consent/server/inference-queries",
      "professional-profile/server/profile-reads",
    ])
  })

  it("uses providers only through ports", () => {
    for (const file of sourceFiles(MODULE_ROOT)) {
      const source = readFileSync(file, "utf8")
      expect(source, file).not.toMatch(/from\s+"(ai|@ai-sdk\/[^"]+|@trigger\.dev\/[^"]+|uploadthing[^"]*|@uploadthing\/[^"]+)"/)
    }
  })

  it("keeps persona out of the resume wording prompt", () => {
    const root = join(ROOT, "src", "lib", "ai", "actions", "resume-wording")
    for (const name of readdirSync(root)) {
      expect(readFileSync(join(root, name), "utf8")).not.toMatch(/\bpersona\b|displayName|personality/i)
    }
    expect(read("src/modules/resume/server/resume-ai-actions.ts")).not.toMatch(/persona|displayName|personality/i)
  })

  it("never sends the holder's name to the model", () => {
    const wording = read("src/modules/resume/server/resume-wording.ts")
    const request = wording.slice(wording.indexOf("export function wordingRequestOf"), wording.indexOf("export function applyWordingProposal"))
    expect(request).not.toMatch(/holderName/)
  })

  it("keeps the master resume independent from opportunity-specific resumes", () => {
    expect(RESUME_KINDS).toEqual(["master"])
    for (const file of sourceFiles(MODULE_ROOT)) {
      expect(readFileSync(file, "utf8"), file).not.toMatch(/opportunit|tailored/i)
    }
  })
})

describe("resume entrypoints", () => {
  it("unlock the stage before every resume mutation", () => {
    const actions = read("src/modules/onboarding/server/actions.ts")
    for (const [entrypoint, call] of [
      ["export async function generateMasterResume", "requestMasterResumeGeneration("],
      ["export async function editMasterResumeVersion", "editMasterResume("],
      ["export async function retryMasterResumeRendering", "retryMasterResumeRender("],
      ["export async function approveMasterResumeVersion", "approveMasterResume("],
    ]) {
      const body = actions.slice(actions.indexOf(entrypoint))
      expect(body.indexOf("resumeStageSubject()")).toBeGreaterThan(-1)
      expect(body.indexOf("resumeStageSubject()")).toBeLessThan(body.indexOf(call))
    }
    const gate = actions.slice(actions.indexOf("async function resumeStageSubject"))
    expect(gate.indexOf('isStageUnlocked(progress, "validated_cv")')).toBeGreaterThan(-1)
  })

  it("checks AI consent before an assisted generation is queued", () => {
    const actions = read("src/modules/onboarding/server/actions.ts")
    const body = actions.slice(actions.indexOf("export async function generateMasterResume"))
    const consent = body.indexOf("getMyPrivateInferenceDecision(RESUME_ASSIST_INFERENCE)")
    expect(consent).toBeGreaterThan(-1)
    expect(consent).toBeLessThan(body.indexOf("requestMasterResumeGeneration("))
  })

  it("dispatches tasks with opaque identifiers only", () => {
    expect(resumeGenerationPayload.safeParse({ generationId: "abc-123" }).success).toBe(true)
    expect(resumeGenerationPayload.safeParse({ generationId: "abc", content: "Ada" }).success).toBe(false)
    expect(resumeRenderPayload.safeParse({ renderId: "a b" }).success).toBe(false)
    expect(RESUME_TASK_IDS).toEqual({ generate: "resume.generate", render: "resume.render" })
  })

  it("keeps task entrypoints thin", () => {
    for (const task of ["generate", "render"]) {
      const source = read(`src/trigger/resume/${task}.ts`)
      const modules = [...source.matchAll(/from\s+"@\/modules\/([^"]+)"/g)].map((match) => match[1])
      expect(modules.every((path) => path === "resume/server/resume" || path === "resume/constants/resume")).toBe(true)
    }
  })
})

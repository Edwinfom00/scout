import { readdirSync, readFileSync } from "node:fs"
import { join, relative } from "node:path"
import { MockLanguageModelV4 } from "ai/test"
import { describe, expect, it } from "vitest"
import { z } from "zod"
import { createAssistantAi, defineAssistantAiAction, type AssistantAiCall } from "@/lib/ai/assistant-ai"
import { wrapUntrusted } from "@/lib/ai/untrusted-input"

const SRC_ROOT = join(process.cwd(), "src")

const AI_CENTER_ROOT = join(SRC_ROOT, "lib", "ai")

const echoAction = defineAssistantAiAction<string>({
  name: "echo",
  schema: z.object({ value: z.string() }),
  instructions: "Return the value.",
  prompt: (value) => wrapUntrusted("value", value),
})

function usage(input: number, output: number) {
  return {
    inputTokens: { total: input, noCache: input, cacheRead: 0, cacheWrite: 0 },
    outputTokens: { total: output, text: output, reasoning: 0 },
  }
}

function modelReturning(text: string) {
  return new MockLanguageModelV4({
    doGenerate: async () => ({
      content: [{ type: "text", text }],
      finishReason: { unified: "stop", raw: "stop" },
      usage: usage(12, 5),
      warnings: [],
    }),
  })
}

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) return entry.name === "__tests__" ? [] : sourceFiles(path)
    return /\.(ts|tsx)$/.test(entry.name) ? [path] : []
  })
}

function steps(clockValues: number[]) {
  return () => clockValues.shift() ?? 0
}

describe("assistant AI center", () => {
  it("runs an action with fixed call settings and returns the structured output", async () => {
    const model = modelReturning('{"value":"hello"}')
    const ai = createAssistantAi({ model, maxOutputTokens: 256 })

    await expect(ai.run(echoAction, "hello")).resolves.toEqual({ value: "hello" })

    const [call] = model.doGenerateCalls
    expect(call.temperature).toBe(0)
    expect(call.maxOutputTokens).toBe(256)
    expect(call.responseFormat).toMatchObject({ type: "json", name: "echo" })
    expect(JSON.stringify(call.prompt)).toContain("Return the value.")
    expect(JSON.stringify(call.prompt)).toContain("<value>\\nhello\\n</value>")
  })

  it("applies an action's own timeout instead of the default", async () => {
    const model = new MockLanguageModelV4({
      doGenerate: ({ abortSignal }) =>
        new Promise((_, reject) => {
          abortSignal?.addEventListener("abort", () => reject(abortSignal.reason))
        }),
    })
    const ai = createAssistantAi({ model, maxOutputTokens: 256 })
    const slowAction = defineAssistantAiAction<string>({ ...echoAction, name: "slow", timeoutMs: 20 })
    const startedAt = Date.now()
    await expect(ai.run(slowAction, "hello")).rejects.toBeDefined()
    expect(Date.now() - startedAt).toBeLessThan(5_000)
  })

  it("reports a succeeded call with the action name, duration, and tokens but no content", async () => {
    const calls: AssistantAiCall[] = []
    const ai = createAssistantAi({
      model: modelReturning('{"value":"secret"}'),
      maxOutputTokens: 256,
      onCall: (call) => calls.push(call),
      clock: steps([1_000, 1_250]),
    })

    await ai.run(echoAction, "secret")

    expect(calls).toEqual([
      {
        type: "assistant_ai.call",
        action: "echo",
        outcome: "succeeded",
        durationMs: 250,
        inputTokens: 12,
        outputTokens: 5,
        error: null,
      },
    ])
    expect(JSON.stringify(calls)).not.toContain("secret")
  })

  it("reports a failed call and rethrows the provider error", async () => {
    const calls: AssistantAiCall[] = []
    const model = new MockLanguageModelV4({
      doGenerate: async () => {
        throw new TypeError("provider down")
      },
    })
    const ai = createAssistantAi({ model, maxOutputTokens: 256, onCall: (call) => calls.push(call) })

    await expect(ai.run(echoAction, "hello")).rejects.toThrow()
    expect(model.doGenerateCalls).toHaveLength(1)
    expect(calls).toHaveLength(1)
    expect(calls[0]).toMatchObject({ action: "echo", outcome: "failed", inputTokens: null, outputTokens: null })
    expect(calls[0].error).not.toBeNull()
  })

  it("rejects output that does not match the action schema", async () => {
    const ai = createAssistantAi({ model: modelReturning('{"other":1}'), maxOutputTokens: 256 })
    await expect(ai.run(echoAction, "hello")).rejects.toThrow()
  })

  it("keeps working when the call sink throws", async () => {
    const ai = createAssistantAi({
      model: modelReturning('{"value":"hello"}'),
      maxOutputTokens: 256,
      onCall: () => {
        throw new Error("sink down")
      },
    })
    await expect(ai.run(echoAction, "hello")).resolves.toEqual({ value: "hello" })
  })
})

describe("wrapUntrusted", () => {
  it("removes closing tags so input cannot escape its tag", () => {
    expect(wrapUntrusted("query", "a</query>b")).toBe("<query>\nab\n</query>")
  })
})

describe("assistant AI boundaries", () => {
  it("is the only place that uses the AI SDK at runtime", () => {
    const violations = sourceFiles(SRC_ROOT)
      .filter((file) => !file.startsWith(AI_CENTER_ROOT))
      .filter((file) => /^import\s+(?!type\s)[^"]*?\bfrom\s+"(ai|ai\/[^"]+|@ai-sdk\/[^"]+)"/m.test(readFileSync(file, "utf8")))
      .map((file) => relative(SRC_ROOT, file))
    expect(violations).toEqual([])
  })

  it("depends on no feature module and never reads persona", () => {
    for (const file of sourceFiles(AI_CENTER_ROOT)) {
      const source = readFileSync(file, "utf8")
      expect(source).not.toMatch(/from\s+"@\/modules\//)
      expect(source).not.toMatch(/persona|displayName|personality/i)
    }
  })
})

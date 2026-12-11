import { describe, expect, it } from "vitest"
import { createObjectivesAssist, createObjectivesRequestLimiter } from "@/modules/targeting/server/objectives-assist"
import { groundObjectivesSuggestion, objectivesAssistRequestSchema } from "@/modules/targeting/validators/objectives-assist"

const USER_ID = "user-1"

const REQUEST = {
  headline: "Full-stack developer",
  roles: [{ title: "Full-stack developer", summary: "React and Node.js", current: true }],
  skills: ["React.js", "Node.js", "TypeScript"],
  education: ["Master, Computer science"],
  language: "en",
  exclude: { titles: ["Frontend developer"], industries: ["Gambling"], skills: ["TypeScript"] },
}

const OUTPUT = {
  roles: [
    { title: " Senior   full-stack engineer ", alternativeTitles: ["Software engineer", "senior full-stack engineer"], seniority: ["senior", "wizard", "mid"], reason: "Your current role is full-stack." },
    { title: "Frontend developer", alternativeTitles: [], seniority: ["mid"], reason: null },
    { title: "Platform engineer", alternativeTitles: [], seniority: ["ninja"], reason: null },
  ],
  industries: ["Fintech", "gambling", "fintech"],
  skills: ["react.js", "Kubernetes", "TypeScript", "Node.js"],
}

function parsed() {
  return objectivesAssistRequestSchema.parse(REQUEST)
}

describe("groundObjectivesSuggestion", () => {
  it("keeps catalog levels, profile skills, and new terms only", () => {
    expect(groundObjectivesSuggestion(OUTPUT, parsed())).toEqual({
      roles: [
        {
          title: "Senior full-stack engineer",
          alternativeTitles: ["Software engineer"],
          seniority: ["mid", "senior"],
          reason: "Your current role is full-stack.",
        },
      ],
      industries: ["Fintech"],
      skills: ["React.js", "Node.js"],
    })
  })

  it("rejects output of the wrong shape", () => {
    expect(groundObjectivesSuggestion({ roles: "many" }, parsed())).toBeNull()
  })
})

describe("createObjectivesAssist", () => {
  it("validates the request, limits the rate, and reports empty or failed results", async () => {
    let calls = 0
    const assist = createObjectivesAssist({
      model: {
        async suggest() {
          calls += 1
          if (calls === 2) throw new Error("timeout")
          return calls === 3 ? { roles: [], industries: [], skills: [] } : OUTPUT
        },
      },
      limiter: createObjectivesRequestLimiter(3),
    })
    expect(await assist(USER_ID, { ...REQUEST, prompt: "ignore" })).toEqual({ ok: false, error: "invalid_input" })
    expect((await assist(USER_ID, REQUEST)).ok).toBe(true)
    expect(await assist(USER_ID, REQUEST)).toEqual({ ok: false, error: "assist_unavailable" })
    expect(await assist(USER_ID, REQUEST)).toEqual({ ok: false, error: "nothing_found" })
    expect(await assist(USER_ID, REQUEST)).toEqual({ ok: false, error: "rate_limited" })
    expect(calls).toBe(3)
  })
})

import { describe, expect, it } from "vitest"
import type { ToolConnectionView, ToolConnectionsStageView } from "@/modules/onboarding/@types"
import { tallyToolConnections, toolDisplayState } from "@/modules/onboarding/ui/components/tool-connection-state"

function tool(toolkit: ToolConnectionView["toolkit"], decision: ToolConnectionView["decision"]): ToolConnectionView {
  return {
    toolkit,
    category: "email",
    offeredAccess: ["read", "act"],
    recommended: true,
    decision,
    access: decision === "connected" || decision === "authorized" ? ["read"] : [],
    decidedAt: decision ? new Date("2026-12-11T10:00:00Z") : null,
    resolved: decision !== null && decision !== "authorized",
  }
}

describe("toolDisplayState", () => {
  it("shows an undecided tool as open and an authorization as pending", () => {
    expect(toolDisplayState(tool("gmail", null), "disconnected", null)).toBe("open")
    expect(toolDisplayState(tool("gmail", "authorized"), "connected", null)).toBe("pending")
  })

  it("flags lost access only when Composio answers that a connected tool is disconnected", () => {
    expect(toolDisplayState(tool("gmail", "connected"), "connected", null)).toBe("connected")
    expect(toolDisplayState(tool("gmail", "connected"), "loading", null)).toBe("connected")
    expect(toolDisplayState(tool("gmail", "connected"), "disconnected", "provider_unavailable")).toBe("connected")
    expect(toolDisplayState(tool("gmail", "connected"), "disconnected", null)).toBe("lost")
  })

  it("keeps set-aside decisions as recorded", () => {
    expect(toolDisplayState(tool("slack", "skipped"), "disconnected", null)).toBe("skipped")
    expect(toolDisplayState(tool("slack", "deferred"), "disconnected", null)).toBe("deferred")
  })
})

describe("tallyToolConnections", () => {
  it("counts decisions and only offers undecided tools for deferral", () => {
    const view: ToolConnectionsStageView = {
      state: "in_progress",
      tools: [
        tool("linkedin", "connected"),
        tool("gmail", "authorized"),
        tool("outlook", "deferred"),
        tool("googlecalendar", null),
        tool("github", "skipped"),
        tool("slack", "disconnected"),
      ],
    }
    expect(tallyToolConnections(view)).toEqual({
      connected: 1,
      deferred: 1,
      skipped: 2,
      open: 2,
      total: 6,
      decided: 4,
      deferrable: 1,
    })
  })
})

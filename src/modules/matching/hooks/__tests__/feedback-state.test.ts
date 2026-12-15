import { describe, expect, it } from "vitest"
import {
  beginFeedback,
  beginUndo,
  initialFeedbackView,
  interestedFrom,
  isActiveFeedback,
  predictState,
  rejectFeedback,
  rejectUndo,
  resolveFeedback,
  resolveUndo,
} from "@/modules/matching/hooks/feedback-state"

describe("optimistic feedback state", () => {
  it("predicts the state the server derives", () => {
    expect(predictState("new", "saved")).toBe("saved")
    expect(predictState("new", "dismissed")).toBe("dismissed")
    expect(predictState("saved", "not_relevant")).toBe("dismissed")
    expect(predictState("dismissed", "interested")).toBe("new")
    expect(predictState("applied", "dismissed")).toBe("applied")
    expect(predictState("applied", "saved")).toBe("applied")
    expect(predictState("new", "already_applied")).toBe("applied")
    expect(predictState("saved", "wrong_location")).toBe("saved")
    expect(predictState("new", "salary_mismatch")).toBe("new")
  })

  it("applies immediately, then takes the server state and remembers the feedback for undo", () => {
    const started = beginFeedback(initialFeedbackView("new"), "saved")
    expect(started.state).toBe("saved")
    expect(started.pending).toBe("saved")
    const resolved = resolveFeedback(started, { feedbackId: "f1", kind: "saved", state: "saved", interested: false })
    expect(resolved).toMatchObject({ state: "saved", pending: null, lastFeedback: { id: "f1", kind: "saved" }, rollback: null })
    expect(isActiveFeedback(resolved, "saved")).toBe(true)
  })

  it("rolls back on failure and reports which action failed", () => {
    const view = initialFeedbackView("saved", true)
    const failed = rejectFeedback(beginFeedback(view, "dismissed"))
    expect(failed).toMatchObject({ state: "saved", interested: true, pending: null, failed: "dismissed" })
  })

  it("ignores a second action while one is pending", () => {
    const started = beginFeedback(initialFeedbackView("new"), "saved")
    expect(beginFeedback(started, "dismissed")).toBe(started)
  })

  it("undoes through retraction and restores the server state", () => {
    const saved = resolveFeedback(beginFeedback(initialFeedbackView("new"), "saved"), {
      feedbackId: "f1",
      kind: "saved",
      state: "saved",
      interested: false,
    })
    const undoing = beginUndo(saved)
    expect(undoing.pending).toBe("undo")
    expect(resolveUndo(undoing, { state: "new", interested: false })).toMatchObject({ state: "new", lastFeedback: null, pending: null })
    expect(rejectUndo(undoing)).toMatchObject({ state: "saved", lastFeedback: { id: "f1" }, failed: "undo" })
  })

  it("has nothing to undo before any feedback", () => {
    const view = initialFeedbackView("new")
    expect(beginUndo(view)).toBe(view)
  })
})

describe("interest from feedback history", () => {
  const at = (day: number) => new Date(Date.UTC(2026, 11, day))
  it("follows the latest active interest or decline", () => {
    expect(interestedFrom([])).toBe(false)
    expect(interestedFrom([{ kind: "interested", createdAt: at(1), retractedAt: null }])).toBe(true)
    expect(
      interestedFrom([
        { kind: "not_interested", createdAt: at(2), retractedAt: null },
        { kind: "interested", createdAt: at(1), retractedAt: null },
      ]),
    ).toBe(false)
    expect(interestedFrom([{ kind: "interested", createdAt: at(1), retractedAt: at(2) }])).toBe(false)
  })
})

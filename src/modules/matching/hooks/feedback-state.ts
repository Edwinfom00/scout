import type { FeedbackKind, OpportunityUserState } from "@/modules/matching/@types"
import { NEGATIVE_FEEDBACK } from "@/modules/matching/constants/matching"

export type LastFeedback = { id: string; kind: FeedbackKind }

type Snapshot = {
  state: OpportunityUserState
  interested: boolean
  lastFeedback: LastFeedback | null
}

export type FeedbackView = Snapshot & {
  pending: FeedbackKind | "undo" | null
  failed: FeedbackKind | "undo" | null
  rollback: Snapshot | null
}

export function initialFeedbackView(state: OpportunityUserState, interested = false): FeedbackView {
  return { state, interested, lastFeedback: null, pending: null, failed: null, rollback: null }
}

function isNegative(kind: FeedbackKind) {
  return (NEGATIVE_FEEDBACK as readonly FeedbackKind[]).includes(kind)
}

export function predictState(state: OpportunityUserState, kind: FeedbackKind): OpportunityUserState {
  if (kind === "already_applied") return "applied"
  if (state === "applied") return state
  if (kind === "saved") return "saved"
  if (isNegative(kind)) return "dismissed"
  if (kind === "interested" && state === "dismissed") return "new"
  return state
}

function snapshotOf(view: FeedbackView): Snapshot {
  return { state: view.state, interested: view.interested, lastFeedback: view.lastFeedback }
}

export function isBusy(view: FeedbackView) {
  return view.pending !== null
}

export function beginFeedback(view: FeedbackView, kind: FeedbackKind): FeedbackView {
  if (isBusy(view)) return view
  return {
    state: predictState(view.state, kind),
    interested: kind === "interested" ? true : isNegative(kind) ? false : view.interested,
    lastFeedback: view.lastFeedback,
    pending: kind,
    failed: null,
    rollback: snapshotOf(view),
  }
}

export function resolveFeedback(
  view: FeedbackView,
  outcome: { feedbackId: string; kind: FeedbackKind; state: OpportunityUserState; interested: boolean },
): FeedbackView {
  return {
    state: outcome.state,
    interested: outcome.interested,
    lastFeedback: { id: outcome.feedbackId, kind: outcome.kind },
    pending: null,
    failed: null,
    rollback: null,
  }
}

export function rejectFeedback(view: FeedbackView): FeedbackView {
  const previous = view.rollback ?? snapshotOf(view)
  return { ...previous, pending: null, failed: view.pending, rollback: null }
}

export function beginUndo(view: FeedbackView): FeedbackView {
  if (isBusy(view) || view.lastFeedback === null) return view
  return { ...view, pending: "undo", failed: null, rollback: snapshotOf(view) }
}

export function resolveUndo(view: FeedbackView, outcome: { state: OpportunityUserState; interested: boolean }): FeedbackView {
  return { state: outcome.state, interested: outcome.interested, lastFeedback: null, pending: null, failed: null, rollback: null }
}

export function rejectUndo(view: FeedbackView): FeedbackView {
  return rejectFeedback(view)
}

export function isActiveFeedback(view: FeedbackView, kind: FeedbackKind) {
  switch (kind) {
    case "saved":
      return view.state === "saved"
    case "already_applied":
      return view.state === "applied"
    case "dismissed":
      return view.state === "dismissed"
    case "interested":
      return view.interested
    default:
      return view.lastFeedback?.kind === kind
  }
}

export function interestedFrom(feedback: readonly { kind: FeedbackKind; createdAt: Date; retractedAt: Date | null }[]) {
  let interested = false
  for (const record of [...feedback].filter((item) => item.retractedAt === null).sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())) {
    if (record.kind === "interested") interested = true
    else if (isNegative(record.kind)) interested = false
  }
  return interested
}

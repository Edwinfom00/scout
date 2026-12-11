import { beforeEach, describe, expect, it, vi } from "vitest"
import type {
  ActionClassDecisionRecord,
  ModeSelectionRecord,
  NewActionClassDecision,
  NewModeSelection,
} from "@/modules/delegation/@types"
import type { DelegationRepository } from "@/modules/delegation/server/delegation-repository"
import { createDelegationService, statusFromDelegationRecords } from "@/modules/delegation/server/delegation-service"

const subject = { userId: "user_1", sessionId: "session_1" }

function memoryRepository() {
  const modes: ModeSelectionRecord[] = []
  const decisions: ActionClassDecisionRecord[] = []
  let sequence = 0
  let failing = false
  const repository: DelegationRepository = {
    async listRecords(userId) {
      if (failing) throw new Error("store down")
      return {
        modes: modes.filter((record) => record.userId === userId),
        decisions: decisions.filter((record) => record.userId === userId),
      }
    },
    async insertModeSelection(record: NewModeSelection) {
      if (failing) throw new Error("store down")
      sequence += 1
      const stored = { ...record, id: `mode_${sequence}`, sequence, createdAt: new Date() }
      modes.push(stored)
      return stored
    },
    async insertActionClassDecision(record: NewActionClassDecision) {
      if (failing) throw new Error("store down")
      sequence += 1
      const stored = { ...record, id: `dec_${sequence}`, sequence, createdAt: new Date() }
      decisions.push(stored)
      return stored
    },
  }
  return { repository, modes, decisions, fail: () => (failing = true) }
}

let store: ReturnType<typeof memoryRepository>
const onChange = vi.fn()

function service() {
  return createDelegationService({ repository: store.repository, onChange })
}

const grantGmail = { actionClass: "email.send", connection: "gmail", decision: "granted", dailyLimit: 5 }
const GMAIL_ELIGIBLE = [{ connection: "gmail", connectionRecordId: "connection_1" }] as const

beforeEach(() => {
  store = memoryRepository()
  onChange.mockReset()
})

describe("statusFromDelegationRecords", () => {
  it("starts with no mode and lists email.send per email connection", () => {
    const status = statusFromDelegationRecords({ modes: [], decisions: [] }, GMAIL_ELIGIBLE)
    expect(status.state).toBe("not_started")
    expect(status.actionClasses.map((entry) => [entry.actionClass, entry.connection, entry.eligible])).toEqual([
      ["email.send", "gmail", true],
      ["email.send", "outlook", false],
    ])
    expect(status.actionClasses[0].disclosure.hash).toMatch(/^[0-9a-f]{64}$/)
  })
})

describe("selectMode", () => {
  it("completes boundaries for Discovery and Copilot without action classes", async () => {
    for (const mode of ["discovery", "copilot"] as const) {
      const result = await service().selectMode(subject, { mode }, GMAIL_ELIGIBLE)
      expect(result.ok && result.value.state).toBe("set")
    }
  })

  it("requires a decision for each eligible connection in Autopilot", async () => {
    const result = await service().selectMode(subject, { mode: "autopilot" }, GMAIL_ELIGIBLE)
    expect(result.ok && result.value.state).toBe("incomplete")
    const withheld = await service().decideActionClass(
      subject,
      { actionClass: "email.send", connection: "gmail", decision: "withheld" },
      GMAIL_ELIGIBLE,
    )
    expect(withheld.ok && withheld.value.state).toBe("set")
  })

  it("accepts Autopilot with no eligible connection", async () => {
    const result = await service().selectMode(subject, { mode: "autopilot" }, [])
    expect(result.ok && result.value.state).toBe("set")
  })

  it("does not record the same mode twice", async () => {
    await service().selectMode(subject, { mode: "copilot" }, [])
    await service().selectMode(subject, { mode: "copilot" }, [])
    expect(store.modes).toHaveLength(1)
  })

  it("withdraws every grant before recording a lower mode", async () => {
    await service().selectMode(subject, { mode: "autopilot" }, GMAIL_ELIGIBLE)
    await service().decideActionClass(subject, grantGmail, GMAIL_ELIGIBLE)
    const result = await service().selectMode(subject, { mode: "copilot" }, GMAIL_ELIGIBLE)
    expect(result.ok).toBe(true)
    expect(store.decisions.at(-1)).toMatchObject({ connection: "gmail", decision: "withheld", dailyLimit: null })
    expect(store.decisions.at(-1)!.sequence).toBeLessThan(store.modes.at(-1)!.sequence)
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ reason: "mode_lowered", decision: "withheld" }))
    const back = await service().selectMode(subject, { mode: "autopilot" }, GMAIL_ELIGIBLE)
    expect(back.ok && back.value.actionClasses[0].effective).toBe(false)
  })

  it("rejects an unknown mode", async () => {
    expect(await service().selectMode(subject, { mode: "full_auto" }, [])).toEqual({ ok: false, error: "invalid_input" })
  })
})

describe("decideActionClass", () => {
  it("grants only in Autopilot", async () => {
    await service().selectMode(subject, { mode: "copilot" }, GMAIL_ELIGIBLE)
    expect(await service().decideActionClass(subject, grantGmail, GMAIL_ELIGIBLE)).toEqual({ ok: false, error: "autopilot_required" })
    expect(store.decisions).toHaveLength(0)
  })

  it("grants only for a connection with act access", async () => {
    await service().selectMode(subject, { mode: "autopilot" }, [])
    expect(await service().decideActionClass(subject, grantGmail, [])).toEqual({ ok: false, error: "connection_not_eligible" })
  })

  it("records a grant with its limit and disclosure", async () => {
    await service().selectMode(subject, { mode: "autopilot" }, GMAIL_ELIGIBLE)
    const result = await service().decideActionClass(subject, grantGmail, GMAIL_ELIGIBLE)
    expect(result.ok && result.value.actionClasses[0]).toMatchObject({ effective: true })
    expect(store.decisions[0]).toMatchObject({ decision: "granted", dailyLimit: 5, disclosureVersion: "1" })
    expect(store.decisions[0].disclosureHash).toMatch(/^[0-9a-f]{64}$/)
  })

  it("treats a grant as ineffective once the connection is lost", async () => {
    await service().selectMode(subject, { mode: "autopilot" }, GMAIL_ELIGIBLE)
    await service().decideActionClass(subject, grantGmail, GMAIL_ELIGIBLE)
    const status = await service().getStatus(subject.userId, [])
    expect(status.ok && status.value.actionClasses[0]).toMatchObject({ eligible: false, effective: false })
  })

  it("requires a fresh decision after the account is reconnected", async () => {
    await service().selectMode(subject, { mode: "autopilot" }, GMAIL_ELIGIBLE)
    await service().decideActionClass(subject, grantGmail, GMAIL_ELIGIBLE)
    const reconnected = [{ connection: "gmail", connectionRecordId: "connection_2" }] as const
    const status = await service().getStatus(subject.userId, reconnected)
    expect(status.ok && status.value).toMatchObject({ state: "incomplete" })
    expect(status.ok && status.value.actionClasses[0]).toMatchObject({ eligible: true, latest: null, effective: false })
  })

  it("rejects limits outside the catalog and limits on a withheld class", async () => {
    await service().selectMode(subject, { mode: "autopilot" }, GMAIL_ELIGIBLE)
    for (const input of [
      { ...grantGmail, dailyLimit: 7 },
      { ...grantGmail, dailyLimit: null },
      { actionClass: "email.send", connection: "gmail", decision: "withheld", dailyLimit: 3 },
      { ...grantGmail, connection: "slack" },
      { ...grantGmail, actionClass: "application.submit" },
    ]) {
      expect(await service().decideActionClass(subject, input, GMAIL_ELIGIBLE)).toEqual({ ok: false, error: "invalid_input" })
    }
  })

  it("allows withholding in any mode", async () => {
    const result = await service().decideActionClass(
      subject,
      { actionClass: "email.send", connection: "outlook", decision: "withheld" },
      [],
    )
    expect(result.ok).toBe(true)
  })

  it("reports the store as unavailable", async () => {
    store.fail()
    expect(await service().selectMode(subject, { mode: "copilot" }, [])).toEqual({ ok: false, error: "delegation_store_unavailable" })
    expect(await service().getStatus(subject.userId, [])).toEqual({ ok: false, error: "delegation_store_unavailable" })
  })
})

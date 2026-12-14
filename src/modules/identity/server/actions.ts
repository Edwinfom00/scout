"use server"

import type { AccountNameResult } from "@/modules/identity/@types"
import { updateAccountName } from "@/modules/identity/server/account-repository"
import { getCurrentSession } from "@/modules/identity/server/queries"
import { accountNameSchema, joinAccountName } from "@/modules/identity/validators/account-name"

export async function renameAccount(input: unknown): Promise<AccountNameResult> {
  const session = await getCurrentSession()
  if (!session) return { ok: false, error: "unauthenticated" }
  const parsed = accountNameSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "invalid_input" }
  try {
    const updated = await updateAccountName(session.user.id, joinAccountName(parsed.data))
    return updated ? { ok: true } : { ok: false, error: "generic" }
  } catch {
    return { ok: false, error: "generic" }
  }
}

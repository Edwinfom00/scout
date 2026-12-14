import "server-only"
import { eq } from "drizzle-orm"
import { getDb } from "@/db"
import { user } from "@/db/auth-schema"
import type { AccountMediaKind } from "@/modules/identity/@types"

export type AccountRecord = {
  name: string
  email: string
  image: string | null
  coverImage: string | null
}

const MEDIA_COLUMNS = {
  avatar: "image",
  cover: "coverImage",
} as const satisfies Record<AccountMediaKind, keyof AccountRecord>

export async function findAccount(userId: string): Promise<AccountRecord | null> {
  const [row] = await getDb()
    .select({ name: user.name, email: user.email, image: user.image, coverImage: user.coverImage })
    .from(user)
    .where(eq(user.id, userId))
    .limit(1)
  return row ?? null
}

export async function replaceAccountMedia(userId: string, kind: AccountMediaKind, url: string) {
  const column = MEDIA_COLUMNS[kind]
  const [previous] = await getDb()
    .select({ url: user[column] })
    .from(user)
    .where(eq(user.id, userId))
    .limit(1)
  await getDb()
    .update(user)
    .set({ [column]: url })
    .where(eq(user.id, userId))
  return previous?.url ?? null
}

export async function updateAccountName(userId: string, name: string) {
  const rows = await getDb().update(user).set({ name }).where(eq(user.id, userId)).returning({ id: user.id })
  return rows.length > 0
}

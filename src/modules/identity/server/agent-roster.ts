import "server-only"
import { sql } from "drizzle-orm"
import { getDb } from "@/db"

const MAX_ROSTER_PAGE = 200

export async function listReadyAgentUserIds(afterUserId: string | null, limit: number): Promise<string[]> {
  const bounded = Math.min(Math.max(1, limit), MAX_ROSTER_PAGE)
  const after = afterUserId ?? "00000000-0000-0000-0000-000000000000"
  const result = await getDb().execute<{ user_id: string }>(sql`
    select latest.user_id
    from (
      select distinct on (t.agent_id) t.user_id, t.to_state
      from agent_state_transition t
      order by t.agent_id, t.position desc
    ) latest
    where latest.to_state = 'ready' and latest.user_id > ${after}::uuid
    order by latest.user_id
    limit ${bounded}
  `)
  return result.rows.map((row) => row.user_id)
}

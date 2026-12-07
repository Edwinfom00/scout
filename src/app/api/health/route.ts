import { connection } from "next/server"
import { getReleaseEnv } from "@/lib/server-env"

export async function GET() {
  await connection()

  return Response.json(
    { status: "ok", release: getReleaseEnv().SCOUT_RELEASE },
    { headers: { "Cache-Control": "no-store" } },
  )
}

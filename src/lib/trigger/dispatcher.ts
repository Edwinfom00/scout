import "server-only"
import { getTriggerEnv } from "@/lib/server-env"
import { unconfiguredDispatcher, type DurableDispatcher } from "@/lib/trigger/durable-dispatch"
import { createTriggerDispatcher } from "@/lib/trigger/trigger-dispatcher"

let dispatcher: DurableDispatcher | undefined

export function getDurableDispatcher(): DurableDispatcher {
  if (dispatcher) return dispatcher
  const env = getTriggerEnv()
  dispatcher = env ? createTriggerDispatcher(env) : unconfiguredDispatcher
  return dispatcher
}

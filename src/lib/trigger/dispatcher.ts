import "server-only"
import { getTriggerEnv } from "@/lib/server-env"
import { unconfiguredDispatcher, type DurableDispatcher } from "@/lib/trigger/durable-dispatch"
import { unconfiguredRunAccess, type RunAccessIssuer } from "@/lib/trigger/run-access"
import { createTriggerDispatcher } from "@/lib/trigger/trigger-dispatcher"
import { createTriggerRunAccess } from "@/lib/trigger/trigger-run-access"

let dispatcher: DurableDispatcher | undefined

export function getDurableDispatcher(): DurableDispatcher {
  if (dispatcher) return dispatcher
  const env = getTriggerEnv()
  dispatcher = env ? createTriggerDispatcher(env) : unconfiguredDispatcher
  return dispatcher
}

let runAccess: RunAccessIssuer | undefined

export function getRunAccessIssuer(): RunAccessIssuer {
  if (runAccess) return runAccess
  const env = getTriggerEnv()
  runAccess = env ? createTriggerRunAccess(env) : unconfiguredRunAccess
  return runAccess
}

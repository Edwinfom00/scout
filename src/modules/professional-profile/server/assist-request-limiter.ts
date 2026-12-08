import "server-only"

const WINDOW_MS = 60 * 60 * 1000

export function createAssistRequestLimiter(maxPerWindow: number, clock: () => number = Date.now) {
  const requests = new Map<string, number[]>()

  return function tryAcquire(userId: string): boolean {
    const now = clock()
    const recent = (requests.get(userId) ?? []).filter((at) => now - at < WINDOW_MS)
    if (recent.length >= maxPerWindow) {
      requests.set(userId, recent)
      return false
    }
    recent.push(now)
    requests.set(userId, recent)
    return true
  }
}

export type AssistRequestLimiter = ReturnType<typeof createAssistRequestLimiter>

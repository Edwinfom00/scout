import { FLOATING_BAR } from "@/modules/matching/constants/feed"

export function floatingVisibilityOf(visible: boolean, y: number, previousY: number) {
  if (y < FLOATING_BAR.revealAfter) return false
  const delta = y - previousY
  if (Math.abs(delta) < FLOATING_BAR.directionSlack) return visible
  return delta < 0
}

export function currentPositionOf(count: number, bottomAt: (index: number) => number, anchor: number) {
  if (count === 0) return 0
  let low = 0
  let high = count - 1
  while (low < high) {
    const middle = Math.floor((low + high) / 2)
    if (bottomAt(middle) > anchor) high = middle
    else low = middle + 1
  }
  return low + 1
}

export function freshCountOf(current: readonly { opportunityId: string }[], incoming: readonly { opportunityId: string }[]) {
  const seen = new Set(current.map((card) => card.opportunityId))
  return incoming.filter((card) => !seen.has(card.opportunityId)).length
}

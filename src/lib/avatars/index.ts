import { bottts, botttsNeutral, funEmoji, shapes, thumbs } from "@dicebear/collection"
import { createAvatar, type Style } from "@dicebear/core"

import { plush, type PlushOptions } from "./plush-style"

export { plush, pickPlushTraits, PLUSH_ACCENT_COLORS, PLUSH_BODY_COLORS } from "./plush-style"
export type { PlushOptions, PlushTraits } from "./plush-style"
export { PLUSH_SHAPES, type PlushShapeName } from "./plush-shapes"
export { PLUSH_EYES, PLUSH_EYEWEAR, PLUSH_HEADWEAR, PLUSH_MOUTHS } from "./plush-parts"

export const AVATAR_STYLES = {
  plush,
  bottts,
  botttsNeutral,
  funEmoji,
  shapes,
  thumbs,
} as const

export type AvatarStyleName = keyof typeof AVATAR_STYLES

export interface RenderAvatarInput {
  seed: string
  style?: AvatarStyleName
  size?: number
  options?: Partial<PlushOptions> & Record<string, unknown>
}

export interface RenderedAvatar {
  svg: string
  dataUri: string
}

export function renderAvatar({ seed, style = "plush", size, options = {} }: RenderAvatarInput): RenderedAvatar {
  const result = createAvatar(AVATAR_STYLES[style] as Style<Record<string, unknown>>, {
    ...options,
    seed,
    size,
    randomizeIds: true,
  })
  return { svg: result.toString(), dataUri: result.toDataUri() }
}

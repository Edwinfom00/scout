import { z } from "zod"

export const opaqueId = z.string().regex(/^[\w:.-]{1,128}$/)

type OpaqueField = z.ZodString | z.ZodNumber | z.ZodBoolean | z.ZodOptional<z.ZodString | z.ZodNumber | z.ZodBoolean>

export type DurableTaskPayloadShape = Record<string, OpaqueField>

export function durableTaskPayload<Shape extends DurableTaskPayloadShape>(shape: Shape) {
  return z.strictObject(shape)
}

import { z } from "zod"
import { otpField } from "./fields"

export const verifyCodeSchema = z.object({
  otp: otpField,
})

export type VerifyCodeValues = z.infer<typeof verifyCodeSchema>

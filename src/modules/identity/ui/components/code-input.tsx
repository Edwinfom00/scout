"use client"

import { REGEXP_ONLY_DIGITS } from "input-otp"
import { InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot } from "@/components/ui/input-otp"
import { OTP_LENGTH } from "@/modules/identity/constants/limits"

const SLOT_GROUP_SIZE = OTP_LENGTH / 2

const SLOT_GROUPS = [
  Array.from({ length: SLOT_GROUP_SIZE }, (_, index) => index),
  Array.from({ length: SLOT_GROUP_SIZE }, (_, index) => index + SLOT_GROUP_SIZE),
]

type CodeInputProps = {
  id: string
  value: string
  onChange: (value: string) => void
  onComplete?: () => void
  isInvalid: boolean
  disabled: boolean
  autoFocus?: boolean
  describedBy?: string
}

export function CodeInput({
  id,
  value,
  onChange,
  onComplete,
  isInvalid,
  disabled,
  autoFocus,
  describedBy,
}: CodeInputProps) {
  return (
    <InputOTP
      id={id}
      maxLength={OTP_LENGTH}
      pattern={REGEXP_ONLY_DIGITS}
      inputMode="numeric"
      autoComplete="one-time-code"
      autoFocus={autoFocus}
      value={value}
      onChange={onChange}
      onComplete={onComplete}
      disabled={disabled}
      aria-invalid={isInvalid}
      aria-describedby={describedBy}
      containerClassName="w-full justify-between gap-2"
    >
      {SLOT_GROUPS.map((slots, groupIndex) => (
        <div key={groupIndex} className="contents">
          {groupIndex > 0 ? <InputOTPSeparator className="text-muted-foreground" /> : null}
          <InputOTPGroup className="gap-2">
            {slots.map((slotIndex) => (
              <InputOTPSlot
                key={slotIndex}
                index={slotIndex}
                aria-invalid={isInvalid}
                className="size-11 rounded-md border text-lg font-semibold tabular-nums first:rounded-md last:rounded-md sm:size-12"
              />
            ))}
          </InputOTPGroup>
        </div>
      ))}
    </InputOTP>
  )
}

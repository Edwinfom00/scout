"use client"

import { useState } from "react"
import { EyeIcon, EyeOffIcon } from "lucide-react"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"

const PASSWORD_INPUT_COPY = {
  show: "Show password",
  hide: "Hide password",
} as const

type PasswordInputProps = Omit<React.ComponentProps<"input">, "type">

export function PasswordInput({ disabled, ...props }: PasswordInputProps) {
  const [isVisible, setIsVisible] = useState(false)

  return (
    <InputGroup className="h-10 rounded-md">
      <InputGroupInput type={isVisible ? "text" : "password"} disabled={disabled} {...props} />
      <InputGroupAddon align="inline-end">
        <InputGroupButton
          size="icon-xs"
          aria-label={isVisible ? PASSWORD_INPUT_COPY.hide : PASSWORD_INPUT_COPY.show}
          aria-pressed={isVisible}
          disabled={disabled}
          onClick={() => setIsVisible((value) => !value)}
        >
          {isVisible ? <EyeOffIcon /> : <EyeIcon />}
        </InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
  )
}

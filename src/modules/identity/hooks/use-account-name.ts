"use client"

import { useState, useTransition } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { useRouter } from "@/i18n/navigation"
import type { AccountNameError } from "@/modules/identity/@types"
import { renameAccount } from "@/modules/identity/server/actions"
import {
  accountNameSchema,
  splitAccountName,
  type AccountNameInput,
  type AccountNameValues,
} from "@/modules/identity/validators/account-name"

type UseAccountNameOptions = {
  name: string
  onSaved: () => void
}

export function useAccountName({ name, onSaved }: UseAccountNameOptions) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [formError, setFormError] = useState<AccountNameError | null>(null)

  const form = useForm<AccountNameInput, unknown, AccountNameValues>({
    resolver: zodResolver(accountNameSchema),
    defaultValues: splitAccountName(name),
    mode: "onTouched",
  })

  const reset = () => {
    setFormError(null)
    form.reset(splitAccountName(name))
  }

  const onSubmit = form.handleSubmit((values) => {
    setFormError(null)
    startTransition(async () => {
      const result = await renameAccount(values)
      if (!result.ok) {
        setFormError(result.error)
        return
      }
      router.refresh()
      onSaved()
    })
  })

  return { form, onSubmit, isPending, formError, reset }
}

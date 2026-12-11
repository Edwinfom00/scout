"use client"

import { useState } from "react"
import { XIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { foldText } from "@/modules/professional-profile/validators/skill-text"

type TagInputProps = {
  value: readonly string[]
  onChange: (value: string[]) => void
  max: number
  maxLength: number
  placeholder: string
  label: string
  removeLabel: (tag: string) => string
  invalid?: boolean
  renderIcon?: (tag: string) => React.ReactNode
  tagClassName?: string
  inputId?: string
}

export function TagInput({
  value,
  onChange,
  max,
  maxLength,
  placeholder,
  label,
  removeLabel,
  invalid,
  renderIcon,
  tagClassName,
  inputId,
}: TagInputProps) {
  const [draft, setDraft] = useState("")
  const full = value.length >= max

  const commit = (text: string) => {
    const additions = text
      .split(/[,;\n]/u)
      .map((part) => part.replace(/\s+/gu, " ").trim().slice(0, maxLength))
      .filter(Boolean)
    if (additions.length === 0) return
    const next = [...value]
    for (const tag of additions) {
      if (next.length >= max) break
      if (!next.some((existing) => foldText(existing) === foldText(tag))) next.push(tag)
    }
    onChange(next)
    setDraft("")
  }

  return (
    <div
      data-invalid={invalid}
      className="flex min-h-9 flex-wrap items-center gap-1.5 rounded-md border bg-transparent px-2 py-1.5 transition-colors focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/30 data-[invalid=true]:border-destructive/60"
    >
      {value.map((tag) => (
        <span
          key={tag}
          className={cn(
            "inline-flex h-6 max-w-56 items-center gap-1 rounded-full bg-muted pr-1 pl-2.5 text-xs font-medium animate-in fade-in-0 zoom-in-95 duration-150 [&_svg:not([data-remove])]:size-3.5 [&_svg:not([data-remove])]:shrink-0",
            renderIcon && "pl-2",
            tagClassName,
          )}
        >
          {renderIcon?.(tag)}
          <span className="truncate">{tag}</span>
          <button
            type="button"
            aria-label={removeLabel(tag)}
            onClick={() => onChange(value.filter((existing) => existing !== tag))}
            className="flex size-4 items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-background hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            <XIcon data-remove="" aria-hidden="true" className="size-3" />
          </button>
        </span>
      ))}
      {full ? null : (
        <input
          id={inputId}
          value={draft}
          aria-label={label}
          placeholder={value.length === 0 ? placeholder : undefined}
          maxLength={maxLength * 4}
          className="h-6 min-w-32 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          onChange={(event) => {
            const text = event.target.value
            if (/[,;]/u.test(text)) commit(text)
            else setDraft(text)
          }}
          onPaste={(event) => {
            const text = event.clipboardData.getData("text")
            if (!/[,;\n]/u.test(text)) return
            event.preventDefault()
            commit(`${draft}${text}`)
          }}
          onBlur={() => commit(draft)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault()
              commit(draft)
            } else if (event.key === "Backspace" && draft === "" && value.length > 0) {
              onChange(value.slice(0, -1))
            }
          }}
        />
      )}
    </div>
  )
}

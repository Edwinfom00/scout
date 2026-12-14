"use client"

import { useEffect, useRef, useState } from "react"
import Image from "next/image"
import { ArrowRightIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { DelegationMode } from "@/modules/delegation/@types"
import { useReducedMotion } from "@/modules/onboarding/hooks/use-reduced-motion"

type ActivationSequenceProps = {
  agentName: string
  avatarImage: string | null
  mode: DelegationMode | null
  onContinue: () => void
}

const LINE_INTERVAL_MS = 900

export function ActivationSequence({ agentName, avatarImage, mode, onContinue }: ActivationSequenceProps) {
  const t = useTranslations("onboarding")
  const reducedMotion = useReducedMotion()
  const continueRef = useRef<HTMLButtonElement>(null)
  const lines = [
    t("activation.sequence.introduction", { name: agentName }),
    mode
      ? t("activation.sequence.mode", { mode: t(`autonomy.mode.options.${mode}.name`) })
      : t("activation.sequence.modeUnknown"),
    t("activation.sequence.first"),
    t("activation.sequence.boundaries"),
  ]
  const [revealed, setRevealed] = useState(0)
  const shown = reducedMotion ? lines.length : revealed
  const complete = shown >= lines.length

  useEffect(() => {
    if (reducedMotion || complete) return
    const timer = window.setTimeout(() => setRevealed((count) => count + 1), LINE_INTERVAL_MS)
    return () => window.clearTimeout(timer)
  }, [reducedMotion, complete, revealed])

  useEffect(() => {
    if (complete) continueRef.current?.focus({ preventScroll: true })
  }, [complete])

  return (
    <div className="flex flex-col items-center gap-8 py-6 text-center">
      <span
        className={cn(
          "relative flex size-24 items-center justify-center rounded-full ring-2 ring-(--persona-accent)",
          !reducedMotion && "animate-in fade-in zoom-in-75 duration-700",
        )}
      >
        {avatarImage ? (
          <Image src={avatarImage} alt="" width={96} height={96} unoptimized className="size-24 rounded-full" />
        ) : null}
        <span
          aria-hidden="true"
          className={cn(
            "absolute -right-0.5 -bottom-0.5 size-4 rounded-full border-2 border-background bg-brand",
            !reducedMotion && "animate-in fade-in delay-500 duration-500 fill-mode-both",
          )}
        />
      </span>

      <div className="flex flex-col gap-2">
        <p className="font-mono text-[11px] tracking-[0.2em] text-muted-foreground uppercase">
          {t("activation.sequence.eyebrow")}
        </p>
        <h1 tabIndex={-1} className="text-3xl leading-[1.08] font-semibold tracking-[-0.03em] text-balance outline-none sm:text-4xl">
          {t("activation.sequence.title", { name: agentName })}
        </h1>
      </div>

      <ol aria-live="polite" className="flex max-w-prose flex-col gap-3 text-left">
        {lines.slice(0, shown).map((line) => (
          <li
            key={line}
            className={cn(
              "rounded-md border bg-card px-4 py-3 text-sm text-pretty",
              !reducedMotion && "animate-in fade-in slide-in-from-bottom-1 duration-500",
            )}
          >
            {line}
          </li>
        ))}
      </ol>

      <div className="flex flex-col items-center gap-2 sm:flex-row">
        {complete ? (
          <Button ref={continueRef} type="button" onClick={onContinue}>
            {t("activation.sequence.continue")}
            <ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
          </Button>
        ) : (
          <Button type="button" variant="ghost" onClick={() => setRevealed(lines.length)}>
            {t("activation.sequence.skip")}
          </Button>
        )}
      </div>
    </div>
  )
}

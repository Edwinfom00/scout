"use client"

import { CheckIcon, CircleAlertIcon, RotateCcwIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"
import type { MasterResume } from "@/modules/onboarding/hooks/use-master-resume"
import type { ResumeGenerationView, ResumeStage } from "@/modules/resume/@types"
import { AgentAvatar, type DescribeAgent } from "@/modules/onboarding/ui/components/entry-describe-panel"

const VISIBLE_STAGES = ["composing", "assisting", "verifying", "rendering"] as const satisfies readonly ResumeStage[]

type VisibleStage = (typeof VISIBLE_STAGES)[number]

const STAGE_ORDER: Record<ResumeStage, number> = {
  queued: 0,
  composing: 1,
  assisting: 2,
  verifying: 3,
  rendering: 4,
  storing: 4,
  ready: 5,
  failed: -1,
}

function stagesFor(generation: ResumeGenerationView): readonly VisibleStage[] {
  return generation.assistance === "ai" ? VISIBLE_STAGES : VISIBLE_STAGES.filter((stage) => stage !== "assisting")
}

function StageMark({ state }: { state: "done" | "active" | "waiting" }) {
  if (state === "active") return <Spinner className="size-3.5 text-(--persona-accent)" />
  if (state === "waiting") return <span className="size-1.5 rounded-full bg-muted-foreground/40" />
  return (
    <span className="flex size-4 items-center justify-center rounded-full bg-(--persona-accent) text-background animate-in zoom-in-50 duration-200">
      <CheckIcon aria-hidden="true" className="size-2.5" strokeWidth={3} />
    </span>
  )
}

export function ResumeGenerationProgress({
  generation,
  agent,
}: {
  generation: ResumeGenerationView
  agent: DescribeAgent
}) {
  const t = useTranslations("onboarding.resume.progress")
  const stages = stagesFor(generation)
  const position = STAGE_ORDER[generation.stage]
  const done = stages.filter((stage) => STAGE_ORDER[stage] < position).length
  const percent = Math.round(6 + (done / stages.length) * 90)

  return (
    <section
      aria-busy="true"
      aria-labelledby="resume-progress-title"
      className="overflow-hidden rounded-md border bg-muted/20 animate-in fade-in-0 duration-200"
    >
      <div className="flex items-center gap-2.5 px-4 pt-3.5 pb-3">
        <AgentAvatar agent={agent} size="md" />
        <h3 id="resume-progress-title" className="min-w-0 flex-1 truncate text-sm font-medium">
          {t("title", { name: agent.name })}
        </h3>
      </div>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-label={t("label")}
        className="mx-4 h-1 overflow-hidden rounded-full bg-muted"
      >
        <div
          className="h-full rounded-full bg-(--persona-accent) transition-[width] duration-700 ease-out"
          style={{ width: `${percent}%` }}
        />
      </div>
      <ol aria-live="polite" className="flex flex-col px-4 pt-3 pb-3.5">
        {stages.map((stage) => {
          const order = STAGE_ORDER[stage]
          const state = order < position ? "done" : order === position || (stage === "rendering" && generation.stage === "storing") ? "active" : "waiting"
          return (
            <li
              key={stage}
              className={cn("flex h-8 items-center gap-2.5 text-[13px]", state === "waiting" && "text-muted-foreground")}
            >
              <span className="flex w-4 justify-center">
                <StageMark state={state} />
              </span>
              {t(`stages.${stage}`)}
            </li>
          )
        })}
      </ol>
      <p className="border-t px-4 py-2 text-xs text-pretty text-muted-foreground">{t("hint")}</p>
    </section>
  )
}

export function ResumeGenerationFailed({ generation, resume }: { generation: ResumeGenerationView; resume: MasterResume }) {
  const t = useTranslations("onboarding.resume")
  const failure = generation.failure ?? "interrupted"

  return (
    <section
      role="alert"
      className="flex flex-col gap-3 rounded-md border border-destructive/30 bg-destructive/[0.03] p-4 sm:flex-row sm:items-center"
    >
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive">
        <CircleAlertIcon aria-hidden="true" className="size-4" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="text-sm font-medium">{t("failedTitle")}</p>
        <p className="text-sm text-pretty text-muted-foreground">{t(`generationFailures.${failure}`)}</p>
      </div>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="shrink-0 rounded-md"
        disabled={resume.isGeneratingRequest}
        onClick={() =>
          resume.generate({
            templateKey: generation.templateKey,
            language: generation.language,
            assistance: failure === "assist_unavailable" || failure === "consent_required" ? "none" : generation.assistance,
          })
        }
      >
        {resume.isGeneratingRequest ? <Spinner data-icon="inline-start" /> : <RotateCcwIcon data-icon="inline-start" />}
        {failure === "assist_unavailable" || failure === "consent_required" ? t("retryWithoutAssist") : t("retry")}
      </Button>
    </section>
  )
}

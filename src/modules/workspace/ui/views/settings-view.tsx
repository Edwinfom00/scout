import { getTranslations } from "next-intl/server"
import { Skeleton } from "@/components/ui/skeleton"
import type { EditableOnboardingStage } from "@/modules/onboarding/@types"
import { NextStagePending } from "@/modules/onboarding/ui/components/next-stage-pending"
import { getSettings } from "@/modules/workspace/server/queries"
import { SettingsProfileHeader } from "@/modules/workspace/ui/components/settings-profile-header"

type SettingsViewProps = {
  initialStage: EditableOnboardingStage | null
}

export async function SettingsView({ initialStage }: SettingsViewProps) {
  const [{ profile, onboarding }, t] = await Promise.all([getSettings(), getTranslations("workspace.settings")])

  return (
    <NextStagePending
      key={initialStage ?? "summary"}
      initialStage={initialStage}
      acknowledgement={onboarding.acknowledgement}
      aiConsent={onboarding.aiConsent}
      persona={onboarding.persona}
      profile={onboarding.profile}
      resume={onboarding.resume}
      geography={onboarding.geography}
      careerObjectives={onboarding.careerObjectives}
      toolConnections={onboarding.toolConnections}
      autonomy={onboarding.autonomy}
      agreement={onboarding.agreement}
      activation={onboarding.activation}
      header={
        <div className="flex flex-col gap-8">
          <SettingsProfileHeader profile={profile} />
          <div className="flex flex-col gap-1">
            <h2 className="text-lg font-semibold text-foreground">{t("configurationTitle")}</h2>
            <p className="text-sm text-pretty text-muted-foreground">{t("configurationDescription")}</p>
          </div>
        </div>
      }
    />
  )
}

export function SettingsSkeleton() {
  return (
    <div className="flex flex-col gap-8" aria-hidden>
      <div className="overflow-hidden rounded-md bg-card ring-1 ring-foreground/10">
        <Skeleton className="h-36 rounded-none sm:h-48" />
        <div className="flex flex-col gap-2 px-5 pb-6 sm:px-6">
          <Skeleton className="-mt-16 size-32 rounded-full ring-4 ring-card sm:-mt-20 sm:size-36" />
          <Skeleton className="mt-3 h-7 w-48" />
          <Skeleton className="h-5 w-full max-w-md" />
        </div>
      </div>
      <div className="flex flex-col gap-3">
        <Skeleton className="h-20 rounded-lg" />
        <Skeleton className="h-20 rounded-lg" />
        <Skeleton className="h-20 rounded-lg" />
      </div>
    </div>
  )
}

import type { OnboardingOverview } from "@/modules/onboarding/@types"
import { getOnboardingOverview } from "@/modules/onboarding/server/queries"
import { ActivationStage } from "@/modules/onboarding/ui/components/activation-stage"
import { AgreementStage } from "@/modules/onboarding/ui/components/agreement-stage"
import { AiConsentStage } from "@/modules/onboarding/ui/components/ai-consent-stage"
import { AutonomyStage } from "@/modules/onboarding/ui/components/autonomy-stage"
import { CareerObjectivesStage } from "@/modules/onboarding/ui/components/career-objectives-stage"
import { GeographyStage } from "@/modules/onboarding/ui/components/geography-stage"
import { NextStagePending } from "@/modules/onboarding/ui/components/next-stage-pending"
import { OnboardingFrame } from "@/modules/onboarding/ui/components/onboarding-frame"
import { PersonaStage } from "@/modules/onboarding/ui/components/persona-stage"
import { ProfileStage } from "@/modules/onboarding/ui/components/profile-stage"
import { ResumeStage } from "@/modules/onboarding/ui/components/resume-stage"
import { ToolConnectionsStage } from "@/modules/onboarding/ui/components/tool-connections-stage"
import { WelcomeStage } from "@/modules/onboarding/ui/components/welcome-stage"

function CurrentStage({ overview }: { overview: OnboardingOverview }) {
  switch (overview.progress.currentStage) {
    case "account_and_notices":
      return (
        <WelcomeStage
          firstName={overview.firstName}
          notice={overview.notice}
          noticeState={overview.noticeState}
        />
      )
    case "ai_consent":
      return <AiConsentStage notice={overview.aiConsent.notice} state={overview.aiConsent.state} />
    case "persona":
      return <PersonaStage current={overview.persona.current} catalog={overview.persona.catalog} />
    case "professional_knowledge":
      return <ProfileStage profile={overview.profile} persona={overview.persona} />
    case "validated_cv":
      return <ResumeStage resume={overview.resume} persona={overview.persona} profile={overview.profile} />
    case "geography":
      return <GeographyStage geography={overview.geography} persona={overview.persona} />
    case "career_objectives":
      return <CareerObjectivesStage careerObjectives={overview.careerObjectives} persona={overview.persona} />
    case "tool_connections":
      return <ToolConnectionsStage toolConnections={overview.toolConnections} persona={overview.persona} />
    case "autonomy_boundaries":
      return <AutonomyStage autonomy={overview.autonomy} persona={overview.persona} />
    case "agreement":
      if (overview.agreement.document) {
        return <AgreementStage agreement={overview.agreement} persona={overview.persona} document={overview.agreement.document} />
      }
      return <NextStage overview={overview} />
    case "activation":
      return <ActivationStage activation={overview.activation} persona={overview.persona} aiConsent={overview.aiConsent} />
    default:
      return <NextStage overview={overview} />
  }
}

function NextStage({ overview }: { overview: OnboardingOverview }) {
  return (
    <NextStagePending
      acknowledgement={overview.acknowledgement}
      aiConsent={overview.aiConsent}
      persona={overview.persona}
      profile={overview.profile}
      resume={overview.resume}
      geography={overview.geography}
      careerObjectives={overview.careerObjectives}
      toolConnections={overview.toolConnections}
      autonomy={overview.autonomy}
      agreement={overview.agreement}
      activation={overview.activation}
    />
  )
}

export async function OnboardingView() {
  const overview = await getOnboardingOverview()

  return (
    <OnboardingFrame progress={overview.progress}>
      <CurrentStage overview={overview} />
    </OnboardingFrame>
  )
}

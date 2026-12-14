"use client"

import { useState } from "react"
import Image from "next/image"
import {
  CircleCheckIcon,
  CircleSlashIcon,
  CompassIcon,
  EarthIcon,
  FileCheckIcon,
  FilePenLineIcon,
  IdCardIcon,
  LockIcon,
  PlugZapIcon,
  PowerIcon,
  ScrollTextIcon,
} from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { EditableOnboardingStage as EditableStage, OnboardingOverview } from "@/modules/onboarding/@types"
import { agreementFileRoute, policyFileRoute } from "@/modules/onboarding/constants/routes"
import { AiConsentStage } from "@/modules/onboarding/ui/components/ai-consent-stage"
import { CareerObjectivesStage } from "@/modules/onboarding/ui/components/career-objectives-stage"
import { GeographyStage } from "@/modules/onboarding/ui/components/geography-stage"
import { PERSONA_ACCENT_CLASS, personaAccentStyle } from "@/modules/onboarding/ui/components/persona-accent"
import { PersonaStage } from "@/modules/onboarding/ui/components/persona-stage"
import { ProfileStage } from "@/modules/onboarding/ui/components/profile-stage"
import { ResumeStage } from "@/modules/onboarding/ui/components/resume-stage"
import { StageHeader } from "@/modules/onboarding/ui/components/stage-header"
import { tallyToolConnections } from "@/modules/onboarding/ui/components/tool-connection-state"
import { ToolConnectionsStage } from "@/modules/onboarding/ui/components/tool-connections-stage"

type EditedStage = EditableStage | null

type NextStagePendingProps = Pick<
  OnboardingOverview,
  | "acknowledgement"
  | "aiConsent"
  | "persona"
  | "profile"
  | "resume"
  | "geography"
  | "careerObjectives"
  | "toolConnections"
  | "autonomy"
  | "agreement"
  | "activation"
> & {
  header?: React.ReactNode
  initialStage?: EditableStage | null
}

type ReceiptProps = {
  icon: React.ReactNode
  title: string
  detail: string
  children?: React.ReactNode
}

function Receipt({ icon, title, detail, children }: ReceiptProps) {
  return (
    <div className="flex items-start gap-3 rounded-lg border bg-card p-4">
      {icon}
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <p className="text-sm">
          <span className="font-medium">{title}</span>{" "}
          <span className="text-muted-foreground">{detail}</span>
        </p>
        {children}
      </div>
    </div>
  )
}

export function NextStagePending({
  acknowledgement,
  aiConsent,
  persona,
  profile,
  resume,
  geography,
  careerObjectives,
  toolConnections,
  autonomy,
  agreement,
  activation,
  header,
  initialStage = null,
}: NextStagePendingProps) {
  const t = useTranslations("onboarding")
  const format = useFormatter()
  const [editedStage, setEditedStage] = useState<EditedStage>(initialStage)
  const formatDate = (date: Date) => format.dateTime(date, { dateStyle: "long", timeStyle: "short" })
  const decision = aiConsent.decision
  const agent = persona.current
  const confirmedProfile = profile.current
  const closeEditor = () => setEditedStage(null)
  const approval = resume.master.gate.state === "approved" ? resume.master.gate.approval : null
  const approvedVersion = approval
    ? resume.master.versions.find((version) => version.id === approval.resumeVersionId)?.version
    : undefined
  const geographicTarget = geography.view.current
  const objectives = careerObjectives.view.current
  const connections = toolConnections.view.state === "decided" ? tallyToolConnections(toolConnections.view) : null
  const policy = autonomy.view.policy
  const policyApproval = policy.state === "approved" ? policy.approval : null
  const agreementAcceptance = agreement.acceptance
  const activationReceipt = activation.receipt

  if (editedStage === "ai_consent") {
    return (
      <AiConsentStage
        notice={aiConsent.notice}
        state={aiConsent.state}
        onCancel={closeEditor}
        onRecorded={closeEditor}
      />
    )
  }

  if (editedStage === "persona") {
    return (
      <PersonaStage
        current={persona.current}
        catalog={persona.catalog}
        onCancel={closeEditor}
        onConfirmed={closeEditor}
      />
    )
  }

  if (editedStage === "professional_knowledge") {
    return <ProfileStage profile={profile} persona={persona} onCancel={closeEditor} onConfirmed={closeEditor} />
  }

  if (editedStage === "validated_cv") {
    return (
      <ResumeStage
        resume={resume}
        persona={persona}
        profile={profile}
        onCancel={closeEditor}
        onApproved={closeEditor}
      />
    )
  }

  if (editedStage === "geography") {
    return <GeographyStage geography={geography} persona={persona} onCancel={closeEditor} onConfirmed={closeEditor} />
  }

  if (editedStage === "career_objectives") {
    return (
      <CareerObjectivesStage
        careerObjectives={careerObjectives}
        persona={persona}
        onCancel={closeEditor}
        onConfirmed={closeEditor}
      />
    )
  }

  if (editedStage === "tool_connections") {
    return (
      <ToolConnectionsStage
        toolConnections={toolConnections}
        persona={persona}
        onCancel={closeEditor}
        onDone={closeEditor}
      />
    )
  }

  return (
    <div className="flex flex-col gap-10">
      {header ?? (activationReceipt && agent ? (
        <StageHeader
          eyebrow={t("next.activatedEyebrow")}
          title={t("next.activatedTitle", { name: agent.displayName })}
          description={t("next.activatedDescription", { name: agent.displayName })}
        />
      ) : (
        <StageHeader eyebrow={t("next.eyebrow")} title={t("next.title")} description={t("next.description")} />
      ))}
      <div className="flex flex-col gap-3">
        {acknowledgement ? (
          <Receipt
            icon={<CircleCheckIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-brand" />}
            title={t("next.receipt", { version: acknowledgement.version })}
            detail={t("next.receiptAt", { date: formatDate(acknowledgement.acknowledgedAt) })}
          />
        ) : null}
        {decision ? (
          <Receipt
            icon={
              decision.decision === "granted" ? (
                <CircleCheckIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-brand" />
              ) : (
                <CircleSlashIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
              )
            }
            title={t(`next.aiReceipt.${decision.decision}`, { version: decision.version })}
            detail={t("next.receiptAt", { date: formatDate(decision.decidedAt) })}
          >
            {decision.decision === "declined" ? (
              <p className="text-sm text-pretty text-muted-foreground">{t("next.declinedNote")}</p>
            ) : null}
            {aiConsent.notice ? (
              <Button
                type="button"
                variant="link"
                className="h-auto self-start p-0 text-sm"
                onClick={() => setEditedStage("ai_consent")}
              >
                {t("next.changeDecision")}
              </Button>
            ) : null}
          </Receipt>
        ) : null}
        {agent ? (
          <Receipt
            icon={
              <span
                style={personaAccentStyle(persona.catalog, agent.accentColorKey)}
                className={cn(PERSONA_ACCENT_CLASS, "-my-1 flex size-7 shrink-0 items-center justify-center rounded-full ring-2 ring-(--persona-accent)")}
              >
                {agent.avatarImage ? (
                  <Image src={agent.avatarImage} alt="" width={28} height={28} unoptimized className="size-7" />
                ) : null}
              </span>
            }
            title={
              agent.createdBy === "system_default"
                ? t("next.personaReceiptDefault", { name: agent.displayName })
                : t("next.personaReceipt", { name: agent.displayName })
            }
            detail={t("next.receiptAt", { date: formatDate(agent.confirmedAt) })}
          >
            <Button
              type="button"
              variant="link"
              className="h-auto self-start p-0 text-sm"
              onClick={() => setEditedStage("persona")}
            >
              {t("next.editPersona", { name: agent.displayName })}
            </Button>
          </Receipt>
        ) : null}
        {confirmedProfile ? (
          <Receipt
            icon={<IdCardIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-brand" />}
            title={t("next.profileReceipt", { version: confirmedProfile.version })}
            detail={t("next.receiptAt", { date: formatDate(confirmedProfile.confirmedAt) })}
          >
            <p className="text-sm text-muted-foreground">
              {t("next.profileCounts", {
                roles: confirmedProfile.facts.experiences.length,
                education: confirmedProfile.facts.education.length,
                skills: confirmedProfile.facts.skills.length,
              })}
            </p>
            <Button
              type="button"
              variant="link"
              className="h-auto self-start p-0 text-sm"
              onClick={() => setEditedStage("professional_knowledge")}
            >
              {t("next.editProfile")}
            </Button>
          </Receipt>
        ) : null}
        {approval ? (
          <Receipt
            icon={<FileCheckIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-brand" />}
            title={t("next.resumeReceipt", { version: approvedVersion ?? 0 })}
            detail={t("next.receiptAt", { date: formatDate(approval.approvedAt) })}
          >
            <Button
              type="button"
              variant="link"
              className="h-auto self-start p-0 text-sm"
              onClick={() => setEditedStage("validated_cv")}
            >
              {t("next.reviewResume")}
            </Button>
          </Receipt>
        ) : null}
        {geographicTarget ? (
          <Receipt
            icon={<EarthIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-brand" />}
            title={t("next.geographyReceipt", { version: geographicTarget.version })}
            detail={t("next.receiptAt", { date: formatDate(geographicTarget.confirmedAt) })}
          >
            <p className="text-sm text-muted-foreground">
              {t("next.geographyCounts", {
                includes: geographicTarget.target.includes.length,
                excludes: geographicTarget.target.excludes.length,
                remote: geographicTarget.target.remote?.eligibleCountries.length ?? 0,
              })}
            </p>
            <Button
              type="button"
              variant="link"
              className="h-auto self-start p-0 text-sm"
              onClick={() => setEditedStage("geography")}
            >
              {t("next.editGeography")}
            </Button>
          </Receipt>
        ) : null}
        {objectives ? (
          <Receipt
            icon={<CompassIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-brand" />}
            title={t("next.objectivesReceipt", { version: objectives.version })}
            detail={t("next.receiptAt", { date: formatDate(objectives.confirmedAt) })}
          >
            <p className="text-sm text-muted-foreground">
              {t("next.objectivesCounts", {
                roles: objectives.objectives.roles.length,
                contracts: objectives.objectives.employmentTypes.length,
                exclusions:
                  objectives.objectives.exclusions.keywords.length +
                  objectives.objectives.exclusions.organizations.length +
                  objectives.objectives.exclusions.industries.length,
              })}
            </p>
            <Button
              type="button"
              variant="link"
              className="h-auto self-start p-0 text-sm"
              onClick={() => setEditedStage("career_objectives")}
            >
              {t("next.editObjectives")}
            </Button>
          </Receipt>
        ) : null}
        {connections ? (
          <Receipt
            icon={<PlugZapIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-brand" />}
            title={t("next.connectionsReceipt")}
            detail={t("next.connectionsCounts", {
              connected: connections.connected,
              later: connections.deferred,
              skipped: connections.skipped,
            })}
          >
            <Button
              type="button"
              variant="link"
              className="h-auto self-start p-0 text-sm"
              onClick={() => setEditedStage("tool_connections")}
            >
              {t("next.editConnections")}
            </Button>
          </Receipt>
        ) : null}
        {policyApproval && policy.latest ? (
          <Receipt
            icon={<ScrollTextIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-brand" />}
            title={t("next.policyReceipt", { version: policyApproval.version })}
            detail={t("next.receiptAt", { date: formatDate(policyApproval.approvedAt) })}
          >
            <Button
              variant="link"
              className="h-auto self-start p-0 text-sm"
              nativeButton={false}
              render={<a href={policyFileRoute(policy.latest.id)} download />}
            >
              {t("next.downloadPolicy")}
            </Button>
          </Receipt>
        ) : null}
        {agreementAcceptance ? (
          <Receipt
            icon={<FilePenLineIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-brand" />}
            title={t("next.agreementReceipt", { version: agreementAcceptance.version })}
            detail={t("next.receiptAt", { date: formatDate(agreementAcceptance.acceptedAt) })}
          >
            {agreementAcceptance.isDraft ? (
              <p className="text-sm text-pretty text-muted-foreground">{t("next.agreementDraftNote")}</p>
            ) : null}
            <Button
              variant="link"
              className="h-auto self-start p-0 text-sm"
              nativeButton={false}
              render={<a href={agreementFileRoute(agreementAcceptance.version)} download />}
            >
              {t("next.downloadAgreement")}
            </Button>
          </Receipt>
        ) : null}
        {activationReceipt ? (
          <Receipt
            icon={<PowerIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-brand" />}
            title={t("next.activationReceipt")}
            detail={t("next.receiptAt", { date: formatDate(activationReceipt.activatedAt) })}
          >
            <p className="font-mono text-[11px] break-all text-muted-foreground">
              {t("next.activationFingerprint", { fingerprint: activationReceipt.fingerprint.slice(0, 12) })}
            </p>
          </Receipt>
        ) : (
          <div className="flex items-start gap-3 rounded-lg border border-dashed p-4">
            <LockIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            <div className="flex flex-col gap-0.5">
              <p className="text-sm font-medium">{`${t("shell.stepNumber", { number: "10" })} · ${t("stages.agreement")}`}</p>
              <p className="text-sm text-muted-foreground">{t("next.comingSoon")}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

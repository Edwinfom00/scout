"use client"

import { FileCheckIcon, FileWarningIcon, PlusIcon } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { ToolLogo } from "@/components/shared/tool-logo"
import { Button } from "@/components/ui/button"
import type { EditableOnboardingStage, OnboardingOverview } from "@/modules/onboarding/@types"
import { useCountryName } from "@/modules/settings/hooks/use-country-name"
import { toolNameOf } from "@/modules/settings/hooks/tool-name"
import { RESUME_ROUTES } from "@/modules/resume/constants/resume"
import { byPriority, Chip, EmptyLine, SettingsSection } from "@/modules/settings/ui/components/settings-section"

type SettingsSearchSectionsProps = {
  onboarding: OnboardingOverview
  onEdit: (stage: EditableOnboardingStage) => void
  onEditPlaces: () => void
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5 py-3 first:pt-0 last:pb-0 sm:flex-row sm:gap-4">
      <dt className="w-40 shrink-0 text-xs font-medium text-muted-foreground sm:pt-0.5">{label}</dt>
      <dd className="flex min-w-0 flex-1 flex-wrap gap-1.5 text-sm text-foreground">{children}</dd>
    </div>
  )
}

function ObjectivesSection({ onboarding, onEdit }: SettingsSearchSectionsProps) {
  const t = useTranslations("settings.sections.objectives")
  const tc = useTranslations("settings.vocabulary")
  const format = useFormatter()
  const current = onboarding.careerObjectives.view.current
  const objectives = current?.objectives
  const exclusions = objectives
    ? [...objectives.exclusions.keywords, ...objectives.exclusions.organizations, ...objectives.exclusions.industries]
    : []
  const pay = objectives?.compensation
  const amount = (value: number) =>
    format.number(value, { style: "currency", currency: pay?.currency ?? "EUR", maximumFractionDigits: 0 })

  return (
    <SettingsSection
      id="objectives"
      title={t("title")}
      caption={current ? t("version", { version: current.version }) : undefined}
      onEdit={() => onEdit("career_objectives")}
    >
      {!objectives ? (
        <EmptyLine>{t("empty")}</EmptyLine>
      ) : (
        <dl className="flex flex-col divide-y">
          <Row label={t("roles")}>
            <ul className="flex w-full flex-col gap-2">
              {byPriority(objectives.roles).map((role) => (
                <li key={role.id} className="flex flex-wrap items-center gap-1.5">
                  <span className="font-semibold">{role.title}</span>
                  <Chip tone={role.priority === "primary" ? "brand" : "muted"}>{tc(`rolePriority.${role.priority}`)}</Chip>
                  {role.seniority.length > 0 ? (
                    <span className="text-xs text-muted-foreground">
                      {role.seniority.map((level) => tc(`seniority.${level}`)).join(" · ")}
                    </span>
                  ) : null}
                </li>
              ))}
            </ul>
          </Row>
          <Row label={t("contracts")}>
            {objectives.employmentTypes.map((type) => (
              <Chip key={type}>{tc(`employment.${type}`)}</Chip>
            ))}
          </Row>
          {objectives.industries.length > 0 ? (
            <Row label={t("industries")}>
              {objectives.industries.map((industry) => (
                <Chip key={industry}>{industry}</Chip>
              ))}
            </Row>
          ) : null}
          <Row label={t("pay")}>
            {pay ? (
              <span>
                {pay.target
                  ? t("payRange", { minimum: amount(pay.minimum), target: amount(pay.target) })
                  : t("payMinimum", { minimum: amount(pay.minimum) })}{" "}
                <span className="text-muted-foreground">{tc(`payPeriod.${pay.period}`)}</span>
              </span>
            ) : (
              <span className="text-muted-foreground">{t("payNotSet")}</span>
            )}
          </Row>
          <Row label={t("dealBreakers")}>
            {exclusions.length > 0 ? (
              exclusions.map((value) => (
                <Chip key={value} tone="muted">
                  {value}
                </Chip>
              ))
            ) : (
              <span className="text-muted-foreground">{t("noDealBreakers")}</span>
            )}
          </Row>
        </dl>
      )}
    </SettingsSection>
  )
}

function PlacesSection({ onboarding, onEditPlaces }: SettingsSearchSectionsProps) {
  const t = useTranslations("settings.sections.places")
  const tg = useTranslations("settings.places")
  const countryName = useCountryName()
  const current = onboarding.geography.view.current
  const target = current?.target

  return (
    <SettingsSection
      id="places"
      title={t("title")}
      caption={current ? t("version", { version: current.version }) : undefined}
      onEdit={onEditPlaces}
    >
      {!target ? (
        <EmptyLine>{t("empty")}</EmptyLine>
      ) : (
        <dl className="flex flex-col divide-y">
          <Row label={t("arrangements")}>
            {target.workArrangements.map((arrangement) => (
              <Chip key={arrangement} tone="brand">
                {tg(`arrangement.${arrangement}`)}
              </Chip>
            ))}
          </Row>
          <Row label={t("destinations")}>
            {target.includes.length > 0 ? (
              byPriority(target.includes).map((location) => (
                <Chip key={location.id} tone={location.priority === "primary" ? "brand" : "default"}>
                  {location.place.name}
                  {location.radiusKm ? ` · ${t("radius", { km: location.radiusKm })}` : ""}
                </Chip>
              ))
            ) : (
              <span className="text-muted-foreground">{t("none")}</span>
            )}
          </Row>
          {target.remote && target.remote.eligibleCountries.length > 0 ? (
            <Row label={t("remote")}>
              {target.remote.eligibleCountries.map((code) => (
                <Chip key={code}>{countryName(code)}</Chip>
              ))}
            </Row>
          ) : null}
          {target.excludes.length > 0 ? (
            <Row label={t("avoided")}>
              {target.excludes.map((location) => (
                <Chip key={location.id} tone="muted">
                  {location.place.name}
                </Chip>
              ))}
            </Row>
          ) : null}
          <Row label={t("relocation")}>
            <span>{tg(`stances.${target.relocation.stance}`)}</span>
          </Row>
        </dl>
      )}
    </SettingsSection>
  )
}

function ToolsSection({ onboarding, onEdit }: SettingsSearchSectionsProps) {
  const t = useTranslations("settings.sections.tools")
  const tc = useTranslations("settings.vocabulary")
  const connected = onboarding.toolConnections.view.tools.filter((tool) => tool.decision === "connected")

  return (
    <SettingsSection
      id="tools"
      title={t("title")}
      caption={t("caption", { count: connected.length })}
      onEdit={() => onEdit("tool_connections")}
    >
      {connected.length === 0 ? <EmptyLine>{t("empty")}</EmptyLine> : null}
      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {connected.map((tool) => (
          <li key={tool.toolkit} className="flex items-center gap-3 rounded-md border p-2.5">
            <ToolLogo toolkit={tool.toolkit} logo={tool.catalog?.logo} name={toolNameOf(tool)} size="sm" />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-foreground">{toolNameOf(tool)}</p>
              <p className="truncate text-xs text-muted-foreground">
                {tool.access.map((access) => tc(`access.${access}`)).join(" · ")}
              </p>
            </div>
          </li>
        ))}
      </ul>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="mt-3 rounded-md border-brand/40 text-brand hover:text-brand"
        aria-haspopup="dialog"
        onClick={() => onEdit("tool_connections")}
      >
        <PlusIcon data-icon="inline-start" />
        {t("add")}
      </Button>
    </SettingsSection>
  )
}

function ResumeSection({ onboarding, onEdit }: SettingsSearchSectionsProps) {
  const t = useTranslations("settings.sections.resume")
  const format = useFormatter()
  const { gate, versions } = onboarding.resume.master
  const approval = gate.state === "approved" ? gate.approval : null
  const approved = approval ? versions.find((version) => version.id === approval.resumeVersionId) : undefined

  return (
    <SettingsSection id="resume" title={t("title")} onEdit={() => onEdit("validated_cv")}>
      {approval && approved ? (
        <div className="flex items-start gap-3">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-md bg-brand/10 text-brand">
            <FileCheckIcon className="size-5" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-foreground">{t("approved", { version: approved.version })}</p>
            <p className="text-xs text-muted-foreground">
              {format.dateTime(approval.approvedAt, { dateStyle: "long" })}
            </p>
            <a
              href={RESUME_ROUTES.preview(approval.resumeVersionId)}
              target="_blank"
              rel="noreferrer"
              className="mt-1 inline-block text-sm font-medium text-brand hover:underline"
            >
              {t("open")}
            </a>
          </div>
        </div>
      ) : (
        <div className="flex items-start gap-3">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
            <FileWarningIcon className="size-5" aria-hidden />
          </span>
          <EmptyLine>{gate.state === "invalidated" ? t("invalidated") : t("empty")}</EmptyLine>
        </div>
      )}
    </SettingsSection>
  )
}

export function SettingsSearchSections(props: SettingsSearchSectionsProps) {
  return (
    <>
      <ObjectivesSection {...props} />
      <PlacesSection {...props} />
      <ToolsSection {...props} />
      <ResumeSection {...props} />
    </>
  )
}

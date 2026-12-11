"use client"

import { CheckIcon, FlagIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { PropertyPicker } from "@/components/shared/property-picker"
import { PROPERTY_PILL_CLASS } from "@/components/shared/property-pill"
import { Button } from "@/components/ui/button"
import { FieldError } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { cn } from "@/lib/utils"
import type { RolePriority } from "@/modules/targeting/@types"
import { CAREER_OBJECTIVES_LIMITS, ROLE_PRIORITIES, SENIORITY_LEVELS } from "@/modules/targeting/constants/objectives"
import { toggleSeniority } from "@/modules/onboarding/hooks/career-objectives-draft"
import type { RoleEditor } from "@/modules/onboarding/hooks/use-role-editor"
import { ProfileEntryDialog } from "@/modules/onboarding/ui/components/profile-entry-dialog"
import { BORDERLESS_INPUT_CLASS } from "@/modules/onboarding/ui/components/profile-format"
import { TagInput } from "@/modules/onboarding/ui/components/tag-input"

const TITLE_ID = "career-role-dialog-title"

const LEVELS_ID = "career-role-dialog-levels"

export const PRIORITY_DOT: Record<RolePriority, string> = {
  primary: "bg-brand",
  preferred: "bg-brand/55",
  acceptable: "bg-brand/25",
}

export function CareerRoleDialog({ editor }: { editor: RoleEditor }) {
  const t = useTranslations("onboarding.careerObjectives")
  const values = editor.values
  const issues = editor.issues

  return (
    <ProfileEntryDialog
      open={editor.isOpen}
      title={editor.isNew ? t("roles.dialog.newTitle") : t("roles.dialog.editTitle")}
      description={t("roles.dialog.description")}
      breadcrumb={t("roles.dialog.breadcrumb")}
      titleFieldId={TITLE_ID}
      isExpanded={editor.isExpanded}
      onToggleExpanded={editor.toggleExpanded}
      onRequestClose={editor.requestClose}
      isNew={editor.isNew}
      isConfirmOpen={editor.isConfirmOpen}
      onConfirmOpenChange={editor.setIsConfirmOpen}
      onSaveDraft={editor.saveDraftAndClose}
      onDiscard={editor.discardAndClose}
      busy={false}
    >
      {values ? (
        <form noValidate onSubmit={editor.submit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-5 pt-2 pb-3 max-sm:px-4 [&>*]:shrink-0">
            <Input
              id={TITLE_ID}
              autoComplete="off"
              value={values.title}
              placeholder={t("roles.titlePlaceholder")}
              aria-label={t("roles.titleLabel")}
              maxLength={CAREER_OBJECTIVES_LIMITS.roleTitle}
              aria-invalid={!!issues.title}
              className={cn(BORDERLESS_INPUT_CLASS, "h-10 text-lg font-semibold md:text-lg")}
              onChange={(event) => editor.change({ title: event.target.value })}
            />
            <FieldError errors={[issues.title && { message: t(`issues.${issues.title}`, { max: CAREER_OBJECTIVES_LIMITS.roleTitle }) }]} />

            <div className="flex flex-col gap-1.5 pt-3">
              <p className="text-xs font-medium text-muted-foreground">{t("roles.alternativesLabel")}</p>
              <TagInput
                value={values.alternativeTitles}
                onChange={(alternativeTitles) => editor.change({ alternativeTitles })}
                max={CAREER_OBJECTIVES_LIMITS.alternativeTitles}
                maxLength={CAREER_OBJECTIVES_LIMITS.roleTitle}
                placeholder={t("roles.alternativesPlaceholder")}
                label={t("roles.alternativesLabel")}
                removeLabel={(tag) => t("removeTerm", { term: tag })}
              />
              <p className="text-xs text-pretty text-muted-foreground">{t("roles.alternativesHint")}</p>
            </div>

            <fieldset className="flex flex-col gap-2 pt-4" aria-describedby={issues.seniority ? `${LEVELS_ID}-issue` : undefined}>
              <legend id={LEVELS_ID} tabIndex={-1} className="mb-2 text-xs font-medium text-muted-foreground outline-none">
                {t("roles.seniorityLegend")}
              </legend>
              <div className="flex flex-wrap gap-1.5">
                {SENIORITY_LEVELS.map((level) => {
                  const pressed = values.seniority.includes(level)
                  return (
                    <button
                      key={level}
                      type="button"
                      aria-pressed={pressed}
                      onClick={() => editor.change({ seniority: toggleSeniority(values.seniority, level) })}
                      className={cn(
                        PROPERTY_PILL_CLASS,
                        "aria-pressed:border-brand/60 aria-pressed:bg-brand/10 aria-pressed:text-foreground",
                        !pressed && "text-muted-foreground",
                      )}
                    >
                      {pressed ? <CheckIcon aria-hidden="true" className="text-brand" /> : null}
                      <span>{t(`seniority.${level}`)}</span>
                    </button>
                  )
                })}
              </div>
              <FieldError
                id={`${LEVELS_ID}-issue`}
                errors={[issues.seniority && { message: t(`issues.${issues.seniority}`, { max: 0 }) }]}
              />
            </fieldset>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 px-5 pt-2 pb-3 max-sm:px-4">
            <PropertyPicker
              options={ROLE_PRIORITIES.map((priority) => ({
                value: priority,
                label: t(`priorities.${priority}`),
                icon: <span aria-hidden="true" className={cn("size-2 rounded-full", PRIORITY_DOT[priority])} />,
              }))}
              selected={values.priority}
              onSelect={(priority) => editor.change({ priority: priority as RolePriority })}
              placeholder={t("roles.priorityLegend")}
              emptyText={t("roles.dialog.noMatch")}
              render={<button type="button" aria-label={t("roles.priorityAria", { title: values.title || t("roles.titleLabel") })} className={PROPERTY_PILL_CLASS} />}
            >
              <FlagIcon aria-hidden="true" />
              <span>{t(`priorities.${values.priority}`)}</span>
            </PropertyPicker>
            <span className="text-xs text-muted-foreground">{t(`roles.priorityHint.${values.priority}`)}</span>
          </div>

          <div className="flex flex-row items-center gap-3 border-t px-4 py-3 max-sm:pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
            {editor.isNew ? (
              <div className="mr-auto hidden items-center gap-2 sm:flex">
                <Switch id="career-role-create-more" size="sm" checked={editor.createMore} onCheckedChange={editor.setCreateMore} />
                <Label htmlFor="career-role-create-more" className="text-xs font-normal text-muted-foreground">
                  {t("roles.dialog.createMore")}
                </Label>
              </div>
            ) : (
              <span className="mr-auto" />
            )}
            <Button type="button" variant="outline" size="sm" className="rounded-md max-sm:hidden" onClick={editor.requestClose}>
              {t("roles.dialog.cancel")}
            </Button>
            <Button type="submit" size="sm" className="rounded-md max-sm:h-9 max-sm:px-4">
              {editor.isNew ? t("roles.dialog.add") : t("roles.dialog.save")}
            </Button>
          </div>
        </form>
      ) : null}
    </ProfileEntryDialog>
  )
}

"use client"

import { ArrowDownIcon, ArrowUpIcon, PlusIcon, XIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { Controller, useFieldArray, useWatch, type FieldPath } from "react-hook-form"
import { FormMessage } from "@/components/shared/form-message"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import type { ResumeEditCatalog, ResumeEditListSection } from "@/modules/onboarding/hooks/resume-edit-values"
import type { ResumeEditor } from "@/modules/onboarding/hooks/use-resume-editor"
import type { ResumeEditFormValues } from "@/modules/onboarding/validators/resume-edit-form"
import { RESUME_LIMITS } from "@/modules/resume/constants/resume"

type EditorProps = { editor: ResumeEditor }

function useIssueMessage() {
  const t = useTranslations("onboarding.resume.editor.issues")
  return (message: string | undefined) => (message ? t(message as never) : undefined)
}

function FieldIssue({ editor, name }: EditorProps & { name: FieldPath<ResumeEditFormValues> }) {
  const issueMessage = useIssueMessage()
  const error = editor.form.getFieldState(name, editor.form.formState).error
  return <FieldError errors={[error && { message: issueMessage(error.message) }]} />
}

function IncludeSwitch({
  editor,
  name,
  label,
}: EditorProps & { name: FieldPath<ResumeEditFormValues>; label: string }) {
  return (
    <Controller
      control={editor.form.control}
      name={name}
      render={({ field }) => (
        <Switch
          size="sm"
          aria-label={label}
          checked={field.value === true}
          onCheckedChange={(checked) => field.onChange(checked === true)}
          disabled={editor.isPending}
        />
      )}
    />
  )
}

function TextBlock({ editor, section }: EditorProps & { section: "headline" | "summary" }) {
  const t = useTranslations("onboarding.resume.editor")
  const included = useWatch({ control: editor.form.control, name: `${section}.included` })
  const id = `resume-edit-${section}`
  const error = editor.form.getFieldState(`${section}.text`, editor.form.formState).error

  return (
    <Field data-invalid={!!error} className="gap-2">
      <div className="flex items-center justify-between gap-3">
        <FieldLabel htmlFor={id}>{t(`sections.${section}`)}</FieldLabel>
        <IncludeSwitch editor={editor} name={`${section}.included`} label={t("include", { item: t(`sections.${section}`) })} />
      </div>
      {included ? (
        <Textarea
          id={id}
          rows={section === "summary" ? 5 : 2}
          maxLength={RESUME_LIMITS.text}
          aria-invalid={!!error}
          disabled={editor.isPending}
          className="rounded-md"
          {...editor.form.register(`${section}.text`)}
        />
      ) : (
        <p className="text-xs text-muted-foreground">{t("excluded")}</p>
      )}
      <FieldIssue editor={editor} name={`${section}.text`} />
    </Field>
  )
}

function MoveButtons({
  index,
  count,
  move,
  disabled,
}: {
  index: number
  count: number
  move: (from: number, to: number) => void
  disabled: boolean
}) {
  const t = useTranslations("onboarding.resume.editor")
  return (
    <span className="flex shrink-0 gap-0.5">
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        aria-label={t("moveUp")}
        disabled={disabled || index === 0}
        onClick={() => move(index, index - 1)}
      >
        <ArrowUpIcon />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        aria-label={t("moveDown")}
        disabled={disabled || index === count - 1}
        onClick={() => move(index, index + 1)}
      >
        <ArrowDownIcon />
      </Button>
    </span>
  )
}

function itemLabel(catalog: ResumeEditCatalog, section: ResumeEditListSection, ref: string) {
  if (section === "experiences") {
    const item = catalog.experiences.get(ref)
    return item ? { title: item.title, detail: item.organization } : null
  }
  if (section === "projects") {
    const item = catalog.projects.get(ref)
    return item ? { title: item.name, detail: item.role } : null
  }
  if (section === "education") {
    const item = catalog.education.get(ref)
    return item ? { title: item.qualification, detail: item.institution } : null
  }
  if (section === "certifications") {
    const item = catalog.certifications.get(ref)
    return item ? { title: item.name, detail: item.issuer } : null
  }
  if (section === "skills") {
    const item = catalog.skills.get(ref)
    return item ? { title: item.name, detail: null } : null
  }
  if (section === "languages") {
    const item = catalog.languages.get(ref)
    return item ? { title: item.name, detail: null } : null
  }
  const item = catalog.links.get(ref)
  return item ? { title: item.url, detail: null } : null
}

function Bullets({ editor, index }: EditorProps & { index: number }) {
  const t = useTranslations("onboarding.resume.editor")
  const bullets = useFieldArray({ control: editor.form.control, name: `experiences.${index}.bullets` })
  const issueMessage = useIssueMessage()
  const listError = editor.form.getFieldState(`experiences.${index}.bullets`, editor.form.formState).error

  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs font-medium text-muted-foreground">{t("bullets")}</p>
      {bullets.fields.map((bullet, bulletIndex) => {
        const name = `experiences.${index}.bullets.${bulletIndex}.text` as const
        const error = editor.form.getFieldState(name, editor.form.formState).error
        return (
          <div key={bullet.id} className="flex flex-col gap-1">
            <div className="flex items-start gap-1.5">
              <Textarea
                rows={2}
                maxLength={RESUME_LIMITS.bullet}
                aria-label={t("bullet", { number: bulletIndex + 1 })}
                aria-invalid={!!error}
                disabled={editor.isPending}
                className="min-h-0 rounded-md text-sm"
                {...editor.form.register(name)}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={t("removeBullet", { number: bulletIndex + 1 })}
                disabled={editor.isPending}
                onClick={() => bullets.remove(bulletIndex)}
              >
                <XIcon />
              </Button>
            </div>
            <FieldError errors={[error && { message: issueMessage(error.message) }]} />
          </div>
        )
      })}
      {bullets.fields.length < RESUME_LIMITS.bullets ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="self-start rounded-md text-muted-foreground"
          disabled={editor.isPending}
          onClick={() => bullets.append({ text: "" })}
        >
          <PlusIcon data-icon="inline-start" />
          {t("addBullet")}
        </Button>
      ) : null}
      <FieldError errors={[listError?.message ? { message: issueMessage(listError.message) } : undefined]} />
    </div>
  )
}

function ListSection({ editor, section }: EditorProps & { section: ResumeEditListSection }) {
  const t = useTranslations("onboarding.resume.editor")
  const issueMessage = useIssueMessage()
  const list = useFieldArray({ control: editor.form.control, name: section, keyName: "key" })
  const values = useWatch({ control: editor.form.control, name: section })
  const catalog = editor.catalog
  if (catalog === null || list.fields.length === 0) return null
  const withText = section === "experiences" || section === "projects"

  return (
    <section aria-labelledby={`resume-edit-${section}`} className="flex flex-col gap-2">
      <h3 id={`resume-edit-${section}`} className="text-sm font-medium">
        {t(`sections.${section}`)}
      </h3>
      <ul className="flex flex-col divide-y rounded-md border">
        {list.fields.map((field, index) => {
          const label = itemLabel(catalog, section, field.ref)
          const included = values?.[index]?.included ?? field.included
          const itemError = editor.form.getFieldState(`${section}.${index}`, editor.form.formState).error
          const descriptionName = `${section}.${index}.description` as FieldPath<ResumeEditFormValues>
          const descriptionError = withText
            ? editor.form.getFieldState(descriptionName, editor.form.formState).error
            : undefined
          return (
            <li key={field.key} className={cn("flex flex-col gap-2 px-3 py-2.5", !included && "bg-muted/30")}>
              <div className="flex items-center gap-2">
                <IncludeSwitch
                  editor={editor}
                  name={`${section}.${index}.included`}
                  label={t("include", { item: label?.title ?? field.ref })}
                />
                <span className={cn("flex min-w-0 flex-1 flex-col", !included && "text-muted-foreground")}>
                  <span className="truncate text-sm">{label?.title ?? field.ref}</span>
                  {label?.detail ? <span className="truncate text-xs text-muted-foreground">{label.detail}</span> : null}
                </span>
                <MoveButtons index={index} count={list.fields.length} move={list.move} disabled={editor.isPending} />
              </div>
              {itemError?.message ? <FieldError errors={[{ message: issueMessage(itemError.message) }]} /> : null}
              {withText && included ? (
                <div className="flex flex-col gap-2 pl-9">
                  <Field data-invalid={!!descriptionError} className="gap-1">
                    <FieldLabel htmlFor={`resume-edit-${section}-${index}`} className="text-xs text-muted-foreground">
                      {t("descriptionLabel")}
                    </FieldLabel>
                    <Textarea
                      id={`resume-edit-${section}-${index}`}
                      rows={3}
                      maxLength={RESUME_LIMITS.description}
                      aria-invalid={!!descriptionError}
                      disabled={editor.isPending}
                      className="rounded-md text-sm"
                      {...editor.form.register(descriptionName)}
                    />
                    <FieldError errors={[descriptionError && { message: issueMessage(descriptionError.message) }]} />
                  </Field>
                  {section === "experiences" ? <Bullets editor={editor} index={index} /> : null}
                </div>
              ) : null}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export function ResumeEditorSheet({ editor }: EditorProps) {
  const t = useTranslations("onboarding.resume.editor")
  const tErrors = useTranslations("onboarding.resume.errors")

  return (
    <Sheet open={editor.isOpen} onOpenChange={(open) => (open ? undefined : editor.close())}>
      <SheetContent side="right" className="w-full gap-0 p-0 data-[side=right]:sm:max-w-xl">
        <SheetHeader className="border-b p-4 pr-12">
          <SheetTitle>{t("title", { version: editor.base?.version ?? 0 })}</SheetTitle>
          <SheetDescription className="text-pretty">{t("description")}</SheetDescription>
        </SheetHeader>
        {editor.isOpen ? (
          <form noValidate onSubmit={editor.onSubmit} className="flex min-h-0 flex-1 flex-col">
            <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto p-4">
              <FormMessage message={editor.formError ? tErrors(editor.formError) : null} />
              {editor.hasHeadline ? <TextBlock editor={editor} section="headline" /> : null}
              {editor.hasSummary ? <TextBlock editor={editor} section="summary" /> : null}
              <ListSection editor={editor} section="experiences" />
              <ListSection editor={editor} section="projects" />
              <ListSection editor={editor} section="education" />
              <ListSection editor={editor} section="certifications" />
              <ListSection editor={editor} section="skills" />
              <ListSection editor={editor} section="languages" />
              <ListSection editor={editor} section="links" />
            </div>
            <SheetFooter className="flex-row justify-end gap-2 border-t p-4">
              <Button type="button" variant="ghost" className="h-10 rounded-md" disabled={editor.isPending} onClick={editor.close}>
                {t("cancel")}
              </Button>
              <Button type="submit" className="h-10 rounded-md" disabled={editor.isPending} aria-busy={editor.isPending}>
                {editor.isPending ? <Spinner data-icon="inline-start" /> : null}
                {editor.isPending ? t("saving") : t("save")}
              </Button>
            </SheetFooter>
          </form>
        ) : null}
      </SheetContent>
    </Sheet>
  )
}

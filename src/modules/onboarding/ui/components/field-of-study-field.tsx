"use client"

import { useState } from "react"
import { BookOpenIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { PROPERTY_PILL_CLASS } from "@/components/shared/property-pill"
import { SearchDialog } from "@/components/shared/search-dialog"
import { cn } from "@/lib/utils"
import { FIELDS_OF_STUDY, PROFILE_LIMITS } from "@/modules/professional-profile/constants/profile"

type FieldOfStudyFieldProps = {
  value: string
  onChange: (value: string) => void
  invalid: boolean
}

function fold(value: string) {
  return value.normalize("NFKD").replace(/\p{M}/gu, "").toLocaleLowerCase().trim()
}

export function FieldOfStudyField({ value, onChange, invalid }: FieldOfStudyFieldProps) {
  const t = useTranslations("onboarding.profile.fieldOfStudy")
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const needle = fold(query)
  const items = FIELDS_OF_STUDY.map((key) => ({ value: key, label: t(`options.${key}`) })).filter(
    (item) => needle === "" || fold(item.label).includes(needle),
  )

  const changeOpen = (next: boolean) => {
    setOpen(next)
    if (!next) setQuery("")
  }

  return (
    <>
      <button
        type="button"
        data-invalid={invalid}
        onClick={() => setOpen(true)}
        className={cn(PROPERTY_PILL_CLASS, !value.trim() && "text-muted-foreground")}
      >
        <BookOpenIcon aria-hidden="true" />
        <span>{value.trim() || t("label")}</span>
      </button>
      <SearchDialog
        open={open}
        onOpenChange={changeOpen}
        title={t("title")}
        description={t("description")}
        placeholder={t("placeholder")}
        query={query}
        onQueryChange={setQuery}
        maxLength={PROFILE_LIMITS.fieldOfStudy}
        groups={[{ key: "fields", heading: t("common"), items }]}
        selectedLabel={value.trim()}
        onSelect={onChange}
        emptyText={t("noResults")}
        freeTextLabel={(text) => t("useText", { query: text })}
        clearLabel={t("clear")}
        closeLabel={t("close")}
        footer={t("footer")}
      />
    </>
  )
}

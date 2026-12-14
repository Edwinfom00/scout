"use client"

import { useEffect, useState } from "react"
import { BotIcon, CompassIcon, EarthIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { WORKSPACE_ROUTES } from "@/components/workspace/workspace-routes"
import { useRouter } from "@/i18n/navigation"
import { cn } from "@/lib/utils"
import { AccountNameDialog } from "@/modules/identity/ui/components/account-name-dialog"
import type { EditableOnboardingStage, OnboardingOverview } from "@/modules/onboarding/@types"
import type { SettingsProfile } from "@/modules/settings/@types"
import { PlacesDialog } from "@/modules/settings/ui/components/places-dialog"
import { SettingsAside } from "@/modules/settings/ui/components/settings-aside"
import { SettingsProfileHeader } from "@/modules/settings/ui/components/settings-profile-header"
import { SettingsProfileSections } from "@/modules/settings/ui/components/settings-profile-sections"
import { SettingsSearchSections } from "@/modules/settings/ui/components/settings-search-sections"
import { SettingsStageDialog } from "@/modules/settings/ui/components/settings-stage-dialog"

type SettingsPageProps = {
  profile: SettingsProfile
  onboarding: OnboardingOverview
  initialStage: EditableOnboardingStage | null
}

type ProfileActionsProps = {
  onEdit: (stage: EditableOnboardingStage) => void
  onEditPlaces: () => void
  compact?: boolean
}

function ProfileActions({ onEdit, onEditPlaces, compact }: ProfileActionsProps) {
  const t = useTranslations("settings.actions")
  const size = compact ? "sm" : "default"

  return (
    <>
      <Button
        type="button"
        size={size}
        className="rounded-md"
        aria-haspopup="dialog"
        onClick={() => onEdit("career_objectives")}
      >
        <CompassIcon data-icon="inline-start" />
        {t("objectives")}
      </Button>
      <Button
        type="button"
        size={size}
        variant="outline"
        className="rounded-md border-brand/40 text-brand hover:text-brand"
        aria-haspopup="dialog"
        onClick={onEditPlaces}
      >
        <EarthIcon data-icon="inline-start" />
        {t("places")}
      </Button>
      <Button
        type="button"
        size={size}
        variant="outline"
        className="rounded-md"
        aria-haspopup="dialog"
        onClick={() => onEdit("persona")}
      >
        <BotIcon data-icon="inline-start" />
        {t("agent")}
      </Button>
    </>
  )
}

function useHeaderOutOfView() {
  const [element, setElement] = useState<HTMLElement | null>(null)
  const [outOfView, setOutOfView] = useState(false)

  useEffect(() => {
    if (!element) return
    const observer = new IntersectionObserver(([entry]) => setOutOfView(!entry.isIntersecting), {
      rootMargin: "-64px 0px 0px 0px",
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [element])

  return [setElement, outOfView] as const
}

export function SettingsPage({ profile, onboarding, initialStage }: SettingsPageProps) {
  const router = useRouter()
  const [editedStage, setEditedStage] = useState<EditableOnboardingStage | null>(
    initialStage === "geography" || initialStage === "professional_knowledge" ? null : initialStage,
  )
  const [isNameOpen, setIsNameOpen] = useState(false)
  const [isPlacesOpen, setIsPlacesOpen] = useState(initialStage === "geography")
  const openPlaces = () => setIsPlacesOpen(true)
  const [observeHeader, isHeaderOutOfView] = useHeaderOutOfView()
  const facts = onboarding.profile.current?.facts ?? null

  const closeStage = () => {
    setEditedStage(null)
    if (window.location.search) router.replace(WORKSPACE_ROUTES.settings, { scroll: false })
    router.refresh()
  }

  return (
    <>
      <div
        aria-hidden={!isHeaderOutOfView}
        inert={!isHeaderOutOfView}
        className={cn(
          "fixed inset-x-0 top-16 z-20 hidden border-b bg-background/95 shadow-sm backdrop-blur transition-[opacity,translate] duration-200 md:block",
          isHeaderOutOfView ? "translate-y-0 opacity-100" : "pointer-events-none -translate-y-2 opacity-0",
        )}
      >
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-3 px-4 sm:px-6">
          <Avatar className="size-9">
            <AvatarImage src={profile.avatarImage} alt="" className="size-full object-cover" />
            <AvatarFallback className="bg-brand/15 text-xs font-medium">{profile.initials}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-foreground">{profile.name}</p>
            {profile.headline ? <p className="truncate text-xs text-muted-foreground">{profile.headline}</p> : null}
          </div>
          <div className="flex items-center gap-2">
            <ProfileActions onEdit={setEditedStage} onEditPlaces={openPlaces} compact />
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="flex min-w-0 flex-col gap-2">
          <SettingsProfileHeader
            ref={observeHeader}
            profile={profile}
            onEditName={() => setIsNameOpen(true)}
            actions={<ProfileActions onEdit={setEditedStage} onEditPlaces={openPlaces} />}
          />
          <SettingsProfileSections facts={facts} />
          <SettingsSearchSections onboarding={onboarding} onEdit={setEditedStage} onEditPlaces={openPlaces} />
        </div>
        <aside className="lg:sticky lg:top-36 lg:self-start">
          <SettingsAside onboarding={onboarding} onEdit={setEditedStage} />
        </aside>
      </div>

      <AccountNameDialog key={profile.name} name={profile.name} open={isNameOpen} onClose={() => setIsNameOpen(false)} />
      <PlacesDialog
        open={isPlacesOpen}
        target={onboarding.geography.view.current?.target ?? null}
        onClose={() => setIsPlacesOpen(false)}
      />
      <SettingsStageDialog stage={editedStage} onboarding={onboarding} onClose={closeStage} />
    </>
  )
}

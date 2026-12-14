"use client"

import Image from "next/image"
import { CameraIcon, MailIcon, MapPinIcon, PencilIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { AccountMediaButton } from "@/modules/identity/ui/components/account-media-button"
import type { SettingsProfile } from "@/modules/settings/@types"

type SettingsProfileHeaderProps = {
  profile: SettingsProfile
  onEditName: () => void
  actions: React.ReactNode
  ref?: React.Ref<HTMLElement>
}

function CoverArt({ coverImage }: { coverImage: string | null }) {
  if (coverImage) {
    return <Image src={coverImage} alt="" fill unoptimized priority className="object-cover" />
  }
  return (
    <div aria-hidden className="absolute inset-0 bg-brand/15">
      <div className="absolute -top-16 -left-10 size-56 rounded-full bg-brand/20" />
      <div className="absolute -right-8 -bottom-24 size-52 rounded-full bg-brand/25" />
    </div>
  )
}

export function SettingsProfileHeader({ profile, onEditName, actions, ref }: SettingsProfileHeaderProps) {
  const t = useTranslations("settings")

  return (
    <section
      ref={ref}
      aria-labelledby="settings-profile-name"
      className="overflow-hidden rounded-md bg-card ring-1 ring-foreground/10"
    >
      <div className="relative h-36 overflow-hidden sm:h-48">
        <CoverArt coverImage={profile.coverImage} />
        <div className="absolute top-3 right-3 flex flex-col items-end gap-1.5">
          <AccountMediaButton
            kind="cover"
            className="flex h-9 items-center gap-1.5 rounded-full bg-background/90 px-3.5 text-sm font-medium text-foreground shadow-sm backdrop-blur transition-colors hover:bg-background"
            errorClassName="rounded-md bg-background/95 px-2 py-1 shadow-sm"
          >
            <CameraIcon className="size-4" aria-hidden />
            {t("media.cover.label")}
          </AccountMediaButton>
        </div>
      </div>
      <div className="relative px-5 pb-5 sm:px-6">
        <div className="flex items-start justify-between gap-4">
          <div className="-mt-16 flex flex-col items-start gap-1.5 sm:-mt-20">
            <AccountMediaButton kind="avatar" className="group/avatar relative rounded-full" errorClassName="mt-1">
              <Avatar className="size-32 ring-4 ring-card sm:size-36">
                <AvatarImage src={profile.avatarImage} alt="" className="size-full object-cover" />
                <AvatarFallback className="bg-brand/15 text-3xl font-medium text-foreground">
                  {profile.initials}
                </AvatarFallback>
              </Avatar>
              <span className="absolute inset-0 flex flex-col items-center justify-center gap-1 rounded-full bg-foreground/55 text-xs font-medium text-background opacity-0 transition-opacity group-hover/avatar:opacity-100 group-focus-visible/avatar:opacity-100">
                <CameraIcon className="size-5" aria-hidden />
                {t("media.avatar.label")}
              </span>
            </AccountMediaButton>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="mt-3 rounded-full"
            aria-label={t("name.edit")}
            aria-haspopup="dialog"
            onClick={onEditName}
          >
            <PencilIcon />
          </Button>
        </div>
        <h1 id="settings-profile-name" className="mt-3 text-2xl leading-tight font-semibold text-foreground">
          {profile.name}
        </h1>
        <p className="mt-1 text-base text-pretty text-foreground/85">{profile.headline ?? t("noHeadline")}</p>
        {profile.currentRole ? (
          <p className="mt-3 text-sm text-foreground">{t("currentRole", profile.currentRole)}</p>
        ) : null}
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
          {profile.location ? (
            <span className="flex items-center gap-1">
              <MapPinIcon className="size-4 shrink-0" aria-hidden />
              {profile.location}
            </span>
          ) : null}
          <span className="flex items-center gap-1">
            <MailIcon className="size-4 shrink-0" aria-hidden />
            {profile.email}
          </span>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2">{actions}</div>
      </div>
    </section>
  )
}

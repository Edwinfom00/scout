import Image from "next/image";
import { MapPinIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { settingsHref } from "@/components/workspace/workspace-routes";
import { Link } from "@/i18n/navigation";
import { OVERVIEW_CARD_LINK_CLASS } from "@/modules/workspace/constants/overview";
import type { OverviewProfile } from "@/modules/workspace/@types";

type OverviewProfileCardProps = {
  profile: OverviewProfile;
};

export function OverviewProfileCard({ profile }: OverviewProfileCardProps) {
  const t = useTranslations("workspace.overview.sidebar");

  return (
    <Link
      href={settingsHref()}
      aria-label={t("profileLink", { name: profile.name })}
      className={`${OVERVIEW_CARD_LINK_CLASS} block overflow-hidden`}>
      <div aria-hidden className="relative h-16 overflow-hidden bg-brand/15">
        {profile.coverImage ? (
          <Image src={profile.coverImage} alt="" fill unoptimized className="object-cover" />
        ) : (
          <>
            <div className="absolute -top-10 -left-6 size-28 rounded-full bg-brand/20" />
            <div className="absolute -right-4 -bottom-12 size-24 rounded-full bg-brand/25" />
          </>
        )}
      </div>
      <div className="px-4 pb-4">
        <Avatar className="-mt-10 size-20 ring-4 ring-card">
          <AvatarImage
            src={profile.avatarImage}
            alt=""
            className="size-full object-cover"
          />
          <AvatarFallback className="bg-brand/15 text-lg font-medium text-foreground">
            {profile.initials}
          </AvatarFallback>
        </Avatar>
        <h2 className="mt-3 truncate text-lg leading-tight font-semibold text-foreground group-hover/card:underline">
          {profile.name}
        </h2>
        <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
          {profile.headline ?? t("noHeadline")}
        </p>
        {profile.currentRole ? (
          <p className="mt-3 truncate text-xs text-foreground">
            {t("currentRole", profile.currentRole)}
          </p>
        ) : null}
        {profile.location ? (
          <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
            <MapPinIcon className="size-3.5 shrink-0" aria-hidden />
            <span className="truncate">{profile.location}</span>
          </p>
        ) : null}
      </div>
    </Link>
  );
}

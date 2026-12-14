"use client";

import { useTransition } from "react";
import {
  ChevronDownIcon,
  LanguagesIcon,
  LogOutIcon,
  MonitorIcon,
  MoonIcon,
  SettingsIcon,
  SunIcon,
  SunMoonIcon,
} from "lucide-react";
import { hasLocale, useLocale, useTranslations } from "next-intl";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { WORKSPACE_ROUTES } from "@/components/workspace/workspace-routes";
import { useTheme } from "@/hooks/use-theme";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { isThemePreference, THEME_PREFERENCES } from "@/lib/theme/theme";
import { cn } from "@/lib/utils";
import type { SignedInAccount } from "@/modules/identity/@types";
import { useSignOut } from "@/modules/identity/hooks/use-sign-out";

const THEME_ICONS = {
  light: SunIcon,
  dark: MoonIcon,
  system: MonitorIcon,
} as const;

type UserButtonProps = {
  account: SignedInAccount;
};

function initialsOf({ name, email }: SignedInAccount) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters =
    words.length > 0 ? words.slice(0, 2).map((word) => word[0]) : [email[0]];
  return letters.join("").toUpperCase();
}

function AccountAvatar({
  account,
  className,
}: UserButtonProps & { className?: string }) {
  return (
    <Avatar className={className}>
      <AvatarImage src={account.image ?? account.generatedAvatar} alt="" className="size-full object-cover" />
      <AvatarFallback className="bg-brand/15 font-medium text-foreground">
        {initialsOf(account)}
      </AvatarFallback>
    </Avatar>
  );
}

export function UserButton({ account }: UserButtonProps) {
  const t = useTranslations("workspace.userButton");
  const tLocale = useTranslations("preferences.locale");
  const tTheme = useTranslations("preferences.theme");
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const { preference, setPreference } = useTheme();
  const { signOut, isPending: isSigningOut } = useSignOut();
  const [isSwitchingLocale, startLocaleTransition] = useTransition();

  function switchLocale(next: unknown) {
    if (!hasLocale(routing.locales, next) || next === locale) return;
    startLocaleTransition(() => router.replace(pathname, { locale: next }));
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={t("open", { name: account.name })}
        aria-busy={isSwitchingLocale || isSigningOut}
        className={cn(
          "group/user-button flex shrink-0 flex-col items-center justify-center gap-0.5 rounded-md text-muted-foreground outline-none transition-colors",
          "hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 data-popup-open:text-foreground",
          "md:h-full md:min-w-20 md:px-2",
        )}>
        <AccountAvatar account={account} className="size-9 md:size-8" />
        <span className="hidden items-center gap-0.5 text-sm leading-none md:flex">
          {t("label")}
          <ChevronDownIcon className="size-4 transition-transform group-data-popup-open/user-button:rotate-180" />
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} className="w-80 p-1.5">
        <div className="flex items-center gap-3.5 px-2.5 py-3">
          <AccountAvatar account={account} className="size-14" />
          <div className="flex min-w-0 flex-col">
            <span className="truncate text-base font-medium text-foreground">
              {account.name}
            </span>
            <span className="truncate text-sm text-muted-foreground">
              {account.email}
            </span>
          </div>
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="cursor-pointer gap-2.5 px-2.5 py-2"
          onClick={() => router.push(WORKSPACE_ROUTES.settings)}>
          <SettingsIcon />
          {t("settings")}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuSub>
            <DropdownMenuSubTrigger className="gap-2.5 px-2.5 py-2">
              <LanguagesIcon />
              {tLocale("label")}
              <span className="ml-auto font-mono text-xs tracking-widest text-muted-foreground uppercase">
                {locale}
              </span>
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent className="min-w-36">
              <DropdownMenuRadioGroup
                value={locale}
                onValueChange={switchLocale}>
                {routing.locales.map((option) => (
                  <DropdownMenuRadioItem
                    key={option}
                    value={option}
                    lang={option}>
                    {tLocale(option)}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
          <DropdownMenuSub>
            <DropdownMenuSubTrigger className="gap-2.5 px-2.5 py-2">
              <SunMoonIcon />
              {tTheme("label")}
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent className="min-w-36">
              <DropdownMenuRadioGroup
                value={preference}
                onValueChange={(value) => {
                  if (isThemePreference(value)) setPreference(value);
                }}>
                {THEME_PREFERENCES.map((option) => {
                  const Icon = THEME_ICONS[option];
                  return (
                    <DropdownMenuRadioItem key={option} value={option}>
                      <Icon />
                      {tTheme(option)}
                    </DropdownMenuRadioItem>
                  );
                })}
              </DropdownMenuRadioGroup>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="gap-2.5 px-2.5 py-2"
          variant="destructive"
          disabled={isSigningOut}
          onClick={signOut}>
          {isSigningOut ? <Spinner /> : <LogOutIcon />}
          {isSigningOut ? t("signingOut") : t("signOut")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function UserButtonSkeleton() {
  return (
    <div className="flex shrink-0 flex-col items-center justify-center gap-1 md:h-full md:min-w-20 md:px-2">
      <Skeleton className="size-9 rounded-full md:size-8" />
      <Skeleton className="hidden h-2.5 w-8 md:block" />
    </div>
  );
}

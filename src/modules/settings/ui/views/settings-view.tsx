import { Skeleton } from "@/components/ui/skeleton";
import type { EditableOnboardingStage } from "@/modules/onboarding/@types";
import { getSettings } from "@/modules/settings/server/queries";
import { SettingsPage } from "@/modules/settings/ui/components/settings-page";

type SettingsViewProps = {
  initialStage: EditableOnboardingStage | null;
};

export async function SettingsView({ initialStage }: SettingsViewProps) {
  const { profile, onboarding } = await getSettings();
  return (
    <SettingsPage
      profile={profile}
      onboarding={onboarding}
      initialStage={initialStage}
    />
  );
}

export function SettingsSkeleton() {
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]" aria-hidden>
      <div className="flex flex-col gap-2">
        <div className="overflow-hidden rounded-md bg-card ring-1 ring-foreground/10">
          <Skeleton className="h-36 rounded-none sm:h-48" />
          <div className="flex flex-col gap-2 px-5 pb-6 sm:px-6">
            <Skeleton className="-mt-16 size-32 rounded-full ring-4 ring-card sm:-mt-20 sm:size-36" />
            <Skeleton className="mt-3 h-7 w-48" />
            <Skeleton className="h-5 w-full max-w-md" />
            <Skeleton className="mt-2 h-9 w-72" />
          </div>
        </div>
        <Skeleton className="h-32 rounded-md" />
        <Skeleton className="h-56 rounded-md" />
      </div>
      <div className="flex flex-col gap-2">
        <Skeleton className="h-48 rounded-md" />
        <Skeleton className="h-36 rounded-md" />
      </div>
    </div>
  );
}

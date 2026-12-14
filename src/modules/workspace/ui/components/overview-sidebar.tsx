import { Skeleton } from "@/components/ui/skeleton";
import { getOverviewProfile } from "@/modules/workspace/server/queries";
import { OverviewAgentCard } from "@/modules/workspace/ui/components/overview-agent-card";
import { OverviewProfileCard } from "@/modules/workspace/ui/components/overview-profile-card";
import { OverviewSearchFocusCard } from "@/modules/workspace/ui/components/overview-search-focus-card";

export async function OverviewSidebar() {
  const profile = await getOverviewProfile();
  if (!profile) return null;

  return (
    <div className="flex flex-col gap-2">
      <OverviewProfileCard profile={profile} />
      <OverviewSearchFocusCard focus={profile.focus} />
      {profile.agent ? <OverviewAgentCard agent={profile.agent} /> : null}
    </div>
  );
}

export function OverviewSidebarSkeleton() {
  return (
    <div className="flex flex-col gap-2" aria-hidden>
      <div className="overflow-hidden rounded-md bg-card ring-1 ring-foreground/10">
        <Skeleton className="h-16 rounded-none" />
        <div className="flex flex-col gap-2 px-4 pb-4">
          <Skeleton className="-mt-10 size-20 rounded-full ring-4 ring-card" />
          <Skeleton className="mt-1 h-5 w-32" />
          <Skeleton className="h-4 w-full" />
        </div>
      </div>
      <Skeleton className="h-44 rounded-md" />
      <Skeleton className="h-28 rounded-md" />
    </div>
  );
}

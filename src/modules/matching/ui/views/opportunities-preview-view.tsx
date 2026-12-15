import { Skeleton } from "@/components/ui/skeleton";
import { getOpportunitiesPreview } from "@/modules/matching/server/queries";
import { OpportunitiesPreviewCard } from "@/modules/matching/ui/components/opportunities-preview-card";

export async function OpportunitiesPreviewView() {
  const preview = await getOpportunitiesPreview();
  return <OpportunitiesPreviewCard preview={preview} now={new Date()} />;
}

export function OpportunitiesPreviewSkeleton() {
  return <Skeleton className="h-56 rounded-md" aria-hidden />;
}

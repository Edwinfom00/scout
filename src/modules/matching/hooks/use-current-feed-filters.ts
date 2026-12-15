"use client";

import { useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { parseFeedFilters } from "@/modules/matching/hooks/feed-filters";

export function useCurrentFeedFilters() {
  const params = useSearchParams();
  return useMemo(
    () => parseFeedFilters(Object.fromEntries(params.entries())),
    [params],
  );
}

"use client";

import { useState } from "react";
import type { OpportunityFeedFilters } from "@/modules/matching/@types";
import { DEFAULT_FEED_FILTERS } from "@/modules/matching/hooks/feed-filters";
import { useFeedFilterNavigation } from "@/modules/matching/hooks/use-feed-filter-navigation";

type FeedFiltersDialogOptions = {
  filters: OpportunityFeedFilters;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function useFeedFiltersDialog({
  filters,
  open,
  onOpenChange,
}: FeedFiltersDialogOptions) {
  const navigation = useFeedFilterNavigation(filters);
  const [draft, setDraft] = useState(filters);
  const [wasOpen, setWasOpen] = useState(open);

  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setDraft(filters);
  }

  const update = (next: Partial<OpportunityFeedFilters>) =>
    setDraft((current) => ({ ...current, ...next }));

  const reset = () => setDraft({ ...DEFAULT_FEED_FILTERS, sort: draft.sort });

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const query = draft.query?.replace(/\s+/g, " ").trim() ?? "";
    navigation.apply({ ...draft, query: query === "" ? null : query });
    onOpenChange(false);
  };

  return {
    open,
    onOpenChange,
    draft,
    update,
    reset,
    onSubmit,
    isNavigating: navigation.isNavigating,
  };
}

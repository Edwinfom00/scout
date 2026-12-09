"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale } from "next-intl";
import type {
  PlaceCandidate,
  PlaceLocale,
  SearchablePlaceKind,
} from "@/modules/geography/@types";
import {
  PLACE_DIRECTORY_SEARCH_LIMITS,
  PLACE_LOCALES,
} from "@/modules/geography/constants/target";
import { GEOGRAPHY_SEARCH_DEBOUNCE_MS } from "@/modules/onboarding/constants/geography";
import { searchGeographyPlaces } from "@/modules/onboarding/server/actions";

type SearchState = {
  key: string;
  places: readonly PlaceCandidate[];
  failed: boolean;
};

function placeLocaleOf(locale: string): PlaceLocale {
  return (PLACE_LOCALES as readonly string[]).includes(locale)
    ? (locale as PlaceLocale)
    : "en";
}

export function usePlaceDirectorySearch(kinds: readonly SearchablePlaceKind[]) {
  const locale = placeLocaleOf(useLocale());
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<SearchState>({
    key: "",
    places: [],
    failed: false,
  });
  const cache = useRef(new Map<string, readonly PlaceCandidate[]>());
  const normalized = query.replace(/\s+/g, " ").trim();
  const kindsKey = [...kinds].sort().join(",");
  const key = `${locale}|${kindsKey}|${normalized.toLocaleLowerCase()}`;
  const searchable =
    normalized.length >= PLACE_DIRECTORY_SEARCH_LIMITS.queryMin;

  useEffect(() => {
    if (!searchable) return;
    let cancelled = false;
    const cached = cache.current.get(key);
    const timer = setTimeout(
      async () => {
        if (cached) {
          setResult({ key, places: cached, failed: false });
          return;
        }
        try {
          const found = await searchGeographyPlaces({
            query: normalized,
            kinds: kindsKey.split(","),
            locale,
          });
          if (found.ok) cache.current.set(key, found.value);
          if (!cancelled)
            setResult({
              key,
              places: found.ok ? found.value : [],
              failed: !found.ok,
            });
        } catch {
          if (!cancelled) setResult({ key, places: [], failed: true });
        }
      },
      cached ? 0 : GEOGRAPHY_SEARCH_DEBOUNCE_MS,
    );
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchable, key, normalized, kindsKey, locale]);

  const settled = searchable && result.key === key;

  return {
    query,
    setQuery,
    places: settled ? result.places : [],
    loading: searchable && !settled,
    failed: settled && result.failed,
    searchable,
    reset: () => setQuery(""),
  };
}

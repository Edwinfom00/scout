import type {
  ComponentScore,
  OpportunityCard,
} from "@/modules/matching/@types";
import {
  CONFIDENCE_BANDS,
  PROVIDER_NAMES,
  SCORE_BANDS,
} from "@/modules/matching/constants/feed";
import type {
  FreshnessState,
  Provenance,
} from "@/modules/opportunity-index/@types";

export type AgeReference = { at: Date; basis: "published" | "first_seen" };

export function ageReferenceOf(
  card: Pick<OpportunityCard, "publishedAt" | "firstSeenAt">,
): AgeReference {
  return card.publishedAt
    ? { at: card.publishedAt, basis: "published" }
    : { at: card.firstSeenAt, basis: "first_seen" };
}

export function relevanceOf(score: number) {
  return Math.min(100, Math.max(0, Math.round(score)));
}

export function scoreBandOf(score: number): "strong" | "fair" | "weak" {
  const relevance = relevanceOf(score);
  if (relevance >= SCORE_BANDS.strong) return "strong";
  if (relevance >= SCORE_BANDS.fair) return "fair";
  return "weak";
}

export function confidenceLevelOf(
  confidence: number,
): "high" | "medium" | "low" {
  if (confidence >= CONFIDENCE_BANDS.high) return "high";
  if (confidence >= CONFIDENCE_BANDS.medium) return "medium";
  return "low";
}

export type SalaryDisplay =
  | { kind: "unpublished" }
  | {
      kind: "range" | "exact" | "from" | "upTo";
      minimum: number | null;
      maximum: number | null;
      currency: string;
      period: string | null;
    };

export function salaryDisplayOf(
  salary: OpportunityCard["salary"],
): SalaryDisplay {
  if (salary === null || (salary.minimum === null && salary.maximum === null))
    return { kind: "unpublished" };
  const base = {
    minimum: salary.minimum,
    maximum: salary.maximum,
    currency: salary.currency,
    period: salary.period,
  };
  if (salary.minimum !== null && salary.maximum !== null)
    return {
      ...base,
      kind: salary.minimum === salary.maximum ? "exact" : "range",
    };
  return { ...base, kind: salary.minimum !== null ? "from" : "upTo" };
}

export type ProvenanceMessage = {
  key: "connector" | "supplied" | "search" | "careers";
  provider: string;
  organization: string;
};

export function providerNameOf(provider: string) {
  return PROVIDER_NAMES[provider] ?? provider;
}

export function provenanceMessageOf(
  provenance: Pick<Provenance, "channel" | "provider">,
  organization: string,
): ProvenanceMessage {
  const provider = providerNameOf(provenance.provider);
  switch (provenance.channel) {
    case "user_connector":
      return { key: "connector", provider, organization };
    case "user_supplied":
      return { key: "supplied", provider, organization };
    case "external_search":
      return { key: "search", provider, organization };
    default:
      return { key: "careers", provider, organization };
  }
}

export type ComponentDisplay =
  | { state: "unknown"; weight: number }
  | { state: "known"; weight: number; percent: number };

export function componentDisplayOf(
  component: ComponentScore,
): ComponentDisplay {
  if (component.score === null)
    return { state: "unknown", weight: component.weight };
  return {
    state: "known",
    weight: component.weight,
    percent: Math.round(Math.min(1, Math.max(0, component.score)) * 100),
  };
}

export function monogramOf(organization: string) {
  const words = organization
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter(Boolean);
  const letters = words.slice(0, 2).map((word) => [...word][0] ?? "");
  return (
    letters.join("").toLocaleUpperCase() ||
    [...organization.trim()][0]?.toLocaleUpperCase() ||
    ""
  );
}

export function websiteHostOf(website: string | null) {
  if (!website) return null;
  try {
    const url = new URL(website);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return url.hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

export function isOutdatedFreshness(freshness: FreshnessState) {
  return freshness === "stale" || freshness === "expired";
}

export function durationPartsOf(seconds: number) {
  const whole = Math.max(0, Math.round(seconds));
  return {
    hours: Math.floor(whole / 3600),
    minutes: Math.floor((whole % 3600) / 60),
  };
}

export function usageShareOf(charged: number, ceiling: number) {
  if (ceiling <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((charged / ceiling) * 100)));
}

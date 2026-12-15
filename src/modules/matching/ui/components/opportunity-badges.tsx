import {
  BadgeCheckIcon,
  ClockIcon,
  SparklesIcon,
  TriangleAlertIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { MatchOutcome } from "@/modules/matching/@types";
import type {
  FreshnessState,
  VerificationState,
} from "@/modules/opportunity-index/@types";

const BADGE_CLASS = "h-5 rounded-md";

const FRESHNESS_TONES: Record<FreshnessState, string> = {
  current: "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300",
  aging: "bg-amber-500/15 text-amber-800 dark:text-amber-300",
  stale: "bg-orange-500/15 text-orange-800 dark:text-orange-300",
  expired: "bg-destructive/10 text-destructive",
};

const VERIFICATION_TONES: Record<VerificationState, string> = {
  verified: "bg-brand/10 text-brand",
  partial: "bg-muted text-foreground",
  unverified: "border-border bg-transparent text-muted-foreground",
};

const OUTCOME_TONES: Record<MatchOutcome, string> = {
  eligible: "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300",
  review: "bg-amber-500/15 text-amber-800 dark:text-amber-300",
  excluded: "bg-muted text-muted-foreground",
};

export function FreshnessBadge({ freshness }: { freshness: FreshnessState }) {
  const t = useTranslations("matching");
  return (
    <Badge
      className={cn(BADGE_CLASS, FRESHNESS_TONES[freshness])}
      title={t(`freshnessHints.${freshness}`)}>
      <ClockIcon data-icon="inline-start" aria-hidden />
      {t(`freshness.${freshness}`)}
    </Badge>
  );
}

export function VerificationBadge({
  verification,
}: {
  verification: VerificationState;
}) {
  const t = useTranslations("matching");
  return (
    <Badge
      variant="outline"
      className={cn(BADGE_CLASS, VERIFICATION_TONES[verification])}
      title={t(`verificationHints.${verification}`)}>
      {verification === "verified" ? (
        <BadgeCheckIcon data-icon="inline-start" aria-hidden />
      ) : null}
      {t(`verification.${verification}`)}
    </Badge>
  );
}

export function OutcomeBadge({ outcome }: { outcome: MatchOutcome }) {
  const t = useTranslations("matching.outcomes");
  return (
    <Badge className={cn(BADGE_CLASS, OUTCOME_TONES[outcome])}>
      {t(outcome)}
    </Badge>
  );
}

export function NewBadge() {
  const t = useTranslations("matching.card");
  return (
    <Badge className={cn(BADGE_CLASS, "bg-brand text-white")}>
      <SparklesIcon data-icon="inline-start" aria-hidden />
      {t("new")}
    </Badge>
  );
}

export function ChangedBadge() {
  const t = useTranslations("matching.card");
  return (
    <Badge
      className={cn(
        BADGE_CLASS,
        "bg-amber-500/15 text-amber-800 dark:text-amber-300",
      )}>
      <TriangleAlertIcon data-icon="inline-start" aria-hidden />
      {t("changedSinceDismissal")}
    </Badge>
  );
}

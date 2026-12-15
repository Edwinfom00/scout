import type {
  FeedbackKind,
  FeedbackRecord,
  FeedbackSignal,
  OpportunityUserState,
} from "@/modules/matching/@types";
import {
  FEEDBACK_SIGNAL_POLICY,
  NEGATIVE_FEEDBACK,
  POSITIVE_FEEDBACK,
} from "@/modules/matching/constants/matching";

function isNegative(kind: FeedbackKind) {
  return (NEGATIVE_FEEDBACK as readonly FeedbackKind[]).includes(kind);
}

function isPositive(kind: FeedbackKind) {
  return (POSITIVE_FEEDBACK as readonly FeedbackKind[]).includes(kind);
}

function group(
  records: readonly FeedbackRecord[],
  key: (record: FeedbackRecord) => readonly string[],
) {
  const groups = new Map<string, Map<string, string>>();
  for (const record of records) {
    for (const value of key(record)) {
      const byOpportunity = groups.get(value) ?? new Map<string, string>();
      byOpportunity.set(record.opportunityId, record.id);
      groups.set(value, byOpportunity);
    }
  }
  return groups;
}

export function deriveFeedbackSignals(
  feedback: readonly FeedbackRecord[],
  policy = FEEDBACK_SIGNAL_POLICY,
): FeedbackSignal[] {
  const active = feedback.filter((record) => record.retractedAt === null);
  const signals: FeedbackSignal[] = [];

  const declined = group(
    active.filter((record) => isNegative(record.kind)),
    (record) => [record.organizationKey],
  );
  const interested = group(
    active.filter((record) => isPositive(record.kind)),
    (record) => [record.organizationKey],
  );
  for (const [organizationKey, opportunities] of declined) {
    if (opportunities.size < policy.minimumConsistentSignals) continue;
    if ((interested.get(organizationKey)?.size ?? 0) > 0) continue;
    signals.push({
      code: "feedback_organization_declined",
      key: organizationKey,
      adjustment: -policy.organizationDeclinedPenalty,
      feedbackIds: [...opportunities.values()].sort(),
    });
  }
  for (const [organizationKey, opportunities] of interested) {
    if (opportunities.size < policy.minimumConsistentSignals) continue;
    if ((declined.get(organizationKey)?.size ?? 0) > 0) continue;
    signals.push({
      code: "feedback_organization_interest",
      key: organizationKey,
      adjustment: policy.organizationInterestBonus,
      feedbackIds: [...opportunities.values()].sort(),
    });
  }

  const wrongLocation = group(
    active.filter((record) => record.kind === "wrong_location"),
    (record) => record.countryCodes,
  );
  for (const [countryCode, opportunities] of wrongLocation) {
    if (opportunities.size < policy.minimumConsistentSignals) continue;
    signals.push({
      code: "feedback_location_declined",
      key: countryCode,
      adjustment: -policy.locationDeclinedPenalty,
      feedbackIds: [...opportunities.values()].sort(),
    });
  }

  return signals.sort((a, b) =>
    `${a.code}:${a.key}`.localeCompare(`${b.code}:${b.key}`),
  );
}

export function stateFromFeedback(feedback: readonly FeedbackRecord[]): {
  state: OpportunityUserState;
  interested: boolean;
  dismissedVersion: number | null;
} {
  const active = [...feedback]
    .filter((record) => record.retractedAt === null)
    .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  let state: OpportunityUserState = "new";
  let interested = false;
  let dismissedVersion: number | null = null;
  for (const record of active) {
    if (record.kind === "already_applied") state = "applied";
    else if (record.kind === "saved" && state !== "applied") state = "saved";
    else if (isNegative(record.kind) && state !== "applied") {
      state = "dismissed";
      dismissedVersion = record.opportunityVersion;
      interested = false;
    }
    if (record.kind === "interested") interested = true;
    if (record.kind === "interested" && state === "dismissed") {
      state = "new";
      dismissedVersion = null;
    }
  }
  return { state, interested, dismissedVersion };
}

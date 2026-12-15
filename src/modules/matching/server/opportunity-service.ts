import type { UsageSummary } from "@/modules/budget/@types";
import type {
  DiscoveryStatistics,
  FeedbackRecord,
  FeedbackSignal,
  MatchSubject,
  MatchingResult,
  OpportunityDetail,
  OpportunityPage,
  OpportunityStateRecord,
  SearchRunRecord,
} from "@/modules/matching/@types";
import {
  deriveFeedbackSignals,
  stateFromFeedback,
} from "@/modules/matching/server/feedback-signals";
import type { MatchingStore } from "@/modules/matching/server/matching-store";
import {
  toOpportunityCard,
  toOpportunityDetail,
} from "@/modules/matching/server/opportunity-card";
import {
  feedbackInputSchema,
  historySchema,
  opportunityFilterSchema,
  opportunityIdSchema,
  presentedSchema,
  retractFeedbackSchema,
} from "@/modules/matching/validators/opportunities";
import { runIdSchema } from "@/modules/matching/validators/search";
import type {
  IndexStatistics,
  PublishedOpportunity,
} from "@/modules/opportunity-index/@types";

export type OpportunityServiceOptions = {
  store: MatchingStore;
  opportunities: {
    get(opportunityId: string, now: Date): Promise<PublishedOpportunity | null>;
    getMany(
      opportunityIds: readonly string[],
      now: Date,
    ): Promise<PublishedOpportunity[]>;
  };
  indexStatistics: (now: Date) => Promise<IndexStatistics>;
  usageSummary: (userId: string) => Promise<UsageSummary>;
  clock?: () => Date;
};

export function createOpportunityService({
  store,
  opportunities,
  indexStatistics,
  usageSummary,
  clock = () => new Date(),
}: OpportunityServiceOptions) {
  async function listOpportunities(
    subject: MatchSubject,
    input: unknown,
  ): Promise<MatchingResult<OpportunityPage>> {
    const parsed = opportunityFilterSchema.safeParse(input ?? {});
    if (!parsed.success) return { ok: false, error: "invalid_input" };
    const page = await store.listMatches(subject.userId, parsed.data);
    const published = new Map(
      (
        await opportunities.getMany(
          page.rows.map((row) => row.evaluation.opportunityId),
          clock(),
        )
      ).map((item) => [item.opportunityId, item]),
    );
    return {
      ok: true,
      value: {
        items: page.rows.flatMap((row) => {
          const opportunity = published.get(row.evaluation.opportunityId);
          return opportunity
            ? [toOpportunityCard(opportunity, row.evaluation, row.state)]
            : [];
        }),
        nextCursor: page.nextCursor,
        total: page.total,
      },
    };
  }

  async function getOpportunity(
    subject: MatchSubject,
    input: unknown,
  ): Promise<MatchingResult<OpportunityDetail>> {
    const parsed = opportunityIdSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: "invalid_input" };
    const [stored] = await store.getEvaluations(subject.userId, [
      parsed.data.opportunityId,
    ]);
    if (!stored) return { ok: false, error: "not_found" };
    const opportunity = await opportunities.get(
      parsed.data.opportunityId,
      clock(),
    );
    if (opportunity === null) return { ok: false, error: "not_found" };
    const [state] = await store.getStates(subject.userId, [
      parsed.data.opportunityId,
    ]);
    const feedback = await store.listFeedback(
      subject.userId,
      parsed.data.opportunityId,
    );
    return {
      ok: true,
      value: toOpportunityDetail(opportunity, stored, state ?? null, feedback),
    };
  }

  async function applyState(
    userId: string,
    opportunityId: string,
  ): Promise<OpportunityStateRecord> {
    const feedback = await store.listFeedback(userId, opportunityId);
    const derived = stateFromFeedback(feedback);
    const now = clock();
    await store.setState({ userId, opportunityId, ...derived }, now);
    const [state] = await store.getStates(userId, [opportunityId]);
    return (
      state ?? {
        userId,
        opportunityId,
        ...derived,
        presentedAt: null,
        updatedAt: now,
      }
    );
  }

  async function recordFeedback(
    subject: MatchSubject,
    input: unknown,
  ): Promise<
    MatchingResult<{ feedback: FeedbackRecord; state: OpportunityStateRecord }>
  > {
    const parsed = feedbackInputSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: "invalid_input" };
    const opportunity = await opportunities.get(
      parsed.data.opportunityId,
      clock(),
    );
    if (opportunity === null) return { ok: false, error: "not_found" };
    const [stored] = await store.getEvaluations(subject.userId, [
      parsed.data.opportunityId,
    ]);
    const feedback = await store.insertFeedback({
      userId: subject.userId,
      opportunityId: opportunity.opportunityId,
      kind: parsed.data.kind,
      opportunityVersion: opportunity.version,
      organizationKey: opportunity.facts.organizationKey,
      countryCodes: opportunity.facts.countryCodes,
      evaluationVersion: stored?.evaluation.evaluationVersion ?? null,
      score: stored?.score ?? null,
      sessionId: subject.sessionId,
    });
    return {
      ok: true,
      value: {
        feedback,
        state: await applyState(subject.userId, opportunity.opportunityId),
      },
    };
  }

  async function retractFeedback(
    subject: MatchSubject,
    input: unknown,
  ): Promise<
    MatchingResult<{ feedback: FeedbackRecord; state: OpportunityStateRecord }>
  > {
    const parsed = retractFeedbackSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: "invalid_input" };
    const feedback = await store.retractFeedback(
      subject.userId,
      parsed.data.feedbackId,
      clock(),
    );
    if (feedback === null) return { ok: false, error: "not_found" };
    return {
      ok: true,
      value: {
        feedback,
        state: await applyState(subject.userId, feedback.opportunityId),
      },
    };
  }

  async function markPresented(
    subject: MatchSubject,
    input: unknown,
  ): Promise<MatchingResult<{ marked: number }>> {
    const parsed = presentedSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: "invalid_input" };
    const owned = await store.getEvaluations(
      subject.userId,
      parsed.data.opportunityIds,
    );
    const marked = await store.markPresented(
      subject.userId,
      owned.map((stored) => stored.opportunityId),
      clock(),
    );
    return { ok: true, value: { marked } };
  }

  async function learnedSignals(
    subject: MatchSubject,
  ): Promise<
    MatchingResult<{ signals: FeedbackSignal[]; feedback: FeedbackRecord[] }>
  > {
    const feedback = await store.listFeedback(subject.userId);
    return {
      ok: true,
      value: { signals: deriveFeedbackSignals(feedback), feedback },
    };
  }

  async function searchHistory(
    subject: MatchSubject,
    input: unknown,
  ): Promise<MatchingResult<SearchRunRecord[]>> {
    const parsed = historySchema.safeParse(input ?? {});
    if (!parsed.success) return { ok: false, error: "invalid_input" };
    return {
      ok: true,
      value: await store.listRuns(subject.userId, parsed.data.limit),
    };
  }

  async function searchStatus(
    subject: MatchSubject,
    input: unknown,
  ): Promise<MatchingResult<SearchRunRecord>> {
    const parsed = runIdSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: "invalid_input" };
    const run = await store.getRunForUser(subject.userId, parsed.data.runId);
    return run === null
      ? { ok: false, error: "not_found" }
      : { ok: true, value: run };
  }

  async function statistics(
    subject: MatchSubject,
  ): Promise<MatchingResult<DiscoveryStatistics>> {
    const now = clock();
    const [index, user, usage, last] = await Promise.all([
      indexStatistics(now),
      store.statistics(subject.userId),
      usageSummary(subject.userId),
      store.lastCompletedRun(subject.userId),
    ]);
    return {
      ok: true,
      value: {
        index,
        user: {
          evaluated: user.evaluated,
          eligible: user.byOutcome.eligible,
          review: user.byOutcome.review,
          excluded: user.byOutcome.excluded,
          saved: user.byState.saved,
          dismissed: user.byState.dismissed,
          applied: user.byState.applied,
          newSincePresented: user.newSincePresented,
          feedback: user.feedback,
          lastRunAt: last?.completedAt ?? null,
        },
        usage: {
          periodStart: usage.periodStart,
          chargedSeconds: usage.chargedSeconds,
          reservedSeconds: usage.reservedSeconds,
          remainingSeconds: usage.remainingSeconds,
          ceilingSeconds: usage.ceilingSeconds,
        },
      },
    };
  }

  return {
    listOpportunities,
    getOpportunity,
    recordFeedback,
    retractFeedback,
    markPresented,
    learnedSignals,
    searchHistory,
    searchStatus,
    statistics,
  };
}

export type OpportunityService = ReturnType<typeof createOpportunityService>;

import "server-only";
import { getDb } from "@/db";
import { createOpportunityMatchAction } from "@/lib/ai/actions/opportunity-match";
import { getAssistantAi } from "@/lib/ai/assistant-ai-center";
import { getDiscoveryEnv, getProfileAssistEnv } from "@/lib/server-env";
import { getDurableDispatcher } from "@/lib/trigger/dispatcher";
import { getBudgetService } from "@/modules/budget/server/budget";
import { getPrivateInferenceDecisionForUser } from "@/modules/consent/server/inference-queries";
import { registerBundledSources, requestSourceRefresh } from "@/modules/discovery/server/discovery-commands";
import { getConfirmedGeographicTargetForUser } from "@/modules/geography/server/geography-reads";
import { getAgentStatus } from "@/modules/identity/server/agent-commands";
import {
  MATCH_ASSIST_INFERENCE,
  MATCH_ASSIST_LIMITS,
} from "@/modules/matching/constants/matching";
import { createDrizzleMatchingStore } from "@/modules/matching/server/drizzle-matching-store";
import {
  matchAnalysisSchema,
  type MatchAssistModel,
} from "@/modules/matching/server/match-assist";
import {
  createOpportunityService,
  type OpportunityService,
} from "@/modules/matching/server/opportunity-service";
import {
  createSearchService,
  type MatchInputs,
  type SearchEvent,
  type SearchService,
  type SearchServiceOptions,
} from "@/modules/matching/server/search-service";
import {
  getIndexStatistics,
  getPublishedOpportunities,
  getPublishedOpportunity,
  listMatchingCandidates,
} from "@/modules/opportunity-index/server/opportunity-queries";
import { getConfirmedProfileForUser } from "@/modules/professional-profile/server/profile-reads";
import { getConfirmedCareerObjectivesForUser } from "@/modules/targeting/server/targeting-reads";

const REFRESH_SOURCES_PER_SEARCH = 10;

function logSearchEvent(event: SearchEvent) {
  const line = JSON.stringify({ ...event, at: new Date().toISOString() });
  if (event.type.endsWith("failed")) console.error(line);
  else console.info(line);
}

async function loadInputs(userId: string): Promise<MatchInputs | null> {
  const [profile, objectives, geography] = await Promise.all([
    getConfirmedProfileForUser(userId),
    getConfirmedCareerObjectivesForUser(userId),
    getConfirmedGeographicTargetForUser(userId),
  ]);
  if (profile === null || objectives === null || geography === null)
    return null;
  return { profile, objectives, geography };
}

function createAssist(): SearchServiceOptions["assist"] {
  const callsPerRun = getDiscoveryEnv().MATCH_ASSIST_MAX_CALLS_PER_RUN;
  const env = getProfileAssistEnv();
  const ai = getAssistantAi();
  if (callsPerRun === undefined || env === null || ai === null) return null;
  const action = createOpportunityMatchAction(matchAnalysisSchema, {
    transferableSkills: MATCH_ASSIST_LIMITS.transferableSkills,
    concerns: MATCH_ASSIST_LIMITS.concerns,
    concernLength: MATCH_ASSIST_LIMITS.concernLength,
    quotes: MATCH_ASSIST_LIMITS.quotes,
    quoteLength: MATCH_ASSIST_LIMITS.quoteLength,
    maxOutputTokens: MATCH_ASSIST_LIMITS.maxOutputTokens,
  });
  const model: MatchAssistModel = {
    modelKey: env.PROFILE_ASSIST_MODEL,
    async analyze(input) {
      if (ai.runWithUsage) {
        const { output, usage } = await ai.runWithUsage(action, input);
        return {
          output,
          usage: {
            inputTokens: usage.inputTokens,
            outputTokens: usage.outputTokens,
          },
        };
      }
      return {
        output: await ai.run(action, input),
        usage: { inputTokens: null, outputTokens: null },
      };
    },
  };
  return {
    model,
    callsPerRun,
    allowed: async (userId) =>
      (await getPrivateInferenceDecisionForUser(userId, MATCH_ASSIST_INFERENCE))
        .allowed,
  };
}

let searchService: SearchService | undefined;

let opportunityService: OpportunityService | undefined;

export function getSearchService(): SearchService {
  if (searchService) return searchService;
  const budget = getBudgetService();
  searchService = createSearchService({
    store: createDrizzleMatchingStore(getDb()),
    loadInputs,
    isAgentReady: async (userId) => {
      const status = await getAgentStatus(userId);
      return status.ok && status.value.state === "ready";
    },
    candidates: (request, now) => listMatchingCandidates(request, now),
    refreshSources: async (correlationId) => {
      await registerBundledSources();
      const outcome = await requestSourceRefresh({
        trigger: "requested",
        correlationId,
        maxSources: REFRESH_SOURCES_PER_SEARCH,
      });
      return {
        due: outcome.plan.due.length,
        dispatched: outcome.dispatched.length,
        fresh: outcome.plan.fresh.length,
      };
    },
    budget: {
      reserve: (userId, workId, seconds) =>
        budget.reserve(userId, "opportunity_search", workId, seconds),
      settle: async (workId, activeMs) =>
        (await budget.settle("opportunity_search", workId, activeMs))
          ?.chargedSeconds ?? 0,
      release: (workId) => budget.release("opportunity_search", workId),
    },
    assist: createAssist(),
    dispatcher: getDurableDispatcher(),
    onEvent: logSearchEvent,
  });
  return searchService;
}

export function getOpportunityService(): OpportunityService {
  opportunityService ??= createOpportunityService({
    store: createDrizzleMatchingStore(getDb()),
    opportunities: {
      get: getPublishedOpportunity,
      getMany: getPublishedOpportunities,
    },
    indexStatistics: getIndexStatistics,
    usageSummary: (userId) => getBudgetService().summary(userId),
  });
  return opportunityService;
}

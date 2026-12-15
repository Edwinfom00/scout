# 0029: Assistant AI center

Status: **Accepted**
Date: 2026-12-08

## Context

The professional profile stage ([ADR 0028](0028-professional-profile-stage.md)) added Scout's first model calls: three DeepSeek requests inside a profile-owned file, with the provider, call settings, and prompts mixed together. On 2026-12-08 the user asked to route every non-agent AI call through one central place, define each action as a function built on it, audit and document every call, and state that this is not the agent's AI. ADR 0001 accepts DeepSeek through the Vercel AI SDK. No dependency, environment variable, or behavior changes.

## Decision

- `src/lib/ai/` is the assistant AI center and the only code allowed to import `ai` or `@ai-sdk/*`. `createAssistantAi` owns the single `generateText` call and its fixed settings: structured output, temperature 0, no retries, 30-second timeout, configured output-token limit. `getAssistantAi()` builds the DeepSeek-backed center once from the environment, or returns `null`.
- An action is a `defineAssistantAiAction` value (name, instructions, output schema, prompt builder) owned by the feature module, run with `ai.run(action, input)`. The profile's three actions live in `professional-profile/server/profile-ai-actions.ts`.
- Each call emits an `assistant_ai.call` log line with the action, outcome, duration, token counts, and error class, never content.
- The center adds no authority. Consent gates, rate limits, input validation, and grounding stay in the owning modules.
- The center is for assistant AI only. The personal agent's inference (ADR 0007, ADR 0008, ADR 0012) is not built and will not be an action of this center.
- [Assistant AI center](../assistant-ai.md) holds the inventory of every AI call and is updated with each new action.

## Consequences

- A provider or call-setting change happens in one file, and every action gets it.
- The center is in `src/lib/` and depends on no feature module. Feature modules depend on it.
- It still reads the `PROFILE_ASSIST_*` variables from ADR 0028. A rename to neutral names is a later, deployment-visible change.
- DEC-034 and DEC-035 stay Open, and the center does not resolve them.

## Alternatives considered

- **Keep a provider file per module.** Rejected: each new helper would copy provider setup and call settings.
- **A central registry that imports every action.** Rejected: `src/lib` would depend on feature modules. The inventory is kept in documentation and the import rule is enforced by a test.
- **Make the center the future agent model binding.** Rejected: agent inference needs context compilation, budgets, and policy decisions that are not designed for single-shot helpers.

## Verification

`src/lib/ai/__tests__/assistant-ai.test.ts` uses the AI SDK mock model to cover the fixed call settings, structured output, schema rejection, call reporting without content, provider failure, a throwing sink, tag escaping, the rule that only `src/lib/ai/` imports the AI SDK, and the absence of module and persona dependencies. `profile-boundaries.test.ts` checks that profile actions use the center and never name the provider. `npm run lint`, `npm run typecheck`, `npm run test` (372 tests), and `npm run build` pass.

## Amendment 2026-12-15: bounded agent chat and type-only imports

For the opportunities search bar ([ADR 0049](0049-opportunities-interface.md#amendment-2026-12-15-natural-language-search-bar)), the center gains `agents/agent-chat.ts` (message validation, untrusted user text, a `ToolLoopAgent` with declared tools, per-tool user approval, step and token limits, call reporting without content) and `client/use-agent-chat.ts` (`useChat` with approval resubmission). Feature modules supply tools as plain operations and never import the SDK. This is a bounded tool loop for one screen, not the agent model binding rejected above, which still waits for M4.

The boundary test now forbids runtime imports of `ai` and `@ai-sdk/*` outside `src/lib/ai/` and allows `import type`. AI Elements components import only types.

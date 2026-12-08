# Assistant AI center

Status: **Established** ([ADR 0029](decisions/0029-assistant-ai-center.md)), except items marked **Open**.

The assistant AI center is the one place in Scout's code that calls a language model. It serves **assistant AI**: short, single-shot, user-triggered helpers inside a screen, such as filling a form from a description. Each helper is one *action* built on the center.

## This is not the agent's AI

The assistant AI center does **not** implement the personal agent's intelligence. The agent runtime, missions, memory, context compilation, tool use, and the central policy and budget decisions ([agent runtime](agent-runtime.md), [persistent intelligence](intelligence/README.md), ADR 0007, ADR 0008) are not built yet. An assistant action:

- has no memory, tools, conversation, or autonomy;
- never acts for the user: its output is a proposal that the user reviews and saves;
- does not run as the agent and never receives persona fields.

When the agent runtime is built, it will define its own model binding (ADR 0012) and must not be added to this center as an "action".

## How it works

| Part | Path | Role |
|---|---|---|
| Core | `src/lib/ai/assistant-ai.ts` | `defineAssistantAiAction` describes an action (name, instructions, output schema, prompt builder). Instructions are a string or a function resolved on every call; prompts loaded from an action's `prompt.md` are cached only in production, so edits apply in development without a restart. `createAssistantAi({ model, maxOutputTokens, onCall })` returns `run(action, input)`, the only call to the AI SDK |
| Center | `src/lib/ai/assistant-ai-center.ts` | `getAssistantAi()` builds the center once from the environment (DeepSeek through `@ai-sdk/deepseek`) and returns `null` when it is not configured |
| Prompt safety | `src/lib/ai/untrusted-input.ts` | `wrapUntrusted(tag, value)` puts user text in a tag and strips closing tags so it cannot escape |
| Actions | `src/modules/<module>/server/*-ai-actions.ts` | Each owning module defines its actions with `defineAssistantAiAction` and calls them with `ai.run` |

Every call uses the same settings: structured output through `Output.object` with the action's schema, temperature 0, no retries, a 30-second timeout, and the configured output-token limit. An action may set its own `timeoutMs` and `maxOutputTokens`; only the CV import actions do. Each call emits one `assistant_ai.call` log line with the action name, outcome, duration, token counts, and error class. Prompts, inputs, and outputs are never logged.

The center adds no gate. The owning module still validates input, checks private-inference consent before the call, enforces its rate limit, and grounds the output deterministically before showing it.

## Adding an action

1. Define the action in the owning module's `server/<name>-ai-actions.ts` with `defineAssistantAiAction`: a stable snake_case `name`, instructions that treat user text as untrusted, a Zod output schema, and a prompt built with `wrapUntrusted`.
2. Call it only through `ai.run(action, input)` from a `server-only` file, never from a server action directly.
3. Gate it in the calling server action with the consent decision for its purpose, provider, and data classes, and give it a per-user limit.
4. Validate and ground the output before it reaches the user. Never store it unless the user saves it.
5. Add it to the inventory below in the same change.

Importing `ai` or `@ai-sdk/*` anywhere outside `src/lib/ai/` fails `src/lib/ai/__tests__/assistant-ai.test.ts`.

## Inventory of AI calls

Audited 2026-12-08. These are every model call in the application.

| Action | Owner | Entry point | Input | Output schema | Consent gate | Limit | Grounding |
|---|---|---|---|---|---|---|---|
| `work_experience` | Professional Profile (`profile-ai-actions.ts`) | Onboarding `proposeProfileEntry` (kind `experience`), the "Describe" panel of the role dialog | A 30 to 2,000 character description | `modelExperienceSchema` | `profile_extraction`, DeepSeek, `profile_facts` | Entry-proposal hourly limit per user | `groundExperienceProposal` |
| `education` | Professional Profile (`profile-ai-actions.ts`) | Onboarding `proposeProfileEntry` (kind `education`), the "Describe" panel of the education dialog | A 30 to 2,000 character description | `modelEducationSchema` | `profile_extraction`, DeepSeek, `profile_facts` | Entry-proposal hourly limit per user (shared with `work_experience`) | `groundEducationProposal` |
| `cv_profile`, `cv_experiences`, `cv_education`, `cv_skills`, `cv_projects`, `cv_languages`, `cv_certifications` | Professional Profile (`profile-ai-actions.ts`, prompts in `src/lib/ai/actions/cv-import/`) | Onboarding `startCvImport`, run after the response by the CV import job, three at a time | CV text from the uploaded PDF, at most 30,000 characters, with emails and phone numbers removed and URLs replaced by `[link-N]` | `CV_MODEL_SCHEMAS` in `validators/cv-import.ts` | `profile_extraction`, DeepSeek, `cv_text` | One import per hourly budget unit, separate from the other profile limits; 90-second timeout per action | `cv-grounding.ts` ([ADR 0030](decisions/0030-cv-import-and-optional-profile-sections.md)) |
| `skill_suggestions` | Professional Profile (`profile-ai-actions.ts`, prompt in `src/lib/ai/actions/skill-suggestions/prompt.md`) | Onboarding `suggestSkills`: the skills field (query) and the "Suggested from your profile" panel (no query) | Query; headline; up to 10 roles (title and the first 600 characters of the summary); up to 5 education entries (qualification and field); skills already listed | `modelSkillsSchema` (name, kind, basis, reason) | `profile_extraction`, DeepSeek, `profile_facts` | Separate hourly limits per user for profile suggestions and for search; identical requests served from a 10-minute per-user cache and shared while in flight | `groundSkillSuggestions` |

No other code in `src/` calls a model.

## Configuration

The optional `PROFILE_CV_IMPORT_MAX_OUTPUT_TOKENS` sets the output-token limit of the CV import actions and falls back to `PROFILE_ASSIST_MAX_OUTPUT_TOKENS`. The center is on only when `DEEPSEEK_API_KEY`, `PROFILE_ASSIST_MODEL`, `PROFILE_ASSIST_MAX_OUTPUT_TOKENS`, and `PROFILE_ASSIST_MAX_REQUESTS_PER_HOUR` are all set ([ADR 0028](decisions/0028-professional-profile-stage.md)). The variable names are kept so existing deployments need no change. A partial set fails startup of the center, and its actions report `assist_not_configured`.

**Open:** model identifiers and fallbacks (DEC-034), and inference token, money, and rate limits beyond the per-process hourly limit (DEC-035). Production use stays blocked by DEC-021 and DEC-022.

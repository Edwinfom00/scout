# 0047: Workspace settings, account photo and cover image

Status: **Accepted**
Date: 2026-12-14

## Context

After activation the user had no place to change what they chose during onboarding, except the tool connection modal on the overview ([ADR 0046](0046-interim-workspace-overview.md)). On 2026-12-14 the user asked for a LinkedIn-style settings page that shows every onboarding choice and lets the user change it, opened from the overview profile card and the account menu, with a profile photo and cover image uploaded through UploadThing.

UploadThing's free plan refuses private files ([ADR 0036](0036-public-resume-pdf-storage.md)), and the router from [ADR 0032](0032-uploadthing-setup-and-file-storage-port.md) was still empty.

## Decision

| Concern | Choice |
|---|---|
| Route | `/settings` in the workspace route group, behind the completed-onboarding gate. `?edit=<stage>` opens one stage editor directly; unknown values are ignored |
| Module | New presentation module `src/modules/settings/`: it owns no table and calls only the owner modules' server actions and validators. `getSettings` reads the signed-in account (Identity) and `getOnboardingSettings`, a variant of the onboarding overview without the redirect for activated agents |
| Layout | LinkedIn-style: a header card (cover, photo, name, headline, current role, location, email, actions), then one card per part (about, experience, education, skills, projects, languages, certifications, career objectives, where you want to work, connected tools, master resume), and a right column (agent, AI processing, documents, activation). A compact bar with the name and actions sticks under the top bar once the header scrolls away |
| Editing | Every part opens its own dialog on the shared `EntryDialog` (moved from Onboarding to `src/components/shared/entry-dialog.tsx`). Experience, education, project, and certification entries each have a pencil and an add button; about, skills, and languages have list dialogs; places has a light dialog with place search. Each save patches the current confirmed facts and calls `confirmProfessionalProfile` or `confirmGeographyStage`, so the server validates and versions as before. Career objectives, connected tools, the resume, the agent, and AI processing still open their onboarding stage editor inside a dialog until their own forms exist |
| Header | Cover image, profile photo, name, profile headline, current role, location, and email. The name dialog edits first and last name, joined into the Better Auth `user.name` by Identity's `renameAccount` action |
| Account media storage | New nullable `user.cover_image` (migration `0028`); the photo stays in `user.image`. `getSignedInAccountOrRedirect` now reads name, photo, and cover from the database, request-cached, so changes appear without waiting for the session cookie cache |
| Upload routes | Identity owns `accountAvatar` (image, 4 MB) and `accountCover` (image, 8 MB), composed into `uploadRouter`. They use the new `publicUploadRoute`, which keeps the app default ACL (public on the free plan) and the signed-in authorizer. `onUploadComplete` writes the stored URL on the server from the callback, never from client input, then deletes the previous file only when its URL is an UploadThing file URL (`*.ufs.sh/f/<key>` or `utfs.io/f/<key>`), so provider avatars are never touched |
| Entry points | The overview profile card links to `/settings`, the search focus card to `?edit=career_objectives`, and the agent card to `?edit=persona`; all use a pointer cursor and hover state. The account menu has a Settings item |
| Localization | Copy under `settings`, `entryDialog`, `workspace.userButton.settings`, and `workspace.overview.sidebar` in English and French |

## Consequences

- Profile photos and cover images are publicly readable by URL. They are display images the user chose to show, unlike CVs; `privateUploadRoute` remains the default for documents.
- Editing the profile can invalidate the approved resume and policy as it does during onboarding. The agent stays activated, because the workspace gate checks activation only; re-evaluating readiness after edits is left to the agent lifecycle work.
- Other places that read `session.user.name` (for example the onboarding greeting) can show the previous name until the session cookie cache expires.

## Alternatives considered

- **A new settings form per stage.** Rejected: it would duplicate the stage validation, drafts, and actions.
- **Storing the client-reported URL through a server action.** Rejected: the upload callback is the trusted source of the stored file.

## Verification

`account-name.test.ts`, `account-media.test.ts`, `settings-profile.test.ts`, `profile-values.test.ts`, `places-values.test.ts`, `profile-skills.test.ts`, and the `publicUploadRoute` case in `upload-route.test.ts` cover name limits and splitting, the file key parser and its denial cases, the settings header mapping, and the authorizer on the public route. `npm run lint`, `npm run typecheck`, `npm run test` (1041 tests), and `npm run build` pass. Migration `0028` was generated and not applied. The page and uploads were not exercised in a signed-in browser.

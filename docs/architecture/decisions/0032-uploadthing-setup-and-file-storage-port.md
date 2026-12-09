# 0032: UploadThing setup and file storage port

Status: **Accepted**
Date: 2026-12-09

## Context

[ADR 0001](0001-validated-application-stack.md) chose UploadThing for CV and supporting-document uploads, and [ADR 0011](0011-provider-agnostic-integration-architecture.md) put it behind a port. UploadThing offers private files and regions only on paid plans. Until a paid plan with private access is configured and verified, uploads stay disabled ([external actions and documents](../integrations/external-actions-and-documents.md), INT-043). On 2026-12-09 the user asked to set up UploadThing with the libraries, the server part, and the shared, reusable pieces later work needs, and to stop there.

DEC-024 (plan, region, signed URL lifetime, callback verification) and DEC-025 (malware scanning and parser isolation) are Open. The CVs and Files module, pending artifacts, and reconciliation do not exist yet.

## Decision

| Concern | Choice |
|---|---|
| Packages | `uploadthing` and `@uploadthing/react`, pinned to exactly `7.7.4` and `7.3.3` |
| Environment | One optional variable, `UPLOADTHING_TOKEN`, validated in `src/lib/env.ts`: it must decode from base64 to an object with an `sk_` API key, an app id, and at least one region. `getUploadThingEnv()` returns `null` when it is unset |
| Storage port | `src/lib/uploadthing/file-storage.ts` declares `FileStorage` with `createSignedUrl(fileKey, lifetimeSeconds)` and `deleteFiles(fileKeys)`. It imports no SDK type. The caller passes the lifetime (1 to 604,800 seconds); there is no default, because DEC-024 is Open. Deletion takes 1 to 100 keys. Outcomes are results, never exceptions: `unconfigured`, `invalid_request`, `rejected`, or `unavailable` |
| Adapter | `src/lib/uploadthing/uploadthing-storage.ts` implements the port with `UTApi.generateSignedURL` (no network call) and `UTApi.deleteFiles`. Internal, URL-generation, and upload failures and non-UploadThing errors are `unavailable`; every other UploadThing error code, and a deletion that reports no success, is `rejected`. `getFileStorage()` in `src/lib/uploadthing/storage.ts` (server-only) fails closed with `unconfigured` when the token is unset |
| Test fake | `createInMemoryFileStorage()` holds known keys, records signed URLs and deletions, and can fail the next call |
| File routes | `src/lib/uploadthing/upload-route.ts` exports the `uploadRoute` builder and `privateUploadRoute(files, authorize)`. `withPrivateAcl` sets `acl: "private"` on every file type, and the file-type config type does not accept an `acl`. UploadThing rejects a per-route ACL unless the app allows ACL overrides, which is a paid-plan setting, so a route on a plan without private files fails instead of storing a public file. `authorizeUpload` throws a `FORBIDDEN` `UploadThingError` when the authorizer returns no owner, and passes only `ownerId` as metadata |
| Authorizer | `authorizeSignedInUploader` in `src/modules/identity/server/upload-authorizer.ts` resolves the Better Auth session from the upload request's headers through the new `getSessionForHeaders` query |
| Router and handler | Modules own their routes. They are composed in `src/app/api/uploadthing/file-router.ts` (`uploadRouter`, empty for now) and served at `/api/uploadthing` by `createUploadRouteHandler` in `src/lib/uploadthing/route-handler.ts`. The handler answers `503` with `uploads_unavailable` and `no-store` when the token is unset. Otherwise it builds the UploadThing handler once with the validated token, which verifies callback signatures with the token's API key |
| Client | `src/lib/uploadthing/components.ts` exports typed `UploadButton`, `UploadDropzone`, `useUploadThing`, and `uploadFiles`, all pointed at `/api/uploadthing`. `UploadRouterConfig` in `src/lib/uploadthing/upload-router-config.tsx` renders the SSR plugin after `connection()`; a page mounts it inside `Suspense` with `uploadRouter`, because `cacheComponents` keeps the root layout static |
| Styles | `src/app/globals.css` imports `uploadthing/tw/v4` and adds `@source` for `@uploadthing/react/dist` |
| Import boundary | Only `src/lib/uploadthing/`, `src/app/api/uploadthing/`, and module route files import `uploadthing` or `@uploadthing/*`. Modules read and delete stored files through the port |

## Consequences

- No route exists, so nothing can be uploaded yet. The first route belongs to the CVs and Files module and must create a pending artifact before upload and record the file in `onUploadComplete` ([external actions and documents](../integrations/external-actions-and-documents.md)).
- INT-043 is met by the provider refusing private ACLs on unsuitable plans. Verifying this against a real account waits for DEC-024.
- The region, signed URL lifetime, and plan stay Open (DEC-024). Scanning and parser isolation stay Open (DEC-025).
- `uploadthing` 7.7.4 depends on `effect` and `@effect/platform` versions with published advisories (`npm audit`). npm offers no fix without downgrading `uploadthing` to 6.x. Revisit when UploadThing ships an update.

## Alternatives considered

- **Mounting the SSR plugin in the root layout.** Rejected: it would make every page dynamic under `cacheComponents`.
- **The router in `src/lib/uploadthing/`.** Rejected: it would make shared code import feature modules.
- **`UTApi.getSignedURL`.** Not used: it calls the network and the docs prefer `generateSignedURL`.
- **Throwing SDK errors to callers.** Rejected: storage failure is an expected outcome, as for the dispatch port ([ADR 0031](0031-trigger-dev-setup-and-dispatch-port.md)).

## Verification

`file-storage.test.ts`, `uploadthing-storage.test.ts` (with `UTApi` replaced), `upload-route.test.ts`, and `route-handler.test.ts` cover input bounds, the unconfigured fail-closed paths, error classification, the private ACL on every file type, denial of an upload without an owner, and the `503` handler. `env.test.ts` covers the token. `npm run lint`, `npm run typecheck`, `npm run test`, and `npm run build` pass. No UploadThing account was contacted.

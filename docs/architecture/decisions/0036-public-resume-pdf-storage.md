# 0036: Public resume PDF storage

Status: **Accepted**
Date: 2026-12-09

## Context

[ADR 0033](0033-validated-resume-stage-backend.md) stored rendered resume PDFs with `acl: "private"`. On 2026-12-09 the configured UploadThing app refused every resume upload with `Private files are not allowed for free apps. Upgrade your app to a paid tier to enable private files.`, so no resume could be saved or approved. The user chose to store resume PDFs with the app's default public ACL in every environment rather than upgrade the plan.

## Decision

| Concern | Choice |
|---|---|
| Upload | `FileStorage.uploadFile` (renamed from `uploadPrivateFile`) calls `UTApi.uploadFiles` with attachment disposition and no ACL override, so the file takes the app default ACL (public read on the free tier) |
| Download | Unchanged: the file key is never exposed to the client, and downloads are signed URLs whose lifetime comes from `RESUME_DOWNLOAD_URL_SECONDS`. Signed URLs were verified to serve a public file |
| Refusal | An `UPLOAD_FAILED` answer to an upload fails the render with `storage_failed` instead of retrying; a thrown network error or an UploadThing server error stays retryable |
| Scope | Rendered resume PDFs only. `privateUploadRoute` ([ADR 0032](0032-uploadthing-setup-and-file-storage-port.md)) still forces a private ACL on client uploads |

## Consequences

- A resume PDF, which holds the holder's name, contact details, and work history, can be opened by anyone who obtains its file URL. Keys are unguessable and never sent to the client, but a public URL leaked from a signed download or the provider dashboard is not revocable by expiry.
- Restoring private storage needs a paid UploadThing app or another provider (DEC-024 stays Open); it is a one-line ACL change plus a new decision record. Files already stored stay public until they are re-uploaded or deleted.

## Verification

`uploadthing-storage.test.ts` asserts the upload options without an ACL and the refusal classification. A real upload to the configured app without an ACL succeeded, a signed URL served it with attachment disposition, and the probe file was deleted.

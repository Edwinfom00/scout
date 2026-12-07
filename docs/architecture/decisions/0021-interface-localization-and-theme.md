# 0021: Interface localization and theme preference

Status: **Accepted**
Date: 2026-12-07

## Context

The user asked for a language switcher and a theme switcher on the auth screens, and for the auth field panel to follow the light or dark theme. DEC-027 left launch and interface languages **Open**, with English **Proposed**. ADR [0020](0020-authentication-ui-and-forms.md) kept auth copy as English constants in `constants/copy.ts` and drew the panel in fixed charcoal.

## Decision

Accepted by the user's request on 2026-12-07:

| Concern | Choice |
|---|---|
| Interface languages | English (default) and French. This accepts DEC-027 for interface localization only; agent conversation languages stay **Open** |
| Library | `next-intl` 4 with locale routing. `src/i18n/routing.ts` owns locales; `src/i18n/request.ts` reads the locale from `next/root-params`, so pages keep static shells under Cache Components |
| URLs | `localePrefix: "as-needed"`: English paths are unprefixed (`/sign-in`), French paths use `/fr`. `src/proxy.ts` negotiates from the `NEXT_LOCALE` cookie, then `Accept-Language`, and skips `/api`, `/_next`, and files |
| Routes | Every page and the root layout live under `src/app/[locale]/`; `/api/auth` stays outside. In-app links, `useRouter`, and `redirect` come from `@/i18n/navigation` |
| Messages | `src/i18n/messages/{en,fr}.json`, typed from `en.json` through `AppConfig`. A test requires French to have every English key and the same placeholders |
| Expected errors | Validators and `AuthResult` carry message keys from `constants/messages.ts`; `AuthFormMessage` and `AuthFieldError` translate them. Limits reach messages as ICU arguments from `AUTH_MESSAGE_VALUES` |
| OAuth callbacks | `useSocialSignIn` passes locale-aware `callbackURL` and `errorCallbackURL` |
| Theme | Light, dark, or system, stored in `localStorage` (`scout-theme`). An inline script in the root layout sets the `dark` class before first paint, following the Next.js flash-prevention guide; `useTheme` reads it with `useSyncExternalStore`. No `next-themes`: it renders its script from a client component, which React 19 warns about |
| Switchers | `LocaleSwitcher` and `ThemeSwitcher` in `src/components/shared/`, shown in the auth header |
| Field panel | Built from theme tokens: `bg-muted` surface with `foreground` linework. Light mode shows dark chips on a light panel; dark mode keeps the charcoal look of ADR 0020 |

## Consequences

- Adding a language means adding it to `routing.locales` and a complete message file; the parity test fails until every key exists.
- Switching language changes the root layout, so it is a full page load.
- Switching language drops query parameters such as `?status=password-reset`.
- Emails remain English; localized templates need their own decision.

## Alternatives considered

- Cookie-only locale without routing: reading cookies in the root layout makes every route dynamic under Cache Components.
- `next-themes`: rejected for the client-rendered script warning above.

## Verification

`npm run lint`, `npm run typecheck`, `npm run test` (including `src/i18n/__tests__/messages.test.ts`), and `npm run build` pass. Against a production build: `/sign-in`, `/sign-up`, `/sign-in/code`, `/forgot-password`, and `/fr/sign-in` answer 200; `/en/sign-in` redirects to `/sign-in`; `/sign-in` redirects to `/fr/sign-in` with a French `Accept-Language` or a `NEXT_LOCALE=fr` cookie; `/api/auth/ok` and `/favicon.ico` answer 200. Screenshots confirmed the panel in light and dark themes and French copy throughout.

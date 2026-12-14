import "server-only";
import { cache } from "react";
import { getLocale } from "next-intl/server";
import { headers } from "next/headers";
import { redirect } from "@/i18n/navigation";
import { renderAvatar } from "@/lib/avatars";
import type { SignedInAccount } from "@/modules/identity/@types";
import { ACCOUNT_AVATAR_STYLE } from "@/modules/identity/constants/agent";
import { AUTH_ROUTES } from "@/modules/identity/constants/routes";
import { findAccount } from "@/modules/identity/server/account-repository";
import { getAuth } from "@/modules/identity/server/auth";

export function getSessionForHeaders(requestHeaders: Headers) {
  return getAuth().api.getSession({ headers: requestHeaders });
}

export async function getCurrentSession() {
  return getSessionForHeaders(await headers());
}

export async function redirectIfAuthenticated() {
  const session = await getCurrentSession();
  if (session)
    redirect({ href: AUTH_ROUTES.afterSignIn, locale: await getLocale() });
}

export class UnauthenticatedError extends Error {
  constructor() {
    super("Authentication required");
    this.name = "UnauthenticatedError";
  }
}

export async function requireSession() {
  const session = await getCurrentSession();

  if (!session) {
    throw new UnauthenticatedError();
  }

  return session;
}

export const getSignedInAccountOrRedirect = cache(async function getSignedInAccountOrRedirect(): Promise<SignedInAccount> {
  const session = await getCurrentSession();

  if (!session) {
    return redirect({ href: AUTH_ROUTES.signIn, locale: await getLocale() });
  }

  const { id } = session.user;
  const stored = await findAccount(id);
  const { name, email, image, coverImage } = stored ?? { ...session.user, coverImage: null };
  const generatedAvatar = renderAvatar({ seed: id, style: ACCOUNT_AVATAR_STYLE }).dataUri;
  return { name, email, image: image ?? null, coverImage, generatedAvatar };
});

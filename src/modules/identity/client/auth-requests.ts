import type { AuthSocialProvider } from "@/modules/identity/constants/auth";
import { AUTH_ERROR_MESSAGES } from "@/modules/identity/constants/copy";
import { AUTH_ROUTES } from "@/modules/identity/constants/routes";
import { authClient } from "./auth-client";
import { runAuthRequest } from "./auth-errors";

export function signInWithPassword(email: string, password: string) {
  return runAuthRequest(() => authClient.signIn.email({ email, password }));
}

export function signInWithProvider(provider: AuthSocialProvider) {
  return runAuthRequest(
    () =>
      authClient.signIn.social({
        provider,
        callbackURL: AUTH_ROUTES.afterSignIn,
        errorCallbackURL: AUTH_ROUTES.signIn,
      }),
    AUTH_ERROR_MESSAGES.socialSignInFailed,
  );
}

export function sendSignInCode(email: string) {
  return runAuthRequest(() =>
    authClient.emailOtp.sendVerificationOtp({ email, type: "sign-in" }),
  );
}

export function signInWithCode(email: string, otp: string, name?: string) {
  return runAuthRequest(() => authClient.signIn.emailOtp({ email, otp, name }));
}

export function sendPasswordResetCode(email: string) {
  return runAuthRequest(() =>
    authClient.emailOtp.requestPasswordReset({ email }),
  );
}

export function resetPasswordWithCode(
  email: string,
  otp: string,
  password: string,
) {
  return runAuthRequest(() =>
    authClient.emailOtp.resetPassword({ email, otp, password }),
  );
}

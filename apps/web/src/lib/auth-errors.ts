import { ApiError } from "./api";
import type { TranslationDictionary } from "./i18n";

/** A message in the user's language for a failed account request. */
export function describeAuthError(
  error: unknown,
  t: TranslationDictionary,
): string {
  if (error instanceof ApiError) {
    switch (error.code) {
      case "RATE_LIMITED":
        return t.auth.tooManyRequests;
      case "EMAIL_NOT_VERIFIED":
        return t.auth.emailNotVerified;
      case "INVALID_CREDENTIALS":
        return t.auth.invalidCredentials;
      case "EMAIL_DELIVERY_FAILED":
        return t.auth.deliveryFailed;
      default:
        break;
    }
    if (error.status >= 500) return t.auth.genericError;
    return error.message || t.auth.genericError;
  }
  return t.auth.genericError;
}

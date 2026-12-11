import { useQuery } from "@tanstack/react-query";
import { fetchMe, type PublicUser } from "./api";

const HAS_ACCOUNT_KEY = "lifecost-has-account";

/** True once this browser has created an account or signed in. */
export function hasAccountBefore(): boolean {
  try {
    return window.localStorage.getItem(HAS_ACCOUNT_KEY) === "1";
  } catch {
    return false;
  }
}

export function rememberHasAccount(): void {
  try {
    window.localStorage.setItem(HAS_ACCOUNT_KEY, "1");
  } catch {
    // Storage can be unavailable (private mode); the flow still works.
  }
}

/**
 * Where the profile icon leads: the account page when signed in, otherwise
 * the register page the first time and the sign-in page after that.
 */
export function accountEntryPath(
  user: PublicUser | null,
): "/account" | "/login" | "/register" {
  if (user) return "/account";
  return hasAccountBefore() ? "/login" : "/register";
}

export interface AuthState {
  user: PublicUser | null;
  /** True only while the first check of the session is still running. */
  isLoading: boolean;
}

/** Current session, shared by the header and the account pages. */
export function useAuth(): AuthState {
  const me = useQuery({
    queryKey: ["me"],
    queryFn: fetchMe,
    retry: false,
    staleTime: 60_000,
  });
  // After a failed re-check (for example the 401 after signing out) react-query
  // keeps the previous data, so an error must count as "not signed in".
  if (me.isError) return { user: null, isLoading: false };
  return { user: me.data?.user ?? null, isLoading: me.isPending };
}

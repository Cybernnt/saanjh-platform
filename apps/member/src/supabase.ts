import { Capacitor } from "@capacitor/core";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabasePublishableKey) {
  throw new Error("Supabase environment variables are missing.");
}

export function isNativePlatform() {
  return Capacitor.getPlatform() !== "web";
}

export function getSupabaseRedirectUrl() {
  if (Capacitor.getPlatform() === "android") {
    return "saanjh://auth/callback";
  }

  if (import.meta.env.VITE_SUPABASE_REDIRECT_URL) {
    return import.meta.env.VITE_SUPABASE_REDIRECT_URL;
  }

  return window.location.origin;
}

export function readSupabaseAuthCallback(url: string) {
  const callbackUrl = url.trim();

  if (!callbackUrl) {
    return null;
  }

  let parsedUrl: URL;
  let redirectUrl: URL;

  try {
    parsedUrl = new URL(callbackUrl);
    redirectUrl = new URL(getSupabaseRedirectUrl());
  } catch {
    return null;
  }

  const matchesRedirect =
    parsedUrl.protocol === redirectUrl.protocol &&
    parsedUrl.hostname === redirectUrl.hostname &&
    parsedUrl.pathname === redirectUrl.pathname;

  if (!matchesRedirect) {
    return null;
  }

  const hashParams = new URLSearchParams(parsedUrl.hash.replace(/^#/, ""));
  const searchParams = parsedUrl.searchParams;
  const accessToken = hashParams.get("access_token") ?? searchParams.get("access_token");
  const refreshToken =
    hashParams.get("refresh_token") ?? searchParams.get("refresh_token");
  const authCode = searchParams.get("code") ?? hashParams.get("code");

  if (authCode) {
    return {
      authCode,
      type: "pkce" as const,
    };
  }

  if (accessToken && refreshToken) {
    return {
      accessToken,
      refreshToken,
      type: "session" as const,
    };
  }

  return null;
}

export const supabase = createClient(supabaseUrl, supabasePublishableKey, {
  auth: {
    detectSessionInUrl: true,
    flowType: "pkce",
    persistSession: true,
  },
});

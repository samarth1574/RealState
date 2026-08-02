import { useCurrentUser } from "@/hooks/queries/useCurrentUser";
import { useAuth } from "@clerk/expo";
import { Redirect, Slot } from "expo-router";

export default function RootLayout() {
  const { isSignedIn, isLoaded } = useAuth();

  // Provisions the caller's row on first sign-in and caches their admin flag.
  // The query is `enabled` only when signed in, so it never fires for a
  // signed-out visitor about to be redirected away.
  useCurrentUser();

  if (!isLoaded) return null;
  if (!isSignedIn) return <Redirect href="/sign-in" />;

  return <Slot />;
}

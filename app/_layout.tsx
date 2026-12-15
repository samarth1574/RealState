import { ClerkSupabaseBridge } from "@/components/ClerkSupabaseBridge";
import { persistOptions, queryClient } from "@/lib/queryClient";
import { useTheme } from "@/lib/theme";
import { useThemeStore } from "@/store/themeStore";
import { ClerkProvider } from "@clerk/expo";
import { tokenCache } from "@clerk/expo/token-cache";
import { focusManager, onlineManager } from "@tanstack/react-query";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { Slot } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { AppState, AppStateStatus, Platform } from "react-native";
import "../global.css";

/** Fails fast at import time, and returns a `string` rather than `string | undefined`. */
function requirePublishableKey(): string {
  const key = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY;
  if (!key) {
    throw new Error("Add your Clerk Publishable Key to the .env file");
  }
  return key;
}

const publishableKey = requirePublishableKey();

onlineManager.setOnline(true);

/**
 * React Native has no window focus event, so TanStack Query's focus signal is
 * driven from AppState instead: returning to the foreground refetches stale
 * queries. The subscription is removed on unmount — an `AppState` listener that
 * outlives its component is one of the easiest leaks to introduce here, since
 * it retains the whole closure for the life of the process.
 */
function useAppStateFocus() {
  useEffect(() => {
    if (Platform.OS === "web") return;

    const onChange = (status: AppStateStatus) => {
      focusManager.setFocused(status === "active");
    };

    const subscription = AppState.addEventListener("change", onChange);
    return () => subscription.remove();
  }, []);
}

export default function RootLayout() {
  useAppStateFocus();

  const hydrateTheme = useThemeStore((s) => s.hydrate);
  const isThemeHydrated = useThemeStore((s) => s.isHydrated);

  useEffect(() => {
    hydrateTheme();
  }, [hydrateTheme]);

  // Holding the splash until the stored preference is read avoids a flash of
  // the wrong theme on cold start — the app would otherwise paint in the system
  // scheme for a frame before switching to the user's choice.
  if (!isThemeHydrated) return null;

  return (
    <ClerkProvider publishableKey={publishableKey} tokenCache={tokenCache}>
      <ClerkSupabaseBridge>
        <PersistQueryClientProvider
          client={queryClient}
          persistOptions={persistOptions}
        >
          <ThemedStatusBar />
          <Slot />
        </PersistQueryClientProvider>
      </ClerkSupabaseBridge>
    </ClerkProvider>
  );
}

/** Keeps the status bar legible against whichever background is behind it. */
function ThemedStatusBar() {
  const { isDark } = useTheme();

  // On web the colour tokens are CSS variables switched by a `dark` class on
  // <html> (`darkMode: "class"`), which NativeWind doesn't set there. Without
  // this, a dark-mode OS gets dark prop colours (icons, tab bar) over light
  // backgrounds.
  useEffect(() => {
    if (Platform.OS !== "web") return;
    document.documentElement.classList.toggle("dark", isDark);
  }, [isDark]);

  return <StatusBar style={isDark ? "light" : "dark"} />;
}

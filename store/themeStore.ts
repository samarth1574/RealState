import AsyncStorage from "@react-native-async-storage/async-storage";
import { colorScheme } from "nativewind";
import { create } from "zustand";

export type ThemePreference = "system" | "light" | "dark";

const STORAGE_KEY = "NESTARA_THEME_PREFERENCE";

interface ThemeState {
  preference: ThemePreference;
  /** False until the stored preference has been read back from disk. */
  isHydrated: boolean;
  setPreference: (value: ThemePreference) => void;
  hydrate: () => Promise<void>;
}

function isThemePreference(value: unknown): value is ThemePreference {
  return value === "system" || value === "light" || value === "dark";
}

export const useThemeStore = create<ThemeState>((set) => ({
  preference: "system",
  isHydrated: false,

  setPreference: (value) => {
    set({ preference: value });
    // Drive NativeWind directly. `colorScheme.set("system")` hands control back
    // to the OS setting, so following the device is a real state rather than a
    // snapshot of whatever the device happened to be at the time.
    colorScheme.set(value);
    // Fire-and-forget: the UI has already switched, and a failed write only
    // means the choice doesn't survive a restart.
    AsyncStorage.setItem(STORAGE_KEY, value).catch(() => {});
  },

  hydrate: async () => {
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      if (isThemePreference(stored)) {
        colorScheme.set(stored);
        set({ preference: stored, isHydrated: true });
        return;
      }
    } catch {
      // Fall through to the default.
    }
    colorScheme.set("system");
    set({ preference: "system", isHydrated: true });
  },
}));

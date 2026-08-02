import { useColorScheme } from "nativewind";
import { useMemo } from "react";

/**
 * The imperative half of the theme.
 *
 * Tailwind classes cover anything rendered as a style, but a large share of
 * this UI passes colour as a *prop* — `<Ionicons color>`, `<ActivityIndicator
 * color>`, `shadowColor`, `placeholderTextColor`. Those never see a `dark:`
 * variant, which is why the app had 70 hardcoded hex literals scattered across
 * the screens. They read from here instead.
 *
 * These values mirror the CSS variables in global.css. Change one, change both.
 */
export interface Palette {
  brand: string;
  brandStrong: string;
  brandSubtle: string;
  brandOn: string;
  accent: string;
  canvas: string;
  surface: string;
  surfaceSunken: string;
  content: string;
  contentMuted: string;
  contentFaint: string;
  line: string;
  danger: string;
  success: string;
  /** Shadows need to be near-invisible on dark surfaces, not merely darker. */
  shadow: string;
  shadowOpacity: number;
}

export const lightPalette: Palette = {
  brand: "#4F46E5",
  brandStrong: "#4338CA",
  brandSubtle: "#EEF2FF",
  brandOn: "#FFFFFF",
  accent: "#7C3AED",
  canvas: "#F8FAFC",
  surface: "#FFFFFF",
  surfaceSunken: "#F1F5F9",
  content: "#0F172A",
  contentMuted: "#64748B",
  contentFaint: "#CBD5E1",
  line: "#E2E8F0",
  danger: "#EF4444",
  success: "#16A34A",
  shadow: "#0F172A",
  shadowOpacity: 0.06,
};

export const darkPalette: Palette = {
  brand: "#818CF8",
  brandStrong: "#A5B4FC",
  brandSubtle: "#1E1B4B",
  brandOn: "#0F172A",
  accent: "#A78BFA",
  canvas: "#0F172A",
  surface: "#1E293B",
  surfaceSunken: "#334155",
  content: "#F8FAFC",
  contentMuted: "#94A3B8",
  contentFaint: "#64748B",
  line: "#334155",
  danger: "#F87171",
  success: "#4ADE80",
  // A drop shadow on a dark surface reads as grime rather than elevation.
  // Depth in dark mode comes from the surface step, so this stays subtle.
  shadow: "#000000",
  shadowOpacity: 0.4,
};

/** Current palette plus a convenience flag. */
export function useTheme() {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";

  return useMemo(
    () => ({
      isDark,
      colors: isDark ? darkPalette : lightPalette,
    }),
    [isDark]
  );
}

/**
 * The card elevation used across listings.
 *
 * Centralised because the same six-line `style={{ shadowColor... }}` block was
 * duplicated in seven places, each with its own hardcoded black.
 */
export function cardShadow(colors: Palette, elevation: number = 3) {
  return {
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: elevation > 2 ? 2 : 1 },
    shadowOpacity: colors.shadowOpacity,
    shadowRadius: elevation > 2 ? 12 : 6,
    elevation,
  };
}

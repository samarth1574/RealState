import { useTheme } from "@/lib/theme";
import { ThemePreference, useThemeStore } from "@/store/themeStore";
import { Ionicons } from "@expo/vector-icons";
import { Text, TouchableOpacity, View } from "react-native";

const OPTIONS: {
  value: ThemePreference;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  { value: "system", label: "System", icon: "phone-portrait-outline" },
  { value: "light", label: "Light", icon: "sunny-outline" },
  { value: "dark", label: "Dark", icon: "moon-outline" },
];

/**
 * Segmented System / Light / Dark control.
 *
 * "System" is a real option rather than a one-off read of the OS setting, so
 * the app keeps following the device when it flips at sunset.
 */
export default function ThemeToggle() {
  const { colors } = useTheme();
  const preference = useThemeStore((s) => s.preference);
  const setPreference = useThemeStore((s) => s.setPreference);

  return (
    <View>
      <Text className="text-sm font-semibold text-content-muted mb-2 px-1">
        Appearance
      </Text>

      <View className="flex-row bg-surface-sunken rounded-2xl p-1 gap-1">
        {OPTIONS.map((option) => {
          const isActive = preference === option.value;

          return (
            <TouchableOpacity
              key={option.value}
              onPress={() => setPreference(option.value)}
              accessibilityRole="button"
              accessibilityState={{ selected: isActive }}
              accessibilityLabel={`${option.label} theme`}
              className={`flex-1 flex-row items-center justify-center gap-1.5 py-2.5 rounded-xl ${
                isActive ? "bg-brand" : ""
              }`}
            >
              <Ionicons
                name={option.icon}
                size={15}
                color={isActive ? colors.brandOn : colors.contentMuted}
              />
              <Text
                className={`text-xs font-semibold ${
                  isActive ? "text-brand-on" : "text-content-muted"
                }`}
              >
                {option.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

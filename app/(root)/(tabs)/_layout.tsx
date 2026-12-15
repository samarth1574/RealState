import { useIsAdmin } from "@/hooks/queries/useCurrentUser";
import { useTheme } from "@/lib/theme";
import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { ComponentProps } from "react";
import { Platform } from "react-native";

type IconName = ComponentProps<typeof Ionicons>["name"];

/** Filled icon when the tab is active, outline otherwise. */
function tabIcon(active: IconName, inactive: IconName) {
  return function TabIcon({ color, focused, size }: { color: string; focused: boolean; size: number }) {
    return <Ionicons name={focused ? active : inactive} size={size} color={color} />;
  };
}

export default function TabsLayout() {
  const { colors } = useTheme();
  // Session-scoped, so it resets on sign-out. RLS is what actually enforces
  // admin writes — this only decides whether the tab is drawn.
  const isAdmin = useIsAdmin();

  // JS tabs rather than the experimental `NativeTabs`: the bar is pinned to the
  // bottom on every platform (NativeTabs draws it at the top on web), and each
  // screen is laid out *above* the bar, so no content scrolls under it. The bar
  // adds the bottom safe-area inset itself, which is why tab screens only pad
  // their top edge.
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.brand,
        tabBarInactiveTintColor: colors.contentMuted,
        tabBarLabelStyle: { fontSize: 11, fontWeight: "600" },
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.line,
          ...(Platform.OS === "web" && { height: 64, paddingTop: 6, paddingBottom: 8 }),
        },
        sceneStyle: { backgroundColor: colors.canvas },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: "Home", tabBarIcon: tabIcon("home", "home-outline") }}
      />
      <Tabs.Screen
        name="search"
        options={{ title: "Search", tabBarIcon: tabIcon("search", "search-outline") }}
      />
      <Tabs.Screen
        name="create"
        options={{
          title: "Add Property",
          tabBarIcon: tabIcon("add-circle", "add-circle-outline"),
          // Hidden (not unmounted from the route table) for non-admins, so a
          // deep link still resolves and the screen's own guard handles it.
          href: isAdmin ? undefined : null,
        }}
      />
      <Tabs.Screen
        name="saved"
        options={{ title: "Saved", tabBarIcon: tabIcon("heart", "heart-outline") }}
      />
      <Tabs.Screen
        name="profile"
        options={{ title: "Profile", tabBarIcon: tabIcon("person", "person-outline") }}
      />
    </Tabs>
  );
}

import ThemeToggle from "@/components/ThemeToggle";
import Wordmark from "@/components/Wordmark";
import { logAuthEvent } from "@/lib/authErrors";
import { clearQueryCache } from "@/lib/queryClient";
import { setClerkTokenGetter } from "@/lib/supabase";
import { useTheme } from "@/lib/theme";
import { useAuth, useUser } from "@clerk/expo";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Image,
  Linking,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Alert } from "@/lib/alert";
import { SafeAreaView } from "react-native-safe-area-context";

/** Update before shipping — placeholder so no personal address is embedded. */
const SUPPORT_EMAIL = "support@nestara.app";
const SUPPORT_MAILTO = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
  "Help & Support — Nestara"
)}`;

export default function ProfileScreen() {
  const { colors } = useTheme();
  const { user, isLoaded } = useUser();
  const { signOut } = useAuth();
  const router = useRouter();
  const [isUpdating, setIsUpdating] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const handleSignOut = async () => {
    if (isSigningOut) return;
    setIsSigningOut(true);
    try {
      // Order matters. Cancel in-flight requests and drop every cached row
      // *before* the session goes away, so nothing can be written back into the
      // cache by a response that lands mid-sign-out. Without this the next
      // person to sign in on the device rehydrates the previous user's saved
      // properties and admin flag straight out of AsyncStorage.
      await clearQueryCache();
      setClerkTokenGetter(null);
      await signOut();
      router.replace("/sign-in");
    } catch {
      logAuthEvent("sign-out failed");
      Alert.alert("Sign out failed", "Please try again.");
    } finally {
      setIsSigningOut(false);
    }
  };

  const handleUpdateProfileImage = async () => {
    try {
      const permissionResult =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permissionResult.granted) {
        Alert.alert(
          "Permission Required",
          "Please allow access to your photo library to update your profile picture."
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: "images",
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (result.canceled) return;

      setIsUpdating(true);

      // Read the picked file as a Blob rather than requesting `base64: true`
      // and building a data URL: the old path kept the raw base64 string, the
      // interpolated data URL and the decoded image alive simultaneously.
      const uri = result.assets[0].uri;
      const response = await fetch(uri);
      const blob = await response.blob();

      await user?.setProfileImage({ file: blob });

      Alert.alert("Success", "Profile picture updated successfully!");
    } catch {
      logAuthEvent("profile image update failed");
      Alert.alert(
        "Error",
        "Failed to update profile picture. Please try again."
      );
    } finally {
      setIsUpdating(false);
    }
  };

  if (!isLoaded || !user) {
    return (
      <SafeAreaView edges={["top"]} className="flex-1 bg-canvas items-center justify-center">
        <ActivityIndicator size="large" color={colors.brand} />
      </SafeAreaView>
    );
  }

  return (
    <ScrollView
      className="flex-1 bg-canvas"
      contentContainerStyle={{ paddingBottom: 32 }}
      showsVerticalScrollIndicator={false}
    >
      <SafeAreaView edges={["top"]}>
        {/* Brand */}
        <View className="px-6 pt-4">
          <Wordmark size="sm" />
        </View>

        {/* Avatar + Name */}
        <View className="items-center py-8">
          <View className="relative">
            <Image
              source={{ uri: user.imageUrl }}
              className="w-24 h-24 rounded-full mb-4"
            />
            <TouchableOpacity
              onPress={handleUpdateProfileImage}
              disabled={isUpdating}
              className="absolute bottom-3 right-0 bg-brand rounded-full p-2"
            >
              {isUpdating ? (
                <ActivityIndicator size="small" color={colors.brandOn} />
              ) : (
                <Ionicons name="camera" size={16} color={colors.brandOn} />
              )}
            </TouchableOpacity>
          </View>
          <Text className="text-xl font-bold text-content">
            {user.firstName} {user.lastName}
          </Text>
          <Text className="text-content-muted mt-1">
            {user.emailAddresses[0].emailAddress}
          </Text>
        </View>

        {/* Appearance */}
        <View className="px-6 mb-6">
          <ThemeToggle />
        </View>

        {/* Menu Items */}
        <View className="px-6 gap-2">
          <MenuItem
            icon="heart-outline"
            label="Saved Properties"
            onPress={() => router.push("/(root)/(tabs)/saved")}
          />
          <MenuItem
            icon="notifications-outline"
            label="Notifications"
            onPress={() =>
              Alert.alert("Coming Soon", "Notifications coming soon!")
            }
          />
          <MenuItem
            icon="settings-outline"
            label="Settings"
            onPress={() => Alert.alert("Coming Soon", "Settings coming soon!")}
          />
          <MenuItem
            icon="help-circle-outline"
            label="Help & Support"
            onPress={() => Linking.openURL(SUPPORT_MAILTO)}
          />
        </View>

        {/* Sign Out */}
        <View className="px-6 mt-8">
          <TouchableOpacity
            onPress={handleSignOut}
            disabled={isSigningOut}
            className="flex-row items-center justify-center gap-2 bg-danger-subtle py-4 rounded-2xl border border-danger/30"
            style={{ opacity: isSigningOut ? 0.6 : 1 }}
          >
            {isSigningOut ? (
              <ActivityIndicator size="small" color={colors.danger} />
            ) : (
              <>
                <Ionicons
                  name="log-out-outline"
                  size={20}
                  color={colors.danger}
                />
                <Text className="text-danger font-semibold text-base">
                  Sign Out
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </ScrollView>
  );
}

function MenuItem({
  icon,
  label,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress?: () => void;
}) {
  const { colors } = useTheme();

  return (
    <TouchableOpacity
      onPress={onPress}
      className="flex-row items-center gap-4 bg-surface border border-line px-4 py-4 rounded-2xl"
    >
      <Ionicons name={icon} size={22} color={colors.contentMuted} />
      <Text className="flex-1 text-content font-medium text-base">{label}</Text>
      <Ionicons name="chevron-forward" size={18} color={colors.contentFaint} />
    </TouchableOpacity>
  );
}

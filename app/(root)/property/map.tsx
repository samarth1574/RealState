import { useTheme } from "@/lib/theme";
import {
  buildGoogleMapsUrl,
  buildOsmEmbedUrl,
  MAP_ORIGIN_WHITELIST,
} from "@/lib/maps";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useMemo } from "react";
import { Linking, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { WebView } from "@/components/MapFrame";

export default function MapScreen() {
  const { colors } = useTheme();
  const { latitude, longitude, title, address } = useLocalSearchParams<{
    latitude: string;
    longitude: string;
    title: string;
    address: string;
  }>();
  const router = useRouter();

  const lat = parseFloat(latitude);
  const lng = parseFloat(longitude);

  const mapUrl = useMemo(
    () => buildOsmEmbedUrl(latitude, longitude, 0.001),
    [latitude, longitude]
  );

  return (
    <SafeAreaView className="flex-1 bg-surface">
      {/* Header */}
      <View className="flex-row items-center justify-between px-4 py-3 border-b border-line">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-9 h-9 items-center justify-center rounded-full bg-surface-sunken"
        >
          <Ionicons name="arrow-back" size={20} color={colors.content} />
        </TouchableOpacity>

        <View className="flex-1 mx-3">
          <Text
            className="text-content font-semibold text-sm"
            numberOfLines={1}
          >
            {title}
          </Text>
          <Text className="text-content-muted text-xs" numberOfLines={1}>
            {address}
          </Text>
        </View>

        {mapUrl && (
          <TouchableOpacity
            onPress={() => Linking.openURL(buildGoogleMapsUrl(lat, lng))}
            className="flex-row items-center gap-1 bg-brand-subtle px-3 py-2 rounded-full"
          >
            <Ionicons name="navigate-outline" size={14} color={colors.brand} />
            <Text className="text-brand text-xs font-semibold">
              Google Maps
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Full Screen Map */}
      {mapUrl ? (
        <WebView
          source={{ uri: mapUrl }}
          style={{ flex: 1 }}
          // The URL is built from route params, so the WebView is pinned to the
          // one origin it is ever meant to render and stripped of the file /
          // multi-window capabilities it has no use for.
          originWhitelist={MAP_ORIGIN_WHITELIST}
          allowFileAccess={false}
          allowFileAccessFromFileURLs={false}
          allowUniversalAccessFromFileURLs={false}
          setSupportMultipleWindows={false}
          thirdPartyCookiesEnabled={false}
          incognito
        />
      ) : (
        <View className="flex-1 items-center justify-center px-8">
          <Ionicons name="map-outline" size={44} color={colors.contentFaint} />
          <Text className="text-content-muted mt-4 text-center">
            No location available for this property.
          </Text>
        </View>
      )}
    </SafeAreaView>
  );
}

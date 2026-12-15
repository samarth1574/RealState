import { useTheme } from "@/lib/theme";
import { useIsAdmin } from "@/hooks/queries/useCurrentUser";
import { usePropertyDetail } from "@/hooks/queries/useProperties";
import {
  useDeleteProperty,
  useMarkPropertySold,
} from "@/hooks/queries/usePropertyMutations";
import { useSavedProperty } from "@/hooks/useSavedProperty";
import { buildOsmEmbedUrl, MAP_ORIGIN_WHITELIST } from "@/lib/maps";
import { formatPrice } from "@/lib/utils";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  Linking,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Alert } from "@/lib/alert";
import { Image } from "expo-image";
import ImageViewing from "@/components/ImageViewer";
import { SafeAreaView } from "react-native-safe-area-context";
import { WebView } from "@/components/MapFrame";

const { width } = Dimensions.get("window");
// Agent's WhatsApp number in international format, digits only (e.g. 9198XXXXXXXX).
// Set in .env.local; when it is missing, the Contact button explains instead of
// opening a chat with a number that doesn't exist.
const AGENT_WHATSAPP = (process.env.EXPO_PUBLIC_AGENT_WHATSAPP ?? "").replace(/\D/g, "");

export default function PropertyDetailScreen() {
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const isAdmin = useIsAdmin();

  const [activeIndex, setActiveIndex] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [imageViewerVisible, setImageViewerVisible] = useState(false);

  const {
    data: property,
    isPending,
    isError,
    refetch,
  } = usePropertyDetail(id ?? "");

  const { isSaved, saveLoading, toggleSave } = useSavedProperty(id ?? "");
  const deleteProperty = useDeleteProperty();
  const markSold = useMarkPropertySold();

  const handleDelete = () => {
    Alert.alert("Delete Property", "Are you sure?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () =>
          deleteProperty.mutate(id!, {
            onSuccess: () => router.replace("/(root)/(tabs)"),
            onError: () =>
              Alert.alert(
                "Delete failed",
                "You may not have permission to delete this property."
              ),
          }),
      },
    ]);
  };

  const handleMarkSold = () => {
    Alert.alert("Mark as Sold", "Are you sure?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Mark Sold",
        onPress: () =>
          markSold.mutate(id!, {
            onError: () =>
              Alert.alert(
                "Update failed",
                "You may not have permission to update this property."
              ),
          }),
      },
    ]);
  };

  const handleContact = async () => {
    if (!AGENT_WHATSAPP) {
      Alert.alert("Contact unavailable", "This listing has no agent contact set up yet.");
      return;
    }
    const message = `Hi! I'm interested in the property: ${property?.title}`;
    const url = `https://wa.me/${AGENT_WHATSAPP}?text=${encodeURIComponent(message)}`;
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert("Couldn't open WhatsApp", "Please try again, or contact the agent another way.");
    }
  };

  const onScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const index = Math.round(e.nativeEvent.contentOffset.x / width);
    setActiveIndex(index);
  }, []);

  // Memoised so `ImageViewing` isn't handed a brand-new array (and a fresh
  // decode of every full-size image) on each render of this screen.
  const viewerImages = useMemo(
    () => (property?.images ?? []).map((uri) => ({ uri })),
    [property?.images]
  );

  const mapUrl = useMemo(
    () => buildOsmEmbedUrl(property?.latitude, property?.longitude, 0.003),
    [property?.latitude, property?.longitude]
  );

  if (isPending) {
    return (
      <View className="flex-1 items-center justify-center bg-surface">
        <ActivityIndicator size="large" color={colors.brand} />
      </View>
    );
  }

  if (isError) {
    return (
      <View className="flex-1 items-center justify-center bg-surface px-8">
        <Text className="text-content-muted text-center">
          Couldn&apos;t load this property.
        </Text>
        <TouchableOpacity
          onPress={() => refetch()}
          className="mt-5 bg-brand px-6 py-3 rounded-2xl"
        >
          <Text className="text-brand-on font-semibold">Try again</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!property) {
    return (
      <View className="flex-1 items-center justify-center bg-surface">
        <Text className="text-content-muted">Property not found</Text>
      </View>
    );
  }

  const isLongDesc = (property.description?.length ?? 0) > 150;
  const displayDesc =
    expanded || !isLongDesc
      ? property.description
      : property.description?.slice(0, 150) + "...";

  return (
    <View className="flex-1 bg-surface">
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Image Carousel */}
        <View>
          <View style={{ opacity: property.is_sold ? 0.5 : 1 }}>
            <FlatList
              data={property.images}
              keyExtractor={(_, i) => i.toString()}
              renderItem={({ item }) => (
                <TouchableOpacity
                  onPress={() => setImageViewerVisible(true)}
                  activeOpacity={0.95}
                >
                  {/* These are full-bleed 300pt images. React Native's Image
                      keeps every decoded frame in its cache, so a six-photo
                      listing held all six at full size for as long as the
                      screen was mounted. expo-image bounds that and drops the
                      bitmap when the row is recycled. */}
                  <Image
                    source={item}
                    style={{ width, height: 300 }}
                    contentFit="cover"
                    recyclingKey={item}
                    cachePolicy="memory-disk"
                    transition={120}
                  />
                </TouchableOpacity>
              )}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onScroll={onScroll}
              scrollEventThrottle={16}
              initialNumToRender={1}
              maxToRenderPerBatch={2}
              windowSize={3}
              removeClippedSubviews
            />
          </View>

          {/* Image count badge */}
          {/* Overlays sit on a photograph, not on a themed surface, so these
              stay literal white in both themes — `text-brand-on` would flip to
              near-black in dark mode and vanish against the scrim. */}
          <View className="absolute bottom-3 right-4 bg-black/50 px-3 py-1 rounded-full">
            <Text className="text-white text-xs font-medium">
              {activeIndex + 1}/{property.images.length}
            </Text>
          </View>

          {/* Dot indicators */}
          {property.images.length > 1 && (
            <View className="absolute bottom-3 left-0 right-0 flex-row justify-center gap-1">
              {property.images.map((_, i) => (
                <View
                  key={i}
                  className={`h-1.5 rounded-full ${
                    i === activeIndex ? "w-4 bg-white" : "w-1.5 bg-white/50"
                  }`}
                />
              ))}
            </View>
          )}

          {/* Back + Save buttons */}
          <SafeAreaView className="absolute top-0 left-0 right-0">
            <View className="flex-row items-center justify-between px-4 pt-2">
              <TouchableOpacity
                onPress={() => router.back()}
                className="w-10 h-10 bg-white/95 rounded-full items-center justify-center"
                style={{ elevation: 3 }}
                accessibilityRole="button"
                accessibilityLabel="Go back"
              >
                <Ionicons name="arrow-back" size={20} color="#0F172A" />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={toggleSave}
                disabled={saveLoading}
                className="w-10 h-10 bg-white/95 rounded-full items-center justify-center"
                style={{ elevation: 3 }}
                accessibilityRole="button"
                accessibilityLabel={isSaved ? "Remove from saved" : "Save property"}
              >
                <Ionicons
                  name={isSaved ? "heart" : "heart-outline"}
                  size={20}
                  color={isSaved ? "#EF4444" : "#0F172A"}
                />
              </TouchableOpacity>
            </View>
          </SafeAreaView>
        </View>

        {/* Content */}
        <View
          className="px-5 pt-5 pb-8"
          style={{ opacity: property.is_sold ? 0.6 : 1 }}
        >
          {/* Badges */}
          <View className="flex-row gap-2 mb-3 flex-wrap">
            <View className="bg-brand-subtle px-3 py-1 rounded-full">
              <Text className="text-brand text-xs font-semibold capitalize">
                {property.type}
              </Text>
            </View>
            {property.is_featured && (
              <View className="bg-accent-subtle px-3 py-1 rounded-full">
                <Text className="text-accent text-xs font-semibold">
                  ⭐ Featured
                </Text>
              </View>
            )}
            {property.is_sold && (
              <View className="bg-danger-subtle px-3 py-1 rounded-full">
                <Text className="text-danger text-xs font-semibold">Sold</Text>
              </View>
            )}
          </View>

          {/* Title + Price */}
          <Text className="text-2xl font-bold text-content mb-1">
            {property.title}
          </Text>
          <Text className="text-brand text-xl font-bold mb-4">
            {formatPrice(property.price)}
          </Text>

          {/* Specs Row */}
          <View className="flex-row justify-between bg-canvas rounded-2xl p-4 mb-5">
            <SpecItem
              icon="bed-outline"
              label="Beds"
              value={`${property.bedrooms}`}
            />
            <SpecItem
              icon="water-outline"
              label="Baths"
              value={`${property.bathrooms}`}
            />
            <SpecItem
              icon="expand-outline"
              label="Area"
              value={`${property.area_sqft} ft²`}
            />
            <SpecItem icon="home-outline" label="Type" value={property.type} />
          </View>

          {/* Description */}
          <Text className="text-base font-bold text-content mb-2">
            Description
          </Text>
          <Text className="text-content-muted text-sm leading-6 mb-1">
            {displayDesc}
          </Text>
          {isLongDesc && (
            <TouchableOpacity onPress={() => setExpanded(!expanded)}>
              <Text className="text-brand text-sm font-medium mb-5">
                {expanded ? "Show less" : "Read more"}
              </Text>
            </TouchableOpacity>
          )}

          <View className="mb-5" />

          {/* Location */}
          <Text className="text-base font-bold text-content mb-2">
            Location
          </Text>
          <View className="flex-row items-center gap-2 mb-4">
            <Ionicons name="location-outline" size={16} color={colors.contentMuted} />
            <Text className="text-content-muted text-sm flex-1">
              {property.address}, {property.city}
            </Text>
          </View>

          {/* Map Preview */}
          {mapUrl && (
            <TouchableOpacity
              onPress={() =>
                router.push({
                  pathname: "/(root)/property/map",
                  params: {
                    latitude: property.latitude,
                    longitude: property.longitude,
                    title: property.title,
                    address: `${property.address}, ${property.city}`,
                  },
                })
              }
              activeOpacity={0.9}
              className="rounded-2xl overflow-hidden mb-6"
              style={{ height: 200 }}
            >
              <WebView
                source={{ uri: mapUrl }}
                style={{ flex: 1 }}
                scrollEnabled={false}
                pointerEvents="none"
                originWhitelist={MAP_ORIGIN_WHITELIST}
                allowsInlineMediaPlayback={false}
                allowFileAccess={false}
                allowFileAccessFromFileURLs={false}
                allowUniversalAccessFromFileURLs={false}
                setSupportMultipleWindows={false}
                thirdPartyCookiesEnabled={false}
                incognito
              />
              <View className="absolute bottom-3 right-3 bg-surface/90 px-3 py-1 rounded-full flex-row items-center gap-1">
                <Ionicons name="expand-outline" size={12} color={colors.content} />
                <Text className="text-content-muted text-xs font-medium">
                  Tap to expand
                </Text>
              </View>
            </TouchableOpacity>
          )}

          {/* Contact Button */}
          <TouchableOpacity
            onPress={handleContact}
            className="flex-row items-center justify-center gap-2 bg-brand py-4 rounded-2xl mb-4"
          >
            <Ionicons name="logo-whatsapp" size={20} color={colors.brandOn} />
            <Text className="text-brand-on font-bold text-base">
              Contact Agent
            </Text>
          </TouchableOpacity>

          {/* Admin Actions */}
          {isAdmin && (
            <View className="flex-row gap-3">
              {!property.is_sold && (
                <TouchableOpacity
                  onPress={handleMarkSold}
                  className="flex-1 flex-row items-center justify-center gap-2 bg-accent-subtle py-4 rounded-2xl border border-accent"
                >
                  <Ionicons
                    name="checkmark-circle-outline"
                    size={18}
                    color={colors.accent}
                  />
                  <Text className="text-accent font-semibold">
                    Mark Sold
                  </Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                onPress={handleDelete}
                className="flex-1 flex-row items-center justify-center gap-2 bg-danger-subtle py-4 rounded-2xl border border-danger"
              >
                <Ionicons name="trash-outline" size={18} color={colors.danger} />
                <Text className="text-danger font-semibold">Delete</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Image Viewer — only mounted while open, so the decoded full-size
          bitmaps are released as soon as it closes. */}
      {imageViewerVisible && (
        <ImageViewing
          images={viewerImages}
          imageIndex={activeIndex}
          visible
          onRequestClose={() => setImageViewerVisible(false)}
        />
      )}
    </View>
  );
}

function SpecItem({
  icon,
  label,
  value,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
}) {
  const { colors } = useTheme();
  return (
    <View className="items-center gap-1">
      <Ionicons name={icon} size={20} color={colors.brand} />
      <Text className="text-content font-bold text-sm">{value}</Text>
      <Text className="text-content-muted text-xs">{label}</Text>
    </View>
  );
}

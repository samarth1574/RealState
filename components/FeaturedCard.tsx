import { cardShadow, useTheme } from "@/lib/theme";
import {
  usePrefetchProperty,
  useSeedPropertyDetail,
} from "@/hooks/queries/useProperties";
import { formatPrice } from "@/lib/utils";
import { Property } from "@/types";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Image } from "expo-image";
import { memo, useCallback } from "react";
import { Text, TouchableOpacity, View } from "react-native";

function FeaturedCard({ property }: { property: Property }) {
  const { colors } = useTheme();
  const router = useRouter();
  const prefetchProperty = usePrefetchProperty();
  const seedPropertyDetail = useSeedPropertyDetail();

  // Warm the detail cache from the row we already hold, then refresh it in the
  // background — the detail screen usually opens with no spinner at all.
  const openDetail = useCallback(() => {
    seedPropertyDetail(property);
    prefetchProperty(property.id);
    router.push(`/(root)/property/${property.id}`);
  }, [property, prefetchProperty, seedPropertyDetail, router]);

  return (
    <TouchableOpacity
      onPress={openDetail}
      className="w-72 mr-4 rounded-3xl overflow-hidden bg-surface"
      style={{
        ...cardShadow(colors, 4),
        opacity: property.is_sold ? 0.5 : 1,
      }}
    >
      {/* Image */}
      <Image
        source={property.images[0]}
        style={{ width: "100%", height: 176 }}
        contentFit="cover"
        recyclingKey={property.id}
        cachePolicy="memory-disk"
        transition={150}
      />

      {/* Badge */}
      <View className="absolute top-3 left-3 bg-surface/90 px-3 py-1 rounded-full">
        <Text className="text-xs font-semibold text-brand capitalize">
          {property.type}
        </Text>
      </View>

      {property.is_sold && (
        <View className="absolute top-3 right-3 bg-danger px-3 py-1 rounded-full">
          <Text className="text-xs font-semibold text-brand-on">Sold</Text>
        </View>
      )}

      {/* Info */}
      <View className="p-4">
        <Text
          className="text-base font-bold text-content mb-1"
          numberOfLines={1}
        >
          {property.title}
        </Text>

        <View className="flex-row items-center gap-1 mb-3">
          <Ionicons name="location-outline" size={13} color={colors.contentMuted} />
          <Text className="text-xs text-content-muted" numberOfLines={1}>
            {property.address}, {property.city}
          </Text>
        </View>

        <View className="flex-row items-center justify-between">
          <Text className="text-brand font-bold text-base">
            {formatPrice(property.price)}
          </Text>
          <View className="flex-row items-center gap-3">
            <View className="flex-row items-center gap-1">
              <Ionicons name="bed-outline" size={13} color={colors.contentMuted} />
              <Text className="text-xs text-content-muted">{property.bedrooms}</Text>
            </View>
            <View className="flex-row items-center gap-1">
              <Ionicons name="water-outline" size={13} color={colors.contentMuted} />
              <Text className="text-xs text-content-muted">
                {property.bathrooms}
              </Text>
            </View>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

/**
 * Memoised: the home screen re-renders on every focus refetch, and without this
 * each of those renders rebuilt every off-screen card in the horizontal list.
 */
export default memo(FeaturedCard);

import { cardShadow, useTheme } from "@/lib/theme";
import {
  usePrefetchProperty,
  useSeedPropertyDetail,
} from "@/hooks/queries/useProperties";
import { useSavedProperty } from "@/hooks/useSavedProperty";
import { formatPrice } from "@/lib/utils";
import { Property } from "@/types";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Image } from "expo-image";
import { memo, useCallback } from "react";
import { Text, TouchableOpacity, View } from "react-native";

function PropertyCard({
  property,
  showSave = false,
}: {
  property: Property;
  showSave?: boolean;
}) {
  const { colors } = useTheme();
  const router = useRouter();
  const prefetchProperty = usePrefetchProperty();
  const seedPropertyDetail = useSeedPropertyDetail();

  // No fetch happens here any more: `useSavedProperty` reads the one shared
  // saved-ids query instead of issuing a request per card.
  const { isSaved, saveLoading, toggleSave } = useSavedProperty(property.id);

  const openDetail = useCallback(() => {
    seedPropertyDetail(property);
    prefetchProperty(property.id);
    router.push(`/(root)/property/${property.id}`);
  }, [property, prefetchProperty, seedPropertyDetail, router]);

  return (
    <TouchableOpacity
      onPress={openDetail}
      className="flex-row bg-surface rounded-2xl mb-4 overflow-hidden"
      style={{
        ...cardShadow(colors, 3),
        opacity: property.is_sold ? 0.5 : 1,
      }}
    >
      {/* Image — expo-image decodes lazily and keeps a bounded memory cache, so
          scrolling a long paged list doesn't accumulate decoded bitmaps.
          `recyclingKey` tells it to drop the old bitmap when FlatList reuses
          this row for a different property. */}
      <Image
        source={property.images[0]}
        style={{ width: 112, height: 112 }}
        contentFit="cover"
        recyclingKey={property.id}
        cachePolicy="memory-disk"
        transition={150}
      />

      {/* Info */}
      <View className="flex-1 p-3 justify-between">
        <View>
          <Text
            className="text-sm font-bold text-content mb-1"
            numberOfLines={1}
          >
            {property.title}
          </Text>
          <View className="flex-row items-center gap-1">
            <Ionicons name="location-outline" size={11} color={colors.contentMuted} />
            <Text className="text-xs text-content-muted" numberOfLines={1}>
              {property.city}
            </Text>
          </View>
        </View>

        <View className="flex-row items-center justify-between">
          <Text className="text-brand font-bold text-sm">
            {formatPrice(property.price)}
          </Text>
          {property.is_sold && (
            <View className="bg-danger-subtle px-2 py-0.5 rounded-full">
              <Text className="text-danger text-xs font-semibold">Sold</Text>
            </View>
          )}
          <View className="flex-row gap-3">
            <View className="flex-row items-center gap-1">
              <Ionicons name="bed-outline" size={11} color={colors.contentMuted} />
              <Text className="text-xs text-content-muted">
                {property.bedrooms} bd
              </Text>
            </View>
            <View className="flex-row items-center gap-1">
              <Ionicons name="expand-outline" size={11} color={colors.contentMuted} />
              <Text className="text-xs text-content-muted">
                {property.area_sqft} ft²
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* Save Button */}
      {showSave && (
        <TouchableOpacity
          onPress={toggleSave}
          disabled={saveLoading}
          className="w-10 items-center pt-3"
        >
          <Ionicons
            name={isSaved ? "heart" : "heart-outline"}
            size={18}
            color={isSaved ? colors.danger : colors.contentMuted}
          />
        </TouchableOpacity>
      )}
    </TouchableOpacity>
  );
}

/**
 * Memoised so a list-level refetch doesn't re-render every row. Rows are
 * compared by the fields the card actually draws.
 */
export default memo(PropertyCard, (prev, next) => {
  return (
    prev.property.id === next.property.id &&
    prev.property.is_sold === next.property.is_sold &&
    prev.property.price === next.property.price &&
    prev.property.title === next.property.title &&
    prev.showSave === next.showSave
  );
});

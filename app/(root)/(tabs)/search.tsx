import { cardShadow, useTheme } from "@/lib/theme";
import FilterModal from "@/components/FilterModal";
import ListFooter from "@/components/ListFooter";
import PropertyCard from "@/components/PropertyCard";
import { useInfinitePropertySearch } from "@/hooks/queries/useInfiniteProperties";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { formatPrice } from "@/lib/utils";
import { selectActiveFilterCount, useFilterStore } from "@/store/filterStore";
import { Ionicons } from "@expo/vector-icons";
import { useMemo } from "react";
import {
  ActivityIndicator,
  FlatList,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function SearchScreen() {
  const { colors } = useTheme();
  const search = useFilterStore((s) => s.search);
  const type = useFilterStore((s) => s.type);
  const bedrooms = useFilterStore((s) => s.bedrooms);
  const minPrice = useFilterStore((s) => s.minPrice);
  const maxPrice = useFilterStore((s) => s.maxPrice);
  const setSearch = useFilterStore((s) => s.setSearch);
  const setType = useFilterStore((s) => s.setType);
  const setBedrooms = useFilterStore((s) => s.setBedrooms);
  const setMinPrice = useFilterStore((s) => s.setMinPrice);
  const setMaxPrice = useFilterStore((s) => s.setMaxPrice);
  const openFilterModal = useFilterStore((s) => s.openFilterModal);
  const activeFilterCount = useFilterStore(selectActiveFilterCount);

  const debouncedSearch = useDebouncedValue(search);

  const filters = useMemo(
    () => ({
      search: debouncedSearch,
      type,
      bedrooms,
      minPrice,
      maxPrice,
    }),
    [debouncedSearch, type, bedrooms, minPrice, maxPrice]
  );

  const results = useInfinitePropertySearch(filters);

  const statusLabel = results.isError
    ? "Couldn't load results — tap to retry"
    : results.isPending
    ? "Searching..."
    : `${results.total} ${
        results.total === 1 ? "property" : "properties"
      } found`;

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-canvas">
      {/* Header */}
      <View className="px-5 pt-4 pb-3">
        <Text className="text-2xl font-bold text-content mb-4">
          Find Property
        </Text>

        {/* Search Bar + Filter Button */}
        <View className="flex-row items-center gap-3">
          <View
            className="flex-1 flex-row items-center bg-surface rounded-2xl px-4 gap-3"
            style={{
              ...cardShadow(colors, 2),
            }}
          >
            <Ionicons name="search-outline" size={18} color={colors.contentMuted} />
            <TextInput
              className="flex-1 py-3 text-content"
              placeholder="Search by title or city..."
              placeholderTextColor={colors.contentMuted}
              value={search}
              onChangeText={setSearch}
              autoCapitalize="none"
            />
            {search.length > 0 && (
              <TouchableOpacity onPress={() => setSearch("")}>
                <Ionicons name="close-circle" size={18} color={colors.contentMuted} />
              </TouchableOpacity>
            )}
          </View>

          {/* Filter Button */}
          <TouchableOpacity
            onPress={openFilterModal}
            className={`w-12 h-12 rounded-2xl items-center justify-center ${
              activeFilterCount > 0 ? "bg-brand" : "bg-surface"
            }`}
            style={{
              ...cardShadow(colors, 2),
            }}
          >
            <Ionicons
              name="options-outline"
              size={20}
              color={activeFilterCount > 0 ? "#fff" : colors.content}
            />
            {activeFilterCount > 0 && (
              <View className="absolute -top-1 -right-1 w-4 h-4 bg-danger rounded-full items-center justify-center">
                <Text className="text-brand-on text-[9px] font-bold">
                  {activeFilterCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* Active Filter Chips */}
        {activeFilterCount > 0 && (
          <View className="flex-row flex-wrap gap-2 mt-3">
            {type && (
              <View className="flex-row items-center bg-brand-subtle border border-brand rounded-full px-3 py-1 gap-1">
                <Text className="text-brand text-xs font-semibold capitalize">
                  {type}
                </Text>
                <TouchableOpacity onPress={() => setType(null)}>
                  <Ionicons name="close" size={12} color={colors.brand} />
                </TouchableOpacity>
              </View>
            )}
            {bedrooms !== null && (
              <View className="flex-row items-center bg-brand-subtle border border-brand rounded-full px-3 py-1 gap-1">
                <Ionicons name="bed-outline" size={11} color={colors.brand} />
                <Text className="text-brand text-xs font-semibold">
                  {bedrooms === 4
                    ? "4+ beds"
                    : `${bedrooms} bed${bedrooms > 1 ? "s" : ""}`}
                </Text>
                <TouchableOpacity onPress={() => setBedrooms(null)}>
                  <Ionicons name="close" size={12} color={colors.brand} />
                </TouchableOpacity>
              </View>
            )}
            {(minPrice !== null || maxPrice !== null) && (
              <View className="flex-row items-center bg-brand-subtle border border-brand rounded-full px-3 py-1 gap-1">
                <Text className="text-brand text-xs font-semibold">
                  {minPrice && maxPrice
                    ? `${formatPrice(minPrice)} – ${formatPrice(maxPrice)}`
                    : minPrice
                    ? `From ${formatPrice(minPrice)}`
                    : `Up to ${formatPrice(maxPrice!)}`}
                </Text>
                <TouchableOpacity
                  onPress={() => {
                    setMinPrice(null);
                    setMaxPrice(null);
                  }}
                >
                  <Ionicons name="close" size={12} color={colors.brand} />
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}
      </View>

      {/* Results */}
      <FlatList
        data={results.items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 20, paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => <PropertyCard property={item} />}
        onEndReached={results.loadMore}
        onEndReachedThreshold={0.5}
        removeClippedSubviews
        initialNumToRender={6}
        maxToRenderPerBatch={8}
        windowSize={9}
        ListHeaderComponent={
          <TouchableOpacity
            disabled={!results.isError}
            onPress={() => results.refetch()}
            activeOpacity={results.isError ? 0.6 : 1}
          >
            <Text
              className={`text-sm mb-4 ${
                results.isError ? "text-danger" : "text-content-muted"
              }`}
            >
              {statusLabel}
            </Text>
          </TouchableOpacity>
        }
        ListFooterComponent={
          <ListFooter
            isFetchingNextPage={results.isFetchingNextPage}
            hasNextPage={!!results.hasNextPage}
            isError={results.isError}
            onRetry={results.loadMore}
            itemCount={results.items.length}
          />
        }
        ListEmptyComponent={
          results.isPending ? (
            <ActivityIndicator size="large" color={colors.brand} className="py-20" />
          ) : (
            <View className="items-center py-20">
              <Ionicons name="search-outline" size={48} color={colors.contentFaint} />
              <Text className="text-content-muted mt-4 text-base">
                No properties found
              </Text>
              <Text className="text-content-faint text-sm mt-1">
                Try a different search or adjust filters
              </Text>
            </View>
          )
        }
      />

      {/* Self-contained: reads its own visibility from the filter store. */}
      <FilterModal />
    </SafeAreaView>
  );
}

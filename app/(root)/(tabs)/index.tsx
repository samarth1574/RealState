import Wordmark from "@/components/Wordmark";
import { cardShadow, useTheme } from "@/lib/theme";
import FeaturedCard from "@/components/FeaturedCard";
import ListFooter from "@/components/ListFooter";
import PropertyCard from "@/components/PropertyCard";
import { useInfiniteRecommended } from "@/hooks/queries/useInfiniteProperties";
import { useFeaturedProperties } from "@/hooks/queries/useProperties";
import { useRefetchOnFocus } from "@/hooks/useRefetchOnFocus";
import { useFilterStore } from "@/store/filterStore";
import { useUser } from "@clerk/expo";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useCallback } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export default function HomeScreen() {
  const { colors } = useTheme();
  const { user } = useUser();
  const router = useRouter();
  const openFilterModal = useFilterStore((s) => s.openFilterModal);

  const featured = useFeaturedProperties();
  const recommended = useInfiniteRecommended();

  const refetchFeatured = featured.refetch;
  const refetchRecommended = recommended.refetch;

  const refetchAll = useCallback(() => {
    refetchFeatured();
    refetchRecommended();
  }, [refetchFeatured, refetchRecommended]);

  useRefetchOnFocus(refetchAll);

  // Opening the sheet is now a store call, so the search screen no longer has
  // to translate a `?openFilters=true` route param back into local state.
  const openSearchWithFilters = useCallback(() => {
    openFilterModal();
    router.push("/(root)/(tabs)/search");
  }, [openFilterModal, router]);

  const isRefreshing = featured.isRefetching || recommended.isRefetching;
  const hasError = featured.isError || recommended.isError;

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-canvas">
      <FlatList
        data={recommended.items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={refetchAll} />
        }
        // Lazy loading: pages arrive as the user approaches the end of the
        // list instead of the whole table arriving on mount.
        onEndReached={recommended.loadMore}
        onEndReachedThreshold={0.5}
        removeClippedSubviews
        initialNumToRender={6}
        maxToRenderPerBatch={8}
        windowSize={9}
        ListHeaderComponent={
          <View>
            {/* Header */}
            <View className="flex-row items-center justify-between px-5 pt-4 pb-5">
              <Wordmark size="md" />
              <View className="items-end">
                <Text className="text-content-muted text-xs">{greeting()} 👋</Text>
                <Text className="text-content text-base font-bold">
                  {user?.firstName ?? "User"}
                </Text>
              </View>
            </View>

            {/* Search Bar */}
            <TouchableOpacity
              onPress={() => router.push("/(root)/(tabs)/search")}
              className="mx-5 mb-6 flex-row items-center bg-surface rounded-2xl px-4 py-3 gap-3"
              style={{
                ...cardShadow(colors, 2),
              }}
            >
              <Ionicons name="search-outline" size={18} color={colors.contentMuted} />
              <Text className="text-content-muted text-sm flex-1">
                Search properties, cities...
              </Text>
              <TouchableOpacity
                onPress={openSearchWithFilters}
                className="w-8 h-8 bg-brand rounded-xl items-center justify-center"
              >
                <Ionicons name="options-outline" size={15} color={colors.brandOn} />
              </TouchableOpacity>
            </TouchableOpacity>

            {hasError && (
              <TouchableOpacity
                onPress={refetchAll}
                className="mx-5 mb-5 bg-danger-subtle border border-danger rounded-2xl px-4 py-3"
              >
                <Text className="text-red-600 text-sm font-semibold">
                  Couldn&apos;t load properties
                </Text>
                <Text className="text-red-400 text-xs mt-0.5">
                  Tap to try again
                </Text>
              </TouchableOpacity>
            )}

            {/* Featured Section */}
            <View className="mb-6">
              <Text className="text-content text-lg font-bold px-5 mb-4">
                Featured
              </Text>

              {featured.isPending ? (
                <ActivityIndicator
                  size="small"
                  color={colors.brand}
                  className="py-10"
                />
              ) : (
                <FlatList
                  data={featured.data ?? []}
                  keyExtractor={(item) => item.id}
                  renderItem={({ item }) => <FeaturedCard property={item} />}
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ paddingHorizontal: 20 }}
                  initialNumToRender={3}
                />
              )}
            </View>

            {/* Recommended Header */}
            <Text className="text-content text-lg font-bold px-5 mb-4">
              Recommended
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <View className="px-5">
            <PropertyCard property={item} />
          </View>
        )}
        ListFooterComponent={
          <ListFooter
            isFetchingNextPage={recommended.isFetchingNextPage}
            hasNextPage={!!recommended.hasNextPage}
            isError={recommended.isError}
            onRetry={recommended.loadMore}
            itemCount={recommended.items.length}
          />
        }
        ListEmptyComponent={
          recommended.isPending ? (
            <ActivityIndicator size="small" color={colors.brand} className="py-10" />
          ) : (
            <View className="items-center py-10">
              <Text className="text-content-muted">No properties found</Text>
            </View>
          )
        }
      />
    </SafeAreaView>
  );
}

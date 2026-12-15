import { useTheme } from "@/lib/theme";
import PropertyCard from "@/components/PropertyCard";
import { useSavedList } from "@/hooks/queries/useSavedProperties";
import { useRefetchOnFocus } from "@/hooks/useRefetchOnFocus";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function SavedScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { data, isPending, isRefetching, isError, refetch } = useSavedList();

  useRefetchOnFocus(refetch);

  const saved = data ?? [];

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-canvas">
      {/* Header */}
      <View className="px-5 pt-4 pb-3">
        <Text className="text-2xl font-bold text-content">Saved</Text>
        {!isPending && !isError && (
          <Text className="text-sm text-content-muted mt-1">
            {saved.length} {saved.length === 1 ? "property" : "properties"} saved
          </Text>
        )}
      </View>

      {isPending ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={colors.brand} />
        </View>
      ) : isError ? (
        <View className="flex-1 items-center justify-center px-8">
          <Ionicons name="cloud-offline-outline" size={40} color={colors.contentFaint} />
          <Text className="text-content-muted mt-4 text-center">
            Couldn&apos;t load your saved properties.
          </Text>
          <TouchableOpacity
            onPress={() => refetch()}
            className="mt-5 bg-brand px-6 py-3 rounded-2xl"
          >
            <Text className="text-brand-on font-semibold">Try again</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={saved}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: 20, paddingBottom: 32 }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={isRefetching} onRefresh={refetch} />
          }
          renderItem={({ item }) => (
            <PropertyCard property={item.properties} showSave />
          )}
          ListEmptyComponent={
            <View className="flex-1 items-center justify-center py-24">
              <View className="w-20 h-20 bg-danger-subtle rounded-full items-center justify-center mb-4">
                <Ionicons name="heart-outline" size={36} color={colors.danger} />
              </View>
              <Text className="text-content text-lg font-bold mb-1">
                No saved properties
              </Text>
              <Text className="text-content-muted text-sm text-center px-8">
                Tap the heart icon on any property to save it here
              </Text>
              <TouchableOpacity
                onPress={() => router.push("/(root)/(tabs)/search")}
                className="mt-6 bg-brand px-6 py-3 rounded-2xl"
              >
                <Text className="text-brand-on font-semibold">
                  Browse Properties
                </Text>
              </TouchableOpacity>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

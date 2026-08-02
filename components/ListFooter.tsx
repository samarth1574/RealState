import { useTheme } from "@/lib/theme";
import { memo } from "react";
import { ActivityIndicator, Text, TouchableOpacity, View } from "react-native";

/**
 * Footer for an infinite list: spinner while a page loads, retry on failure,
 * end-of-list marker when there is nothing more to fetch.
 */
function ListFooter({
  isFetchingNextPage,
  hasNextPage,
  isError,
  onRetry,
  itemCount,
}: {
  isFetchingNextPage: boolean;
  hasNextPage: boolean;
  isError?: boolean;
  onRetry?: () => void;
  itemCount: number;
}) {
  const { colors } = useTheme();
  if (isFetchingNextPage) {
    return (
      <View className="py-6">
        <ActivityIndicator size="small" color={colors.brand} />
      </View>
    );
  }

  if (isError && hasNextPage) {
    return (
      <TouchableOpacity onPress={onRetry} className="py-6 items-center">
        <Text className="text-danger text-sm font-semibold">
          Couldn&apos;t load more
        </Text>
        <Text className="text-content-muted text-xs mt-1">Tap to retry</Text>
      </TouchableOpacity>
    );
  }

  // Only worth saying once the list is long enough that the user scrolled.
  if (!hasNextPage && itemCount > 0) {
    return (
      <View className="py-6 items-center">
        <Text className="text-content-faint text-xs">
          You&apos;ve reached the end
        </Text>
      </View>
    );
  }

  return <View className="h-4" />;
}

export default memo(ListFooter);

import { Image } from "expo-image";
import { memo } from "react";
import { Text, View } from "react-native";

const MARK = require("../assets/images/nestara-icon.png");

/**
 * The Nestara lockup: brand mark plus wordmark.
 *
 * A component rather than a flat logo image, so the text half recolours with
 * the theme (`text-content`) instead of being baked into a PNG that only reads
 * against a white header. The mark itself is the same vector art as the app
 * icon, exported from `assets/brand/nestara-icon.svg`.
 */
function Wordmark({
  size = "md",
  showText = true,
}: {
  size?: "sm" | "md" | "lg";
  showText?: boolean;
}) {
  const markSize = size === "lg" ? 44 : size === "md" ? 30 : 24;
  const textClass =
    size === "lg" ? "text-2xl" : size === "md" ? "text-lg" : "text-base";

  return (
    <View className="flex-row items-center gap-2">
      <Image
        source={MARK}
        style={{ width: markSize, height: markSize, borderRadius: markSize * 0.24 }}
        contentFit="contain"
      />
      {showText && (
        <Text
          className={`${textClass} font-bold text-content`}
          style={{ letterSpacing: -0.5 }}
        >
          Nestara
        </Text>
      )}
    </View>
  );
}

export default memo(Wordmark);

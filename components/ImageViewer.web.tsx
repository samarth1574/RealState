import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useEffect, useState } from "react";
import { Modal, Pressable, Text, View } from "react-native";

type Props = {
  images: { uri: string }[];
  imageIndex: number;
  visible: boolean;
  onRequestClose: () => void;
};

// Web stand-in for react-native-image-viewing (same props as the ones we use):
// a full-screen modal with previous/next buttons and arrow-key/Escape support.
export default function ImageViewer({
  images,
  imageIndex,
  visible,
  onRequestClose,
}: Props) {
  const [index, setIndex] = useState(imageIndex);
  const count = images.length;

  useEffect(() => setIndex(imageIndex), [imageIndex]);

  useEffect(() => {
    if (!visible) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onRequestClose();
      if (e.key === "ArrowRight") setIndex((i) => Math.min(i + 1, count - 1));
      if (e.key === "ArrowLeft") setIndex((i) => Math.max(i - 1, 0));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [visible, count, onRequestClose]);

  if (!count) return null;
  const current = images[Math.min(index, count - 1)];

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onRequestClose}>
      <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.95)" }}>
        <Image
          source={{ uri: current.uri }}
          style={{ flex: 1 }}
          contentFit="contain"
        />

        <Pressable
          onPress={onRequestClose}
          accessibilityLabel="Close image viewer"
          style={{ position: "absolute", top: 20, right: 20, padding: 8 }}
        >
          <Ionicons name="close" size={28} color="#fff" />
        </Pressable>

        {index > 0 && (
          <Pressable
            onPress={() => setIndex(index - 1)}
            accessibilityLabel="Previous image"
            style={{ position: "absolute", left: 16, top: "50%", padding: 8 }}
          >
            <Ionicons name="chevron-back" size={36} color="#fff" />
          </Pressable>
        )}
        {index < count - 1 && (
          <Pressable
            onPress={() => setIndex(index + 1)}
            accessibilityLabel="Next image"
            style={{ position: "absolute", right: 16, top: "50%", padding: 8 }}
          >
            <Ionicons name="chevron-forward" size={36} color="#fff" />
          </Pressable>
        )}

        <Text
          style={{
            position: "absolute",
            bottom: 24,
            alignSelf: "center",
            color: "#fff",
            fontSize: 14,
          }}
        >
          {index + 1} / {count}
        </Text>
      </View>
    </Modal>
  );
}

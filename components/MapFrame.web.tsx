import { createElement } from "react";
import { StyleProp, View, ViewStyle } from "react-native";

type Props = {
  source: { uri: string };
  style?: StyleProp<ViewStyle>;
  pointerEvents?: "none" | "auto" | "box-none" | "box-only";
  // Other react-native-webview props are accepted and ignored on web.
  [key: string]: unknown;
};

// Web stand-in for react-native-webview's WebView, for the map embed only:
// a sandboxed iframe (scripts allowed for the map tiles, nothing else).
export function WebView({ source, style, pointerEvents }: Props) {
  return (
    <View style={style} pointerEvents={pointerEvents}>
      {createElement("iframe", {
        src: source.uri,
        title: "Map",
        sandbox: "allow-scripts allow-same-origin",
        referrerPolicy: "no-referrer",
        loading: "lazy",
        style: {
          border: 0,
          width: "100%",
          height: "100%",
          pointerEvents: pointerEvents === "none" ? "none" : "auto",
        },
      })}
    </View>
  );
}

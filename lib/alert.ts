import { Alert as NativeAlert, AlertButton, Platform } from "react-native";

/**
 * Drop-in for React Native's `Alert`, which is a silent no-op on web — so a
 * "Delete property?" confirmation would never appear and its action never run.
 *
 * On web: buttons with an action → `window.confirm` (OK runs the first
 * non-cancel button, Cancel runs the cancel button); otherwise `window.alert`.
 * Native platforms get the real `Alert.alert` unchanged.
 */
function alert(title: string, message?: string, buttons?: AlertButton[]) {
  if (Platform.OS !== "web") {
    NativeAlert.alert(title, message, buttons);
    return;
  }

  const text = message ? `${title}\n\n${message}` : title;
  const action = buttons?.find((b) => b.style !== "cancel");
  const cancel = buttons?.find((b) => b.style === "cancel");

  if (buttons && buttons.length > 1 && action) {
    if (window.confirm(text)) action.onPress?.();
    else cancel?.onPress?.();
    return;
  }

  window.alert(text);
  buttons?.[0]?.onPress?.();
}

export const Alert = { alert };

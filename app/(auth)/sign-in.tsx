import Wordmark from "@/components/Wordmark";
import { useTheme } from "@/lib/theme";
import { useResendCooldown } from "@/hooks/useResendCooldown";
import {
  isPlausibleEmail,
  logAuthEvent,
  normaliseEmail,
  toAuthMessage,
} from "@/lib/authErrors";
import { useSignIn } from "@clerk/expo";
import { Link, useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

export default function SignInScreen() {
  const { colors } = useTheme();
  const { signIn, errors, fetchStatus } = useSignIn();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");

  /**
   * Form-level error text.
   *
   * Clerk reports "wrong password" and rate limits as attempt errors, not field
   * errors, so the old `errors.fields.*` bindings never rendered them and the
   * button appeared to do nothing.
   */
  const [formError, setFormError] = useState<string | null>(null);

  const resend = useResendCooldown(30);

  const isLoading = fetchStatus === "fetching";

  const finalize = async () => {
    await signIn.finalize({
      navigate: ({ session, decorateUrl }) => {
        if (session?.currentTask) {
          // e.g. an organisation selection step — Clerk renders it itself.
          logAuthEvent("sign-in requires an additional session task");
          return;
        }
        router.replace(decorateUrl("/") as any);
      },
    });
  };

  const onSignInPress = async () => {
    setFormError(null);

    const emailAddress = normaliseEmail(email);

    if (!isPlausibleEmail(emailAddress)) {
      setFormError("Enter a valid email address.");
      return;
    }
    if (!password) {
      setFormError("Enter your password.");
      return;
    }

    const { error } = await signIn.password({ emailAddress, password });

    if (error) {
      setFormError(toAuthMessage(error));
      return;
    }

    if (signIn.status === "complete") {
      await finalize();
      return;
    }

    if (signIn.status === "needs_second_factor") {
      const emailCodeFactor = signIn.supportedSecondFactors?.find(
        (factor) => factor.strategy === "email_code"
      );

      // Only offer a factor the account actually supports — the previous code
      // sent a phone code unconditionally, which failed silently for
      // email-only accounts and left the user on a dead screen.
      if (emailCodeFactor) {
        await signIn.mfa.sendEmailCode();
      } else {
        await signIn.mfa.sendPhoneCode();
      }
      resend.start();
      return;
    }

    if (signIn.status === "needs_client_trust") {
      await signIn.mfa.sendEmailCode();
      resend.start();
      return;
    }

    logAuthEvent(`sign-in incomplete: ${signIn.status}`);
    setFormError("We couldn't complete sign in. Please try again.");
  };

  const onVerifyPress = async () => {
    setFormError(null);

    if (!code.trim()) {
      setFormError("Enter the code we sent you.");
      return;
    }

    try {
      await signIn.mfa.verifyEmailCode({ code: code.trim() });
    } catch (error) {
      setFormError(toAuthMessage(error));
      return;
    }

    if (signIn.status === "complete") {
      await finalize();
      return;
    }

    logAuthEvent(`verification incomplete: ${signIn.status}`);
    setFormError("That code didn't work. Request a new one and try again.");
  };

  const onResendPress = async () => {
    if (resend.isCoolingDown) return;
    setFormError(null);
    try {
      await signIn.mfa.sendEmailCode();
      resend.start();
    } catch (error) {
      setFormError(toAuthMessage(error));
    }
  };

  const needsVerification =
    signIn.status === "needs_client_trust" ||
    signIn.status === "needs_second_factor";

  if (needsVerification) {
    return (
      <View className="flex-1 justify-center items-center bg-surface px-6">
        <Wordmark size="lg" />
        <View className="mb-8" />
        <Text className="text-2xl font-bold text-content mb-2">
          Verify your account
        </Text>
        <Text className="text-content-muted mb-8 text-center">
          Enter the code we sent to your email.
        </Text>

        <TextInput
          className="w-full border border-line rounded-xl px-4 py-3 mb-4"
          placeholder="Enter verification code"
          placeholderTextColor={colors.contentMuted}
          keyboardType="number-pad"
          value={code}
          onChangeText={setCode}
          autoComplete="one-time-code"
          textContentType="oneTimeCode"
          maxLength={8}
        />
        {errors.fields.code && (
          <Text className="text-danger mb-4">
            {errors.fields.code.message}
          </Text>
        )}
        {formError && <Text className="text-danger mb-4">{formError}</Text>}

        <TouchableOpacity
          onPress={onVerifyPress}
          disabled={isLoading}
          className="w-full bg-brand py-4 rounded-xl items-center mb-4"
          style={{ opacity: isLoading ? 0.7 : 1 }}
        >
          {isLoading ? (
            <ActivityIndicator color={colors.brandOn} />
          ) : (
            <Text className="text-brand-on font-bold text-base">Verify</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          onPress={onResendPress}
          disabled={resend.isCoolingDown}
          className="py-2 mb-2"
        >
          <Text
            className={resend.isCoolingDown ? "text-content-muted" : "text-brand"}
          >
            {resend.isCoolingDown
              ? `Request a new code in ${resend.remaining}s`
              : "I need a new code"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => {
            setFormError(null);
            setCode("");
            setPassword("");
            signIn.reset();
          }}
          className="py-2"
        >
          <Text className="text-brand">Start over</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView
      contentContainerStyle={{ flexGrow: 1 }}
      className="bg-surface"
      keyboardShouldPersistTaps="handled"
    >
      <View className="flex-1 justify-center px-6 py-12">
        <Wordmark size="lg" />
        <View className="mb-8" />
        <Text className="text-3xl font-bold text-content mb-2">
          Welcome back
        </Text>
        <Text className="text-content-muted mb-8">Sign in to your account</Text>

        <TextInput
          className="w-full border border-line rounded-xl px-4 py-3 mb-4"
          placeholder="Email address"
          placeholderTextColor={colors.contentMuted}
          value={email}
          onChangeText={(value) => {
            setEmail(value);
            if (formError) setFormError(null);
          }}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="username"
        />
        {errors.fields.identifier && (
          <Text className="text-danger mb-4">
            {errors.fields.identifier.message}
          </Text>
        )}

        <TextInput
          className="w-full border border-line rounded-xl px-4 py-3 mb-2"
          placeholder="Password"
          placeholderTextColor={colors.contentMuted}
          value={password}
          onChangeText={(value) => {
            setPassword(value);
            if (formError) setFormError(null);
          }}
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="current-password"
          textContentType="password"
        />
        {errors.fields.password && (
          <Text className="text-danger mb-2">
            {errors.fields.password.message}
          </Text>
        )}

        {formError && (
          <Text className="text-danger mb-4 mt-2">{formError}</Text>
        )}

        <View className="mb-4" />

        <TouchableOpacity
          onPress={onSignInPress}
          disabled={isLoading}
          className="w-full bg-brand py-4 rounded-xl items-center mb-4"
          style={{ opacity: isLoading ? 0.7 : 1 }}
        >
          {isLoading ? (
            <ActivityIndicator color={colors.brandOn} />
          ) : (
            <Text className="text-brand-on font-bold text-base">Sign In</Text>
          )}
        </TouchableOpacity>

        <View className="flex-row justify-center">
          <Text className="text-content-muted">Don&apos;t have an account? </Text>
          <Link href="/sign-up">
            <Text className="text-brand font-semibold">Sign Up</Text>
          </Link>
        </View>
      </View>
    </ScrollView>
  );
}

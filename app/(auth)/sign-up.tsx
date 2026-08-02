import Wordmark from "@/components/Wordmark";
import { useTheme } from "@/lib/theme";
import { useResendCooldown } from "@/hooks/useResendCooldown";
import {
  isPlausibleEmail,
  logAuthEvent,
  normaliseEmail,
  toAuthMessage,
  validatePassword,
} from "@/lib/authErrors";
import { useAuth, useSignUp } from "@clerk/expo";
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

export default function SignUpScreen() {
  const { colors } = useTheme();
  const { signUp, errors, fetchStatus } = useSignUp();
  const { isSignedIn } = useAuth();
  const router = useRouter();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const resend = useResendCooldown(30);

  const isLoading = fetchStatus === "fetching";

  const onSignUpPress = async () => {
    setFormError(null);

    const emailAddress = normaliseEmail(email);

    if (!isPlausibleEmail(emailAddress)) {
      setFormError("Enter a valid email address.");
      return;
    }

    const passwordProblem = validatePassword(password);
    if (passwordProblem) {
      setFormError(passwordProblem);
      return;
    }

    const { error } = await signUp.password({
      emailAddress,
      password,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
    });

    if (error) {
      // Never log the error object itself — it echoes the submitted
      // credentials and account metadata into the device log.
      logAuthEvent("sign-up password step rejected");
      setFormError(toAuthMessage(error));
      return;
    }

    try {
      await signUp.verifications.sendEmailCode();
      resend.start();
    } catch (sendError) {
      setFormError(toAuthMessage(sendError));
    }
  };

  const onVerifyPress = async () => {
    setFormError(null);

    if (!code.trim()) {
      setFormError("Enter the code we sent you.");
      return;
    }

    try {
      await signUp.verifications.verifyEmailCode({ code: code.trim() });
    } catch (error) {
      setFormError(toAuthMessage(error));
      return;
    }

    if (signUp.status === "complete") {
      await signUp.finalize({
        navigate: ({ session, decorateUrl }) => {
          if (session?.currentTask) {
            logAuthEvent("sign-up requires an additional session task");
            return;
          }
          router.replace(decorateUrl("/") as any);
        },
      });
      return;
    }

    logAuthEvent(`sign-up incomplete: ${signUp.status}`);
    setFormError("That code didn't work. Request a new one and try again.");
  };

  const onResendPress = async () => {
    if (resend.isCoolingDown) return;
    setFormError(null);
    try {
      await signUp.verifications.sendEmailCode();
      resend.start();
    } catch (error) {
      setFormError(toAuthMessage(error));
    }
  };

  if (signUp.status === "complete" || isSignedIn) {
    return null;
  }

  // OTP verification screen
  if (
    signUp.status === "missing_requirements" &&
    signUp.unverifiedFields.includes("email_address") &&
    signUp.missingFields.length === 0
  ) {
    return (
      <View className="flex-1 justify-center items-center bg-surface px-6">
        <Wordmark size="lg" />
        <View className="mb-8" />
        <Text className="text-2xl font-bold text-content mb-2">
          Verify your account
        </Text>
        <Text className="text-content-muted mb-8 text-center">
          We sent a code to {normaliseEmail(email)}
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
          className="py-2"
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
            signUp.reset();
          }}
          className="py-2"
        >
          <Text className="text-brand">Start over</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Sign up form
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
          Create account
        </Text>
        <Text className="text-content-muted mb-8">Find your dream home today</Text>

        <View className="flex-row gap-3 mb-4">
          <TextInput
            className="flex-1 border border-line rounded-xl px-4 py-3"
            placeholder="First name"
            placeholderTextColor={colors.contentMuted}
            value={firstName}
            onChangeText={setFirstName}
            autoCapitalize="words"
            autoComplete="given-name"
          />
          <TextInput
            className="flex-1 border border-line rounded-xl px-4 py-3"
            placeholder="Last name"
            placeholderTextColor={colors.contentMuted}
            value={lastName}
            onChangeText={setLastName}
            autoCapitalize="words"
            autoComplete="family-name"
          />
        </View>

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
        {errors.fields.emailAddress && (
          <Text className="text-danger mb-4">
            {errors.fields.emailAddress.message}
          </Text>
        )}

        <TextInput
          className="w-full border border-line rounded-xl px-4 py-3 mb-2"
          placeholder="Password (min 8 characters)"
          placeholderTextColor={colors.contentMuted}
          value={password}
          onChangeText={(value) => {
            setPassword(value);
            if (formError) setFormError(null);
          }}
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="new-password"
          textContentType="newPassword"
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
          onPress={onSignUpPress}
          disabled={isLoading}
          className="w-full bg-brand py-4 rounded-xl items-center mb-4"
          style={{ opacity: isLoading ? 0.7 : 1 }}
        >
          {isLoading ? (
            <ActivityIndicator color={colors.brandOn} />
          ) : (
            <Text className="text-brand-on font-bold text-base">Sign Up</Text>
          )}
        </TouchableOpacity>

        <View className="flex-row justify-center">
          <Text className="text-content-muted">Already have an account? </Text>
          <Link href="/sign-in">
            <Text className="text-brand font-semibold">Sign In</Text>
          </Link>
        </View>

        {/* Clerk's bot-protection widget mounts here. Removing this node
            disables the CAPTCHA challenge on sign-up. */}
        <View nativeID="clerk-captcha" />
      </View>
    </ScrollView>
  );
}

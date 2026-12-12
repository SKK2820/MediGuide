
import { useState } from "react";
import { useRouter } from "expo-router";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
  Alert,
} from "react-native";

import { login } from "../services/api";

export default function LoginScreen() {
  const router = useRouter();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin() {
    if (!username.trim() || !password) {
      Alert.alert("Missing information", "Please enter your username and password.");
      return;
    }

    try {
      setLoading(true);

      await login(username.trim(), password);

      router.replace("/dashboard");
    } catch (error) {
      Alert.alert(
        "Login unsuccessful",
        error instanceof Error ? error.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <StatusBar barStyle="light-content" />

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Pressable onPress={() => router.back()}>
          <Text style={styles.back}>←  Back</Text>
        </Pressable>

        <View style={styles.logo}>
          <Text style={styles.logoIcon}>✚</Text>
        </View>

        <Text style={styles.heading}>Welcome back!</Text>

        <Text style={styles.subtitle}>
          Sign in to continue your healthcare journey.
        </Text>

        <View style={styles.form}>
          <Text style={styles.label}>Username</Text>

          <TextInput
            style={styles.input}
            placeholder="Enter your username"
            placeholderTextColor="#71869A"
            autoCapitalize="none"
            autoCorrect={false}
            value={username}
            onChangeText={setUsername}
            editable={!loading}
          />

          <Text style={styles.label}>Password</Text>

          <TextInput
            style={styles.input}
            placeholder="Enter your password"
            placeholderTextColor="#71869A"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
            editable={!loading}
            onSubmitEditing={handleLogin}
            returnKeyType="go"
          />

          <Pressable
            style={({ pressed }) => [
              styles.button,
              pressed && !loading && styles.buttonPressed,
              loading && styles.buttonDisabled,
            ]}
            onPress={handleLogin}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#061C25" />
            ) : (
              <>
                <Text style={styles.buttonText}>Sign In</Text>
                <Text style={styles.arrow}>→</Text>
              </>
            )}
          </Pressable>

          <View style={styles.registerSection}>
            <Text style={styles.registerText}>
              Don't have an account?
            </Text>

            <Pressable onPress={() => router.push("/register")}>
              <Text style={styles.registerLink}>Create Account</Text>
            </Pressable>
          </View>

          <Text style={styles.note}>
            Securely sign in using your MediGuide account.
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#081525",
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 28,
    paddingTop: 65,
    paddingBottom: 35,
  },
  back: {
    color: "#43DDC3",
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 55,
  },
  logo: {
    width: 58,
    height: 58,
    borderRadius: 18,
    backgroundColor: "#20BFA9",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 28,
  },
  logoIcon: {
    color: "#FFFFFF",
    fontSize: 32,
    fontWeight: "bold",
  },
  heading: {
    color: "#FFFFFF",
    fontSize: 34,
    fontWeight: "800",
  },
  subtitle: {
    color: "#A6B5C5",
    fontSize: 15,
    lineHeight: 24,
    marginTop: 12,
    marginBottom: 42,
  },
  form: {
    gap: 13,
  },
  label: {
    color: "#DCE6EF",
    fontSize: 14,
    fontWeight: "600",
    marginTop: 10,
  },
  input: {
    height: 58,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#294055",
    backgroundColor: "#112338",
    paddingHorizontal: 17,
    color: "#FFFFFF",
    fontSize: 15,
  },
  button: {
    height: 59,
    borderRadius: 16,
    backgroundColor: "#20BFA9",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 25,
  },
  buttonPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.98 }],
  },
  buttonDisabled: {
    opacity: 0.65,
  },
  buttonText: {
    color: "#061C25",
    fontSize: 17,
    fontWeight: "800",
  },
  arrow: {
    position: "absolute",
    right: 22,
    color: "#061C25",
    fontSize: 23,
  },
  registerSection: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 25,
  },
  registerText: {
    color: "#A6B5C5",
    fontSize: 13,
  },
  registerLink: {
    color: "#43DDC3",
    fontSize: 14,
    fontWeight: "800",
  },
  note: {
    color: "#71869A",
    fontSize: 12,
    lineHeight: 19,
    textAlign: "center",
    marginTop: 22,
  },
});


import { useState } from "react";
import { useRouter } from "expo-router";
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  StyleSheet,
  StatusBar,
  ActivityIndicator,
  Alert,
} from "react-native";

import { registerPatient } from "../../services/api";

export default function PatientRegistrationScreen() {
  const router = useRouter();

  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [dob, setDob] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleRegister() {
    if (
      !fullName.trim() ||
      !username.trim() ||
      !email.trim() ||
      !dob.trim() ||
      !password ||
      !confirmPassword
    ) {
      Alert.alert(
        "Missing information",
        "Please complete all required fields."
      );
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      Alert.alert("Invalid email", "Please enter a valid email address.");
      return;
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(dob.trim())) {
      Alert.alert(
        "Invalid date",
        "Please enter your date of birth in YYYY-MM-DD format."
      );
      return;
    }

    if (password.length < 8) {
      Alert.alert(
        "Weak password",
        "Password must contain at least 8 characters."
      );
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert("Password mismatch", "Your passwords do not match.");
      return;
    }

    try {
      setLoading(true);

      const result = await registerPatient({
        full_name: fullName.trim(),
        username: username.trim(),
        email: email.trim(),
        phone: phone.trim(),
        date_of_birth: dob.trim(),
        password,
        confirm_password: confirmPassword,
      });

      Alert.alert(
        "Registration successful!",
        `Welcome to MediGuide, ${fullName.trim()}!\n\nYour patient invitation code is:\n${result.invite_code || "Unavailable"}\n\nPlease save this code to share with your caregiver.`,
        [
          {
            text: "Continue to Login",
            onPress: () => router.replace("/login"),
          },
        ]
      );
    } catch (error) {
      Alert.alert(
        "Registration failed",
        error instanceof Error
          ? error.message
          : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  function field(
    label: string,
    value: string,
    setter: (value: string) => void,
    placeholder: string,
    options: {
      keyboardType?: "default" | "email-address" | "phone-pad";
      secure?: boolean;
      autoCapitalize?: "none" | "sentences" | "words";
    } = {}
  ) {
    return (
      <View style={styles.field}>
        <Text style={styles.label}>{label}</Text>

        <TextInput
          style={styles.input}
          value={value}
          onChangeText={setter}
          placeholder={placeholder}
          placeholderTextColor="#71869A"
          keyboardType={options.keyboardType || "default"}
          secureTextEntry={options.secure || false}
          autoCapitalize={options.autoCapitalize || "sentences"}
          autoCorrect={false}
          editable={!loading}
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Pressable onPress={() => router.replace("/register")}>
          <Text style={styles.back}>←  Back</Text>
        </Pressable>

        <View style={styles.iconBox}>
          <Text style={styles.icon}>✚</Text>
        </View>

        <Text style={styles.heading}>Patient Registration</Text>

        <Text style={styles.subtitle}>
          Let's create your personal healthcare account.
        </Text>

        {field(
          "Full Name *",
          fullName,
          setFullName,
          "Enter your full name"
        )}

        {field(
          "Username *",
          username,
          setUsername,
          "Choose a username",
          { autoCapitalize: "none" }
        )}

        {field(
          "Email Address *",
          email,
          setEmail,
          "Enter your email",
          {
            keyboardType: "email-address",
            autoCapitalize: "none",
          }
        )}

        {field(
          "Phone Number",
          phone,
          setPhone,
          "Enter your phone number",
          { keyboardType: "phone-pad" }
        )}

        {field(
          "Date of Birth *",
          dob,
          setDob,
          "YYYY-MM-DD"
        )}

        {field(
          "Password *",
          password,
          setPassword,
          "Minimum 8 characters",
          { secure: true }
        )}

        {field(
          "Confirm Password *",
          confirmPassword,
          setConfirmPassword,
          "Re-enter your password",
          { secure: true }
        )}

        <Text style={styles.hint}>
          * Required fields. Date of birth must use YYYY-MM-DD format.
        </Text>

        <Pressable
          style={[styles.button, loading && styles.disabled]}
          onPress={handleRegister}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#061C25" />
          ) : (
            <Text style={styles.buttonText}>
              Create Patient Account
            </Text>
          )}
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#081525",
  },
  content: {
    paddingHorizontal: 26,
    paddingTop: 60,
    paddingBottom: 45,
  },
  back: {
    color: "#43DDC3",
    fontSize: 15,
    fontWeight: "600",
    marginBottom: 32,
  },
  iconBox: {
    width: 55,
    height: 55,
    borderRadius: 17,
    backgroundColor: "#20BFA9",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 23,
  },
  icon: {
    color: "#FFFFFF",
    fontSize: 31,
    fontWeight: "bold",
  },
  heading: {
    color: "#FFFFFF",
    fontSize: 28,
    fontWeight: "800",
  },
  subtitle: {
    color: "#A6B5C5",
    fontSize: 14,
    lineHeight: 22,
    marginTop: 9,
    marginBottom: 25,
  },
  field: {
    marginBottom: 17,
  },
  label: {
    color: "#DCE6EF",
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 9,
  },
  input: {
    height: 55,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: "#294055",
    backgroundColor: "#112338",
    paddingHorizontal: 16,
    color: "#FFFFFF",
    fontSize: 14,
  },
  hint: {
    color: "#71869A",
    fontSize: 11,
    lineHeight: 18,
    marginTop: 3,
    marginBottom: 18,
  },
  button: {
    height: 57,
    borderRadius: 15,
    backgroundColor: "#20BFA9",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 5,
  },
  disabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: "#061C25",
    fontSize: 15,
    fontWeight: "800",
  },
});

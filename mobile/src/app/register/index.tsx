
import { useRouter } from "expo-router";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  StatusBar,
} from "react-native";

export default function RegisterScreen() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      <Pressable onPress={() => router.back()}>
        <Text style={styles.back}>←  Back to Login</Text>
      </Pressable>

      <Text style={styles.heading}>Create an account</Text>

      <Text style={styles.subtitle}>
        Choose the account type that best describes you.
      </Text>

      <Pressable
        style={styles.card}
        onPress={() => router.push("/register/patient")}
      >
        <View style={styles.iconBox}>
          <Text style={styles.icon}>♙</Text>
        </View>

        <View style={styles.cardContent}>
          <Text style={styles.cardTitle}>I'm a Patient</Text>
          <Text style={styles.cardDescription}>
            Create your personal healthcare account
            and manage your medication routine.
          </Text>
        </View>

        <Text style={styles.arrow}>→</Text>
      </Pressable>

      <Pressable
        style={styles.card}
        onPress={() => router.push("/register/caregiver")}
      >
        <View style={styles.iconBox}>
          <Text style={styles.icon}>♡</Text>
        </View>

        <View style={styles.cardContent}>
          <Text style={styles.cardTitle}>I'm a Caregiver</Text>
          <Text style={styles.cardDescription}>
            Create an account to support and monitor
            a patient's medication routine.
          </Text>
        </View>

        <Text style={styles.arrow}>→</Text>
      </Pressable>

      <Text style={styles.footer}>
        Pharmacist and administrator accounts are
        created through authorized account management.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#081525",
    padding: 27,
    paddingTop: 65,
  },
  back: {
    color: "#43DDC3",
    fontSize: 15,
    fontWeight: "600",
    marginBottom: 55,
  },
  heading: {
    color: "#FFFFFF",
    fontSize: 30,
    fontWeight: "800",
  },
  subtitle: {
    color: "#A6B5C5",
    fontSize: 15,
    lineHeight: 23,
    marginTop: 12,
    marginBottom: 35,
  },
  card: {
    backgroundColor: "#112338",
    borderWidth: 1,
    borderColor: "#294055",
    borderRadius: 19,
    padding: 19,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 17,
    gap: 13,
  },
  iconBox: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: "#164B4C",
    alignItems: "center",
    justifyContent: "center",
  },
  icon: {
    color: "#43DDC3",
    fontSize: 30,
  },
  cardContent: {
    flex: 1,
  },
  cardTitle: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "700",
  },
  cardDescription: {
    color: "#A6B5C5",
    fontSize: 12,
    lineHeight: 19,
    marginTop: 6,
  },
  arrow: {
    color: "#43DDC3",
    fontSize: 24,
  },
  footer: {
    color: "#71869A",
    fontSize: 12,
    lineHeight: 19,
    textAlign: "center",
    marginTop: "auto",
    marginBottom: 15,
  },
});


import { useRouter } from "expo-router";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  StatusBar,
} from "react-native";

export default function WelcomeScreen() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      <View style={styles.backgroundCircle} />

      <View style={styles.header}>
        <View style={styles.logo}>
          <Text style={styles.logoIcon}>✚</Text>
        </View>
        <Text style={styles.brand}>MediGuide</Text>
      </View>

      <View style={styles.hero}>
        <View style={styles.illustration}>
          <View style={styles.pulseCircle}>
            <Text style={styles.pulseIcon}>♡</Text>
          </View>
          <View style={styles.smallCircle}>
            <Text style={styles.smallIcon}>✚</Text>
          </View>
          <View style={styles.soundCircle}>
            <Text style={styles.soundIcon}>♫</Text>
          </View>
        </View>

        <Text style={styles.tagline}>
          Healthcare,{"\n"}
          <Text style={styles.highlight}>made simpler.</Text>
        </Text>

        <Text style={styles.description}>
          Your personal medication companion.
          Understand your medicines, follow your
          routine and never feel alone in your
          healthcare journey.
        </Text>
      </View>

      <View style={styles.footer}>
        <Pressable
          style={({ pressed }) => [
            styles.primaryButton,
            pressed && styles.buttonPressed,
          ]}
          onPress={() => router.push("/login")}
        >
          <Text style={styles.buttonText}>Get Started</Text>
          <Text style={styles.buttonArrow}>→</Text>
        </Pressable>

        <Text style={styles.footerText}>
          Care that speaks your language.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#081525",
    paddingHorizontal: 28,
    paddingTop: 55,
    paddingBottom: 35,
    overflow: "hidden",
  },
  backgroundCircle: {
    position: "absolute",
    width: 340,
    height: 340,
    borderRadius: 170,
    backgroundColor: "#103B46",
    opacity: 0.35,
    top: 170,
    right: -180,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },
  logo: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: "#20BFA9",
    alignItems: "center",
    justifyContent: "center",
  },
  logoIcon: {
    color: "#FFFFFF",
    fontSize: 25,
    fontWeight: "bold",
  },
  brand: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "700",
    letterSpacing: 0.3,
  },
  hero: {
    flex: 1,
    justifyContent: "center",
    alignItems: "flex-start",
  },
  illustration: {
    width: 230,
    height: 230,
    alignSelf: "center",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 35,
  },
  pulseCircle: {
    width: 155,
    height: 155,
    borderRadius: 78,
    backgroundColor: "#123E4B",
    borderWidth: 1,
    borderColor: "#247D80",
    alignItems: "center",
    justifyContent: "center",
  },
  pulseIcon: {
    color: "#43DDC3",
    fontSize: 100,
    fontWeight: "300",
  },
  smallCircle: {
    position: "absolute",
    right: 15,
    top: 25,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#20BFA9",
    alignItems: "center",
    justifyContent: "center",
  },
  smallIcon: {
    color: "#FFFFFF",
    fontSize: 25,
  },
  soundCircle: {
    position: "absolute",
    bottom: 17,
    left: 12,
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: "#203B55",
    borderWidth: 1,
    borderColor: "#3A6075",
    alignItems: "center",
    justifyContent: "center",
  },
  soundIcon: {
    color: "#5CE2CD",
    fontSize: 27,
  },
  tagline: {
    color: "#FFFFFF",
    fontSize: 43,
    fontWeight: "800",
    lineHeight: 53,
    letterSpacing: -1.2,
  },
  highlight: {
    color: "#43DDC3",
  },
  description: {
    color: "#A6B5C5",
    fontSize: 15,
    lineHeight: 25,
    marginTop: 18,
    maxWidth: 310,
  },
  footer: {
    gap: 20,
  },
  primaryButton: {
    height: 60,
    borderRadius: 17,
    backgroundColor: "#20BFA9",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  buttonPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.98 }],
  },
  buttonText: {
    color: "#061C25",
    fontSize: 17,
    fontWeight: "800",
  },
  buttonArrow: {
    position: "absolute",
    right: 22,
    color: "#061C25",
    fontSize: 24,
  },
  footerText: {
    color: "#71869A",
    fontSize: 13,
    textAlign: "center",
  },
});


import { useCallback, useEffect, useState } from "react";
import { useRouter } from "expo-router";
import * as SecureStore from "expo-secure-store";

import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  ActivityIndicator,
  StatusBar,
  Alert,
} from "react-native";

import { getCurrentUser, logout, User } from "../services/api";

interface PatientSetup {
  language: "ta" | "hi" | "en";
  meals: {
    breakfast: string;
    lunch: string;
    dinner: string;
  };
  used_default_meal_times: boolean;
  completed: boolean;
  saved_at: string;
}

const SETUP_KEY = "mediguide_patient_setup";

const languageNames: Record<string, string> = {
  ta: "Tamil (தமிழ்)",
  hi: "Hindi (हिन्दी)",
  en: "English",
};

export default function DashboardScreen() {
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAccount = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const account = await getCurrentUser();
      setUser(account);
    } catch (err) {
      setUser(null);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load your account."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAccount();
  }, [loadAccount]);

  async function handleLogout() {
    Alert.alert(
      "Sign out",
      "Are you sure you want to sign out?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Sign Out",
          style: "destructive",
          onPress: async () => {
            await logout();
            router.replace("/login");
          },
        },
      ]
    );
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#43DDC3" />
        <Text style={styles.loadingText}>Loading MediGuide...</Text>
      </View>
    );
  }

  if (!user) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorTitle}>Session unavailable</Text>
        <Text style={styles.errorText}>{error}</Text>

        <Pressable style={styles.primaryButton} onPress={loadAccount}>
          <Text style={styles.primaryButtonText}>Try Again</Text>
        </Pressable>

        <Pressable
          style={styles.secondaryButton}
          onPress={() => router.replace("/login")}
        >
          <Text style={styles.secondaryButtonText}>Return to Login</Text>
        </Pressable>
      </View>
    );
  }

  if (user.role === "patient") {
    return <PatientDashboard user={user} onLogout={handleLogout} />;
  }

  if (user.role === "caregiver") {
    return <CaregiverDashboard user={user} onLogout={handleLogout} />;
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <Header />

      <View style={styles.card}>
        <Text style={styles.eyebrow}>ACCOUNT VERIFIED</Text>
        <Text style={styles.heading}>Hello, {user.full_name}!</Text>
        <Text style={styles.description}>
          Your {user.role} account is authenticated.
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>MediGuide Web Workspace</Text>
        <Text style={styles.description}>
          Your {user.role} workspace is currently managed through
          the MediGuide web dashboard.
        </Text>
      </View>

      <Pressable style={styles.logoutButton} onPress={handleLogout}>
        <Text style={styles.logoutText}>Sign Out</Text>
      </Pressable>
    </View>
  );
}

// ==========================================
// PATIENT DASHBOARD
// ==========================================

function PatientDashboard({
  user,
  onLogout,
}: {
  user: User;
  onLogout: () => void;
}) {
  const router = useRouter();

  const [setup, setSetup] = useState<PatientSetup | null>(null);
  const [loadingSetup, setLoadingSetup] = useState(true);

  const loadPreferences = useCallback(async () => {
    try {
      setLoadingSetup(true);

      const stored = await SecureStore.getItemAsync(SETUP_KEY);

      if (!stored) {
        setSetup(null);
        return;
      }

      const data = JSON.parse(stored) as PatientSetup;

      if (
        data.completed &&
        data.language &&
        data.meals?.breakfast &&
        data.meals?.lunch &&
        data.meals?.dinner
      ) {
        setSetup(data);
      } else {
        setSetup(null);
      }
    } catch {
      setSetup(null);
    } finally {
      setLoadingSetup(false);
    }
  }, []);

  useEffect(() => {
    loadPreferences();
  }, [loadPreferences]);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <Header />

        <View style={styles.greeting}>
          <Text style={styles.eyebrow}>
            YOUR HEALTHCARE COMPANION
          </Text>

          <Text style={styles.heading}>
            Hello, {user.full_name}!
          </Text>

          <Text style={styles.description}>
            We're here to help you manage your medication routine.
          </Text>
        </View>

        <View style={styles.welcomeCard}>
          <View style={styles.welcomeIcon}>
            <Text style={styles.welcomeIconText}>♡</Text>
          </View>

          <Text style={styles.welcomeTitle}>
            Your health matters.
          </Text>

          <Text style={styles.welcomeDescription}>
            Your MediGuide account is ready. Let's make
            your medication routine easier and safer.
          </Text>
        </View>

        {/* MY SETUP */}

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>My Setup</Text>
          <Text style={styles.sectionCaption}>
            Your language and meal preferences
          </Text>
        </View>

        {loadingSetup ? (
          <View style={styles.preferenceCard}>
            <ActivityIndicator color="#43DDC3" />
            <Text style={styles.preferenceLoading}>
              Loading preferences...
            </Text>
          </View>
        ) : setup ? (
          <View style={styles.preferenceCard}>
            <View style={styles.preferenceHeading}>
              <View style={styles.successIcon}>
                <Text style={styles.successIconText}>✓</Text>
              </View>

              <View style={{ flex: 1 }}>
                <Text style={styles.preferenceTitle}>
                  Setup completed
                </Text>
                <Text style={styles.preferenceSubtitle}>
                  Saved on this device
                </Text>
              </View>
            </View>

            <View style={styles.divider} />

            <Text style={styles.preferenceLabel}>
              PREFERRED LANGUAGE
            </Text>

            <Text style={styles.preferenceValue}>
              {languageNames[setup.language] || setup.language}
            </Text>

            <Text style={styles.preferenceLabel}>
              MEAL TIMES
            </Text>

            <MealRow title="Breakfast" symbol="☀" time={setup.meals.breakfast} />
            <MealRow title="Lunch" symbol="◉" time={setup.meals.lunch} />
            <MealRow title="Dinner" symbol="☾" time={setup.meals.dinner} />

            <Text style={styles.preferenceNote}>
              {setup.used_default_meal_times
                ? "Suggested meal times selected."
                : "Custom meal times selected."}
            </Text>

            <Pressable
              style={styles.outlineButton}
              onPress={() => router.push("/setup")}
            >
              <Text style={styles.outlineButtonText}>
                Edit My Preferences
              </Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>
              Set up your preferences
            </Text>

            <Text style={styles.emptyDescription}>
              Choose your language and usual meal times.
            </Text>

            <Pressable
              style={styles.actionButton}
              onPress={() => router.push("/setup")}
            >
              <Text style={styles.actionButtonText}>
                Start My Setup →
              </Text>
            </Pressable>
          </View>
        )}

        {/* TODAY'S ROUTINE */}

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Today's Routine</Text>
          <Text style={styles.sectionCaption}>
            Your medication schedule
          </Text>
        </View>

        <View style={styles.emptyCard}>
          <View style={styles.emptyIcon}>
            <Text style={styles.emptyIconText}>✚</Text>
          </View>

          <Text style={styles.emptyTitle}>
            No medication schedule yet
          </Text>

          <Text style={styles.emptyDescription}>
            Start by adding your doctor's prescription and
            pharmacy bill. Medicine details will be checked
            before a professional approves any schedule.
          </Text>

          <Pressable
            style={styles.actionButton}
            onPress={() => router.push("/setup/documents")}
          >
            <Text style={styles.actionButtonText}>
              Add Prescription & Bill →
            </Text>
          </Pressable>
        </View>

        {/* MEDICINES */}

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>My Medicines</Text>
        </View>

        <View style={styles.smallCard}>
          <Text style={styles.smallCardTitle}>
            No verified medicines added
          </Text>
          <Text style={styles.smallCardDescription}>
            Your professionally verified medicines will
            appear here.
          </Text>
        </View>

        {/* VOICE ASSISTANCE */}

        <View style={styles.voiceCard}>
          <Text style={styles.voiceTitle}>Need assistance?</Text>
          <Text style={styles.voiceDescription}>
            MediGuide is being designed to communicate
            through voice and simple visual guidance.
          </Text>

          <Pressable
            style={styles.voiceButton}
            onPress={() =>
              Alert.alert(
                "Voice assistance",
                "Voice assistance will be introduced in a later development stage."
              )
            }
          >
            <Text style={styles.voiceButtonText}>
              Explore Voice Assistance
            </Text>
          </Pressable>
        </View>

        {/* ACCOUNT */}

        <View style={styles.profileCard}>
          <Text style={styles.sectionTitle}>My Account</Text>

          <Text style={styles.profileLabel}>Full Name</Text>
          <Text style={styles.profileValue}>{user.full_name}</Text>

          <Text style={styles.profileLabel}>Username</Text>
          <Text style={styles.profileValue}>{user.username}</Text>

          <Text style={styles.profileLabel}>Email</Text>
          <Text style={styles.profileValue}>{user.email}</Text>
        </View>

        <Pressable style={styles.logoutButton} onPress={onLogout}>
          <Text style={styles.logoutText}>Sign Out</Text>
        </Pressable>

        <Text style={styles.footer}>
          MediGuide · Care that speaks your language.
        </Text>
      </ScrollView>
    </View>
  );
}

// ==========================================
// CAREGIVER DASHBOARD
// ==========================================

function CaregiverDashboard({
  user,
  onLogout,
}: {
  user: User;
  onLogout: () => void;
}) {
  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Header />

        <View style={styles.greeting}>
          <Text style={styles.eyebrow}>CAREGIVER WORKSPACE</Text>
          <Text style={styles.heading}>Hello, {user.full_name}!</Text>
          <Text style={styles.description}>
            Thank you for being part of someone's healthcare journey.
          </Text>
        </View>

        <View style={styles.welcomeCard}>
          <View style={styles.welcomeIcon}>
            <Text style={styles.welcomeIconText}>♡</Text>
          </View>

          <Text style={styles.welcomeTitle}>
            Your account is ready.
          </Text>

          <Text style={styles.welcomeDescription}>
            Your caregiver account has been created successfully.
          </Text>
        </View>

        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>
            Patient linking is coming next
          </Text>

          <Text style={styles.emptyDescription}>
            Once patient linking is implemented, you will
            be able to view authorized patients and their
            medication activity here.
          </Text>
        </View>

        <View style={styles.profileCard}>
          <Text style={styles.sectionTitle}>My Account</Text>

          <Text style={styles.profileLabel}>Full Name</Text>
          <Text style={styles.profileValue}>{user.full_name}</Text>

          <Text style={styles.profileLabel}>Username</Text>
          <Text style={styles.profileValue}>{user.username}</Text>

          <Text style={styles.profileLabel}>Email</Text>
          <Text style={styles.profileValue}>{user.email}</Text>
        </View>

        <Pressable style={styles.logoutButton} onPress={onLogout}>
          <Text style={styles.logoutText}>Sign Out</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

// ==========================================
// MEAL ROW
// ==========================================

function MealRow({
  title,
  symbol,
  time,
}: {
  title: string;
  symbol: string;
  time: string;
}) {
  return (
    <View style={styles.mealRow}>
      <Text style={styles.mealSymbol}>{symbol}</Text>
      <Text style={styles.mealName}>{title}</Text>
      <Text style={styles.mealTime}>{time}</Text>
    </View>
  );
}

// ==========================================
// SHARED HEADER
// ==========================================

function Header() {
  return (
    <View style={styles.header}>
      <View style={styles.logo}>
        <Text style={styles.logoText}>✚</Text>
      </View>
      <Text style={styles.brand}>MediGuide</Text>
    </View>
  );
}

// ==========================================
// STYLES
// ==========================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#081525",
    paddingHorizontal: 24,
    paddingTop: 58,
  },
  scrollContent: {
    paddingBottom: 35,
  },
  center: {
    flex: 1,
    backgroundColor: "#081525",
    justifyContent: "center",
    alignItems: "center",
    padding: 28,
  },
  loadingText: {
    color: "#A6B5C5",
    marginTop: 18,
    fontSize: 15,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 35,
  },
  logo: {
    width: 45,
    height: 45,
    borderRadius: 14,
    backgroundColor: "#20BFA9",
    alignItems: "center",
    justifyContent: "center",
  },
  logoText: {
    color: "#FFFFFF",
    fontSize: 26,
    fontWeight: "bold",
  },
  brand: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "800",
  },
  greeting: {
    marginBottom: 24,
  },
  eyebrow: {
    color: "#43DDC3",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1.4,
  },
  heading: {
    color: "#FFFFFF",
    fontSize: 29,
    fontWeight: "800",
    marginTop: 12,
  },
  description: {
    color: "#A6B5C5",
    fontSize: 14,
    lineHeight: 22,
    marginTop: 9,
  },
  welcomeCard: {
    backgroundColor: "#112B3D",
    borderRadius: 21,
    borderWidth: 1,
    borderColor: "#21475A",
    padding: 21,
    marginBottom: 27,
  },
  welcomeIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: "#164B4C",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 15,
  },
  welcomeIconText: {
    color: "#43DDC3",
    fontSize: 29,
  },
  welcomeTitle: {
    color: "#FFFFFF",
    fontSize: 19,
    fontWeight: "800",
  },
  welcomeDescription: {
    color: "#A6B5C5",
    fontSize: 13,
    lineHeight: 21,
    marginTop: 9,
  },
  sectionHeader: {
    marginTop: 4,
    marginBottom: 13,
  },
  sectionTitle: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "800",
  },
  sectionCaption: {
    color: "#71869A",
    fontSize: 12,
    marginTop: 5,
  },
  preferenceCard: {
    backgroundColor: "#112338",
    borderRadius: 19,
    borderWidth: 1,
    borderColor: "#20BFA9",
    padding: 20,
    marginBottom: 25,
  },
  preferenceLoading: {
    color: "#A6B5C5",
    textAlign: "center",
    marginTop: 12,
  },
  preferenceHeading: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  successIcon: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: "#164B4C",
    alignItems: "center",
    justifyContent: "center",
  },
  successIconText: {
    color: "#43DDC3",
    fontSize: 23,
    fontWeight: "800",
  },
  preferenceTitle: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
  },
  preferenceSubtitle: {
    color: "#A6B5C5",
    fontSize: 11,
    marginTop: 4,
  },
  divider: {
    height: 1,
    backgroundColor: "#294055",
    marginVertical: 19,
  },
  preferenceLabel: {
    color: "#43DDC3",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1,
    marginBottom: 12,
    marginTop: 8,
  },
  preferenceValue: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 15,
  },
  mealRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#0B1C2D",
    borderRadius: 12,
    padding: 13,
    marginBottom: 9,
  },
  mealSymbol: {
    color: "#43DDC3",
    fontSize: 20,
    width: 35,
  },
  mealName: {
    color: "#DCE6EF",
    fontSize: 14,
    fontWeight: "600",
    flex: 1,
  },
  mealTime: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
  },
  preferenceNote: {
    color: "#8298AA",
    fontSize: 11,
    marginTop: 7,
  },
  outlineButton: {
    borderWidth: 1,
    borderColor: "#43DDC3",
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: "center",
    marginTop: 18,
  },
  outlineButtonText: {
    color: "#43DDC3",
    fontSize: 13,
    fontWeight: "800",
  },
  emptyCard: {
    backgroundColor: "#112338",
    borderRadius: 19,
    borderWidth: 1,
    borderColor: "#294055",
    padding: 21,
    alignItems: "center",
    marginBottom: 25,
  },
  emptyIcon: {
    width: 55,
    height: 55,
    borderRadius: 18,
    backgroundColor: "#164B4C",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 15,
  },
  emptyIconText: {
    color: "#43DDC3",
    fontSize: 30,
  },
  emptyTitle: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "700",
    textAlign: "center",
  },
  emptyDescription: {
    color: "#A6B5C5",
    fontSize: 13,
    lineHeight: 21,
    textAlign: "center",
    marginTop: 9,
  },
  actionButton: {
    backgroundColor: "#20BFA9",
    width: "100%",
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: "center",
    marginTop: 22,
  },
  actionButtonText: {
    color: "#061C25",
    fontSize: 14,
    fontWeight: "800",
  },
  smallCard: {
    backgroundColor: "#112338",
    borderRadius: 17,
    borderWidth: 1,
    borderColor: "#294055",
    padding: 18,
    marginBottom: 24,
  },
  smallCardTitle: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
  smallCardDescription: {
    color: "#A6B5C5",
    fontSize: 13,
    lineHeight: 20,
    marginTop: 7,
  },
  voiceCard: {
    backgroundColor: "#103B46",
    borderRadius: 19,
    padding: 20,
    marginBottom: 24,
  },
  voiceTitle: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "800",
  },
  voiceDescription: {
    color: "#B6D2D4",
    fontSize: 13,
    lineHeight: 21,
    marginTop: 8,
  },
  voiceButton: {
    backgroundColor: "#20BFA9",
    borderRadius: 13,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 17,
  },
  voiceButtonText: {
    color: "#061C25",
    fontWeight: "800",
    fontSize: 13,
  },
  profileCard: {
    backgroundColor: "#112338",
    borderRadius: 19,
    borderWidth: 1,
    borderColor: "#294055",
    padding: 21,
    marginBottom: 23,
  },
  profileLabel: {
    color: "#71869A",
    fontSize: 12,
    marginTop: 16,
  },
  profileValue: {
    color: "#EAF2F8",
    fontSize: 15,
    fontWeight: "600",
    marginTop: 5,
  },
  logoutButton: {
    height: 55,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#D66B76",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
  logoutText: {
    color: "#F08B96",
    fontSize: 15,
    fontWeight: "700",
  },
  footer: {
    color: "#71869A",
    textAlign: "center",
    fontSize: 11,
    marginTop: 18,
  },
  card: {
    backgroundColor: "#112B3D",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#21475A",
    padding: 22,
    marginTop: 20,
  },
  primaryButton: {
    backgroundColor: "#20BFA9",
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 14,
    marginTop: 15,
  },
  primaryButtonText: {
    color: "#061C25",
    fontWeight: "800",
  },
  secondaryButton: {
    padding: 15,
    marginTop: 5,
  },
  secondaryButtonText: {
    color: "#43DDC3",
    fontWeight: "600",
  },
  errorTitle: {
    color: "#FFFFFF",
    fontSize: 21,
    fontWeight: "800",
  },
  errorText: {
    color: "#A6B5C5",
    textAlign: "center",
    marginTop: 12,
    lineHeight: 22,
  },
});

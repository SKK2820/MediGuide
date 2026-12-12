
import { useState } from "react";
import { useRouter } from "expo-router";
import {
  View,
  Text,
  Pressable,
  TextInput,
  ScrollView,
  StyleSheet,
  StatusBar,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from "react-native";
import * as SecureStore from "expo-secure-store";

type Language = "ta" | "hi" | "en";

const LANGUAGE_OPTIONS: {
  code: Language;
  name: string;
  nativeName: string;
  greeting: string;
  symbol: string;
}[] = [
  {
    code: "ta",
    name: "Tamil",
    nativeName: "தமிழ்",
    greeting: "வணக்கம்",
    symbol: "அ",
  },
  {
    code: "hi",
    name: "Hindi",
    nativeName: "हिन्दी",
    greeting: "नमस्ते",
    symbol: "अ",
  },
  {
    code: "en",
    name: "English",
    nativeName: "English",
    greeting: "Hello",
    symbol: "A",
  },
];

const DEFAULT_MEALS = {
  breakfast: "08:00",
  lunch: "13:00",
  dinner: "20:00",
};

const SETUP_KEY = "mediguide_patient_setup";

function isValidTime(value: string) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export default function PatientSetupScreen() {
  const router = useRouter();

  const [step, setStep] = useState<1 | 2>(1);
  const [language, setLanguage] = useState<Language>("ta");
  const [breakfast, setBreakfast] = useState(DEFAULT_MEALS.breakfast);
  const [lunch, setLunch] = useState(DEFAULT_MEALS.lunch);
  const [dinner, setDinner] = useState(DEFAULT_MEALS.dinner);
  const [useDefaults, setUseDefaults] = useState(true);
  const [saving, setSaving] = useState(false);

  function continueToMeals() {
    if (!language) {
      Alert.alert("Choose a language", "Please select your preferred language.");
      return;
    }

    setStep(2);
  }

  function applyDefaults() {
    setBreakfast(DEFAULT_MEALS.breakfast);
    setLunch(DEFAULT_MEALS.lunch);
    setDinner(DEFAULT_MEALS.dinner);
    setUseDefaults(true);
  }

  async function saveSetup() {
    if (
      !isValidTime(breakfast) ||
      !isValidTime(lunch) ||
      !isValidTime(dinner)
    ) {
      Alert.alert(
        "Check your meal times",
        "Enter all times in 24-hour HH:MM format, for example 08:00."
      );
      return;
    }

    try {
      setSaving(true);

      const setup = {
        language,
        meals: {
          breakfast,
          lunch,
          dinner,
        },
        used_default_meal_times: useDefaults,
        completed: true,
        saved_at: new Date().toISOString(),
      };

      await SecureStore.setItemAsync(SETUP_KEY, JSON.stringify(setup));

      Alert.alert(
        "Setup saved",
        "Your language and meal-time preferences have been saved on this device.",
        [
          {
            text: "Continue",
            onPress: () => router.replace("/dashboard"),
          },
        ]
      );
    } catch {
      Alert.alert(
        "Unable to save",
        "Your setup could not be saved. Please try again."
      );
    } finally {
      setSaving(false);
    }
  }

  function updateMealTime(
    setter: (value: string) => void,
    value: string
  ) {
    setUseDefaults(false);
    setter(value);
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
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topRow}>
          <Pressable
            onPress={() => {
              if (step === 2) {
                setStep(1);
              } else {
                router.replace("/dashboard");
              }
            }}
          >
            <Text style={styles.backText}>←  Back</Text>
          </Pressable>

          <Text style={styles.stepText}>STEP {step} OF 2</Text>
        </View>

        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              { width: step === 1 ? "50%" : "100%" },
            ]}
          />
        </View>

        <View style={styles.brandRow}>
          <View style={styles.logo}>
            <Text style={styles.logoText}>✚</Text>
          </View>
          <Text style={styles.brand}>MediGuide</Text>
        </View>

        {step === 1 ? (
          <>
            <Text style={styles.eyebrow}>LET'S GET STARTED</Text>
            <Text style={styles.heading}>Choose your language</Text>
            <Text style={styles.description}>
              Select the language you feel most comfortable speaking and
              listening to.
            </Text>

            <View style={styles.languageList}>
              {LANGUAGE_OPTIONS.map((item) => {
                const selected = language === item.code;

                return (
                  <Pressable
                    key={item.code}
                    onPress={() => setLanguage(item.code)}
                    style={[
                      styles.languageCard,
                      selected && styles.languageCardSelected,
                    ]}
                  >
                    <View
                      style={[
                        styles.languageSymbol,
                        selected && styles.languageSymbolSelected,
                      ]}
                    >
                      <Text
                        style={[
                          styles.languageSymbolText,
                          selected && styles.languageSymbolTextSelected,
                        ]}
                      >
                        {item.symbol}
                      </Text>
                    </View>

                    <View style={styles.languageDetails}>
                      <Text style={styles.languageName}>{item.name}</Text>
                      <Text style={styles.nativeName}>{item.nativeName}</Text>
                      <Text style={styles.greeting}>{item.greeting}</Text>
                    </View>

                    <View
                      style={[
                        styles.radio,
                        selected && styles.radioSelected,
                      ]}
                    >
                      {selected && <View style={styles.radioDot} />}
                    </View>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.infoBox}>
              <Text style={styles.infoText}>
                Your selected language will be used for future voice guidance.
              </Text>
            </View>

            <Pressable
              style={styles.primaryButton}
              onPress={continueToMeals}
            >
              <Text style={styles.primaryButtonText}>Continue</Text>
              <Text style={styles.buttonArrow}>→</Text>
            </Pressable>
          </>
        ) : (
          <>
            <Text style={styles.eyebrow}>DAILY ROUTINE</Text>
            <Text style={styles.heading}>When do you eat?</Text>
            <Text style={styles.description}>
              Set your usual meal times. These preferences will help us
              prepare your routine after your prescription is reviewed.
            </Text>

            <MealTimeField
              symbol="☀"
              title="Breakfast"
              subtitle="Morning meal"
              value={breakfast}
              onChange={(value) => updateMealTime(setBreakfast, value)}
            />

            <MealTimeField
              symbol="◉"
              title="Lunch"
              subtitle="Afternoon meal"
              value={lunch}
              onChange={(value) => updateMealTime(setLunch, value)}
            />

            <MealTimeField
              symbol="☾"
              title="Dinner"
              subtitle="Evening meal"
              value={dinner}
              onChange={(value) => updateMealTime(setDinner, value)}
            />

            <Pressable
              style={[
                styles.defaultButton,
                useDefaults && styles.defaultButtonSelected,
              ]}
              onPress={applyDefaults}
            >
              <Text style={styles.defaultButtonText}>
                ↻  Use suggested times
              </Text>
              <Text style={styles.defaultCaption}>
                Breakfast 8:00 · Lunch 13:00 · Dinner 20:00
              </Text>
            </Pressable>

            <Text style={styles.timeHint}>
              Enter time in 24-hour format (HH:MM), for example 08:00 or
              20:00.
            </Text>

            <Pressable
              style={[
                styles.primaryButton,
                saving && styles.buttonDisabled,
              ]}
              onPress={saveSetup}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator color="#061C25" />
              ) : (
                <>
                  <Text style={styles.primaryButtonText}>Save My Setup</Text>
                  <Text style={styles.buttonArrow}>✓</Text>
                </>
              )}
            </Pressable>
          </>
        )}

        <Text style={styles.footer}>
          MediGuide · Care that speaks your language.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function MealTimeField({
  symbol,
  title,
  subtitle,
  value,
  onChange,
}: {
  symbol: string;
  title: string;
  subtitle: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <View style={styles.mealCard}>
      <View style={styles.mealIcon}>
        <Text style={styles.mealIconText}>{symbol}</Text>
      </View>

      <View style={styles.mealDetails}>
        <Text style={styles.mealTitle}>{title}</Text>
        <Text style={styles.mealSubtitle}>{subtitle}</Text>
      </View>

      <TextInput
        style={styles.timeInput}
        value={value}
        onChangeText={onChange}
        placeholder="08:00"
        placeholderTextColor="#71869A"
        keyboardType="numbers-and-punctuation"
        maxLength={5}
        returnKeyType="done"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#081525",
  },
  content: {
    paddingHorizontal: 24,
    paddingTop: 58,
    paddingBottom: 35,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 19,
  },
  backText: {
    color: "#43DDC3",
    fontSize: 15,
    fontWeight: "700",
  },
  stepText: {
    color: "#71869A",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1,
  },
  progressTrack: {
    height: 5,
    borderRadius: 5,
    backgroundColor: "#20364A",
    overflow: "hidden",
    marginBottom: 31,
  },
  progressFill: {
    height: 5,
    borderRadius: 5,
    backgroundColor: "#20BFA9",
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 35,
  },
  logo: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: "#20BFA9",
    alignItems: "center",
    justifyContent: "center",
  },
  logoText: {
    color: "#FFFFFF",
    fontSize: 24,
    fontWeight: "bold",
  },
  brand: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "800",
  },
  eyebrow: {
    color: "#43DDC3",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1.4,
    marginBottom: 11,
  },
  heading: {
    color: "#FFFFFF",
    fontSize: 29,
    lineHeight: 36,
    fontWeight: "800",
  },
  description: {
    color: "#A6B5C5",
    fontSize: 14,
    lineHeight: 22,
    marginTop: 11,
    marginBottom: 25,
  },
  languageList: {
    gap: 13,
  },
  languageCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#112338",
    borderWidth: 1,
    borderColor: "#294055",
    borderRadius: 18,
    padding: 15,
    gap: 14,
  },
  languageCardSelected: {
    borderColor: "#20BFA9",
    backgroundColor: "#123344",
  },
  languageSymbol: {
    width: 53,
    height: 53,
    borderRadius: 16,
    backgroundColor: "#20364A",
    alignItems: "center",
    justifyContent: "center",
  },
  languageSymbolSelected: {
    backgroundColor: "#164B4C",
  },
  languageSymbolText: {
    color: "#A6B5C5",
    fontSize: 24,
    fontWeight: "800",
  },
  languageSymbolTextSelected: {
    color: "#43DDC3",
  },
  languageDetails: {
    flex: 1,
  },
  languageName: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
  },
  nativeName: {
    color: "#A6B5C5",
    fontSize: 14,
    marginTop: 3,
  },
  greeting: {
    color: "#43DDC3",
    fontSize: 12,
    marginTop: 3,
  },
  radio: {
    width: 23,
    height: 23,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "#71869A",
    alignItems: "center",
    justifyContent: "center",
  },
  radioSelected: {
    borderColor: "#43DDC3",
  },
  radioDot: {
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: "#43DDC3",
  },
  infoBox: {
    backgroundColor: "#102E3B",
    borderRadius: 14,
    padding: 15,
    marginTop: 20,
  },
  infoText: {
    color: "#B6D2D4",
    fontSize: 12,
    lineHeight: 19,
  },
  mealCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#112338",
    borderWidth: 1,
    borderColor: "#294055",
    borderRadius: 17,
    padding: 13,
    marginBottom: 13,
    gap: 11,
  },
  mealIcon: {
    width: 47,
    height: 47,
    borderRadius: 15,
    backgroundColor: "#164B4C",
    alignItems: "center",
    justifyContent: "center",
  },
  mealIconText: {
    color: "#43DDC3",
    fontSize: 25,
    fontWeight: "700",
  },
  mealDetails: {
    flex: 1,
  },
  mealTitle: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
  },
  mealSubtitle: {
    color: "#8298AA",
    fontSize: 11,
    marginTop: 4,
  },
  timeInput: {
    width: 79,
    height: 43,
    borderWidth: 1,
    borderColor: "#3A596E",
    backgroundColor: "#081525",
    borderRadius: 11,
    color: "#FFFFFF",
    textAlign: "center",
    fontSize: 15,
    fontWeight: "700",
  },
  defaultButton: {
    borderWidth: 1,
    borderColor: "#294055",
    backgroundColor: "#112338",
    borderRadius: 15,
    padding: 15,
    marginTop: 8,
  },
  defaultButtonSelected: {
    borderColor: "#20BFA9",
  },
  defaultButtonText: {
    color: "#43DDC3",
    fontSize: 14,
    fontWeight: "800",
  },
  defaultCaption: {
    color: "#A6B5C5",
    fontSize: 11,
    marginTop: 7,
  },
  timeHint: {
    color: "#71869A",
    fontSize: 11,
    lineHeight: 18,
    marginTop: 14,
    marginBottom: 8,
  },
  primaryButton: {
    height: 58,
    borderRadius: 16,
    backgroundColor: "#20BFA9",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 20,
  },
  primaryButtonText: {
    color: "#061C25",
    fontSize: 16,
    fontWeight: "800",
  },
  buttonArrow: {
    position: "absolute",
    right: 21,
    color: "#061C25",
    fontSize: 22,
    fontWeight: "800",
  },
  buttonDisabled: {
    opacity: 0.65,
  },
  footer: {
    color: "#71869A",
    fontSize: 11,
    textAlign: "center",
    marginTop: 27,
  },
});

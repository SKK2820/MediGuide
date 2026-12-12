import { useCallback, useState } from "react";
import { useFocusEffect, useRouter } from "expo-router";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  Image,
  Alert,
  StatusBar,
  ActivityIndicator,
} from "react-native";

import {
  getSavedDocuments,
  SavedDocuments,
  DocumentType,
  uploadSavedDocument,
} from "../../services/documents";
import { analyzeUploadedDocuments } from "../../services/api";

export default function DocumentsScreen() {
  const router = useRouter();

  const [documents, setDocuments] = useState<SavedDocuments>({
    prescription: null,
    bill: null,
  });
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [analysisComplete, setAnalysisComplete] = useState(false);

  const loadDocuments = useCallback(async () => {
    try {
      setLoading(true);
      const saved = await getSavedDocuments();
      setDocuments(saved);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadDocuments();
    }, [loadDocuments])
  );

  function openCamera(type: DocumentType) {
    router.push({
      pathname: "/setup/capture",
      params: { type },
    });
  }

  const hasBoth = Boolean(documents.prescription && documents.bill);
  const bothUploaded = Boolean(
    documents.prescription?.uploaded && documents.bill?.uploaded
  );

  async function performUpload() {
    try {
      setWorking(true);

      if (!documents.prescription || !documents.bill) {
        throw new Error("Capture both documents before uploading.");
      }

      await uploadSavedDocument("prescription");
      await uploadSavedDocument("bill");
      await loadDocuments();

      Alert.alert(
        "Secure upload complete",
        "Both documents have been uploaded to your private MediGuide server. They have not yet been analyzed or approved."
      );
    } catch (error) {
      await loadDocuments();
      Alert.alert(
        "Upload incomplete",
        error instanceof Error ? error.message : "Please try again."
      );
    } finally {
      setWorking(false);
    }
  }

  function askUploadConsent() {
    Alert.alert(
      "Upload medical documents?",
      "Your prescription and pharmacy bill images will be sent over your local network to your MediGuide Flask server and stored in a private folder linked to your patient account. Continue?",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Upload securely", onPress: () => { void performUpload(); } },
      ]
    );
  }

  async function performAnalysis() {
    try {
      setWorking(true);
      const result = await analyzeUploadedDocuments();
      setAnalysisComplete(true);

      Alert.alert(
        "Preliminary comparison complete",
        `${result.message || "The documents were analyzed."}\n\nCase reference: ${result.case_id ?? "Not returned"}\nItems requiring review: ${result.items_requiring_review ?? "Not available"}`
      );
    } catch (error) {
      Alert.alert(
        "Analysis could not be completed",
        error instanceof Error ? error.message : "Please try again."
      );
    } finally {
      setWorking(false);
    }
  }

  function askAnalysisConsent() {
    Alert.alert(
      "Consent to AI document analysis",
      "Your uploaded prescription and bill images will be sent from your MediGuide server to the Google Gemini API for preliminary text extraction and comparison. AI can misread handwriting or medicine details. The result is not medical advice or approval; a pharmacist must review it before a schedule can be created. Do you consent to this processing?",
      [
        { text: "Cancel", style: "cancel" },
        { text: "I consent — analyze", onPress: () => { void performAnalysis(); } },
      ]
    );
  }

  function finishCapture() {
    router.replace("/dashboard");
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Pressable onPress={() => router.back()}>
          <Text style={styles.back}>← Back</Text>
        </Pressable>

        <View style={styles.brandRow}>
          <View style={styles.logo}>
            <Text style={styles.logoText}>✚</Text>
          </View>
          <Text style={styles.brand}>MediGuide</Text>
        </View>

        <Text style={styles.eyebrow}>MEDICATION SETUP · DOCUMENTS</Text>
        <Text style={styles.heading}>Add your documents</Text>
        <Text style={styles.description}>
          Photograph the doctor's prescription and the pharmacy bill. Upload
          both to your private server before requesting preliminary analysis.
        </Text>

        <DocumentCard
          title="Doctor's Prescription"
          subtitle="Capture the complete prescription with medicine names and instructions visible."
          document={documents.prescription}
          loading={loading}
          onPress={() => openCamera("prescription")}
        />

        <DocumentCard
          title="Pharmacy Bill"
          subtitle="Capture the complete bill, including medicine names, strengths and quantities."
          document={documents.bill}
          loading={loading}
          onPress={() => openCamera("bill")}
        />

        <View style={styles.notice}>
          <Text style={styles.noticeTitle}>Privacy and safety</Text>
          <Text style={styles.noticeText}>
            Images are uploaded to a private server folder and are not publicly
            accessible. AI analysis is a separate step and requires your
            consent. No medication schedule is approved by this process.
          </Text>
        </View>

        <View style={styles.statusCard}>
          <View style={styles.statusRow}>
            <View style={[styles.statusDot, documents.prescription && styles.statusDotDone]} />
            <Text style={styles.statusText}>Prescription captured</Text>
            <Text style={styles.statusValue}>
              {documents.prescription ? "Yes" : "No"}
            </Text>
          </View>
          <View style={styles.statusRow}>
            <View style={[styles.statusDot, documents.bill && styles.statusDotDone]} />
            <Text style={styles.statusText}>Pharmacy bill captured</Text>
            <Text style={styles.statusValue}>{documents.bill ? "Yes" : "No"}</Text>
          </View>
          <View style={styles.statusRow}>
            <View style={[styles.statusDot, documents.prescription?.uploaded && styles.statusDotDone]} />
            <Text style={styles.statusText}>Prescription uploaded</Text>
            <Text style={styles.statusValue}>
              {documents.prescription?.uploaded ? "Yes" : "No"}
            </Text>
          </View>
          <View style={styles.statusRow}>
            <View style={[styles.statusDot, documents.bill?.uploaded && styles.statusDotDone]} />
            <Text style={styles.statusText}>Bill uploaded</Text>
            <Text style={styles.statusValue}>
              {documents.bill?.uploaded ? "Yes" : "No"}
            </Text>
          </View>
        </View>

        <Pressable
          style={[
            styles.primaryButton,
            (!hasBoth || bothUploaded || working || loading) && styles.disabledButton,
          ]}
          onPress={askUploadConsent}
          disabled={!hasBoth || bothUploaded || working || loading}
        >
          {working ? (
            <ActivityIndicator color="#061C25" />
          ) : (
            <Text style={styles.primaryButtonText}>
              {bothUploaded ? "Documents uploaded" : "Securely Upload Both Documents"}
            </Text>
          )}
        </Pressable>

        <Pressable
          style={[
            styles.analyzeButton,
            (!bothUploaded || working || analysisComplete) && styles.disabledButton,
          ]}
          onPress={askAnalysisConsent}
          disabled={!bothUploaded || working || analysisComplete}
        >
          <Text style={styles.analyzeButtonText}>
            {analysisComplete ? "Analysis submitted" : "Analyze & Compare Documents"}
          </Text>
        </Pressable>

        <Text style={styles.analysisHint}>
          AI extraction is preliminary. Any mismatch, uncertainty or apparent
          match still requires pharmacist review.
        </Text>

        <Pressable style={styles.dashboardButton} onPress={finishCapture}>
          <Text style={styles.dashboardButtonText}>Back to Dashboard</Text>
        </Pressable>

        <Text style={styles.footer}>
          MediGuide · Care that speaks your language.
        </Text>
      </ScrollView>
    </View>
  );
}

function DocumentCard({
  title,
  subtitle,
  document,
  loading,
  onPress,
}: {
  title: string;
  subtitle: string;
  document: {
    uri: string;
    fileName: string;
    capturedAt: string;
    uploaded: boolean;
  } | null;
  loading: boolean;
  onPress: () => void;
}) {
  return (
    <View style={styles.documentCard}>
      <View style={styles.documentHeader}>
        <View style={styles.documentIcon}>
          <Text style={styles.documentIconText}>▤</Text>
        </View>
        <View style={styles.documentInfo}>
          <Text style={styles.documentTitle}>{title}</Text>
          <Text style={styles.documentSubtitle}>{subtitle}</Text>
        </View>
      </View>

      {document && (
        <Image
          source={{ uri: document.uri }}
          style={styles.thumbnail}
          resizeMode="contain"
        />
      )}

      <View style={styles.documentFooter}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.documentStatus, document && styles.documentStatusDone]}>
            {loading
              ? "Checking..."
              : !document
                ? "Not captured yet"
                : document.uploaded
                  ? "✓ Securely uploaded"
                  : "✓ Saved on this phone"}
          </Text>
          {document && (
            <Text style={styles.documentDate}>
              {new Date(document.capturedAt).toLocaleString()}
            </Text>
          )}
        </View>

        <Pressable style={styles.captureButton} onPress={onPress} disabled={loading}>
          <Text style={styles.captureButtonText}>
            {document ? "Retake" : "Capture"}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#081525" },
  content: { paddingHorizontal: 23, paddingTop: 58, paddingBottom: 40 },
  back: { color: "#43DDC3", fontSize: 15, fontWeight: "700", marginBottom: 30 },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 30 },
  logo: { width: 41, height: 41, borderRadius: 13, backgroundColor: "#20BFA9", alignItems: "center", justifyContent: "center" },
  logoText: { color: "#FFFFFF", fontSize: 24, fontWeight: "bold" },
  brand: { color: "#FFFFFF", fontSize: 20, fontWeight: "800" },
  eyebrow: { color: "#43DDC3", fontSize: 10, fontWeight: "800", letterSpacing: 1.3, marginBottom: 10 },
  heading: { color: "#FFFFFF", fontSize: 29, fontWeight: "800" },
  description: { color: "#A6B5C5", fontSize: 14, lineHeight: 22, marginTop: 10, marginBottom: 24 },
  documentCard: { backgroundColor: "#112338", borderRadius: 19, borderWidth: 1, borderColor: "#294055", padding: 16, marginBottom: 17 },
  documentHeader: { flexDirection: "row", alignItems: "center", gap: 12 },
  documentIcon: { width: 48, height: 48, backgroundColor: "#164B4C", borderRadius: 15, alignItems: "center", justifyContent: "center" },
  documentIconText: { color: "#43DDC3", fontSize: 27 },
  documentInfo: { flex: 1 },
  documentTitle: { color: "#FFFFFF", fontSize: 15, fontWeight: "800" },
  documentSubtitle: { color: "#A6B5C5", fontSize: 11, lineHeight: 17, marginTop: 5 },
  thumbnail: { width: "100%", height: 155, borderRadius: 12, backgroundColor: "#081525", marginTop: 15 },
  documentFooter: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 15 },
  documentStatus: { color: "#8298AA", fontSize: 12, fontWeight: "600" },
  documentStatusDone: { color: "#43DDC3" },
  documentDate: { color: "#71869A", fontSize: 10, marginTop: 5 },
  captureButton: { backgroundColor: "#164B4C", paddingHorizontal: 17, paddingVertical: 11, borderRadius: 11 },
  captureButtonText: { color: "#43DDC3", fontSize: 12, fontWeight: "800" },
  notice: { backgroundColor: "#332B20", borderWidth: 1, borderColor: "#68502D", borderRadius: 15, padding: 15, marginTop: 7 },
  noticeTitle: { color: "#F5CB7A", fontSize: 13, fontWeight: "800" },
  noticeText: { color: "#D9C9A6", fontSize: 12, lineHeight: 19, marginTop: 7 },
  statusCard: { backgroundColor: "#112338", borderRadius: 16, borderWidth: 1, borderColor: "#294055", padding: 15, marginTop: 19 },
  statusRow: { flexDirection: "row", alignItems: "center", paddingVertical: 8, gap: 9 },
  statusDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: "#536577" },
  statusDotDone: { backgroundColor: "#43DDC3" },
  statusText: { color: "#A6B5C5", fontSize: 12, flex: 1 },
  statusValue: { color: "#EAF2F8", fontSize: 12, fontWeight: "700" },
  primaryButton: { height: 55, borderRadius: 15, backgroundColor: "#20BFA9", alignItems: "center", justifyContent: "center", marginTop: 19, paddingHorizontal: 10 },
  primaryButtonText: { color: "#061C25", fontSize: 14, fontWeight: "800" },
  analyzeButton: { height: 55, borderRadius: 15, backgroundColor: "#164B4C", borderWidth: 1, borderColor: "#43DDC3", alignItems: "center", justifyContent: "center", marginTop: 11, paddingHorizontal: 10 },
  analyzeButtonText: { color: "#43DDC3", fontSize: 14, fontWeight: "800" },
  disabledButton: { opacity: 0.4 },
  analysisHint: { color: "#8298AA", fontSize: 11, lineHeight: 17, textAlign: "center", marginTop: 12 },
  dashboardButton: { paddingVertical: 16, alignItems: "center", marginTop: 8 },
  dashboardButtonText: { color: "#A6B5C5", fontSize: 13, fontWeight: "700" },
  footer: { color: "#71869A", fontSize: 10, lineHeight: 17, textAlign: "center", marginTop: 17 },
});

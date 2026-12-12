
import { useRef, useState } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Image,
  ActivityIndicator,
  StatusBar,
  Alert,
} from "react-native";

import {
  CameraView,
  useCameraPermissions,
} from "expo-camera";

import {
  DocumentType,
  saveDocument,
} from "../../services/documents";

export default function DocumentCaptureScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ type?: string }>();

  const documentType: DocumentType =
    params.type === "bill" ? "bill" : "prescription";

  const cameraRef = useRef<CameraView>(null);

  const [permission, requestPermission] = useCameraPermissions();
  const [cameraReady, setCameraReady] = useState(false);
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [takingPhoto, setTakingPhoto] = useState(false);

  const isPrescription = documentType === "prescription";

  const title = isPrescription
    ? "Doctor's Prescription"
    : "Pharmacy Bill";

  const instruction = isPrescription
    ? "Place your doctor's prescription flat and capture the complete page."
    : "Place your pharmacy bill clearly in front of the camera.";

  async function takePhoto() {
    if (!cameraRef.current || !cameraReady || takingPhoto) {
      return;
    }

    try {
      setTakingPhoto(true);

      const picture = await cameraRef.current.takePictureAsync({
        quality: 0.85,
        shutterSound: true,
      });

      if (picture?.uri) {
        setPhotoUri(picture.uri);
      }
    } catch {
      Alert.alert(
        "Camera error",
        "Unable to capture the photograph. Please try again."
      );
    } finally {
      setTakingPhoto(false);
    }
  }

  async function confirmPhoto() {
    if (!photoUri || saving) {
      return;
    }

    try {
      setSaving(true);

      await saveDocument(documentType, photoUri);

      Alert.alert(
        "Photo saved",
        `${title} has been saved on this device.`,
        [
          {
            text: "Continue",
            onPress: () => router.back(),
          },
        ]
      );
    } catch (error) {
      Alert.alert(
        "Unable to save photo",
        error instanceof Error
          ? error.message
          : "Please try capturing the photograph again."
      );
    } finally {
      setSaving(false);
    }
  }

  if (!permission) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#43DDC3" />
        <Text style={styles.message}>
          Checking camera permission...
        </Text>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.center}>
        <Text style={styles.permissionIcon}>📷</Text>

        <Text style={styles.permissionTitle}>
          Camera access required
        </Text>

        <Text style={styles.message}>
          MediGuide needs camera access to photograph your
          prescription and pharmacy bill.
        </Text>

        {permission.canAskAgain ? (
          <Pressable
            style={styles.primaryButton}
            onPress={requestPermission}
          >
            <Text style={styles.primaryButtonText}>
              Allow Camera Access
            </Text>
          </Pressable>
        ) : (
          <Text style={styles.message}>
            Camera permission was denied. Please enable it
            in your Android app settings.
          </Text>
        )}

        <Pressable
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backText}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      <View style={styles.header}>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.backText}>← Back</Text>
        </Pressable>

        <Text style={styles.headerTitle}>
          {isPrescription ? "STEP 1 OF 2" : "STEP 2 OF 2"}
        </Text>
      </View>

      <Text style={styles.title}>{title}</Text>
      <Text style={styles.instruction}>{instruction}</Text>

      <View style={styles.previewContainer}>
        {photoUri ? (
          <Image
            source={{ uri: photoUri }}
            style={styles.preview}
            resizeMode="contain"
          />
        ) : (
          <CameraView
            ref={cameraRef}
            style={styles.camera}
            facing="back"
            mode="picture"
            onCameraReady={() => setCameraReady(true)}
          />
        )}

        {!photoUri && (
          <View
            pointerEvents="none"
            style={styles.frameOverlay}
          >
            <View style={styles.frame}>
              <Text style={styles.frameText}>
                Place the complete document inside this area
              </Text>
            </View>
          </View>
        )}
      </View>

      {photoUri ? (
        <View style={styles.actions}>
          <Text style={styles.previewTitle}>
            Review your photograph
          </Text>

          <Text style={styles.previewDescription}>
            Make sure all medicine names, quantities and
            printed details are clearly visible.
          </Text>

          <Pressable
            style={styles.primaryButton}
            onPress={confirmPhoto}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color="#061C25" />
            ) : (
              <Text style={styles.primaryButtonText}>
                Use This Photo
              </Text>
            )}
          </Pressable>

          <Pressable
            style={styles.secondaryButton}
            onPress={() => setPhotoUri(null)}
            disabled={saving}
          >
            <Text style={styles.secondaryButtonText}>
              Retake Photograph
            </Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.actions}>
          <Pressable
            style={[
              styles.shutterButton,
              (!cameraReady || takingPhoto) && styles.disabled,
            ]}
            onPress={takePhoto}
            disabled={!cameraReady || takingPhoto}
          >
            {takingPhoto ? (
              <ActivityIndicator color="#061C25" />
            ) : (
              <View style={styles.shutterInner} />
            )}
          </Pressable>

          <Text style={styles.cameraHint}>
            {cameraReady
              ? "Tap the circle to capture"
              : "Preparing camera..."}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#081525",
    paddingHorizontal: 20,
    paddingTop: 58,
    paddingBottom: 25,
  },
  center: {
    flex: 1,
    backgroundColor: "#081525",
    justifyContent: "center",
    alignItems: "center",
    padding: 28,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 25,
  },
  backText: {
    color: "#43DDC3",
    fontSize: 15,
    fontWeight: "700",
  },
  headerTitle: {
    color: "#71869A",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1,
  },
  title: {
    color: "#FFFFFF",
    fontSize: 25,
    fontWeight: "800",
  },
  instruction: {
    color: "#A6B5C5",
    fontSize: 13,
    lineHeight: 21,
    marginTop: 9,
    marginBottom: 20,
  },
  previewContainer: {
    flex: 1,
    minHeight: 260,
    borderRadius: 20,
    overflow: "hidden",
    backgroundColor: "#112338",
    borderWidth: 1,
    borderColor: "#294055",
    position: "relative",
  },
  camera: {
    flex: 1,
  },
  preview: {
    width: "100%",
    height: "100%",
    backgroundColor: "#112338",
  },
  frameOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    padding: 25,
  },
  frame: {
    width: "90%",
    height: "75%",
    borderWidth: 2,
    borderColor: "#43DDC3",
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "flex-end",
    padding: 12,
  },
  frameText: {
    color: "#FFFFFF",
    backgroundColor: "#081525CC",
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    fontSize: 11,
    textAlign: "center",
  },
  actions: {
    alignItems: "center",
    paddingTop: 22,
  },
  shutterButton: {
    width: 76,
    height: 76,
    borderRadius: 40,
    borderWidth: 5,
    borderColor: "#43DDC3",
    alignItems: "center",
    justifyContent: "center",
  },
  shutterInner: {
    width: 56,
    height: 56,
    borderRadius: 30,
    backgroundColor: "#20BFA9",
  },
  cameraHint: {
    color: "#A6B5C5",
    fontSize: 12,
    marginTop: 12,
  },
  previewTitle: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "800",
    marginBottom: 7,
  },
  previewDescription: {
    color: "#A6B5C5",
    fontSize: 12,
    textAlign: "center",
    lineHeight: 19,
    marginBottom: 17,
  },
  primaryButton: {
    width: "100%",
    height: 55,
    borderRadius: 15,
    backgroundColor: "#20BFA9",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
  primaryButtonText: {
    color: "#061C25",
    fontSize: 15,
    fontWeight: "800",
  },
  secondaryButton: {
    width: "100%",
    height: 50,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 7,
  },
  secondaryButtonText: {
    color: "#43DDC3",
    fontSize: 14,
    fontWeight: "700",
  },
  disabled: {
    opacity: 0.5,
  },
  permissionIcon: {
    fontSize: 50,
    marginBottom: 20,
  },
  permissionTitle: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "800",
    textAlign: "center",
  },
  message: {
    color: "#A6B5C5",
    fontSize: 14,
    lineHeight: 22,
    textAlign: "center",
    marginTop: 12,
  },
  backButton: {
    padding: 18,
    marginTop: 8,
  },
});

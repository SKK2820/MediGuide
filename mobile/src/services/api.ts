
import * as SecureStore from "expo-secure-store";
import { File, UploadType } from "expo-file-system";

// Update this address if your PC's Wi-Fi IPv4 address changes.
const API_BASE_URL = "http://192.168.29.199:5000/api/v1";

const TOKEN_KEY = "mediguide_access_token";

export interface User {
  user_id: number;
  full_name: string;
  username: string;
  email: string;
  role: "admin" | "pharmacist" | "patient" | "caregiver";
}

interface ApiResponse {
  ok: boolean;
  message?: string;
  error?: string;
  user?: User;
  invite_code?: string;
  access_token?: string;
  token_type?: string;
  expires_in?: number;

  document?: UploadedDocumentResponse;
  case_id?: number;
  status?: string;
  preliminary_status?: string;
  items_requiring_review?: number;
  pharmacist_review_required?: boolean;
  approved?: boolean;
}

export interface RegistrationData {
  full_name: string;
  username: string;
  email: string;
  phone: string;
  password: string;
  confirm_password: string;
  date_of_birth?: string;
}

export interface UploadedDocumentResponse {
  document_id: number;
  document_type: "prescription" | "bill";
  status: string;
  mime_type: string;
  size_bytes: number;
}

// ==========================================
// RESPONSE HANDLER
// ==========================================

async function parseResponse(response: Response): Promise<ApiResponse> {
  try {
    return await response.json();
  } catch {
    throw new Error(
      `Server returned an invalid response (HTTP ${response.status}).`
    );
  }
}

// ==========================================
// PUBLIC POST REQUEST
// ==========================================

async function postRequest(
  endpoint: string,
  body: object
): Promise<ApiResponse> {
  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
  } catch (error) {
    console.error("[MediGuide API] Connection failed:", error);

    throw new Error(
      "Cannot connect to MediGuide server. Check your Wi-Fi and Flask server."
    );
  }

  const data = await parseResponse(response);

  if (!response.ok || !data.ok) {
    throw new Error(data.error || data.message || "Request failed.");
  }

  return data;
}

// ==========================================
// AUTHENTICATED JSON REQUEST
// ==========================================

async function authenticatedJsonRequest(
  endpoint: string,
  body: object
): Promise<ApiResponse> {
  const token = await SecureStore.getItemAsync(TOKEN_KEY);

  if (!token) {
    throw new Error("Your session has expired. Please log in again.");
  }

  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
  } catch (error) {
    console.error("[MediGuide API] Request failed:", error);
    throw new Error("Cannot connect to MediGuide server.");
  }

  const data = await parseResponse(response);

  if (!response.ok || !data.ok) {
    if (response.status === 401 || response.status === 403) {
      await logout();
    }

    throw new Error(data.error || data.message || "Request failed.");
  }

  return data;
}

// ==========================================
// LOGIN
// ==========================================

export async function login(
  username: string,
  password: string
): Promise<User> {
  const data = await postRequest("/auth/login", {
    username,
    password,
  });

  if (!data.access_token || !data.user) {
    throw new Error("Invalid login response from server.");
  }

  await SecureStore.setItemAsync(TOKEN_KEY, data.access_token);

  return data.user;
}

// ==========================================
// REGISTRATION
// ==========================================

export async function registerPatient(
  details: RegistrationData
): Promise<ApiResponse> {
  return postRequest("/auth/register/patient", details);
}

export async function registerCaregiver(
  details: RegistrationData
): Promise<ApiResponse> {
  return postRequest("/auth/register/caregiver", details);
}

// ==========================================
// CURRENT USER
// ==========================================

export async function getCurrentUser(): Promise<User> {
  const token = await SecureStore.getItemAsync(TOKEN_KEY);

  if (!token) {
    throw new Error("No authentication token found.");
  }

  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}/auth/me`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  } catch (error) {
    console.error("[MediGuide API] Account verification failed:", error);
    throw new Error("Cannot connect to MediGuide server.");
  }

  const data = await parseResponse(response);

  if (!response.ok || !data.ok || !data.user) {
    if (response.status === 401 || response.status === 403) {
      await logout();
    }

    throw new Error(data.error || "Unable to verify your account.");
  }

  return data.user;
}

// ==========================================
// DOCUMENT UPLOAD
// Expo SDK 58 Native File Upload
// ==========================================

export async function uploadDocument(
  uri: string,
  documentType: "prescription" | "bill"
): Promise<UploadedDocumentResponse> {
  const token = await SecureStore.getItemAsync(TOKEN_KEY);

  if (!token) {
    throw new Error("Your session has expired. Please log in again.");
  }

  const localFile = new File(uri);

  if (!localFile.exists) {
    throw new Error(
      `The saved ${documentType} photograph cannot be found. Please capture it again.`
    );
  }

  const uploadUrl = `${API_BASE_URL}/documents/upload`;

  console.log("-----------------------------------------");
  console.log("[MediGuide Upload] Starting upload");
  console.log("[MediGuide Upload] URL:", uploadUrl);
  console.log("[MediGuide Upload] Type:", documentType);
  console.log("[MediGuide Upload] File:", localFile.name);
  console.log("[MediGuide Upload] Size:", localFile.size);
  console.log("-----------------------------------------");

  try {
    const result = await localFile.upload(uploadUrl, {
      httpMethod: "POST",

      uploadType: UploadType.MULTIPART,

      fieldName: "file",

      mimeType: "image/jpeg",

      headers: {
        Authorization: `Bearer ${token}`,
      },

      parameters: {
        document_type: documentType,
      },

      onProgress: ({ bytesSent, totalBytes }) => {
        const percentage =
          totalBytes > 0
            ? Math.round((bytesSent / totalBytes) * 100)
            : 0;

        console.log(
          `[MediGuide Upload] ${documentType}: ${percentage}%`
        );
      },
    });

    console.log(
      "[MediGuide Upload] Server HTTP status:",
      result.status
    );

    console.log(
      "[MediGuide Upload] Server response:",
      result.body
    );

    let data: ApiResponse;

    try {
      data = JSON.parse(result.body);
    } catch {
      throw new Error(
        `The server returned an invalid response (HTTP ${result.status}).`
      );
    }

    if (result.status === 401 || result.status === 403) {
      await logout();
    }

    if (
      result.status < 200 ||
      result.status >= 300 ||
      !data.ok ||
      !data.document
    ) {
      throw new Error(
        data.error || data.message || `Upload failed (HTTP ${result.status}).`
      );
    }

    return data.document;

  } catch (error) {
    console.error("[MediGuide Upload] Upload error:", error);

    if (error instanceof Error && error.message) {
      throw error;
    }

    throw new Error(
      "Upload failed. Check the connection to your Flask server."
    );
  }
}

// ==========================================
// AI DOCUMENT ANALYSIS
// ==========================================

export async function analyzeUploadedDocuments(): Promise<ApiResponse> {
  // The mobile UI must collect explicit consent before this is called.
  return authenticatedJsonRequest("/documents/analyze", {
    consent: true,
  });
}

// ==========================================
// LOGOUT
// ==========================================

export async function logout(): Promise<void> {
  await SecureStore.deleteItemAsync(TOKEN_KEY);
}

// ==========================================
// STORED TOKEN
// ==========================================

export async function getStoredToken(): Promise<string | null> {
  return SecureStore.getItemAsync(TOKEN_KEY);
}

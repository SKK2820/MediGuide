import * as SecureStore from "expo-secure-store";
import { File, Directory, Paths } from "expo-file-system";
import { uploadDocument } from "./api";

export type DocumentType = "prescription" | "bill";

export interface SavedDocument {
  uri: string;
  fileName: string;
  capturedAt: string;
  uploaded: boolean;
  serverDocumentId?: number;
  serverStatus?: string;
}

export interface SavedDocuments {
  prescription: SavedDocument | null;
  bill: SavedDocument | null;
}

const STORAGE_KEY = "mediguide_captured_documents";

const emptyDocuments: SavedDocuments = {
  prescription: null,
  bill: null,
};

export async function getSavedDocuments(): Promise<SavedDocuments> {
  try {
    const stored = await SecureStore.getItemAsync(STORAGE_KEY);
    if (!stored) return emptyDocuments;

    const parsed = JSON.parse(stored) as SavedDocuments;
    return {
      prescription: parsed.prescription || null,
      bill: parsed.bill || null,
    };
  } catch {
    return emptyDocuments;
  }
}

async function saveMetadata(documents: SavedDocuments): Promise<void> {
  await SecureStore.setItemAsync(STORAGE_KEY, JSON.stringify(documents));
}

export async function saveDocument(
  type: DocumentType,
  temporaryUri: string
): Promise<SavedDocument> {
  const directory = new Directory(Paths.document, "mediguide-documents");
  directory.create({ idempotent: true, intermediates: true });

  const fileName = `${type}-${Date.now()}.jpg`;
  const destination = new File(directory, fileName);
  const source = new File(temporaryUri);
  await source.copy(destination);

  const documents = await getSavedDocuments();
  const previous = documents[type];

  const saved: SavedDocument = {
    uri: destination.uri,
    fileName,
    capturedAt: new Date().toISOString(),
    uploaded: false,
  };

  documents[type] = saved;

  try {
    await saveMetadata(documents);
  } catch (error) {
    if (destination.exists) destination.delete();
    throw error;
  }

  // The server copy of an older document remains in the private server store;
  // the new local copy is marked unuploaded and will be uploaded as a new version.
  if (previous?.uri) {
    try {
      const oldFile = new File(previous.uri);
      if (oldFile.exists) oldFile.delete();
    } catch {
      // The replacement has already been saved.
    }
  }

  return saved;
}

export async function uploadSavedDocument(
  type: DocumentType
): Promise<SavedDocument> {
  const documents = await getSavedDocuments();
  const item = documents[type];

  if (!item) {
    throw new Error(`Capture the ${type} before uploading.`);
  }

  if (item.uploaded && item.serverDocumentId) {
    return item;
  }

  const uploaded = await uploadDocument(item.uri, type);
  const updated: SavedDocument = {
    ...item,
    uploaded: true,
    serverDocumentId: uploaded.document_id,
    serverStatus: uploaded.status,
  };

  documents[type] = updated;
  await saveMetadata(documents);
  return updated;
}

export async function deleteDocument(type: DocumentType): Promise<void> {
  const documents = await getSavedDocuments();
  const previous = documents[type];
  documents[type] = null;
  await saveMetadata(documents);

  if (previous?.uri) {
    try {
      const file = new File(previous.uri);
      if (file.exists) file.delete();
    } catch {
      // The local metadata has already been cleared.
    }
  }
}

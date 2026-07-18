const HISTORY_KEY = 'pdf-editor-file-history';
const MAX_ENTRIES = 10;

// IndexedDB : stocke le contenu des fichiers récents pour pouvoir les rouvrir
// d'un clic (localStorage ne garde que les métadonnées, trop petit pour un PDF).
const DB_NAME = 'pdf-editor-files';
const DB_VERSION = 1;
const FILE_STORE = 'files';
const MAX_STORED_FILE_SIZE = 50 * 1024 * 1024; // 50 Mo : au-delà, métadonnées seulement

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(FILE_STORE)) {
        request.result.createObjectStore(FILE_STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function storeFileBlob(file: File): Promise<void> {
  if (file.size > MAX_STORED_FILE_SIZE) return;
  const keptNames = new Set(getFileHistory().map((e) => e.name));
  const db = await openDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(FILE_STORE, 'readwrite');
      const store = tx.objectStore(FILE_STORE);
      store.put(file, file.name.slice(0, 255));
      // Éviction : supprime les blobs qui ne sont plus dans l'historique
      const keysRequest = store.getAllKeys();
      keysRequest.onsuccess = () => {
        for (const key of keysRequest.result) {
          if (typeof key === 'string' && !keptNames.has(key)) {
            store.delete(key);
          }
        }
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export async function getStoredFile(name: string): Promise<File | null> {
  try {
    const db = await openDb();
    try {
      const blob = await new Promise<unknown>((resolve, reject) => {
        const tx = db.transaction(FILE_STORE, 'readonly');
        const request = tx.objectStore(FILE_STORE).get(name);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      if (blob instanceof File) return blob;
      if (blob instanceof Blob) return new File([blob], name, { type: 'application/pdf' });
      return null;
    } finally {
      db.close();
    }
  } catch {
    return null;
  }
}

async function clearStoredFiles(): Promise<void> {
  const db = await openDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(FILE_STORE, 'readwrite');
      tx.objectStore(FILE_STORE).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export interface FileHistoryEntry {
  name: string;
  size: number;
  lastOpened: number;
}

export function getFileHistory(): FileHistoryEntry[] {
  try {
    const data = localStorage.getItem(HISTORY_KEY);
    if (!data) return [];
    const parsed = JSON.parse(data);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((e: unknown): e is FileHistoryEntry => {
      if (typeof e !== 'object' || e === null) return false;
      const entry = e as Record<string, unknown>;
      return (
        typeof entry.name === 'string' &&
        entry.name.length <= 255 &&
        typeof entry.size === 'number'
      );
    });
  } catch {
    return [];
  }
}

export function addToFileHistory(file: File): void {
  try {
    const history = getFileHistory();
    // Remove existing entry with same name
    const filtered = history.filter((e) => e.name !== file.name);
    // Add new entry at the beginning
    // Sanitize file name
    const safeName = file.name.slice(0, 255);
    filtered.unshift({
      name: safeName,
      size: file.size,
      lastOpened: Date.now(),
    });
    // Keep only MAX_ENTRIES
    localStorage.setItem(HISTORY_KEY, JSON.stringify(filtered.slice(0, MAX_ENTRIES)));
    // Contenu du fichier en IndexedDB (asynchrone, best-effort)
    storeFileBlob(file).catch(() => { /* IndexedDB indisponible, ignore */ });
  } catch { /* localStorage full, ignore */ }
}

export function clearFileHistory(): void {
  localStorage.removeItem(HISTORY_KEY);
  clearStoredFiles().catch(() => { /* IndexedDB indisponible, ignore */ });
}

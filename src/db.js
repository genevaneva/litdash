const DB_NAME = 'litdash';
const DB_VERSION = 1;

let dbPromise = null;

function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onerror = () => reject(req.error);
    req.onsuccess = () => resolve(req.result);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains('books')) {
        db.createObjectStore('books', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('progress')) {
        const ps = db.createObjectStore('progress', { keyPath: 'bookId' });
        ps.createIndex('updatedAt', 'updatedAt', { unique: false });
      }
      if (!db.objectStoreNames.contains('settings')) {
        db.createObjectStore('settings', { keyPath: 'key' });
      }
    };
  });
  return dbPromise;
}

async function withStore(storeName, mode) {
  const db = await openDB();
  const tx = db.transaction([storeName], mode);
  return { store: tx.objectStore(storeName), tx };
}

export async function putBook(book) {
  const { store } = await withStore('books', 'readwrite');
  return new Promise((resolve, reject) => {
    const req = store.put(book);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export async function getBook(id) {
  const { store } = await withStore('books', 'readonly');
  return new Promise((resolve, reject) => {
    const req = store.get(id);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
}

export async function getAllBooks() {
  const { store } = await withStore('books', 'readonly');
  return new Promise((resolve, reject) => {
    const req = store.getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });
}

export async function deleteBook(id) {
  const { store } = await withStore('books', 'readwrite');
  return new Promise((resolve, reject) => {
    const req = store.delete(id);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export async function saveProgress(bookId, cursor, wpm) {
  const { store } = await withStore('progress', 'readwrite');
  return new Promise((resolve, reject) => {
    const req = store.put({ bookId, cursor, wpm, updatedAt: Date.now() });
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export async function getProgress(bookId) {
  const { store } = await withStore('progress', 'readonly');
  return new Promise((resolve, reject) => {
    const req = store.get(bookId);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
}

export async function getAllProgress() {
  const { store } = await withStore('progress', 'readonly');
  return new Promise((resolve, reject) => {
    const req = store.getAll();
    req.onsuccess = () => {
      const map = {};
      (req.result || []).forEach(p => { map[p.bookId] = p; });
      resolve(map);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function setSetting(key, value) {
  const { store } = await withStore('settings', 'readwrite');
  return new Promise((resolve, reject) => {
    const req = store.put({ key, value });
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export async function getSetting(key, defaultValue = null) {
  const { store } = await withStore('settings', 'readonly');
  return new Promise((resolve, reject) => {
    const req = store.get(key);
    req.onsuccess = () => resolve(req.result ? req.result.value : defaultValue);
    req.onerror = () => reject(req.error);
  });
}

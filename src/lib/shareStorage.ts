function openShareDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('hisaab-share-db', 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('pending')) {
        db.createObjectStore('pending');
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function consumePendingSharedImage(): Promise<Blob | null> {
  if (typeof indexedDB === 'undefined') return null;
  const db = await openShareDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('pending', 'readwrite');
    const store = tx.objectStore('pending');
    const getReq = store.get('latest-image');
    getReq.onsuccess = () => {
      const file = (getReq.result as Blob | undefined) ?? null;
      if (file) {
        store.delete('latest-image');
      }
      resolve(file);
    };
    getReq.onerror = () => reject(getReq.error);
  });
}

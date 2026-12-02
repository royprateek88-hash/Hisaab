/* Custom Web Share Target handler imported by Workbox SW */
function openShareDb() {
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

async function saveSharedImage(file) {
  const db = await openShareDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('pending', 'readwrite');
    tx.objectStore('pending').put(file, 'latest-image');
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method === 'POST' && url.pathname === '/share-target') {
    event.respondWith(
      (async () => {
        try {
          const formData = await event.request.formData();
          const file = formData.get('screenshot');
          if (file && typeof file !== 'string') {
            await saveSharedImage(file);
            return Response.redirect('/?shared=image', 303);
          }
          const title = formData.get('title') || '';
          const text = formData.get('text') || '';
          const params = new URLSearchParams();
          if (title) params.set('title', String(title));
          if (text) params.set('text', String(text));
          return Response.redirect(`/?${params.toString()}`, 303);
        } catch {
          return Response.redirect('/', 303);
        }
      })(),
    );
  }
});

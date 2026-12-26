import { FIREBASE_CONFIG } from "./config.js";

const SDK_BASE = "https://www.gstatic.com/firebasejs/11.0.2";

export function isFirebaseConfigured() {
  return (
    Boolean(FIREBASE_CONFIG.apiKey) &&
    !FIREBASE_CONFIG.apiKey.startsWith("PASTE_") &&
    Boolean(FIREBASE_CONFIG.projectId) &&
    !FIREBASE_CONFIG.projectId.startsWith("PASTE_")
  );
}

let cached = null;

export async function initFirebase() {
  if (!isFirebaseConfigured()) {
    return { enabled: false, auth: null, db: null, sdk: null };
  }
  if (cached) return cached;

  const [appMod, authMod, dbMod] = await Promise.all([
    import(`${SDK_BASE}/firebase-app.js`),
    import(`${SDK_BASE}/firebase-auth.js`),
    import(`${SDK_BASE}/firebase-firestore.js`)
  ]);

  const app = appMod.initializeApp(FIREBASE_CONFIG);
  const auth = authMod.getAuth(app);
  const db = dbMod.getFirestore(app);

  cached = {
    enabled: true,
    auth,
    db,
    sdk: { auth: authMod, db: dbMod }
  };
  return cached;
}

import { CLAN_CONFIG } from "./config.js";
import { initFirebase } from "./firebase.js";
import { normalizeRoles, state, updateState } from "./store.js";

function formatNowRu() {
  return new Date().toLocaleString("ru-RU", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

export function resolveRoles(uid, savedRoles = ["newbie", "user"]) {
  const list = normalizeRoles(savedRoles);
  if (uid && (uid === CLAN_CONFIG.founderUid || uid === "local_founder")) {
    return normalizeRoles(["founder", "leader", "legend", ...list]);
  }
  return list.filter((id) => id !== "founder");
}

function upsertLocalUser(profile) {
  const idx = state.users.findIndex((u) => u.uid === profile.uid);
  if (idx === -1) {
    const fresh = { ...profile, roles: resolveRoles(profile.uid, profile.roles) };
    state.users.push(fresh);
    return fresh;
  }
  const merged = {
    ...state.users[idx],
    ...profile,
    roles: resolveRoles(profile.uid, state.users[idx].roles || profile.roles),
    banned: Boolean(state.users[idx].banned)
  };
  state.users[idx] = merged;
  return merged;
}

export async function signInWithGoogle() {
  const fb = await initFirebase();
  if (fb.enabled) {
    const provider = new fb.sdk.auth.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    try {
      const cred = await fb.sdk.auth.signInWithPopup(fb.auth, provider);
      return await syncFirebaseUser(fb, cred.user);
    } catch (err) {
      if (err && err.code === "auth/popup-blocked") {
        await fb.sdk.auth.signInWithRedirect(fb.auth, provider);
        return null;
      }
      throw err;
    }
  }

  const demoUser = upsertLocalUser({
    uid: "local_google_member",
    email: "player@gmail.com",
    nick: "",
    nickChangedAt: formatNowRu(),
    avatar: "",
    newsMail: false,
    digestMail: false,
    roles: ["newbie", "user"],
    banned: false
  });
  updateState({ mode: "local", currentUser: demoUser });
  return demoUser;
}

export function signInLocalFounder() {
  const founder = upsertLocalUser({
    uid: "local_founder",
    email: "founder@gmail.com",
    nick: "Leader_Qwentarazz",
    nickChangedAt: formatNowRu(),
    avatar: "",
    newsMail: false,
    digestMail: false,
    roles: ["founder", "leader", "legend", "user"],
    banned: false
  });
  updateState({ mode: "local", currentUser: founder });
  return founder;
}

async function syncFirebaseUser(fb, fbUser) {
  const userRef = fb.sdk.db.doc(fb.db, "users", fbUser.uid);
  const snap = await fb.sdk.db.getDoc(userRef);
  const prev = snap.exists() ? snap.data() : {};
  const profile = {
    uid: fbUser.uid,
    email: fbUser.email || prev.email || "",
    nick: prev.nick || "",
    nickChangedAt: prev.nickChangedAt || formatNowRu(),
    avatar: prev.avatar || fbUser.photoURL || "",
    newsMail: Boolean(prev.newsMail),
    digestMail: Boolean(prev.digestMail),
    roles: resolveRoles(fbUser.uid, prev.roles || ["newbie", "user"]),
    banned: Boolean(prev.banned)
  };
  await fb.sdk.db.setDoc(userRef, profile, { merge: true });
  upsertLocalUser(profile);
  updateState({ mode: "firebase", currentUser: profile });
  return profile;
}

export async function watchSession(onChange) {
  const fb = await initFirebase();
  if (!fb.enabled) {
    if (typeof onChange === "function") onChange(state.currentUser);
    return () => {};
  }
  try {
    const redirectCred = await fb.sdk.auth.getRedirectResult(fb.auth);
    if (redirectCred && redirectCred.user) {
      await syncFirebaseUser(fb, redirectCred.user);
    }
  } catch {}
  return fb.sdk.auth.onAuthStateChanged(fb.auth, async (fbUser) => {
    if (!fbUser) {
      updateState({ currentUser: null });
      if (typeof onChange === "function") onChange(null);
      return;
    }
    const profile = await syncFirebaseUser(fb, fbUser);
    if (typeof onChange === "function") onChange(profile);
  });
}

export async function signOutForum() {
  const fb = await initFirebase();
  if (fb.enabled) await fb.sdk.auth.signOut(fb.auth);
  updateState({ currentUser: null, activeTopicId: null, tab: "forum" });
}

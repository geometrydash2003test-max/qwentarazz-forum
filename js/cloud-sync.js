import { initFirebase } from "./firebase.js";
import { state, updateState } from "./store.js";

export async function startCloudSync() {
  const fb = await initFirebase();
  if (!fb.enabled) return () => {};

  const unsubUsers = fb.sdk.db.onSnapshot(
    fb.sdk.db.collection(fb.db, "users"),
    (snap) => {
      const list = [];
      snap.forEach((docSnap) => {
        const data = docSnap.data();
        if (data && data.uid) list.push(data);
      });
      if (list.length > 0) {
        const me = state.currentUser
          ? list.find((u) => u.uid === state.currentUser.uid) || state.currentUser
          : null;
        updateState({ users: list, currentUser: me });
      }
    }
  );

  const unsubTopics = fb.sdk.db.onSnapshot(
    fb.sdk.db.collection(fb.db, "topics"),
    async (snap) => {
      if (snap.empty) {
        for (const topic of state.topics) {
          await fb.sdk.db.setDoc(fb.sdk.db.doc(fb.db, "topics", topic.id), topic);
        }
        return;
      }
      const map = new Map();
      snap.forEach((docSnap) => map.set(docSnap.id, docSnap.data()));
      const merged = state.topics.map((t) => (map.has(t.id) ? map.get(t.id) : t));
      map.forEach((val, key) => {
        if (!merged.some((t) => t.id === key)) merged.unshift(val);
      });
      updateState({ topics: merged });
    }
  );

  return () => {
    unsubUsers();
    unsubTopics();
  };
}

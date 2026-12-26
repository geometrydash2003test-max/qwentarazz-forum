import { initFirebase } from "./firebase.js";
import { normalizeRoles, state, updateState } from "./store.js";

export function isUserBanned(user) {
  if (!user) return false;
  if (user.banned) return true;
  const nickLower = String(user.nick || "").trim().toLowerCase();
  if (!nickLower) return false;
  return state.users.some(
    (u) =>
      u.banned &&
      (u.uid === user.uid || String(u.nick || "").trim().toLowerCase() === nickLower)
  );
}

export function mountBanButton(slot, me, target) {
  const targetRoles = normalizeRoles(target && target.roles);
  if (!target || target.uid === me.uid || targetRoles.includes("founder")) {
    slot.innerHTML = "";
    return;
  }

  const banned = Boolean(target.banned);
  slot.innerHTML = `
    <button
      type="button"
      class="btn btn-sm ${banned ? "btn-ghost" : "btn-danger"}"
      data-ban-toggle
    >${banned ? "Разбанить" : "Бан"}</button>
  `;

  slot.querySelector("[data-ban-toggle]").addEventListener("click", async () => {
    let nextBanned = !banned;
    let reason = target.banReason || "";

    if (nextBanned) {
      const entered = prompt(
        `Причина бана для ${target.nick || target.email}:`,
        "Неверный игровой ник (нужен формат Name_Surname)"
      );
      if (entered === null) return;
      reason = entered.trim() || "Нарушение правил форума";
    } else {
      reason = "";
    }

    target.banned = nextBanned;
    target.banReason = reason;

    const current =
      state.currentUser && state.currentUser.uid === target.uid
        ? { ...state.currentUser, banned: nextBanned, banReason: reason }
        : state.currentUser;

    updateState({ users: [...state.users], currentUser: current });

    const fb = await initFirebase();
    if (fb.enabled) {
      await fb.sdk.db.setDoc(
        fb.sdk.db.doc(fb.db, "users", target.uid),
        { banned: nextBanned, banReason: reason },
        { merge: true }
      );
    }
  });
}

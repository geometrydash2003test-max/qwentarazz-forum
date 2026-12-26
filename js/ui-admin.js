import { ROLE_CATALOG } from "./config.js";
import { initFirebase } from "./firebase.js";
import { normalizeRoles, state, updateState } from "./store.js";
import { renderRoleBanners } from "./ui-editor.js";

function escapeHtml(str) {
  return String(str ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[ch]));
}

export function isFounder(user) {
  return normalizeRoles(user && user.roles).includes("founder");
}

function ensureDemoMember() {
  if (state.users.some((u) => u.uid !== "local_founder")) return;
  state.users.push({
    uid: "local_demo_player",
    email: "vasya@gmail.com",
    nick: "Vasya_Pupkin",
    nickChangedAt: "26 Дек 2026 в 16:00",
    avatar: "",
    newsMail: false,
    digestMail: false,
    roles: ["newbie", "user"],
    banned: false
  });
}

async function persistUserRoles(target, nextRoles) {
  target.roles = normalizeRoles(nextRoles);
  const current =
    state.currentUser && state.currentUser.uid === target.uid
      ? { ...state.currentUser, roles: target.roles }
      : state.currentUser;

  const alertItem = {
    id: `al_${Date.now()}`,
    toUid: target.uid,
    text: `Обновлены роли профиля ${target.nick}: ${target.roles.length} шт.`,
    createdAt: new Date().toLocaleString("ru-RU", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit"
    }),
    read: false
  };

  updateState({
    users: [...state.users],
    currentUser: current,
    alerts: [alertItem, ...(state.alerts || [])]
  });

  const fb = await initFirebase();
  if (fb.enabled) {
    await fb.sdk.db.setDoc(
      fb.sdk.db.doc(fb.db, "users", target.uid),
      { roles: target.roles },
      { merge: true }
    );
  }
}

export function mountFounderPanel(slot, me, mountBanSlotFn) {
  if (!isFounder(me)) {
    slot.innerHTML = "";
    return;
  }

  ensureDemoMember();

  slot.innerHTML = `
    <section class="card">
      <h3 style="margin-bottom:6px;">Панель Основателя • Роли и доступ</h3>
      <p class="meta" style="margin-bottom:12px;">
        Нажимай на роли, чтобы выдать или снять их. Можно вешать сразу несколько баннеров на одного игрока.
        С Основателя снять права невозможно.
      </p>
      <div id="founderUsersList">
        ${state.users
          .map((u) => {
            const owned = new Set(normalizeRoles(u.roles));
            return `
              <div style="border-top:1px solid var(--border);padding-top:12px;margin-top:12px;" data-user-row="${escapeHtml(u.uid)}">
                <div class="row-inline" style="justify-content:space-between;margin-bottom:6px;">
                  <div>
                    <strong>${escapeHtml(u.nick || "Без ника")}</strong>
                    <div class="meta">${escapeHtml(u.email || "")}${u.banned ? " • БАН" : ""}</div>
                  </div>
                  <div data-ban-slot="${escapeHtml(u.uid)}"></div>
                </div>
                ${renderRoleBanners(u)}
                <div class="row-inline" style="gap:6px;margin-top:10px;">
                  ${ROLE_CATALOG.map((role) => {
                    const active = owned.has(role.id);
                    const lockedFounder = role.locked && u.uid === me.uid;
                    const lockedBase = role.id === "user";
                    return `
                      <button
                        type="button"
                        class="btn btn-sm ${active ? "" : "btn-ghost"}"
                        data-toggle-role="${role.id}"
                        data-target-uid="${escapeHtml(u.uid)}"
                        ${lockedFounder || lockedBase ? "disabled" : ""}
                      >${active ? "✓ " : "+ "}${role.label}</button>
                    `;
                  }).join("")}
                </div>
              </div>
            `;
          })
          .join("")}
      </div>
    </section>
  `;

  slot.querySelectorAll("[data-toggle-role]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const uid = btn.dataset.targetUid;
      const roleId = btn.dataset.toggleRole;
      const target = state.users.find((u) => u.uid === uid);
      if (!target) return;
      if (roleId === "founder" && uid === me.uid) return;
      if (roleId === "user") return;

      const current = new Set(normalizeRoles(target.roles));
      if (current.has(roleId)) {
        current.delete(roleId);
      } else {
        current.add(roleId);
      }
      await persistUserRoles(target, [...current]);
    });
  });

  if (typeof mountBanSlotFn === "function") {
    slot.querySelectorAll("[data-ban-slot]").forEach((banSlot) => {
      const target = state.users.find((u) => u.uid === banSlot.dataset.banSlot);
      if (target) mountBanSlotFn(banSlot, me, target);
    });
  }
}

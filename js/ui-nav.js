import { CLAN_CONFIG, ROLE_CATALOG } from "./config.js";
import { signOutForum } from "./auth.js";
import { normalizeRoles, updateState } from "./store.js";

const NAV_TABS = [
  { id: "account", icon: "👤", label: "Аккаунт" },
  { id: "forum", icon: "❗", label: "Что Нового?" },
  { id: "inbox", icon: "📥", label: "Входящие" },
  { id: "alerts", icon: "🔔", label: "Оповещения" }
];

function escapeHtml(str) {
  return String(str ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[ch]));
}

function getPrimaryRoleLabel(user) {
  const owned = new Set(normalizeRoles(user && user.roles));
  const top = ROLE_CATALOG.find((r) => owned.has(r.id));
  return top ? top.label : "ПОЛЬЗОВАТЕЛЬ";
}

export function renderTopbar(slot, user) {
  const roleText = getPrimaryRoleLabel(user);
  slot.innerHTML = `
    <header class="topbar">
      <div class="brand">${CLAN_CONFIG.name}</div>
      <div class="row-inline">
        <span class="role-pill">${roleText} • ${escapeHtml(user.nick)}</span>
        <button type="button" class="btn btn-sm btn-ghost" id="btnTopLogout">Выйти</button>
      </div>
    </header>
  `;
  slot.querySelector("#btnTopLogout").addEventListener("click", () => signOutForum());
}

export function renderBottomNav(navEl, activeTab, unreadAlerts = 0) {
  navEl.classList.remove("hidden");
  navEl.innerHTML = NAV_TABS.map((tab) => {
    const isActive = tab.id === activeTab;
    const badge = tab.id === "alerts" && unreadAlerts > 0 ? ` (${unreadAlerts})` : "";
    return `
      <button type="button" class="nav-btn ${isActive ? "active" : ""}" data-nav-tab="${tab.id}">
        <span aria-hidden="true">${tab.icon}</span>
        <span>${tab.label}${badge}</span>
      </button>
    `;
  }).join("");

  navEl.querySelectorAll("[data-nav-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      updateState({ tab: btn.dataset.navTab, activeTopicId: null });
    });
  });
}

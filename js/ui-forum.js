import { STATUS_META } from "./config.js";
import { hasStaffRole, state, updateState } from "./store.js";

let currentFilter = "all";
let currentQuery = "";

const FILTER_BUTTONS = [
  { id: "all", label: "Все" },
  { id: "open", label: "[Открыто]" },
  { id: "closed", label: "[Закрыто]" },
  { id: "imp", label: "[Важно]" },
  { id: "info", label: "[Информация]" }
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

export function renderForumFeed(container, user, onCreateTopic) {
  const staff = hasStaffRole(user);
  const query = currentQuery.trim().toLowerCase();

  const visibleTopics = state.topics.filter((t) => {
    const statusMatch = currentFilter === "all" || t.status === currentFilter;
    const textMatch = !query || t.title.toLowerCase().includes(query);
    return statusMatch && textMatch;
  });

  container.innerHTML = `
    <section class="card">
      <div class="row-inline" style="justify-content:space-between;margin-bottom:10px;">
        <strong>Разделы и темы (${visibleTopics.length})</strong>
        ${staff ? `<button type="button" class="btn btn-sm" id="btnOpenNewTopic">+ Создать тему</button>` : ""}
      </div>
      <div class="field" style="margin-bottom:10px;">
        <input type="text" id="forumSearchInput" placeholder="Поиск по темам клана..." value="${escapeHtml(currentQuery)}" />
      </div>
      <div class="row-inline" style="gap:6px;">
        ${FILTER_BUTTONS.map((f) => `
          <button
            type="button"
            class="btn btn-sm ${currentFilter === f.id ? "" : "btn-ghost"}"
            data-status-filter="${f.id}"
          >${f.label}</button>
        `).join("")}
      </div>
    </section>

    <div id="topicsList">
      ${
        visibleTopics.length === 0
          ? `<div class="card"><p class="meta">По выбранному фильтру тем не найдено.</p></div>`
          : visibleTopics.map((t) => {
              const meta = STATUS_META[t.status] || STATUS_META.info;
              const repliesCount = Array.isArray(t.posts) ? t.posts.length : 0;
              return `
                <article class="card card-interactive" data-open-topic="${escapeHtml(t.id)}">
                  <div class="row-inline" style="gap:8px;margin-bottom:6px;">
                    <span class="tag ${meta.css}">${meta.label}</span>
                    <strong style="font-size:15px;">${escapeHtml(t.title)}</strong>
                  </div>
                  <div class="meta">Ответов: ${repliesCount}</div>
                </article>
              `;
            }).join("")
      }
    </div>
  `;

  const searchInput = container.querySelector("#forumSearchInput");
  searchInput.addEventListener("input", (e) => {
    currentQuery = e.target.value;
    const pos = e.target.selectionStart;
    renderForumFeed(container, user, onCreateTopic);
    const nextInput = container.querySelector("#forumSearchInput");
    if (nextInput) {
      nextInput.focus();
      nextInput.setSelectionRange(pos, pos);
    }
  });

  container.querySelectorAll("[data-status-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      currentFilter = btn.dataset.statusFilter;
      renderForumFeed(container, user, onCreateTopic);
    });
  });

  container.querySelectorAll("[data-open-topic]").forEach((card) => {
    card.addEventListener("click", () => {
      updateState({ activeTopicId: card.dataset.openTopic });
    });
  });

  const newBtn = container.querySelector("#btnOpenNewTopic");
  if (newBtn && typeof onCreateTopic === "function") {
    newBtn.addEventListener("click", () => onCreateTopic());
  }
}

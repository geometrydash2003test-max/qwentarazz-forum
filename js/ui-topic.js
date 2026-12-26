import { STATUS_META } from "./config.js";
import { hasStaffRole, state, updateState } from "./store.js";
import { DEFAULT_AVATAR } from "./ui-avatar.js";
import { formatBBCode, mountForumEditor, renderRoleBanners } from "./ui-editor.js";

const FLOOD_DELAY_MS = 3000;
let lastReplyAt = 0;

function formatNowRu() {
  return new Date().toLocaleString("ru-RU", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function escapeHtml(str) {
  return String(str ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[ch]));
}

function resolveAuthor(post) {
  const found = state.users.find((u) => u.uid === post.authorUid);
  if (found) return found;
  return {
    uid: post.authorUid || "unknown",
    nick: post.authorNick || "Игрок",
    avatar: "",
    roles: post.authorRoles || ["user"]
  };
}

export function renderTopicView(container, user, topic, callbacks = {}) {
  const staff = hasStaffRole(user);
  const meta = STATUS_META[topic.status] || STATUS_META.info;
  const canReply = Boolean(meta.canReply || staff);
  const posts = Array.isArray(topic.posts) ? topic.posts : [];

  container.innerHTML = `
    <div class="row-inline" style="justify-content:space-between;margin-bottom:12px;">
      <button type="button" class="btn btn-sm btn-ghost" id="btnBackToFeed">← Ко всем темам</button>
      ${
        staff
          ? `
            <div class="row-inline">
              <select id="topicStatusSelect" style="width:auto;padding:5px 10px;font-size:12px;">
                <option value="open" ${topic.status === "open" ? "selected" : ""}>[Открыто]</option>
                <option value="closed" ${topic.status === "closed" ? "selected" : ""}>[Закрыто]</option>
                <option value="imp" ${topic.status === "imp" ? "selected" : ""}>[Важно]</option>
                <option value="info" ${topic.status === "info" ? "selected" : ""}>[Информация]</option>
              </select>
              <button type="button" class="btn btn-sm btn-ghost" id="btnEditTopicHeader">Шапка темы</button>
            </div>
          `
          : ""
      }
    </div>

    <section class="card">
      <div class="row-inline" style="gap:8px;margin-bottom:10px;">
        <span class="tag ${meta.css}">${meta.label}</span>
        <h2 style="font-size:18px;line-height:1.3;">${escapeHtml(topic.title)}</h2>
      </div>
      <div style="font-size:14px;">
        ${
          topic.body
            ? formatBBCode(topic.body)
            : `<span class="meta">Тема пока пустая — описание и код подачи добавит руководство клана.</span>`
        }
      </div>
    </section>

    <div id="topicPostsList">
      ${
        posts.length === 0
          ? `<div class="card"><p class="meta">Ответов в этой теме пока нет.</p></div>`
          : posts
              .map((p, idx) => {
                const author = resolveAuthor(p);
                const likes = Array.isArray(p.likes) ? p.likes : [];
                const likedByMe = likes.includes(user.uid);
                return `
                  <article class="card" data-post-card="${escapeHtml(p.id)}">
                    <div class="row-inline" style="align-items:flex-start;gap:12px;margin-bottom:10px;">
                      <img
                        src="${author.avatar || DEFAULT_AVATAR}"
                        alt="${escapeHtml(author.nick)}"
                        style="width:48px;height:48px;border-radius:50%;object-fit:cover;border:2px solid var(--accent);"
                      />
                      <div style="flex:1;min-width:160px;">
                        <strong style="font-size:15px;">${escapeHtml(author.nick)}</strong>
                        ${renderRoleBanners(author)}
                      </div>
                      <span class="meta">#${idx + 1}</span>
                    </div>

                    <div class="meta" style="margin-bottom:8px;">${escapeHtml(p.createdAt || "")}</div>
                    <div style="font-size:14px;margin-bottom:10px;">${formatBBCode(p.text)}</div>
                    ${
                      p.editedAt
                        ? `<div class="meta" style="text-align:right;margin-bottom:8px;">Последнее редактирование: ${escapeHtml(p.editedAt)}</div>`
                        : ""
                    }

                    <div class="row-inline" style="justify-content:space-between;border-top:1px solid var(--border);padding-top:10px;">
                      <div class="row-inline" style="gap:6px;">
                        <button type="button" class="btn btn-sm ${likedByMe ? "" : "btn-ghost"}" data-like-post="${escapeHtml(p.id)}">
                          👍 Нравится${likes.length ? ` (${likes.length})` : ""}
                        </button>
                        ${
                          canReply
                            ? `<button type="button" class="btn btn-sm btn-ghost" data-quote-post="${escapeHtml(p.id)}">↩ Ответить</button>`
                            : ""
                        }
                      </div>
                      <div class="row-inline" style="gap:6px;" data-mod-slot="${escapeHtml(p.id)}"></div>
                    </div>
                  </article>
                `;
              })
              .join("")
      }
    </div>

    <section class="card" id="replyCard">
      ${
        canReply
          ? `
            <strong style="font-size:14px;">Новый ответ в теме</strong>
            <div id="topicEditorSlot"></div>
            <p class="meta" id="replyStatusMsg" style="color:#ff8fa3;margin-top:8px;"></p>
          `
          : `<p class="meta">Эта тема закрыта для ответов обычных участников.</p>`
      }
    </section>
  `;

  container.querySelector("#btnBackToFeed").addEventListener("click", () => {
    updateState({ activeTopicId: null });
  });

  if (staff) {
    const statusSel = container.querySelector("#topicStatusSelect");
    statusSel.addEventListener("change", (e) => {
      topic.status = e.target.value;
      updateState({ topics: [...state.topics] });
      if (typeof callbacks.onTopicChanged === "function") callbacks.onTopicChanged(topic);
    });

    container.querySelector("#btnEditTopicHeader").addEventListener("click", () => {
      if (typeof callbacks.onEditTopic === "function") callbacks.onEditTopic(topic);
    });
  }

  container.querySelectorAll("[data-like-post]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const post = posts.find((p) => p.id === btn.dataset.likePost);
      if (!post) return;
      const list = Array.isArray(post.likes) ? post.likes : [];
      post.likes = list.includes(user.uid)
        ? list.filter((id) => id !== user.uid)
        : [...list, user.uid];
      updateState({ topics: [...state.topics] });
    });
  });

  container.querySelectorAll("[data-quote-post]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const post = posts.find((p) => p.id === btn.dataset.quotePost);
      const ta = container.querySelector(".editor-textarea");
      if (!post || !ta) return;
      const author = resolveAuthor(post);
      const quoteBlock = `[quote][b]${author.nick}:[/b]\n${post.text}[/quote]\n`;
      ta.value = `${ta.value}${ta.value ? "\n" : ""}${quoteBlock}`;
      ta.focus();
      ta.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  });

  if (typeof callbacks.mountPostMod === "function") {
    container.querySelectorAll("[data-mod-slot]").forEach((slot) => {
      const post = posts.find((p) => p.id === slot.dataset.modSlot);
      if (post) callbacks.mountPostMod(slot, topic, post);
    });
  }

  if (canReply) {
    const editorSlot = container.querySelector("#topicEditorSlot");
    const statusMsg = container.querySelector("#replyStatusMsg");
    mountForumEditor(editorSlot, {
      submitLabel: "ОТВЕТИТЬ",
      placeholder: "Напиши сообщение или вставь заполненный код подачи...",
      onSubmit: (text, clearEditor) => {
        const now = Date.now();
        if (!staff && now - lastReplyAt < FLOOD_DELAY_MS) {
          statusMsg.textContent = "Подожди 3 секунды перед следующим сообщением.";
          return;
        }
        statusMsg.textContent = "";
        lastReplyAt = now;
        topic.posts = [
          ...posts,
          {
            id: `p_${now}`,
            authorUid: user.uid,
            authorNick: user.nick,
            authorRoles: user.roles,
            text,
            likes: [],
            createdAt: formatNowRu(),
            editedAt: ""
          }
        ];
        clearEditor();
        updateState({ topics: [...state.topics] });
        if (typeof callbacks.onTopicChanged === "function") callbacks.onTopicChanged(topic);
      }
    });
  }
}

import { initFirebase } from "./firebase.js";
import { hasStaffRole, state, updateState } from "./store.js";
import { mountForumEditor } from "./ui-editor.js";
import { syncTopicToCloud } from "./ui-mod.js";

function escapeHtml(str) {
  return String(str ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[ch]));
}

export function renderTopicForm(container, user, existingTopic = null, onCancel = null) {
  if (!hasStaffRole(user)) return;

  const isEdit = Boolean(existingTopic);
  const initialStatus = isEdit ? existingTopic.status : "open";
  const initialTitle = isEdit ? existingTopic.title : "";
  const initialBody = isEdit ? existingTopic.body || "" : "";

  container.innerHTML = `
    <section class="card">
      <div class="row-inline" style="justify-content:space-between;margin-bottom:12px;">
        <h2 style="font-size:18px;">${isEdit ? "Редактирование темы" : "Новая тема клана"}</h2>
        <button type="button" class="btn btn-sm btn-ghost" id="btnCancelTopicForm">Отмена</button>
      </div>

      <div class="field">
        <label for="topicFormStatus">Префикс (статус темы)</label>
        <select id="topicFormStatus">
          <option value="open" ${initialStatus === "open" ? "selected" : ""}>[Открыто]</option>
          <option value="closed" ${initialStatus === "closed" ? "selected" : ""}>[Закрыто]</option>
          <option value="imp" ${initialStatus === "imp" ? "selected" : ""}>[Важно]</option>
          <option value="info" ${initialStatus === "info" ? "selected" : ""}>[Информация]</option>
        </select>
      </div>

      <div class="field">
        <label for="topicFormTitle">Название темы</label>
        <input
          type="text"
          id="topicFormTitle"
          placeholder="Например: заявление на старший состав (7 ранг) || Qwentarazz squad"
          value="${escapeHtml(initialTitle)}"
        />
      </div>

      <div class="field" style="margin-bottom:0;">
        <label>Текст шапки темы и код подачи (поддерживается BB-код)</label>
        <div id="topicFormEditor"></div>
      </div>

      <p class="meta" id="topicFormErr" style="color:#ff8fa3;margin-top:8px;"></p>

      ${
        isEdit
          ? `
            <div style="border-top:1px solid var(--border);margin-top:14px;padding-top:12px;">
              <button type="button" class="btn btn-sm btn-danger" id="btnDeleteTopic">Удалить тему</button>
            </div>
          `
          : ""
      }
    </section>
  `;

  const errEl = container.querySelector("#topicFormErr");
  const statusEl = container.querySelector("#topicFormStatus");
  const titleEl = container.querySelector("#topicFormTitle");

  container.querySelector("#btnCancelTopicForm").addEventListener("click", () => {
    if (typeof onCancel === "function") onCancel();
  });

  mountForumEditor(container.querySelector("#topicFormEditor"), {
    submitLabel: isEdit ? "СОХРАНИТЬ ТЕМУ" : "СОЗДАТЬ ТЕМУ",
    initialValue: initialBody,
    placeholder: "Напиши правила темы, критерии и код подачи...",
    onSubmit: async (bodyText) => {
      const title = titleEl.value.trim();
      if (!title) {
        errEl.textContent = "Введи название темы.";
        return;
      }
      errEl.textContent = "";

      if (isEdit) {
        existingTopic.status = statusEl.value;
        existingTopic.title = title;
        existingTopic.body = bodyText;
        updateState({ topics: [...state.topics], activeTopicId: existingTopic.id });
        await syncTopicToCloud(existingTopic);
      } else {
        const created = {
          id: `t_${Date.now()}`,
          status: statusEl.value,
          title,
          body: bodyText,
          posts: []
        };
        updateState({ topics: [created, ...state.topics], activeTopicId: created.id });
        await syncTopicToCloud(created);
      }

      if (typeof onCancel === "function") onCancel();
    }
  });

  const delBtn = container.querySelector("#btnDeleteTopic");
  if (delBtn && isEdit) {
    delBtn.addEventListener("click", async () => {
      if (!confirm(`Удалить тему «${existingTopic.title}» вместе со всеми ответами?`)) return;
      const nextTopics = state.topics.filter((t) => t.id !== existingTopic.id);
      updateState({ topics: nextTopics, activeTopicId: null });
      const fb = await initFirebase();
      if (fb.enabled) {
        await fb.sdk.db.deleteDoc(fb.sdk.db.doc(fb.db, "topics", existingTopic.id));
      }
      if (typeof onCancel === "function") onCancel();
    });
  }
}

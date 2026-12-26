import { initFirebase } from "./firebase.js";
import { hasStaffRole, state, updateState } from "./store.js";
import { mountForumEditor } from "./ui-editor.js";

function formatNowRu() {
  return new Date().toLocaleString("ru-RU", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

export async function syncTopicToCloud(topic) {
  const fb = await initFirebase();
  if (!fb.enabled || !topic || !topic.id) return;
  await fb.sdk.db.setDoc(fb.sdk.db.doc(fb.db, "topics", topic.id), topic, { merge: true });
}

export function mountPostModeration(slot, user, topic, post) {
  if (!hasStaffRole(user)) {
    slot.innerHTML = "";
    return;
  }

  slot.innerHTML = `
    <button type="button" class="btn btn-sm btn-ghost" data-act="edit">Ред.</button>
    <button type="button" class="btn btn-sm btn-danger" data-act="del">Удал.</button>
  `;

  slot.querySelector('[data-act="edit"]').addEventListener("click", () => {
    const card = slot.closest("[data-post-card]");
    if (!card) return;
    const existing = card.querySelector("[data-inline-editor]");
    if (existing) {
      existing.remove();
      return;
    }

    const box = document.createElement("div");
    box.setAttribute("data-inline-editor", "1");
    box.style.marginTop = "10px";
    card.appendChild(box);

    mountForumEditor(box, {
      submitLabel: "СОХРАНИТЬ",
      initialValue: post.text,
      placeholder: "Отредактируй текст сообщения...",
      onSubmit: async (nextText) => {
        post.text = nextText;
        post.editedAt = formatNowRu();
        updateState({ topics: [...state.topics] });
        await syncTopicToCloud(topic);
      }
    });
  });

  slot.querySelector('[data-act="del"]').addEventListener("click", async () => {
    if (!confirm("Удалить это сообщение?")) return;
    topic.posts = (topic.posts || []).filter((item) => item.id !== post.id);
    updateState({ topics: [...state.topics] });
    await syncTopicToCloud(topic);
  });
}

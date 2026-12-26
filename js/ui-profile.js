import { CLAN_CONFIG } from "./config.js";
import { initFirebase } from "./firebase.js";
import { state, updateState } from "./store.js";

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

export async function saveProfileFields(user, patch) {
  const updated = { ...user, ...patch };
  const idx = state.users.findIndex((u) => u.uid === user.uid);
  if (idx !== -1) state.users[idx] = updated;

  const fb = await initFirebase();
  if (fb.enabled) {
    await fb.sdk.db.setDoc(fb.sdk.db.doc(fb.db, "users", user.uid), patch, { merge: true });
  }

  updateState({ currentUser: updated });
  return updated;
}

export function renderProfile(container, user, mountAvatarFn, renderBannersFn) {
  container.innerHTML = `
    <section class="card">
      <div class="field">
        <label>Имя пользователя:</label>
        <div class="row-inline">
          <strong style="font-size:19px;">${escapeHtml(user.nick)}</strong>
          <button type="button" class="btn btn-sm" id="btnProfileNick">Изменить</button>
        </div>
        <div id="profileBannersSlot"></div>
        <p class="meta" style="margin-top:10px;">
          Ваше имя пользователя последний раз изменено ${escapeHtml(user.nickChangedAt || "недавно")}.
        </p>
      </div>

      <div class="field">
        <label>Электронная почта:</label>
        <div class="row-inline">
          <strong style="font-size:16px;word-break:break-all;">${escapeHtml(user.email)}</strong>
          <button type="button" class="btn btn-sm" id="btnProfileEmail">Изменить</button>
        </div>
      </div>

      <div class="field">
        <label>Опции электронной почты:</label>
        <label class="row-inline" style="align-items:flex-start;color:var(--text);cursor:pointer;margin-bottom:10px;">
          <input type="checkbox" id="chkNewsMail" style="width:18px;height:18px;accent-color:var(--accent);margin-top:2px;" ${user.newsMail ? "checked" : ""} />
          <span>Получать электронные письма о новостях и обновлениях</span>
        </label>
        <label class="row-inline" style="align-items:flex-start;color:var(--text);cursor:pointer;">
          <input type="checkbox" id="chkDigestMail" style="width:18px;height:18px;accent-color:var(--accent);margin-top:2px;" ${user.digestMail ? "checked" : ""} />
          <span>
            Получать электронные письма со сводкой активности<br />
            <span class="meta">Мы будем держать Вас в курсе о новом контенте, пока Вы не посещаете наш сайт.</span>
          </span>
        </label>
      </div>

      <p class="meta" id="profileMsg" style="color:#ff8fa3;margin-bottom:8px;"></p>

      <div class="field" style="margin-bottom:0;">
        <label>Аватар:</label>
        <div id="avatarSlot"></div>
      </div>
    </section>
  `;

  const bannersSlot = container.querySelector("#profileBannersSlot");
  if (typeof renderBannersFn === "function" && bannersSlot) {
    bannersSlot.innerHTML = renderBannersFn(user);
  }

  const msgEl = container.querySelector("#profileMsg");

  container.querySelector("#btnProfileNick").addEventListener("click", async () => {
    msgEl.textContent = "";
    const next = prompt("Новый игровой ник (формат Name_Surname):", user.nick);
    if (next === null) return;
    const trimmed = next.trim();
    if (!CLAN_CONFIG.nickRegex.test(trimmed)) {
      msgEl.textContent = "Нужен ник в формате Name_Surname (латиница, обе части с большой буквы).";
      return;
    }
    await saveProfileFields(user, { nick: trimmed, nickChangedAt: formatNowRu() });
  });

  container.querySelector("#btnProfileEmail").addEventListener("click", async () => {
    msgEl.textContent = "";
    const next = prompt("Новая электронная почта:", user.email);
    if (next === null) return;
    const trimmed = next.trim();
    if (!trimmed.includes("@") || !trimmed.includes(".")) {
      msgEl.textContent = "Укажи корректный адрес электронной почты.";
      return;
    }
    await saveProfileFields(user, { email: trimmed });
  });

  container.querySelector("#chkNewsMail").addEventListener("change", (e) => {
    saveProfileFields(user, { newsMail: e.target.checked });
  });

  container.querySelector("#chkDigestMail").addEventListener("change", (e) => {
    saveProfileFields(user, { digestMail: e.target.checked });
  });

  const avatarSlot = container.querySelector("#avatarSlot");
  if (typeof mountAvatarFn === "function" && avatarSlot) {
    mountAvatarFn(avatarSlot, user, saveProfileFields);
  }
}

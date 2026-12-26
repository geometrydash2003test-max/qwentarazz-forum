import { CLAN_CONFIG } from "./config.js";
import { signInWithGoogle, signInLocalFounder, signOutForum } from "./auth.js";
import { initFirebase, isFirebaseConfigured } from "./firebase.js";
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

export function renderAuthScreen(container) {
  const cloudReady = isFirebaseConfigured();

  container.innerHTML = `
    <section class="card" style="margin-top:36px;">
      <div class="welcome-badge" style="display:inline-block;margin-bottom:10px;">
        ${CLAN_CONFIG.name} • Авторизация
      </div>
      <h2 style="margin-bottom:8px;">Вход через Google-аккаунт</h2>
      <p class="meta" style="margin-bottom:16px;">
        ${cloudReady
          ? "Подключён облачный вход Google. После входа нужно указать точный игровой ник Name_Surname."
          : "Сейчас включён локальный режим теста на телефоне. После вставки ключей Firebase здесь откроется настоящее окно Google."}
      </p>
      <div class="row-inline">
        <button type="button" class="btn" id="btnGoogleAuth">Войти через Google</button>
        ${cloudReady ? "" : `<button type="button" class="btn btn-ghost" id="btnFounderLocal">Войти как Основатель</button>`}
      </div>
      <p class="meta" id="authError" style="color:#ff8fa3;margin-top:12px;"></p>
    </section>
  `;

  const errEl = container.querySelector("#authError");
  const googleBtn = container.querySelector("#btnGoogleAuth");
  googleBtn.addEventListener("click", async () => {
    errEl.textContent = "";
    googleBtn.disabled = true;
    try {
      await signInWithGoogle();
    } catch (err) {
      errEl.textContent = err && err.message ? err.message : "Не удалось войти через Google.";
      googleBtn.disabled = false;
    }
  });

  const founderBtn = container.querySelector("#btnFounderLocal");
  if (founderBtn) {
    founderBtn.addEventListener("click", () => signInLocalFounder());
  }
}

export function renderNickSetupScreen(container, user) {
  container.innerHTML = `
    <section class="card" style="margin-top:36px;">
      <h2 style="margin-bottom:8px;">Укажи игровой ник</h2>
      <p class="meta" style="margin-bottom:14px;">
        Аккаунт Google: <strong>${escapeHtml(user.email || "подключён")}</strong>.
        Введи ник из ${CLAN_CONFIG.game} строго в формате <strong>Name_Surname</strong>
        (латиница, обе части с большой буквы, без пробелов). За левый ник — бан.
      </p>
      <div class="field">
        <label for="rpNickInput">Игровой ник (Nick_Name)</label>
        <input type="text" id="rpNickInput" placeholder="Например: Artem_Qwentarazz" maxlength="33" />
      </div>
      <button type="button" class="btn" id="btnSaveNick">Подтвердить и войти</button>
      <button type="button" class="btn btn-ghost" id="btnCancelNick" style="margin-left:8px;">Выйти</button>
      <p class="meta" id="nickError" style="color:#ff8fa3;margin-top:12px;"></p>
    </section>
  `;

  const input = container.querySelector("#rpNickInput");
  const errEl = container.querySelector("#nickError");

  container.querySelector("#btnSaveNick").addEventListener("click", async () => {
    const nick = input.value.trim();
    if (!CLAN_CONFIG.nickRegex.test(nick)) {
      errEl.textContent = "Неверный формат! Нужен ник вида Name_Surname (латинские буквы, с заглавной).";
      return;
    }

    const updated = {
      ...user,
      nick,
      nickChangedAt: formatNowRu()
    };

    const idx = state.users.findIndex((u) => u.uid === user.uid);
    if (idx !== -1) state.users[idx] = updated;

    const fb = await initFirebase();
    if (fb.enabled) {
      await fb.sdk.db.setDoc(
        fb.sdk.db.doc(fb.db, "users", user.uid),
        { nick: updated.nick, nickChangedAt: updated.nickChangedAt },
        { merge: true }
      );
    }

    updateState({ currentUser: updated });
  });

  container.querySelector("#btnCancelNick").addEventListener("click", () => signOutForum());
}

export function renderBannedScreen(container, user) {
  container.innerHTML = `
    <section class="card" style="margin-top:42px;border-color:rgba(255,77,109,0.55);">
      <span class="tag tag-closed" style="margin-bottom:10px;">Доступ закрыт</span>
      <h2 style="margin-bottom:8px;">Аккаунт заблокирован</h2>
      <p class="meta" style="margin-bottom:16px;">
        Профиль <strong>${escapeHtml(user.nick || user.email)}</strong> получил бан на форуме ${CLAN_CONFIG.name}
        (например, за неверный игровой ник или нарушение правил).
      </p>
      <button type="button" class="btn btn-danger" id="btnBannedExit">Выйти из аккаунта</button>
    </section>
  `;

  container.querySelector("#btnBannedExit").addEventListener("click", () => signOutForum());
}

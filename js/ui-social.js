import { state, updateState } from "./store.js";

function formatNowRu() {
  return new Date().toLocaleString("ru-RU", {
    day: "numeric",
    month: "short",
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

export function countUnreadAlerts(user) {
  if (!user) return 0;
  return (state.alerts || []).filter((a) => a.toUid === user.uid && !a.read).length;
}

export function renderInboxView(container, user) {
  const recipients = state.users.filter((u) => u.uid !== user.uid);
  const messages = (state.inbox || []).filter(
    (m) => m.toUid === user.uid || m.fromUid === user.uid
  );

  container.innerHTML = `
    <section class="card">
      <h2 style="font-size:18px;margin-bottom:10px;">Входящие сообщения</h2>
      ${
        recipients.length === 0
          ? `<p class="meta">Пока нет других участников для переписки.</p>`
          : `
            <div class="field">
              <label for="pmRecipient">Кому отправить</label>
              <select id="pmRecipient">
                ${recipients
                  .map(
                    (u) =>
                      `<option value="${escapeHtml(u.uid)}">${escapeHtml(u.nick || u.email)}</option>`
                  )
                  .join("")}
              </select>
            </div>
            <div class="field">
              <label for="pmText">Сообщение</label>
              <textarea id="pmText" placeholder="Напиши личное сообщение..."></textarea>
            </div>
            <button type="button" class="btn btn-sm" id="btnSendPm">Отправить</button>
          `
      }
    </section>

    <div>
      ${
        messages.length === 0
          ? `<div class="card"><p class="meta">Переписок пока нет.</p></div>`
          : messages
              .map(
                (m) => `
                  <article class="card">
                    <div class="row-inline" style="justify-content:space-between;margin-bottom:6px;">
                      <strong>${escapeHtml(m.fromNick)} → ${escapeHtml(m.toNick)}</strong>
                      <span class="meta">${escapeHtml(m.createdAt)}</span>
                    </div>
                    <div style="font-size:14px;">${escapeHtml(m.text)}</div>
                  </article>
                `
              )
              .join("")
      }
    </div>
  `;

  const sendBtn = container.querySelector("#btnSendPm");
  if (sendBtn) {
    sendBtn.addEventListener("click", () => {
      const toUid = container.querySelector("#pmRecipient").value;
      const text = container.querySelector("#pmText").value.trim();
      if (!text) return;
      const target = state.users.find((u) => u.uid === toUid);
      if (!target) return;

      const createdAt = formatNowRu();
      const pm = {
        id: `pm_${Date.now()}`,
        fromUid: user.uid,
        fromNick: user.nick,
        toUid: target.uid,
        toNick: target.nick || target.email,
        text,
        createdAt
      };
      const alertItem = {
        id: `al_${Date.now() + 1}`,
        toUid: target.uid,
        text: `Новое личное сообщение от ${user.nick}`,
        createdAt,
        read: false
      };

      updateState({
        inbox: [pm, ...(state.inbox || [])],
        alerts: [alertItem, ...(state.alerts || [])]
      });
    });
  }
}

export function renderAlertsView(container, user) {
  const mine = (state.alerts || []).filter((a) => a.toUid === user.uid);
  const unread = mine.filter((a) => !a.read).length;

  container.innerHTML = `
    <section class="card">
      <div class="row-inline" style="justify-content:space-between;">
        <h2 style="font-size:18px;">Оповещения (${unread})</h2>
        ${
          unread > 0
            ? `<button type="button" class="btn btn-sm btn-ghost" id="btnMarkAlertsRead">Прочитать все</button>`
            : ""
        }
      </div>
    </section>

    <div>
      ${
        mine.length === 0
          ? `<div class="card"><p class="meta">Новых оповещений нет.</p></div>`
          : mine
              .map(
                (a) => `
                  <article class="card" style="${a.read ? "opacity:0.72;" : "border-color:var(--accent-border);"}">
                    <div class="row-inline" style="justify-content:space-between;margin-bottom:4px;">
                      <span class="tag ${a.read ? "tag-info" : "tag-imp"}">${a.read ? "Прочитано" : "Новое"}</span>
                      <span class="meta">${escapeHtml(a.createdAt)}</span>
                    </div>
                    <div style="font-size:14px;">${escapeHtml(a.text)}</div>
                  </article>
                `
              )
              .join("")
      }
    </div>
  `;

  const markBtn = container.querySelector("#btnMarkAlertsRead");
  if (markBtn) {
    markBtn.addEventListener("click", () => {
      const next = (state.alerts || []).map((a) =>
        a.toUid === user.uid ? { ...a, read: true } : a
      );
      updateState({ alerts: next });
    });
  }
}

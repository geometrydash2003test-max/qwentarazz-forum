import { CLAN_CONFIG } from "./config.js";

export function renderWelcome(container, onStart) {
  container.innerHTML = `
    <section class="welcome-screen">
      <div class="welcome-badge">${CLAN_CONFIG.game} • Официальный форум клана</div>
      <h1 class="welcome-title">Добро пожаловать в <span>${CLAN_CONFIG.name}</span></h1>
      <p class="welcome-desc">
        Здесь собраны новости клана, заявления на повышение и старший состав,
        жалобы, отпуска и связь с лидером и заместителями.
      </p>
      <div class="welcome-rules">
        <strong>Обязательное правило входа:</strong> авторизация проходит через
        Google-аккаунт. При регистрации укажи свой точный игровой ник в формате
        <strong>Name_Surname</strong> — за левый ник выдаётся бан на форуме.
      </div>
      <button type="button" class="btn welcome-cta" id="btnStartWork">
        Начать работу
      </button>
    </section>
  `;

  container.querySelector("#btnStartWork").addEventListener("click", () => {
    if (typeof onStart === "function") onStart();
  });
}

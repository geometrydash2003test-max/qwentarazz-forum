import { CLAN_CONFIG } from "./config.js";

const SVG_NS = ["http:", "", "www.w3.org", "2000", "svg"].join("/");

export const DEFAULT_AVATAR =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="${SVG_NS}" viewBox="0 0 120 120">
      <rect width="120" height="120" fill="#efeae4"/>
      <polygon points="24,42 36,12 52,36" fill="#9c7a5c"/>
      <polygon points="96,42 84,12 68,36" fill="#9c7a5c"/>
      <polygon points="34,12 31,4 39,10" fill="#231f20"/>
      <polygon points="86,12 89,4 81,10" fill="#231f20"/>
      <circle cx="60" cy="64" r="34" fill="#b48f6e"/>
      <circle cx="48" cy="58" r="4" fill="#231f20"/>
      <circle cx="72" cy="58" r="4" fill="#231f20"/>
      <polygon points="56,67 64,67 60,72" fill="#4e3629"/>
    </svg>`
  );

function estimateDataUrlKb(dataUrl) {
  const base64 = dataUrl.split(",")[1] || "";
  return Math.ceil((base64.length * 3) / 4 / 1024);
}

function cropAndCompressImage(file, maxKb) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Не удалось прочитать файл."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Выбранный файл не является изображением."));
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        const side = Math.min(img.width, img.height);
        ctx.drawImage(
          img,
          Math.floor((img.width - side) / 2),
          Math.floor((img.height - side) / 2),
          side,
          side,
          0,
          0,
          size,
          size
        );
        let quality = 0.86;
        let result = canvas.toDataURL("image/jpeg", quality);
        while (estimateDataUrlKb(result) > maxKb && quality > 0.35) {
          quality -= 0.08;
          result = canvas.toDataURL("image/jpeg", quality);
        }
        if (estimateDataUrlKb(result) > maxKb) {
          reject(new Error(`Фото слишком тяжёлое даже после сжатия (лимит ${maxKb} КБ).`));
          return;
        }
        resolve(result);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export function mountAvatarControl(slot, user, onSave) {
  slot.innerHTML = `
    <div class="avatar-wrap">
      <img class="avatar" src="${user.avatar || DEFAULT_AVATAR}" alt="Аватар" />
      <div class="row-inline">
        <button type="button" class="circle-btn" id="btnAvatarUpload" title="Загрузить фото">↑</button>
        <button type="button" class="circle-btn" id="btnAvatarReset" title="Сбросить аватар">↓</button>
        <input type="file" id="avatarFileInput" accept="image/*" class="hidden" />
      </div>
    </div>
    <p class="meta" id="avatarStatus" style="margin-top:8px;"></p>
  `;

  const fileInput = slot.querySelector("#avatarFileInput");
  const statusEl = slot.querySelector("#avatarStatus");

  slot.querySelector("#btnAvatarUpload").addEventListener("click", () => {
    statusEl.textContent = "";
    fileInput.click();
  });

  slot.querySelector("#btnAvatarReset").addEventListener("click", async () => {
    statusEl.style.color = "var(--muted)";
    statusEl.textContent = "Аватар сброшен на стандартный.";
    await onSave(user, { avatar: "" });
  });

  fileInput.addEventListener("change", async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      const compressed = await cropAndCompressImage(file, CLAN_CONFIG.maxAvatarSizeKb);
      await onSave(user, { avatar: compressed });
    } catch (err) {
      statusEl.style.color = "#ff8fa3";
      statusEl.textContent = err.message || "Ошибка загрузки фото.";
    } finally {
      fileInput.value = "";
    }
  });
}

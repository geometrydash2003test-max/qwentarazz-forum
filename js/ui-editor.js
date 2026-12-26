import { ROLE_CATALOG } from "./config.js";
import { normalizeRoles } from "./store.js";

function escapeHtml(str) {
  return String(str ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[ch]));
}

export function renderRoleBanners(user) {
  const owned = new Set(normalizeRoles(user && user.roles));
  const items = ROLE_CATALOG.filter((r) => owned.has(r.id));
  return `
    <div class="role-banners">
      ${items.map((r) => `<div class="role-banner ${r.css}">${r.label}</div>`).join("")}
    </div>
  `;
}

export function formatBBCode(raw) {
  let out = escapeHtml(raw);
  out = out.replace(/\[b\]([\s\S]*?)\[\/b\]/gi, "<strong>$1</strong>");
  out = out.replace(/\[i\]([\s\S]*?)\[\/i\]/gi, "<em>$1</em>");
  out = out.replace(/\[u\]([\s\S]*?)\[\/u\]/gi, "<u>$1</u>");
  out = out.replace(/\[s\]([\s\S]*?)\[\/s\]/gi, "<s>$1</s>");
  out = out.replace(/\[color=([#a-zA-Z0-9]+)\]([\s\S]*?)\[\/color\]/gi, '<span style="color:$1">$2</span>');
  out = out.replace(/\[size=(\d{2})\]([\s\S]*?)\[\/size\]/gi, '<span style="font-size:$1px">$2</span>');
  out = out.replace(/\[quote\]([\s\S]*?)\[\/quote\]/gi, '<blockquote class="bb-quote">$1</blockquote>');
  out = out.replace(/\[code\]([\s\S]*?)\[\/code\]/gi, '<pre class="bb-code">$1</pre>');
  out = out.replace(/\[spoiler\]([\s\S]*?)\[\/spoiler\]/gi, '<details class="bb-spoiler"><summary>Спойлер</summary><div>$1</div></details>');
  out = out.replace(/\[hr\]/gi, '<hr class="bb-hr" />');
  return out.replace(/\n/g, "<br />");
}

export function mountForumEditor(slot, options = {}) {
  const submitLabel = options.submitLabel || "ОТВЕТИТЬ";
  const placeholder = options.placeholder || "Напиши сообщение или код подачи...";
  const initialValue = options.initialValue || "";

  slot.innerHTML = `
    <div class="editor-box">
      <div class="editor-bar">
        <button type="button" class="ed-btn" data-wrap="[b]|[/b]" title="Жирный">B</button>
        <button type="button" class="ed-btn" data-wrap="[i]|[/i]" title="Курсив"><i>I</i></button>
        <button type="button" class="ed-btn" data-menu="fmt" title="Форматирование">⋮</button>
        <button type="button" class="ed-btn" data-insert="[url=ссылка]текст[/url]" title="Ссылка">🔗</button>
        <button type="button" class="ed-btn" data-insert="[img]ссылка_на_фото[/img]" title="Картинка">🖼</button>
        <button type="button" class="ed-btn" data-menu="extra" title="Дополнительно">⋮</button>
        <button type="button" class="ed-btn" data-act="undo" title="Отменить">↶</button>
      </div>
      <div class="editor-subbar hidden" data-panel="fmt">
        <button type="button" class="ed-btn" data-wrap="[size=18]|[/size]" title="Крупный текст">tT</button>
        <button type="button" class="ed-btn" data-wrap="[color=#e879f9]|[/color]" title="Фиолетовый цвет">A</button>
        <button type="button" class="ed-btn" data-insert="\n• Пункт 1\n• Пункт 2" title="Список">☰</button>
        <button type="button" class="ed-btn" data-wrap="[s]|[/s]" title="Зачёркнутый"><s>S</s></button>
        <button type="button" class="ed-btn" data-wrap="[u]|[/u]" title="Подчёркнутый"><u>U</u></button>
        <button type="button" class="ed-btn" data-wrap="[spoiler]|[/spoiler]" title="Спойлер">👁</button>
        <button type="button" class="ed-btn" data-wrap="[code]|[/code]" title="Код">&gt;_</button>
      </div>
      <div class="editor-subbar hidden" data-panel="extra">
        <button type="button" class="ed-btn" data-insert="😎 " title="Смайл">☺</button>
        <button type="button" class="ed-btn" data-wrap="[quote]|[/quote]" title="Цитата">❞</button>
        <button type="button" class="ed-btn" data-insert="\n| Колонка 1 | Колонка 2 |\n| --- | --- |\n| Текст | Текст |\n" title="Таблица">⊞</button>
        <button type="button" class="ed-btn" data-insert="\n[hr]\n" title="Линия">—</button>
      </div>
      <textarea class="editor-textarea" placeholder="${escapeHtml(placeholder)}">${escapeHtml(initialValue)}</textarea>
      <div class="editor-footer">
        <button type="button" class="btn btn-sm" data-submit>↩ ${escapeHtml(submitLabel)}</button>
      </div>
    </div>
  `;

  const ta = slot.querySelector(".editor-textarea");
  const history = [initialValue];

  const pushHistory = () => {
    if (history[history.length - 1] !== ta.value) history.push(ta.value);
  };

  slot.querySelectorAll("[data-menu]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.menu;
      slot.querySelectorAll("[data-panel]").forEach((panel) => {
        const match = panel.dataset.panel === target;
        panel.classList.toggle("hidden", match ? !panel.classList.contains("hidden") : true);
      });
      slot.querySelectorAll("[data-menu]").forEach((b) => {
        const panel = slot.querySelector(`[data-panel="${b.dataset.menu}"]`);
        b.classList.toggle("active", !panel.classList.contains("hidden"));
      });
    });
  });

  slot.querySelectorAll("[data-wrap]").forEach((btn) => {
    btn.addEventListener("click", () => {
      pushHistory();
      const [openTag, closeTag] = btn.dataset.wrap.split("|");
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      const selected = ta.value.slice(start, end) || "текст";
      ta.value = ta.value.slice(0, start) + openTag + selected + closeTag + ta.value.slice(end);
      ta.focus();
      ta.setSelectionRange(start + openTag.length, start + openTag.length + selected.length);
    });
  });

  slot.querySelectorAll("[data-insert]").forEach((btn) => {
    btn.addEventListener("click", () => {
      pushHistory();
      const start = ta.selectionStart;
      const ins = btn.dataset.insert;
      ta.value = ta.value.slice(0, start) + ins + ta.value.slice(ta.selectionEnd);
      ta.focus();
      ta.setSelectionRange(start + ins.length, start + ins.length);
    });
  });

  slot.querySelector('[data-act="undo"]').addEventListener("click", () => {
    if (history.length > 1) {
      history.pop();
      ta.value = history[history.length - 1];
    }
  });

  slot.querySelector("[data-submit]").addEventListener("click", () => {
    const val = ta.value.trim();
    if (!val) return;
    if (typeof options.onSubmit === "function") {
      options.onSubmit(val, () => {
        ta.value = "";
        history.length = 0;
        history.push("");
      });
    }
  });
}

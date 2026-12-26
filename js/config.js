import { CLOUD_KEYS } from "./cloud-keys.js";

export const CLAN_CONFIG = {
  name: "Qwentarazz squad",
  game: "Матрёшка РП",
  founderUid: CLOUD_KEYS.founderUid,
  nickRegex: /^[A-Z][a-zA-Z0-9]{1,15}_[A-Z][a-zA-Z0-9]{1,15}$/,
  maxAvatarSizeKb: 180
};

export const ROLE_CATALOG = [
  { id: "founder", label: "ОСНОВАТЕЛЬ", css: "banner-founder", isStaff: true, locked: true },
  { id: "admin", label: "АДМИН", css: "banner-admin", isStaff: true },
  { id: "leader", label: "ЛИДЕР", css: "banner-leader", isStaff: true },
  { id: "deputy", label: "ЗАМЕСТИТЕЛЬ", css: "banner-deputy", isStaff: true },
  { id: "legend", label: "ЛЕГЕНДА", css: "banner-legend", isStaff: false },
  { id: "local", label: "МЕСТНЫЙ", css: "banner-local", isStaff: false },
  { id: "newbie", label: "НОВИЧОК", css: "banner-newbie", isStaff: false },
  { id: "user", label: "ПОЛЬЗОВАТЕЛЬ", css: "banner-user", isStaff: false }
];

export const STATUS_META = {
  open: { label: "[Открыто]", css: "tag-open", canReply: true },
  closed: { label: "[Закрыто]", css: "tag-closed", canReply: false },
  info: { label: "[Информация]", css: "tag-info", canReply: false },
  imp: { label: "[Важно]", css: "tag-imp", canReply: true }
};

export const INITIAL_TOPICS = [
  { id: "t_01", status: "info", title: "Новости клана || Qwentarazz squad", body: "" },
  { id: "t_02", status: "closed", title: "заявление на пост старшего заместителя (9) || Qwentarazz squad", body: "" },
  { id: "t_03", status: "open", title: "жалобы на сотрудников || Qwentarazz squad", body: "" },
  { id: "t_04", status: "imp", title: "заявление на восстановление в должности || Qwentarazz squad", body: "" },
  { id: "t_05", status: "open", title: "кабинет лидера/заместителей || Qwentarazz squad", body: "" },
  { id: "t_06", status: "open", title: "заявление на повышение в должности. || Qwentarazz squad", body: "" },
  { id: "t_07", status: "imp", title: "заявления на отпуск || Qwentarazz squad", body: "" },
  { id: "t_08", status: "info", title: "Руководящий и старший состав (7-10 ранги) || Qwentarazz squad", body: "" },
  { id: "t_09", status: "open", title: "заявление на старший состав (7 ранг) || Qwentarazz squad", body: "" },
  { id: "t_10", status: "open", title: "заявление на пост участника (4 ранг) || Qwentarazz squad", body: "" },
  { id: "t_11", status: "open", title: "заявление на пост опытного (5 ранг) || Qwentarazz squad", body: "" },
  { id: "t_12", status: "open", title: "отчетность руководителей (8-9) и старшего состава (7) || Qwentarazz squad", body: "" },
  { id: "t_13", status: "imp", title: "спец рация || Qwentarazz squad", body: "" }
];

export const FIREBASE_CONFIG = {
  apiKey: CLOUD_KEYS.apiKey,
  authDomain: CLOUD_KEYS.authDomain,
  projectId: CLOUD_KEYS.projectId,
  appId: CLOUD_KEYS.appId
};

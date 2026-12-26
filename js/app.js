import { watchSession } from "./auth.js";
import { state, subscribe, updateState } from "./store.js";
import { mountFounderPanel } from "./ui-admin.js";
import {
  renderAuthScreen,
  renderBannedScreen,
  renderNickSetupScreen
} from "./ui-auth.js";
import { mountAvatarControl } from "./ui-avatar.js";
import { isUserBanned, mountBanButton } from "./ui-bans.js";
import { renderRoleBanners } from "./ui-editor.js";
import { renderForumFeed } from "./ui-forum.js";
import { mountPostModeration, syncTopicToCloud } from "./ui-mod.js";
import { renderBottomNav, renderTopbar } from "./ui-nav.js";
import { renderProfile } from "./ui-profile.js";
import {
  countUnreadAlerts,
  renderAlertsView,
  renderInboxView
} from "./ui-social.js";
import { renderTopicForm } from "./ui-topic-form.js";
import { renderTopicView } from "./ui-topic.js";
import { renderWelcome } from "./ui-welcome.js";

const appEl = document.getElementById("app");
const navEl = document.getElementById("bottomNav");

let topicFormMode = null;

function render() {
  if (!state.started) {
    navEl.classList.add("hidden");
    renderWelcome(appEl, () => updateState({ started: true }));
    return;
  }

  const user = state.currentUser;
  if (!user) {
    navEl.classList.add("hidden");
    renderAuthScreen(appEl);
    return;
  }

  if (isUserBanned(user)) {
    navEl.classList.add("hidden");
    renderBannedScreen(appEl, user);
    return;
  }

  if (!user.nick) {
    navEl.classList.add("hidden");
    renderNickSetupScreen(appEl, user);
    return;
  }

  appEl.innerHTML = `<div id="topbarSlot"></div><main id="viewSlot"></main>`;
  renderTopbar(appEl.querySelector("#topbarSlot"), user);
  renderBottomNav(navEl, state.tab, countUnreadAlerts(user));

  const viewSlot = appEl.querySelector("#viewSlot");

  if (state.tab === "account") {
    topicFormMode = null;
    viewSlot.innerHTML = `<div id="profileSlot"></div><div id="founderSlot"></div>`;
    renderProfile(
      viewSlot.querySelector("#profileSlot"),
      user,
      mountAvatarControl,
      renderRoleBanners
    );
    mountFounderPanel(
      viewSlot.querySelector("#founderSlot"),
      user,
      mountBanButton
    );
    return;
  }

  if (state.tab === "inbox") {
    topicFormMode = null;
    renderInboxView(viewSlot, user);
    return;
  }

  if (state.tab === "alerts") {
    topicFormMode = null;
    renderAlertsView(viewSlot, user);
    return;
  }

  if (topicFormMode) {
    const editing =
      topicFormMode === "new"
        ? null
        : state.topics.find((t) => t.id === topicFormMode.editId) || null;
    renderTopicForm(viewSlot, user, editing, () => {
      topicFormMode = null;
      render();
    });
    return;
  }

  if (state.activeTopicId) {
    const topic = state.topics.find((t) => t.id === state.activeTopicId);
    if (topic) {
      renderTopicView(viewSlot, user, topic, {
        onTopicChanged: (updated) => syncTopicToCloud(updated),
        onEditTopic: (target) => {
          topicFormMode = { editId: target.id };
          render();
        },
        mountPostMod: (slot, currentTopic, post) =>
          mountPostModeration(slot, user, currentTopic, post)
      });
      return;
    }
    state.activeTopicId = null;
  }

  renderForumFeed(viewSlot, user, () => {
    topicFormMode = "new";
    render();
  });
}

subscribe(render);
render();
watchSession(() => render());

import("./cloud-sync.js").then((m) => m.startCloudSync()).catch(() => {});

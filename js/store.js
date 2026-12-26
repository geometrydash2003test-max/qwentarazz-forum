import { INITIAL_TOPICS, ROLE_CATALOG } from "./config.js";

const LOCAL_KEY = "qwentarazz_forum_state_v3";
const listeners = new Set();

export function normalizeRoles(rawRoles) {
  const valid = new Set(ROLE_CATALOG.map((r) => r.id));
  const list = Array.isArray(rawRoles) ? rawRoles.filter((id) => valid.has(id)) : [];
  if (!list.includes("user")) list.push("user");
  return [...new Set(list)];
}

export function hasStaffRole(user) {
  const roles = normalizeRoles(user && user.roles);
  return roles.some((id) => {
    const meta = ROLE_CATALOG.find((r) => r.id === id);
    return Boolean(meta && meta.isStaff);
  });
}

function buildDefaultState() {
  return {
    started: false,
    mode: "local",
    tab: "forum",
    activeTopicId: null,
    currentUser: null,
    users: [],
    inbox: [],
    alerts: [],
    topics: INITIAL_TOPICS.map((t) => ({ ...t, posts: [] }))
  };
}

function readInitialState() {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (!raw) return buildDefaultState();
    return { ...buildDefaultState(), ...JSON.parse(raw) };
  } catch {
    return buildDefaultState();
  }
}

export const state = readInitialState();

export function persistState() {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(state));
  } catch {}
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function updateState(patch) {
  Object.assign(state, patch);
  persistState();
  listeners.forEach((fn) => fn(state));
}

export function resetLocalState() {
  const fresh = buildDefaultState();
  Object.keys(state).forEach((k) => delete state[k]);
  Object.assign(state, fresh);
  persistState();
  listeners.forEach((fn) => fn(state));
}

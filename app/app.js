"use strict";

const STATS_KEY = "physics_vocab_stats_v1";
const UNITS_KEY = "physics_vocab_units_v1";
const ORDER_KEY = "physics_vocab_order_v1";
const CURSOR_KEY = "physics_vocab_cursor_v1";
const THEME_KEY = "physics_vocab_theme_v1";

const state = {
  cards: [],
  units: [],
  byId: new Map(),
  selectedUnits: new Set(),
  order: [],
  cursor: 0,
  stats: {},
  flipped: false,
};

const $ = (id) => document.getElementById(id);

function loadStats() {
  try { state.stats = JSON.parse(localStorage.getItem(STATS_KEY) || "{}"); }
  catch { state.stats = {}; }
}
function saveStats() { localStorage.setItem(STATS_KEY, JSON.stringify(state.stats)); }

function loadUnits() {
  try {
    const arr = JSON.parse(localStorage.getItem(UNITS_KEY) || "null");
    if (Array.isArray(arr) && arr.length) state.selectedUnits = new Set(arr);
  } catch {}
}
function saveUnits() {
  localStorage.setItem(UNITS_KEY, JSON.stringify([...state.selectedUnits]));
}

function loadOrderAndCursor() {
  try {
    const order = JSON.parse(sessionStorage.getItem(ORDER_KEY) || "null");
    const cursor = parseInt(sessionStorage.getItem(CURSOR_KEY) || "0", 10);
    if (Array.isArray(order) && order.length) {
      state.order = order;
      state.cursor = Number.isFinite(cursor) ? cursor : 0;
      return true;
    }
  } catch {}
  return false;
}
function saveOrder() {
  sessionStorage.setItem(ORDER_KEY, JSON.stringify(state.order));
  sessionStorage.setItem(CURSOR_KEY, String(state.cursor));
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  $("theme-toggle").textContent = theme === "light" ? "Dark mode" : "Light mode";
  localStorage.setItem(THEME_KEY, theme);
}

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function activeIds() {
  if (!state.selectedUnits.size) return state.cards.map((c) => c.id);
  return state.cards
    .filter((c) => state.selectedUnits.has(c.unit))
    .map((c) => c.id);
}

function rebuildOrder() {
  state.order = shuffle(activeIds());
  state.cursor = 0;
  state.flipped = false;
  saveOrder();
}

function renderUnitChips() {
  const host = $("unit-chips");
  host.innerHTML = "";

  const allChip = document.createElement("button");
  allChip.className = "chip" + (state.selectedUnits.size === 0 ? " active" : "");
  allChip.textContent = "All";
  allChip.addEventListener("click", () => {
    state.selectedUnits.clear();
    saveUnits();
    rebuildOrder();
    renderUnitChips();
    renderCard();
    renderProgress();
  });
  host.appendChild(allChip);

  for (const u of state.units) {
    const chip = document.createElement("button");
    const active = state.selectedUnits.has(u.n);
    chip.className = "chip" + (active ? " active" : "");
    const short = u.label.split(/[:(]/)[0].trim();
    chip.textContent = `U${u.n} ${short}`;
    chip.title = u.label;
    chip.addEventListener("click", () => {
      if (state.selectedUnits.has(u.n)) state.selectedUnits.delete(u.n);
      else state.selectedUnits.add(u.n);
      saveUnits();
      rebuildOrder();
      renderUnitChips();
      renderCard();
      renderProgress();
    });
    host.appendChild(chip);
  }
}

function currentCard() {
  if (!state.order.length) return null;
  if (state.cursor >= state.order.length) return null;
  const id = state.order[state.cursor];
  return state.byId.get(id) || null;
}

function renderCard() {
  const card = currentCard();
  const cardEl = $("card");
  cardEl.classList.toggle("flipped", state.flipped);

  if (!card) {
    cardEl.classList.add("done");
    $("card-term").textContent = "All caught up — nice work.";
    $("card-unit").textContent = "Session complete";
    $("card-definition").textContent = "Press Shuffle to start a new pass, or pick different units.";
    $("card-back-unit").textContent = "";
    return;
  }
  cardEl.classList.remove("done");
  $("card-term").textContent = card.term;
  $("card-definition").textContent = card.definition;
  $("card-unit").textContent = `Unit ${card.unit} · ${shortLabel(card.unit_label)}`;
  $("card-back-unit").textContent = card.term;
}

function shortLabel(label) {
  return label.split(/[:(]/)[0].trim();
}

function renderProgress() {
  const ids = activeIds();
  let known = 0, review = 0, unseen = 0;
  for (const id of ids) {
    const s = state.stats[id];
    if (s === "known") known++;
    else if (s === "review") review++;
    else unseen++;
  }
  $("known-count").textContent = known;
  $("review-count").textContent = review;
  $("unseen-count").textContent = unseen;

  const total = ids.length;
  const pos = state.order.length ? Math.min(state.cursor + 1, state.order.length) : 0;
  $("progress-position").textContent = total ? `${pos} / ${state.order.length}` : "0 / 0";

  $("fill-known").style.width = total ? `${(known / total) * 100}%` : "0%";
  $("fill-review").style.width = total ? `${(review / total) * 100}%` : "0%";
}

function flipCard() {
  if (!currentCard()) return;
  state.flipped = !state.flipped;
  $("card").classList.toggle("flipped", state.flipped);
}

function markAndAdvance(verdict) {
  const card = currentCard();
  if (!card) return;
  if (verdict) state.stats[card.id] = verdict;
  saveStats();
  state.cursor++;
  state.flipped = false;
  saveOrder();
  renderCard();
  renderProgress();
}

function resetProgress() {
  if (!confirm("Clear known / review marks for all cards?")) return;
  state.stats = {};
  saveStats();
  rebuildOrder();
  renderCard();
  renderProgress();
}

function wireEvents() {
  $("card").addEventListener("click", flipCard);
  $("known-btn").addEventListener("click", () => markAndAdvance("known"));
  $("review-btn").addEventListener("click", () => markAndAdvance("review"));
  $("skip-btn").addEventListener("click", () => markAndAdvance(null));
  $("shuffle-btn").addEventListener("click", () => {
    rebuildOrder();
    renderCard();
    renderProgress();
  });
  $("reset-btn").addEventListener("click", resetProgress);
  $("theme-toggle").addEventListener("click", () => {
    const current = document.documentElement.dataset.theme || "dark";
    applyTheme(current === "dark" ? "light" : "dark");
  });

  window.addEventListener("keydown", (e) => {
    if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
    if (e.key === " " || e.code === "Space") {
      e.preventDefault();
      flipCard();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      markAndAdvance("known");
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      markAndAdvance("review");
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      markAndAdvance(null);
    }
  });
}

async function loadVocab() {
  const res = await fetch("vocab.json", { cache: "no-cache" });
  if (!res.ok) throw new Error("Failed to load vocab.json");
  const data = await res.json();
  state.cards = data.cards;
  state.units = data.units;
  state.byId = new Map(state.cards.map((c) => [c.id, c]));
}

async function init() {
  applyTheme(localStorage.getItem(THEME_KEY) || "dark");
  await loadVocab();
  loadStats();
  loadUnits();

  const resumed = loadOrderAndCursor();
  if (!resumed) rebuildOrder();
  else {
    const activeSet = new Set(activeIds());
    state.order = state.order.filter((id) => activeSet.has(id));
    if (!state.order.length) rebuildOrder();
  }

  wireEvents();
  renderUnitChips();
  renderCard();
  renderProgress();
}

init().catch((err) => {
  console.error(err);
  $("card-term").textContent = "Failed to load vocab.";
  $("card-definition").textContent = String(err);
});

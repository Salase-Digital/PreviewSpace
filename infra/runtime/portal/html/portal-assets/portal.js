"use strict";

const PR_PATTERN = /^[1-9][0-9]{0,5}$/;
const TIMEOUT_MS = 5000;

const byId = (id) => document.getElementById(id);
const input = byId("pr-number");
const urlField = byId("preview-url");
const openLink = byId("open-preview");

let currentSearch = null;

function showStatus(state, message, detail = "") {
  byId("status").dataset.state = state;
  byId("status").textContent = message;
  byId("detail").textContent = detail;
  input.setAttribute("aria-invalid", String(state === "invalid"));
}

function reset() {
  currentSearch?.abort();
  currentSearch = null;
  byId("result").hidden = true;
  byId("copy-status").textContent = "";
  urlField.value = "";
  openLink.removeAttribute("href");
  showStatus("idle", "");
}

async function checkPreview(number, signal) {
  const response = await fetch(`https://previews.previewspace-salase.duckdns.org/pr-${number}/health`, {
    cache: "no-store",
    credentials: "omit",
    redirect: "manual",
    signal,
  });
  if (response.status === 404) return "missing";
  if (response.status !== 200) return "unknown";
  const body = await response.json();
  return body?.status === "ok" ? "online" : "unknown";
}

async function search(number) {
  const controller = new AbortController();
  currentSearch = controller;
  showStatus("busy", "Preview controleren…");

  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let outcome;
  try {
    outcome = await checkPreview(number, controller.signal);
  } catch {
    outcome = "unknown";
  } finally {
    clearTimeout(timer);
  }

  // A newer search or an edited number makes this result obsolete.
  if (currentSearch !== controller) return;

  if (outcome === "online") {
    const url = new URL(`/pr-${number}/`, location.origin).href;
    urlField.value = url;
    openLink.href = url;
    byId("result").hidden = false;
    showStatus("online", "Online", `De preview van PR #${number} antwoordt.`);
  } else if (outcome === "missing") {
    showStatus("missing", "Geen actieve preview", `Voor PR #${number} draait nu geen preview.`);
  } else {
    showStatus("unknown", "Status onbekend", `PR #${number} gaf geen bruikbaar antwoord. Probeer het opnieuw.`);
  }
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

byId("search").addEventListener("submit", (event) => {
  event.preventDefault();
  reset();
  const number = input.value.trim();
  if (PR_PATTERN.test(number)) {
    search(number);
  } else {
    showStatus("invalid", "Vul een PR-nummer van 1 tot 999999 in, zonder voorloopnul.");
    input.focus();
  }
});

input.addEventListener("input", reset);

byId("copy-link").addEventListener("click", async () => {
  const url = urlField.value;
  const copied = await copyText(url);
  if (urlField.value !== url) return;
  if (copied) {
    byId("copy-status").textContent = "Link gekopieerd.";
  } else {
    urlField.select();
    byId("copy-status").textContent = "Kopiëren lukte niet. De link is geselecteerd, zodat je hem zelf kunt kopiëren.";
  }
});

const buildPanel = byId("build-preview");
buildPanel.addEventListener("toggle", () => {
  const frame = byId("team-form");
  if (buildPanel.open && !frame.hasAttribute("src")) {
    frame.src = frame.dataset.src;
  }
});

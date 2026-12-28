"use strict";

const PR_PATTERN = /^[1-9][0-9]{0,5}$/;
const POLL_MS = 3000;
const FINAL = ["online", "failed", "unknown"];

const MESSAGES = {
  queued: "In wachtrij",
  building: "Bezig",
  verifying: "Bezig",
  online: "Online",
  failed: "Mislukt",
  unknown: "Status onbekend",
};
const DETAILS = {
  queued: "Jenkins heeft de aanvraag ontvangen.",
  building: "Jenkins test, bouwt en rolt uit.",
  verifying: "De build is geslaagd. De preview wordt gecontroleerd.",
  build: "De build is mislukt. Bekijk de build in Jenkins.",
  cancelled: "De build is geannuleerd.",
  verification: "De build is geslaagd, maar de preview toont de nieuwe commit niet.",
  commit: "De build is geslaagd, maar meldde niet welke commit is uitgerold.",
  jenkins: "Jenkins geeft geen bruikbaar antwoord. Kijk in Jenkins of de build loopt.",
  timeout: "De build duurt te lang om te volgen. Kijk in Jenkins.",
};
const ERRORS = {
  invalid: "Vul een PR-nummer van 1 tot 999999 in, zonder voorloopnul.",
  not_allowed: "Voor deze PR mag geen preview gestart worden. Is de PR open en is het nummer juist?",
  github: "GitHub antwoordt niet, dus de PR kon niet gecontroleerd worden. Probeer het opnieuw.",
  jenkins: "Jenkins heeft de aanvraag niet bevestigd. Kijk in Jenkins voordat je opnieuw start.",
};

const byId = (id) => document.getElementById(id);
const input = byId("pr-number");
let current = 0;

function showStatus(state, message, detail = "") {
  byId("status").dataset.state = state;
  byId("status").textContent = message;
  byId("detail").textContent = detail;
}

function clearResult() {
  byId("result").hidden = true;
  byId("copy-preview-status").textContent = "";
  byId("preview-url").value = "";
  byId("open-preview").removeAttribute("href");
}

function showRun(run) {
  const parts = [`PR #${run.pr}.`, DETAILS[run.reason] || DETAILS[run.state] || ""];
  if (run.build) parts.push(`Build #${run.build}.`);
  if (run.state === "online") parts.push(`Commit ${run.commit.slice(0, 7)}.`);
  if (run.state === "failed") parts.push("Een eerdere preview kan nog online staan.");
  showStatus(run.state, MESSAGES[run.state], parts.filter(Boolean).join(" "));
  if (run.state === "online") {
    byId("preview-url").value = run.url;
    byId("open-preview").href = run.url;
    byId("result").hidden = false;
  }
}

async function call(path, options = {}) {
  const response = await fetch(path, { cache: "no-store", redirect: "error", signal: AbortSignal.timeout(20000), ...options });
  return { ok: response.ok, status: response.status, body: await response.json() };
}

async function follow(run, request) {
  let misses = 0;
  while (request === current) {
    showRun(run);
    if (FINAL.includes(run.state)) return;
    await new Promise((resolve) => setTimeout(resolve, POLL_MS));
    try {
      const answer = await call(`/api/runs/${run.id}`);
      if (request !== current) return;
      if (answer.status === 404) {
        showStatus("unknown", "Status onbekend", "Deze aanvraag wordt niet meer gevolgd. Kijk in Jenkins.");
        return;
      }
      if (!answer.ok) throw new Error("unusable answer");
      run = answer.body;
      misses = 0;
    } catch {
      misses += 1;
      if (misses >= 10 && request === current) {
        showStatus("unknown", "Status onbekend", "Deze pagina krijgt geen antwoord. Kijk in Jenkins.");
        return;
      }
    }
  }
}

byId("start").addEventListener("submit", async (event) => {
  event.preventDefault();
  const request = ++current;
  const pr = input.value.trim();
  clearResult();
  if (!PR_PATTERN.test(pr)) {
    showStatus("invalid", ERRORS.invalid);
    input.focus();
    return;
  }
  showStatus("queued", "Aanvraag versturen…");
  let answer;
  try {
    answer = await call("/api/runs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pr }),
    });
  } catch {
    answer = { ok: false, body: { error: "jenkins" } };
  }
  if (request !== current) return;
  if (answer.ok) follow(answer.body, request);
  else showStatus("failed", "Niet gestart", ERRORS[answer.body.error] || ERRORS.jenkins);
});

byId("copy-preview-link").addEventListener("click", async () => {
  const field = byId("preview-url");
  if (!field.value) return;
  const status = byId("copy-preview-status");
  try {
    await navigator.clipboard.writeText(field.value);
    status.textContent = "Link gekopieerd.";
  } catch {
    field.focus();
    field.select();
    status.textContent = "Druk op Ctrl+C om de link te kopiëren.";
  }
});

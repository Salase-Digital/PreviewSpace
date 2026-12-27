// Starts the page: places, shared state, games and the big screen.
import { $, call, el, ranking } from "./api.js";
import { createBlaster } from "./blaster.js";
import { LIVERIES } from "./models.js";
import { createPilot } from "./pilot.js";
import { createPipeline } from "./pipeline.js";
import { createQuiz } from "./quiz.js";
import { createRunner } from "./runner.js";
import { sound } from "./sound.js";
import { ARRIVAL, COUNTDOWN, createUniverse } from "./universe.js";

const boot = JSON.parse($("boot").textContent);
// The 3D world uses the colours at the top of style.css.
const css = getComputedStyle(document.documentElement);
boot.colors = Object.fromEntries(["bg", "panel", "accent", "accent2", "rocket"].map((name) => [name, css.getPropertyValue(`--${name}`).trim()]));
const PLACES = ["home", "arcade", "quiz", "pipeline", "hangar"];
const REACTIONS = ["🚀", "🔥", "👏", "😂", "🤯", "🐛"];
const POLL_MS = 1000;
const FLUSH_MS = 350;

let universe;
try {
  universe = createUniverse($("space"), boot, sound);
} catch (error) {
  // Without WebGL the site still works, only without the 3D world.
  console.warn("3D is not available", error);
  document.body.classList.add("flat");
  const nothing = () => {};
  universe = {
    go: nothing, setCrew: nothing, paint: nothing, setFuel: nothing, launch: nothing, land: nothing, burstAt: nothing, play: null,
    pipeline: { stops: [], gate: nothing, move: nothing, reset: nothing, hideCommit: nothing, preview: nothing, where: nothing, world: nothing },
  };
  document.querySelector('[data-play="runner"]').disabled = true;
}

let pending = 0;
let busy = false;
let current = null;
let stopped = false;
let updateReady = false;
let lastReaction = null;
let countdownTimer = null;
let phaseTimer = null;
let game = null;
let runRequest = null;

const presenting = () => document.body.classList.contains("presenting");

// Short messages, one at a time. They wait while somebody is playing a game.
const messages = [];
function toast(text, label, act) {
  messages.push({ text, label, act });
  nextToast();
}

function nextToast() {
  if ($("toasts").childElementCount || !messages.length || (game && $("dialog").hidden)) return;
  const { text, label, act } = messages.shift();
  const box = el("div", { className: "toast" }, el("p", { textContent: text }));
  const close = () => {
    clearTimeout(timer);
    box.remove();
    nextToast();
  };
  const timer = setTimeout(close, 3500);
  box.addEventListener("click", close);
  if (label) {
    const button = el("button", { type: "button", textContent: label });
    button.addEventListener("click", act);
    box.append(button);
  }
  $("toasts").append(box);
}

function notice(text, withAction = false) {
  $("notice").hidden = !text;
  $("notice-text").textContent = text || "";
  $("notice-action").hidden = !withAction;
}

const pilot = createPilot(boot.colors, toast, (p) => universe.paint(p.livery, p.trail));
const quiz = createQuiz(send, pilot);
createPipeline(universe, pilot);

// Places.

function here() {
  const name = location.hash.slice(1);
  return PLACES.includes(name) ? name : "home";
}

function show(name) {
  if (game) quit();
  document.body.dataset.place = name;
  for (const place of PLACES) $(`view-${place}`).hidden = place !== name;
  for (const link of $("nav").children) {
    if (link.hash === `#${name}`) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  scrollTo({ top: 0, behavior: "instant" });
  universe.go(name);
}
addEventListener("hashchange", () => show(here()));

// Shared state.

function duration(seconds) {
  const parts = [[86400, "d"], [3600, "h"], [60, "min"], [1, "s"]].map(([size, unit]) => {
    const amount = Math.floor(seconds / size);
    seconds %= size;
    return amount && `${amount} ${unit}`;
  }).filter(Boolean);
  return parts.slice(0, 2).join(" ") || "0 s";
}

function showCountdown(elapsed) {
  clearTimeout(countdownTimer);
  const started = performance.now() - elapsed * 1000;
  let shown = null;
  const tick = () => {
    const t = (performance.now() - started) / 1000;
    let text = "";
    if (t < COUNTDOWN) text = String(Math.ceil(COUNTDOWN - t));
    else if (t < COUNTDOWN + 1.4) text = "Liftoff";
    else if (t > ARRIVAL + 0.4) text = `Welcome to ${boot.planet.name}`;
    if (text !== shown) {
      shown = text;
      $("countdown").textContent = text;
      $("countdown").classList.toggle("welcome", t > ARRIVAL);
      if (/^\d$/.test(text)) sound.count();
      if (text === "Liftoff") sound.liftoff();
    }
    if (t < boot.launchSeconds) countdownTimer = setTimeout(tick, 100);
    else $("countdown").textContent = "";
  };
  tick();
}

function react(kind) {
  const bubble = el("span", { textContent: REACTIONS[kind] });
  bubble.style.left = `${8 + Math.random() * 84}%`;
  bubble.style.setProperty("--sway", `${(Math.random() - 0.5) * 160}px`);
  bubble.addEventListener("animationend", () => bubble.remove());
  $("reactions").append(bubble);
}

function render(state) {
  if (state.version !== boot.version || state.build !== boot.build) return newVersion();
  if (!updateReady) notice("");
  const before = current;
  current = state;
  if (state.launching && !(before && before.launching)) {
    const elapsed = boot.launchSeconds - state.launch_ends_in;
    universe.launch(elapsed);
    showCountdown(elapsed);
    pilot.earn("launch");
    if (here() !== "home" && !game) toast("The tank is full. The crew is taking off.", "Watch", () => { location.hash = "home"; });
  } else if (!state.launching && before && before.launching) universe.land();
  if (state.launching) pending = 0;
  document.body.classList.toggle("launching", state.launching);

  // Count taps that are still on their way, so the button reacts at once.
  const fuel = Math.min(state.target, state.fuel + pending);
  const percent = Math.floor((fuel / state.target) * 100);
  universe.setCrew(state.names);
  universe.setFuel(state.launching ? 1 : fuel / state.target);
  $("gauge").setAttribute("aria-valuenow", percent);
  $("gauge-fill").style.width = `${percent}%`;
  $("fuel").textContent = state.launching ? "Tank full" : `${fuel} of ${state.target} fuel`;
  $("crew").textContent = state.crew === 1 ? "1 person on board" : `${state.crew} people on board`;
  $("boost").disabled = state.launching;
  $("boost").textContent = state.launching ? "Taking off" : "Add fuel";
  $("callsign").textContent = state.you.callsign;
  $("taps").textContent = state.you.taps ? `, ${state.you.taps} fuel added` : "";
  if (state.you.taps >= 50) pilot.earn("fuel");
  $("launches").textContent = state.launches;
  $("uptime").textContent = duration(state.uptime);
  ranking($("boosters"), state.boosters, (row) => row.taps);
  for (const name of ["blaster", "runner"]) ranking($(`scores-${name}`), state.scores[name].slice(0, 5), (row) => row.score, "No scores yet on this preview.");

  if (state.quiz.phase === "lobby" && quiz.phase === "idle" && here() !== "quiz") {
    if (presenting()) location.hash = "quiz";
    else if (before) toast("A quiz is about to start.", "Join", () => { location.hash = "quiz"; });
  }
  if (state.quiz.phase === "idle" && quiz.phase === "podium" && presenting()) location.hash = "home";
  quiz.render(state.quiz);
  clearTimeout(phaseTimer);
  // Ask again right after the phase ends, so all screens change together.
  if (state.quiz.ends_in < 1.2) phaseTimer = setTimeout(sync, state.quiz.ends_in * 1000 + 60);

  const newest = state.reactions.length ? state.reactions.at(-1)[0] : lastReaction ?? 0;
  if (lastReaction !== null) for (const [number, kind] of state.reactions) if (number > lastReaction) react(kind);
  lastReaction = Math.max(newest, lastReaction ?? 0);
}

function newVersion() {
  if (updateReady) return;
  updateReady = true;
  notice("A new commit just landed on this preview.", true);
  if (!game) setTimeout(() => game || location.reload(), 4000);
}

function failed(error) {
  if (error.status === 404) {
    // The route of this preview is gone, so its pull request was closed.
    stopped = true;
    $("boost").disabled = true;
    notice("This preview has been cleaned up. Thanks for flying with us.");
  } else if (!updateReady) notice("Connection lost. Trying again…");
}

async function send(path, body) {
  if (stopped) return;
  try {
    render(await call(path, body));
  } catch (error) {
    failed(error);
  }
}

async function sync() {
  if (busy || stopped) return;
  busy = true;
  const taps = Math.min(pending, boot.maxTaps);
  try {
    const state = taps ? await call("api/boost", { taps }) : await call("api/state");
    pending = Math.max(0, pending - taps);
    render(state);
  } catch (error) {
    pending = 0;
    failed(error);
  } finally {
    busy = false;
  }
}

function tap() {
  if (stopped || !current || current.launching) return;
  pending++;
  sound.boost();
  render(current);
}
$("boost").addEventListener("pointerdown", tap);
// Pointer taps are handled above; detail is 0 for keyboard activation.
$("boost").addEventListener("click", (event) => event.detail || tap());

REACTIONS.forEach((symbol, kind) => {
  const button = el("button", { type: "button", textContent: symbol });
  button.setAttribute("aria-label", `React with ${symbol}`);
  button.addEventListener("click", () => send("api/react", { kind }));
  $("react").append(button);
});

// Games.

const blaster = createBlaster($("blaster"), boot.colors, {
  end: gameOver,
  boss: () => pilot.earn("boss"),
  choose(options, pick) {
    dialog("Choose an upgrade", "The next wave is on its way.", options.map((option) => ({
      title: option.name,
      text: option.level ? `${option.text}. You have level ${option.level}.` : `${option.text}.`,
      act: () => { $("dialog").hidden = true; pick(option.id); },
    })));
  },
});
const runner = universe.play && createRunner(universe, boot.colors, {
  end: gameOver,
  zone(name) {
    $("hud-zone").textContent = name;
    $("hud-zone").getAnimations().forEach((a) => { a.cancel(); a.play(); });
  },
  hud(values) {
    $("hud-score").textContent = values.score.toLocaleString("en");
    $("hud-shields").textContent = `Shields ${values.shields}`;
    $("hud-distance").textContent = `${values.distance} m, ${values.commits} commits${values.boost ? ", boost" : ""}`;
    if (values.distance >= 1800) pilot.earn("runner");
  },
});

function dialog(title, text, options) {
  $("dialog-title").textContent = title;
  $("dialog-text").textContent = text;
  $("dialog-options").replaceChildren(...options.map((option) => {
    const button = el("button", { type: "button", className: "option" }, el("b", { textContent: option.title }));
    if (option.text) button.append(el("span", { textContent: option.text }));
    button.addEventListener("click", option.act);
    return button;
  }));
  $("dialog").hidden = false;
  nextToast();
  $("dialog-options").firstElementChild.focus({ preventScroll: true });
}

function play(name) {
  game = name;
  $("play").hidden = false;
  $("play").dataset.game = name;
  $("dialog").hidden = true;
  $("hud").hidden = name !== "runner";
  document.body.classList.add("playing");
  runRequest = call("api/runs", { game: name }).catch(() => null);
  if (name === "blaster") {
    universe.paused = true;
    blaster.start(LIVERIES[pilot.livery]);
  } else runner.start($("field"), pilot.livery, pilot.trail);
}

function quit() {
  blaster.stop();
  if (runner) runner.stop();
  universe.paused = false;
  game = null;
  $("play").hidden = true;
  document.body.classList.remove("playing");
  if (updateReady) location.reload();
  nextToast();
}

async function gameOver({ score, detail }) {
  if (!game) return;
  const name = game;
  if (name === "blaster" && score >= 5000) pilot.earn("streak");
  const again = { title: "Play again", act: () => { if (runner) runner.stop(); play(name); } };
  const back = { title: "Back to the arcade", act: quit };
  dialog(`${score.toLocaleString("en")} points`, `${detail}.`, [again, back]);
  try {
    const { run } = await runRequest;
    const state = await call(`api/runs/${run}`, { score });
    render(state);
    const place = state.scores[name].findIndex((row) => row.callsign === state.you.callsign) + 1;
    if (place && game === name && !$("dialog").hidden) $("dialog-text").textContent = `${detail}. ${state.you.callsign}, your best score holds place ${place}.`;
  } catch {
    $("dialog-text").textContent = `${detail}. Your score could not be saved.`;
  }
}

document.querySelectorAll("[data-play]").forEach((button) => button.addEventListener("click", () => play(button.dataset.play)));
$("exit").addEventListener("click", quit);
for (const type of ["keydown", "keyup"]) {
  addEventListener(type, (event) => {
    if (game !== "runner") return;
    runner.key(event.key, type === "keydown");
    if (event.key.startsWith("Arrow")) event.preventDefault();
  });
}
addEventListener("keydown", (event) => { if (event.key === "Escape" && game) quit(); });

// Header.

$("sound").addEventListener("click", () => {
  const on = sound.toggle();
  $("sound").setAttribute("aria-pressed", on);
  $("sound").textContent = on ? "Sound on" : "Sound off";
});

$("present").addEventListener("click", () => {
  const on = document.body.classList.toggle("presenting");
  $("present").setAttribute("aria-pressed", on);
  $("present").textContent = on ? "Exit big screen" : "Big screen";
  $("join").hidden = !on;
  if (on) location.hash = quiz.phase === "idle" ? "home" : "quiz";
});

$("notice-action").addEventListener("click", () => location.reload());

function describeLocation() {
  const pr = location.pathname.match(/^\/pr-(\d+)\//);
  const repository = "https://github.com/Salase-Digital/PreviewSpace";
  if (pr) $("where").replaceChildren(el("a", { href: `${repository}/pull/${pr[1]}`, textContent: `Preview of PR #${pr[1]}` }));
  else $("where").textContent = /^(localhost|127\.)/.test(location.hostname) ? "Local" : "Main demo";
  if (/^[0-9a-f]{40}$/.test(boot.version)) {
    $("commit-link").href = `${repository}/commit/${boot.version}`;
    $("commit-link").hidden = false;
  }
  const url = location.origin + location.pathname;
  const code = qrcode(0, "M");
  code.addData(url);
  code.make();
  $("qr").innerHTML = code.createSvgTag({ scalable: true, margin: 2 });
  $("join-url").textContent = url.replace(/^https?:\/\//, "");
}

// After a new deployment the page says what changed, so an audience can follow it.
function announceVersion() {
  const now = { build: boot.build, version: boot.version, text: $("release").textContent };
  let before = null;
  try {
    before = JSON.parse(sessionStorage.getItem("seen"));
    sessionStorage.setItem("seen", JSON.stringify(now));
  } catch { /* Without storage there is nothing to compare with. */ }
  if (!before || (before.build === now.build && before.version === now.version)) return;
  $("update-from").textContent = before.text;
  $("update-to").textContent = now.text;
  $("update").hidden = false;
  sound.arrive();
  // Counted in seconds that really passed on screen: a slow device can still be loading the 3D world.
  let left = 9;
  const timer = setInterval(() => {
    if (--left > 0) return;
    clearInterval(timer);
    $("update").hidden = true;
  }, 1000);
}

describeLocation();
announceVersion();
show(here());
sync();
setInterval(() => document.hidden || sync(), POLL_MS);
setInterval(() => pending && sync(), FLUSH_MS);

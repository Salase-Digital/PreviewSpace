// Connects the page to the API. All URLs are relative, so the same page works
// at the root and under a preview path such as /pr-12/.
(() => {
  const $ = (id) => document.getElementById(id);
  const boot = JSON.parse($("boot").textContent);
  const POLL_MS = 1000;
  const FLUSH_MS = 350;
  const crew = crewId();

  let pending = 0;
  let inFlight = false;
  let current = null;
  let countdownTimer = null;
  let stopped = false;
  let updateReady = false;
  let runRequest = null;

  function crewId() {
    let id = null;
    try {
      id = localStorage.getItem("crew");
    } catch { /* Storage can be blocked; the visitor then gets a new id per visit. */ }
    if (!/^[0-9a-f]{16}$/.test(id || "")) {
      id = Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, "0")).join("");
      try {
        localStorage.setItem("crew", id);
      } catch { /* See above. */ }
    }
    return id;
  }

  async function call(path, body) {
    const options = body && {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ crew, ...body }),
    };
    const response = await fetch(path, { ...options, signal: AbortSignal.timeout(5000) });
    if (!response.ok) throw Object.assign(new Error(`HTTP ${response.status}`), { status: response.status });
    return response.json();
  }

  function notice(text, withAction = false) {
    $("notice").hidden = !text;
    $("notice-text").textContent = text || "";
    $("notice-action").hidden = !withAction;
  }

  function items(list, rows, value) {
    list.replaceChildren(...rows.map((row) => {
      const item = document.createElement("li");
      const name = document.createElement("span");
      const number = document.createElement("b");
      name.textContent = row.callsign;
      number.textContent = value(row);
      item.append(name, number);
      return item;
    }));
  }

  function duration(seconds) {
    const parts = [[86400, "d"], [3600, "h"], [60, "min"], [1, "s"]]
      .map(([size, unit]) => {
        const amount = Math.floor(seconds / size);
        seconds %= size;
        return amount && `${amount} ${unit}`;
      })
      .filter(Boolean);
    return parts.slice(0, 2).join(" ") || "0 s";
  }

  function showCountdown(state) {
    clearTimeout(countdownTimer);
    const elapsed = boot.launchSeconds - state.launch_ends_in;
    const started = performance.now() - elapsed * 1000;
    let shown = null;
    const tick = () => {
      const t = (performance.now() - started) / 1000;
      let text = "";
      if (t < Scene.COUNTDOWN) text = String(Math.ceil(Scene.COUNTDOWN - t));
      else if (t < Scene.COUNTDOWN + 1) text = "Liftoff!";
      else if (t > Scene.COUNTDOWN + Scene.FLIGHT) text = `Welcome to ${boot.planet.name}`;
      if (text !== shown) {
        shown = text;
        $("countdown").textContent = text;
        if (/^\d$/.test(text)) Sound.count();
        if (text === "Liftoff!") Sound.liftoff();
      }
      if (t < boot.launchSeconds) countdownTimer = setTimeout(tick, 100);
      else $("countdown").textContent = "";
    };
    tick();
  }

  function render(state) {
    if (state.version !== boot.version || state.build !== boot.build) return newVersion();
    if (!updateReady) notice("");
    if (state.launching && !(current && current.launching)) {
      Scene.launch(boot.launchSeconds - state.launch_ends_in);
      showCountdown(state);
    } else if (!state.launching && current && current.launching) {
      Scene.reset();
    }
    if (state.launching) pending = 0;
    document.body.classList.toggle("launching", state.launching);
    current = state;
    // Count taps that are still on their way, so the button reacts at once.
    const fuel = Math.min(state.target, state.fuel + pending);
    const percent = Math.floor((fuel / state.target) * 100);
    Scene.setFuel(fuel / state.target);
    $("gauge").setAttribute("aria-valuenow", percent);
    $("gauge-fill").style.width = `${percent}%`;
    $("fuel").textContent = state.launching ? "Tank full" : `${fuel} of ${state.target} fuel`;
    $("crew").textContent = state.crew === 1 ? "1 person on board" : `${state.crew} people on board`;
    $("boost").disabled = state.launching;
    $("boost").textContent = state.launching ? "Launching…" : "Add fuel";
    $("callsign").textContent = state.you.callsign;
    $("taps").textContent = state.you.taps ? `, ${state.you.taps} fuel added` : "";
    $("launches").textContent = state.launches;
    $("uptime").textContent = duration(state.uptime);
    items($("boosters"), state.boosters, (row) => row.taps);
    if (state.scores.length) items($("scores"), state.scores, (row) => row.score);
  }

  function newVersion() {
    if (updateReady) return;
    updateReady = true;
    notice("A new version just landed here.", true);
    if (!Game.isPlaying()) setTimeout(() => Game.isPlaying() || location.reload(), 4000);
  }

  function failed(error) {
    if (error.status === 404) {
      // The route of this preview is gone, so its pull request was closed.
      stopped = true;
      $("boost").disabled = true;
      notice("This preview has been cleaned up. Thanks for flying with us.");
    } else if (!updateReady) {
      notice("Connection lost. Trying again…");
    }
  }

  async function sync() {
    if (inFlight || stopped) return;
    inFlight = true;
    const taps = Math.min(pending, boot.maxTaps);
    try {
      const state = taps ? await call("api/boost", { taps }) : await call(`api/state?crew=${crew}`);
      pending = Math.max(0, pending - taps);
      render(state);
    } catch (error) {
      pending = 0;
      failed(error);
    } finally {
      inFlight = false;
    }
  }

  function tap(x, y) {
    if (stopped || !current || current.launching) return;
    pending++;
    Scene.drop(x, y);
    Sound.boost();
    render(current);
  }

  $("boost").addEventListener("pointerdown", (event) => tap(event.clientX, event.clientY));
  $("boost").addEventListener("click", (event) => {
    // Pointer taps are handled above; detail is 0 for keyboard activation.
    if (event.detail) return;
    const box = $("boost").getBoundingClientRect();
    tap(box.left + box.width / 2, box.top);
  });

  $("sound").addEventListener("click", () => {
    const on = Sound.toggle();
    $("sound").setAttribute("aria-pressed", on);
    $("sound").textContent = on ? "Sound on" : "Sound off";
  });

  $("present").addEventListener("click", () => {
    const on = document.body.classList.toggle("presenting");
    $("present").setAttribute("aria-pressed", on);
    $("present").textContent = on ? "Exit big screen" : "Big screen";
    $("join").hidden = !on;
    scrollTo(0, 0);
  });

  $("notice-action").addEventListener("click", () => location.reload());

  $("play").addEventListener("click", () => {
    $("overlay").hidden = true;
    runRequest = call("api/runs", {}).catch(() => null);
    Game.start();
  });

  async function gameOver(score) {
    $("overlay").hidden = false;
    $("overlay-title").textContent = `Release over: ${score} points`;
    $("overlay-text").textContent = "Saving your score…";
    $("play").textContent = "Play again";
    try {
      const { run } = await runRequest;
      const state = await call(`api/runs/${run}`, { score });
      render(state);
      $("overlay-text").textContent = `${state.you.callsign}, your best is ${state.you.best}.`;
    } catch {
      $("overlay-text").textContent = "Your score could not be saved.";
    }
  }

  function describeLocation() {
    const pr = location.pathname.match(/^\/pr-(\d+)\//);
    const repository = "https://github.com/Salase-Digital/PreviewSpace";
    if (pr) {
      const link = document.createElement("a");
      link.href = `${repository}/pull/${pr[1]}`;
      link.textContent = `Preview of PR #${pr[1]}`;
      $("where").replaceChildren(link);
    } else if (/^(localhost|127\.)/.test(location.hostname)) {
      $("where").textContent = "Local";
    } else {
      $("where").textContent = "Main demo";
    }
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

  describeLocation();
  Scene.start(boot);
  Game.init(boot.colors, gameOver);
  sync();
  setInterval(() => document.hidden || sync(), POLL_MS);
  setInterval(() => pending && sync(), FLUSH_MS);
})();

// Bug Blaster: a small arcade game on a 480 x 600 canvas.
const Game = (() => {
  const canvas = document.getElementById("arcade");
  const ctx = canvas.getContext("2d");
  const W = canvas.width;
  const H = canvas.height;
  const TAU = Math.PI * 2;
  const FLOOR = H - 26;
  const MAX_HEALTH = 5;
  const SECONDS_PER_RELEASE = 18;

  let colors;
  let onEnd;
  let playing = false;
  let last = 0;
  let g;
  const keys = new Set();

  function fresh() {
    return { x: W / 2, goal: W / 2, time: 0, score: 0, health: MAX_HEALTH, reload: 0, spawn: 0.6, triple: 0, flash: 0, shots: [], bugs: [], items: [], sparks: [] };
  }

  const release = () => Math.floor(g.time / SECONDS_PER_RELEASE);

  function addBug(kind, x, y) {
    const speed = 62 + release() * 13 + Math.random() * 30;
    g.bugs.push(kind === "conflict"
      ? { kind, x, y, r: 25, hp: 5, vy: speed * 0.6, phase: Math.random() * TAU }
      : { kind, x, y, r: 14, hp: 1, vy: speed, phase: Math.random() * TAU });
  }

  function spark(x, y, color, count = 10) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * TAU;
      const speed = 40 + Math.random() * 130;
      g.sparks.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: 0.5, color });
    }
  }

  function damage(x, y) {
    g.health--;
    g.flash = 0.25;
    spark(x, y, "#ff5a5a", 16);
    Sound.damage();
  }

  function destroy(bug) {
    if (bug.kind === "conflict") {
      g.score += 40;
      addBug("bug", Math.max(20, bug.x - 22), bug.y);
      addBug("bug", Math.min(W - 20, bug.x + 22), bug.y);
    } else {
      g.score += 10;
    }
    spark(bug.x, bug.y, bug.kind === "conflict" ? "#ff9d3c" : "#ff5a7a");
    Sound.hit();
    if (Math.random() < 0.07) {
      g.items.push({ kind: Math.random() < 0.6 ? "hotfix" : "rollback", x: bug.x, y: bug.y });
    }
  }

  function step(dt) {
    g.time += dt;
    const direction = (keys.has("ArrowRight") || keys.has("d")) - (keys.has("ArrowLeft") || keys.has("a"));
    if (direction) g.goal = g.x + direction * 60;
    g.goal = Math.min(W - 20, Math.max(20, g.goal));
    g.x += (g.goal - g.x) * Math.min(1, dt * 14);
    g.triple = Math.max(0, g.triple - dt);
    g.flash = Math.max(0, g.flash - dt);

    g.reload -= dt;
    if (g.reload <= 0) {
      g.reload = 0.17;
      (g.triple ? [-150, 0, 150] : [0]).forEach((vx) => g.shots.push({ x: g.x, y: FLOOR - 40, vx }));
    }
    g.spawn -= dt;
    if (g.spawn <= 0) {
      g.spawn = Math.max(0.24, 0.95 - release() * 0.11) * (0.7 + Math.random() * 0.6);
      const conflict = g.time > 10 && Math.random() < 0.13;
      addBug(conflict ? "conflict" : "bug", 30 + Math.random() * (W - 60), -30);
    }

    for (const shot of g.shots) {
      shot.y -= 560 * dt;
      shot.x += shot.vx * dt;
    }
    for (const bug of [...g.bugs]) {
      bug.y += bug.vy * dt;
      bug.phase += dt * 3;
      bug.x = Math.min(W - bug.r, Math.max(bug.r, bug.x + Math.sin(bug.phase) * 45 * dt));
      const shot = g.shots.find((s) => !s.used && Math.hypot(s.x - bug.x, s.y - bug.y) < bug.r + 5);
      if (shot) {
        shot.used = true;
        if (--bug.hp <= 0) destroy(bug);
      }
      if (bug.hp > 0 && (bug.y > FLOOR || Math.hypot(bug.x - g.x, bug.y - (FLOOR - 20)) < bug.r + 13)) {
        bug.hp = 0;
        damage(bug.x, bug.y);
      }
    }
    for (const item of g.items) {
      item.y += 110 * dt;
      if (Math.hypot(item.x - g.x, item.y - (FLOOR - 20)) < 30) {
        item.used = true;
        if (item.kind === "hotfix") g.triple = 7;
        else g.health = Math.min(MAX_HEALTH, g.health + 1);
        Sound.power();
      }
    }
    for (const s of g.sparks) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.life -= dt;
    }
    g.shots = g.shots.filter((s) => !s.used && s.y > -10);
    g.bugs = g.bugs.filter((b) => b.hp > 0);
    g.items = g.items.filter((i) => !i.used && i.y < H);
    g.sparks = g.sparks.filter((s) => s.life > 0);
  }

  function circle(x, y, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }

  function drawBug(bug) {
    const color = bug.kind === "conflict" ? "#ff9d3c" : "#ff5a7a";
    const r = bug.r;
    ctx.save();
    ctx.translate(bug.x, bug.y);
    ctx.strokeStyle = color;
    ctx.lineWidth = r / 6;
    ctx.beginPath();
    for (const side of [-1, 1]) {
      for (const row of [-0.4, 0.1, 0.6]) {
        ctx.moveTo(0, row * r);
        ctx.lineTo(side * r * 1.35, (row + Math.sin(bug.phase * 4 + row * 5) * 0.18) * r);
      }
    }
    ctx.stroke();
    circle(0, 0, r * 0.85, color);
    circle(0, r * 0.7, r * 0.45, "#3a1622");
    circle(-r * 0.18, r * 0.8, r * 0.12, "#fff");
    circle(r * 0.18, r * 0.8, r * 0.12, "#fff");
    if (bug.kind === "conflict") {
      ctx.fillStyle = "#3a1622";
      ctx.font = "bold 17px ui-monospace, Consolas, monospace";
      ctx.textAlign = "center";
      ctx.fillText("<>", 0, 3);
    } else {
      ctx.fillStyle = "#3a1622";
      ctx.fillRect(-1, -r * 0.8, 2, r * 1.1);
    }
    ctx.restore();
  }

  function drawShip() {
    const y = FLOOR - 4;
    ctx.fillStyle = "#ffb020";
    ctx.beginPath();
    ctx.moveTo(g.x - 6, y);
    ctx.lineTo(g.x, y + 10 + Math.random() * 8);
    ctx.lineTo(g.x + 6, y);
    ctx.fill();
    ctx.fillStyle = colors.accent2;
    ctx.beginPath();
    ctx.moveTo(g.x, y - 26);
    ctx.lineTo(g.x + 20, y + 2);
    ctx.lineTo(g.x - 20, y + 2);
    ctx.fill();
    ctx.fillStyle = "#eef4fa";
    ctx.beginPath();
    ctx.moveTo(g.x, y - 40);
    ctx.quadraticCurveTo(g.x + 13, y - 18, g.x + 8, y);
    ctx.lineTo(g.x - 8, y);
    ctx.quadraticCurveTo(g.x - 13, y - 18, g.x, y - 40);
    ctx.fill();
    circle(g.x, y - 19, 4, colors.bg);
  }

  function draw() {
    ctx.fillStyle = colors.bg;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "rgba(255, 255, 255, .45)";
    for (let i = 0; i < 50; i++) {
      ctx.fillRect((i * 97) % W, (i * 151 + g.time * (18 + (i % 4) * 14)) % H, 1.6, 1.6);
    }
    ctx.strokeStyle = colors.accent;
    ctx.globalAlpha = 0.5;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(0, FLOOR + 12);
    ctx.lineTo(W, FLOOR + 12);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;

    ctx.fillStyle = colors.accent;
    for (const s of g.shots) ctx.fillRect(s.x - 1.5, s.y - 7, 3, 14);
    g.bugs.forEach(drawBug);
    for (const item of g.items) {
      const hotfix = item.kind === "hotfix";
      circle(item.x, item.y, 14, hotfix ? "#ffd84a" : "#4ae08a");
      ctx.fillStyle = "#10202e";
      ctx.font = "bold 17px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(hotfix ? "3" : "+", item.x, item.y + 6);
    }
    drawShip();
    for (const s of g.sparks) {
      ctx.globalAlpha = s.life * 2;
      ctx.fillStyle = s.color;
      ctx.fillRect(s.x - 2, s.y - 2, 4, 4);
    }
    ctx.globalAlpha = 1;
    if (g.flash) {
      ctx.fillStyle = `rgba(255, 60, 60, ${g.flash})`;
      ctx.fillRect(0, 0, W, H);
    }

    ctx.fillStyle = "#e6f1f8";
    ctx.font = "600 20px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(String(g.score), 16, 30);
    ctx.textAlign = "center";
    ctx.fillText(`Release 1.${release()}`, W / 2, 30);
    for (let i = 0; i < MAX_HEALTH; i++) {
      ctx.fillStyle = i < g.health ? "#4ae08a" : "rgba(255, 255, 255, .18)";
      ctx.fillRect(W - 100 + i * 17, 16, 13, 13);
    }
  }

  function loop(now) {
    if (!playing) return;
    const dt = Math.min(0.04, (now - last) / 1000);
    last = now;
    step(dt);
    draw();
    if (g.health <= 0) {
      playing = false;
      onEnd(g.score);
      return;
    }
    requestAnimationFrame(loop);
  }

  function follow(event) {
    const box = canvas.getBoundingClientRect();
    g.goal = ((event.clientX - box.left) / box.width) * W;
  }

  canvas.addEventListener("pointerdown", follow);
  canvas.addEventListener("pointermove", follow);
  addEventListener("keydown", (event) => {
    keys.add(event.key);
    if (playing && event.key.startsWith("Arrow")) event.preventDefault();
  });
  addEventListener("keyup", (event) => keys.delete(event.key));
  addEventListener("blur", () => keys.clear());

  return {
    isPlaying: () => playing,
    init(palette, ended) {
      colors = palette;
      onEnd = ended;
      g = fresh();
      draw();
    },
    start() {
      g = fresh();
      playing = true;
      last = performance.now();
      requestAnimationFrame(loop);
    },
  };
})();

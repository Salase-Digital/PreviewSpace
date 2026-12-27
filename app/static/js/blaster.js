// Bug Blaster: waves of bugs, a choice of upgrades and a boss every fourth wave.
import { sound } from "./sound.js";

const W = 540;
const H = 800;
const FLOOR = H - 40;
const TAU = Math.PI * 2;

const UPGRADES = [
  { id: "parallel", name: "Parallel builds", text: "One more bullet per shot", max: 4 },
  { id: "cache", name: "Build cache", text: "Fire 25% faster", max: 4 },
  { id: "balancer", name: "Load balancer", text: "A drone that aims by itself", max: 3 },
  { id: "linter", name: "Linter", text: "Bullets pierce one more bug", max: 2 },
  { id: "optimise", name: "Optimiser", text: "Bullets do more damage", max: 3 },
  { id: "firewall", name: "Firewall", text: "A shield that blocks one hit every wave", max: 1 },
  { id: "rollback", name: "Rollback", text: "Restore two health right now", max: 99 },
];

// Colours, health, points and radius of every kind.
const KINDS = {
  bug: { color: "#ff5a7a", hp: 1, points: 10, r: 15 },
  runner: { color: "#ffd24a", hp: 1, points: 20, r: 12 },
  conflict: { color: "#ff9d3c", hp: 6, points: 60, r: 25 },
  leak: { color: "#4ae08a", hp: 4, points: 40, r: 13 },
  zero: { color: "#c18bff", hp: 3, points: 50, r: 16 },
};
const BOSSES = [
  { name: "Legacy Code", color: "#b9a27c", pattern: "fan" },
  { name: "Friday Deploy", color: "#ff4d6d", pattern: "spiral" },
  { name: "The Flaky Test", color: "#36e2ff", pattern: "blink" },
  { name: "Production Outage", color: "#ff2d2d", pattern: "all" },
];

export function createBlaster(canvas, theme, hooks) {
  const ctx = canvas.getContext("2d");
  canvas.width = W;
  canvas.height = H;
  const keys = new Set();
  let g = null;
  let running = false;
  let last = 0;
  let trim = theme.accent2;
  let hullColor = "#eef4fa";

  const has = (id) => g.levels[id] || 0;

  function fresh() {
    return {
      x: W / 2, goal: W / 2, time: 0, score: 0, health: 5, wave: 0, queue: [], pause: 1.2, reload: 0, combo: 0, comboTime: 0, bestCombo: 0,
      shield: false, safe: 0, flash: 0, shake: 0, levels: {}, shots: [], foes: [], hostile: [], sparks: [], texts: [], boss: null, banner: null, choosing: false,
    };
  }

  function say(text, small = "") { g.banner = { text, small, life: 2 }; }

  function nextWave() {
    g.wave++;
    g.shield = has("firewall") > 0;
    if (g.wave % 4 === 0) {
      const info = BOSSES[(g.wave / 4 - 1) % BOSSES.length];
      const hp = 90 + g.wave * 22;
      g.boss = { ...info, x: W / 2, y: -90, hp, max: hp, time: 0, reload: 1.5, r: 58, visible: true };
      say(info.name, "Boss incoming");
      sound.boom();
      return;
    }
    say(`Wave ${g.wave}`, ["", "Bugs are leaving the backlog", "Merge conflicts spotted", "Watch the memory"][g.wave % 4]);
    const count = 9 + g.wave * 3;
    let at = 0.6;
    for (let i = 0; i < count; i++) {
      const roll = Math.random();
      const kind = g.wave > 4 && roll < 0.14 ? "zero" : g.wave > 2 && roll < 0.28 ? "leak" : g.wave > 1 && roll < 0.42 ? "conflict" : roll < 0.62 ? "runner" : "bug";
      g.queue.push({ kind, at });
      at += Math.max(0.16, 0.75 - g.wave * 0.035) * (0.5 + Math.random());
    }
  }

  function spawn(kind, x = 40 + Math.random() * (W - 80), y = -30) {
    const info = KINDS[kind];
    const fast = 1 + g.wave * 0.045;
    g.foes.push({
      kind, x, y, r: info.r, hp: info.hp * (1 + Math.floor(g.wave / 5) * 0.5), phase: Math.random() * TAU, hurt: 0, reload: 1 + Math.random(),
      vy: { bug: 74, runner: 150, conflict: 44, leak: 48, zero: 40 }[kind] * fast * (0.85 + Math.random() * 0.3),
    });
  }

  function spark(x, y, color, count = 10, speed = 160) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * TAU;
      const v = speed * (0.3 + Math.random());
      g.sparks.push({ x, y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v, life: 0.35 + Math.random() * 0.35, color });
    }
  }

  const multiplier = () => 1 + Math.min(4, Math.floor(g.combo / 12));

  function award(points, x, y) {
    g.combo++;
    g.bestCombo = Math.max(g.bestCombo, g.combo);
    g.comboTime = 2.4;
    const total = points * multiplier();
    g.score += total;
    g.texts.push({ x, y, text: `+${total}`, life: 0.7 });
  }

  function kill(foe) {
    const info = KINDS[foe.kind];
    award(info.points, foe.x, foe.y);
    spark(foe.x, foe.y, info.color, 14);
    sound.hit();
    if (foe.kind === "conflict") {
      spawn("runner", Math.max(20, foe.x - 24), foe.y);
      spawn("runner", Math.min(W - 20, foe.x + 24), foe.y);
    }
  }

  function hurt() {
    if (g.safe > 0) return;
    g.combo = 0;
    g.safe = 1.1;
    if (g.shield) {
      g.shield = false;
      spark(g.x, FLOOR - 20, theme.accent, 26, 260);
      sound.power();
      return;
    }
    g.health--;
    g.flash = 0.3;
    g.shake = 1;
    spark(g.x, FLOOR - 20, "#ff5a5a", 26, 240);
    sound.damage();
  }

  function fire() {
    const count = 1 + has("parallel");
    for (let i = 0; i < count; i++) {
      const offset = i - (count - 1) / 2;
      g.shots.push({ x: g.x + offset * 11, y: FLOOR - 50, vx: offset * 42, vy: -680, hits: 1 + has("linter"), hit: new Set() });
    }
  }

  function chooseUpgrade() {
    g.choosing = true;
    g.shots = [];
    g.hostile = [];
    const open = UPGRADES.filter((u) => has(u.id) < u.max && (u.id !== "rollback" || g.health < 5));
    const three = open.sort(() => Math.random() - 0.5).slice(0, 3);
    hooks.choose(three.map((u) => ({ ...u, level: has(u.id) })), (id) => {
      if (id === "rollback") g.health = Math.min(5, g.health + 2);
      else g.levels[id] = has(id) + 1;
      sound.power();
      g.choosing = false;
      g.pause = 0.8;
    });
  }

  function stepBoss(dt) {
    const b = g.boss;
    b.time += dt;
    b.y += (130 - b.y) * Math.min(1, dt * 1.6);
    b.x = W / 2 + Math.sin(b.time * (b.pattern === "blink" ? 1.5 : 0.8)) * (W / 2 - 80);
    const angry = b.hp < b.max * 0.45;
    if (b.pattern === "blink") b.visible = b.time % 3.2 < 2.2;
    b.reload -= dt * (angry ? 1.5 : 1);
    if (b.time < 1.6 || b.reload > 0) return;
    const shoot = (angle, speed) => g.hostile.push({ x: b.x, y: b.y + 30, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, r: 7, color: b.color });
    const aim = Math.atan2(FLOOR - b.y, g.x - b.x);
    const pattern = b.pattern === "all" ? ["fan", "spiral", "blink"][Math.floor(b.time / 4) % 3] : b.pattern;
    if (pattern === "fan") {
      for (let i = -2; i <= 2; i++) shoot(aim + i * 0.24, 230);
      b.reload = 1.25;
    } else if (pattern === "spiral") {
      for (let i = 0; i < 3; i++) shoot(b.time * 2.1 + (i * TAU) / 3, 175);
      b.reload = 0.14;
    } else {
      shoot(aim, 330);
      if (Math.random() < 0.3) spawn("runner", b.x, b.y + 30);
      b.reload = 0.55;
    }
  }

  function step(dt) {
    g.time += dt;
    const direction = (keys.has("ArrowRight") || keys.has("d")) - (keys.has("ArrowLeft") || keys.has("a"));
    if (direction) g.goal = g.x + direction * 75;
    g.goal = Math.min(W - 22, Math.max(22, g.goal));
    g.x += (g.goal - g.x) * Math.min(1, dt * 15);
    for (const key of ["safe", "flash", "shake", "comboTime"]) g[key] = Math.max(0, g[key] - dt);
    if (!g.comboTime) g.combo = 0;
    if (g.banner && (g.banner.life -= dt) <= 0) g.banner = null;

    if (g.pause > 0) {
      g.pause -= dt;
      if (g.pause <= 0) nextWave();
    } else if (g.queue.length) {
      for (const item of g.queue) item.at -= dt;
      while (g.queue.length && g.queue[0].at <= 0) spawn(g.queue.shift().kind);
    } else if (!g.foes.length && !g.boss) {
      g.score += 100 * g.wave;
      chooseUpgrade();
      return;
    }

    g.reload -= dt;
    if (g.reload <= 0) {
      fire();
      g.reload = 0.21 * 0.75 ** has("cache");
    }
    for (let i = 0; i < has("balancer"); i++) {
      const drone = droneAt(i);
      drone.state.reload -= dt;
      if (drone.state.reload <= 0) {
        const goal = g.boss && g.boss.visible ? g.boss : g.foes.reduce((best, f) => (!best || f.y > best.y ? f : best), null);
        if (goal) {
          const angle = Math.atan2(goal.y - drone.y, goal.x - drone.x);
          g.shots.push({ x: drone.x, y: drone.y, vx: Math.cos(angle) * 620, vy: Math.sin(angle) * 620, hits: 1, hit: new Set(), small: true });
        }
        drone.state.reload = 0.5;
      }
    }

    if (g.boss) stepBoss(dt);
    const power = 1 + has("optimise") * 0.6;
    for (const foe of [...g.foes]) {
      foe.phase += dt * 3;
      foe.hurt = Math.max(0, foe.hurt - dt);
      foe.y += foe.vy * dt;
      if (foe.kind === "runner") foe.x += Math.sign(g.x - foe.x) * Math.min(90, Math.abs(g.x - foe.x)) * dt;
      else foe.x += Math.sin(foe.phase) * 50 * dt;
      if (foe.kind === "leak") { foe.r = Math.min(44, foe.r + dt * 5); foe.hp += dt * 0.35; }
      if (foe.kind === "zero") {
        foe.reload -= dt;
        if (foe.reload <= 0 && foe.y > 0 && foe.y < H * 0.6) {
          foe.reload = 1.9;
          const angle = Math.atan2(FLOOR - foe.y, g.x - foe.x);
          g.hostile.push({ x: foe.x, y: foe.y, vx: Math.cos(angle) * 210, vy: Math.sin(angle) * 210, r: 6, color: KINDS.zero.color });
        }
      }
      foe.x = Math.min(W - foe.r, Math.max(foe.r, foe.x));
    }
    for (const shot of g.shots) {
      shot.x += shot.vx * dt;
      shot.y += shot.vy * dt;
      if (g.boss && g.boss.visible && shot.hits > 0 && Math.hypot(shot.x - g.boss.x, shot.y - g.boss.y) < g.boss.r) {
        g.boss.hp -= power * (shot.small ? 0.6 : 1);
        shot.hits = 0;
        spark(shot.x, shot.y, g.boss.color, 2, 90);
        if (g.boss.hp <= 0) {
          const { x, y, color } = g.boss;
          for (let i = 0; i < 6; i++) spark(x + (Math.random() - 0.5) * 80, y + (Math.random() - 0.5) * 60, i % 2 ? color : "#fff", 40, 380);
          award(800 + g.wave * 50, x, y);
          say("Boss closed", "Resolved as fixed");
          g.boss = null;
          g.foes = [];
          g.hostile = [];
          g.shake = 1.2;
          sound.boom();
          hooks.boss();
        }
      }
      for (const foe of g.foes) {
        if (shot.hits > 0 && foe.hp > 0 && !shot.hit.has(foe) && Math.hypot(shot.x - foe.x, shot.y - foe.y) < foe.r + 6) {
          shot.hit.add(foe);
          shot.hits--;
          foe.hurt = 0.08;
          foe.hp -= power * (shot.small ? 0.6 : 1);
          if (foe.hp <= 0) kill(foe);
        }
      }
    }
    for (const foe of g.foes) {
      if (foe.hp > 0 && (foe.y > FLOOR + 10 || Math.hypot(foe.x - g.x, foe.y - (FLOOR - 22)) < foe.r + 14)) {
        foe.hp = 0;
        hurt();
      }
    }
    for (const h of g.hostile) {
      h.x += h.vx * dt;
      h.y += h.vy * dt;
      if (Math.hypot(h.x - g.x, h.y - (FLOOR - 22)) < h.r + 12) { h.gone = true; hurt(); }
    }
    for (const s of g.sparks) { s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt; }
    for (const t of g.texts) { t.y -= 45 * dt; t.life -= dt; }
    g.shots = g.shots.filter((s) => s.hits > 0 && s.y > -20 && s.x > -20 && s.x < W + 20 && s.y < H);
    g.foes = g.foes.filter((f) => f.hp > 0);
    g.hostile = g.hostile.filter((h) => !h.gone && h.y > -40 && h.y < H + 20 && h.x > -20 && h.x < W + 20);
    g.sparks = g.sparks.filter((s) => s.life > 0).slice(-400);
    g.texts = g.texts.filter((t) => t.life > 0);
  }

  const droneStates = [{ reload: 0 }, { reload: 0.17 }, { reload: 0.34 }];
  const droneAt = (i) => ({ x: g.x + Math.cos(g.time * 2 + i * 2.1) * 42, y: FLOOR - 30 + Math.sin(g.time * 2 + i * 2.1) * 20, state: droneStates[i] });

  function circle(x, y, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, Math.max(0, r), 0, TAU);
    ctx.fill();
  }

  function halo(x, y, r, color, alpha = 0.35) {
    ctx.globalAlpha = alpha;
    ctx.drawImage(glowOf(color), x - r, y - r, r * 2, r * 2);
    ctx.globalAlpha = 1;
  }
  const glows = {};
  function glowOf(color) {
    if (glows[color]) return glows[color];
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const x = c.getContext("2d");
    const fill = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    fill.addColorStop(0, color);
    fill.addColorStop(1, "transparent");
    x.fillStyle = fill;
    x.fillRect(0, 0, 64, 64);
    return (glows[color] = c);
  }

  function eyes(r, y, size) {
    circle(-r * 0.32, y, r * size, "#fff");
    circle(r * 0.32, y, r * size, "#fff");
    const look = Math.max(-1, Math.min(1, (g.x - W / 2) / 200)) * r * size * 0.4;
    circle(-r * 0.32 + look, y + r * size * 0.35, r * size * 0.5, "#170a12");
    circle(r * 0.32 + look, y + r * size * 0.35, r * size * 0.5, "#170a12");
  }

  function drawFoe(f) {
    const color = f.hurt ? "#ffffff" : KINDS[f.kind].color;
    halo(f.x, f.y, f.r * 2.3, KINDS[f.kind].color);
    ctx.save();
    ctx.translate(f.x, f.y);
    const r = f.r;
    if (f.kind === "zero") ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(f.phase * 0.7));
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(2, r / 6);
    ctx.lineCap = "round";
    if (f.kind === "leak") {
      const wobble = Math.sin(f.phase * 2) * r * 0.08;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.35);
      ctx.bezierCurveTo(r * 0.3, -r * 0.7, r + wobble, -r * 0.3, r + wobble, r * 0.2);
      ctx.arc(0, r * 0.2, r + wobble, 0, Math.PI);
      ctx.bezierCurveTo(-r - wobble, -r * 0.3, -r * 0.3, -r * 0.7, 0, -r * 1.35);
      ctx.fill();
      eyes(r, r * 0.15, 0.24);
    } else if (f.kind === "runner") {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, r * 1.5);
      ctx.lineTo(r, -r * 0.6);
      ctx.lineTo(0, -r * 0.1);
      ctx.lineTo(-r, -r * 0.6);
      ctx.fill();
      circle(0, r * 0.4, r * 0.26, "#170a12");
    } else if (f.kind === "zero") {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(0, -r * 0.1, r, Math.PI, 0);
      for (let i = 0; i <= 6; i++) ctx.lineTo(r - (i * r) / 3, r * (i % 2 ? 0.7 : 1.1) + Math.sin(f.phase * 3 + i) * 2);
      ctx.fill();
      eyes(r, -r * 0.1, 0.25);
    } else {
      ctx.beginPath();
      for (const side of [-1, 1]) for (const row of [-0.45, 0.1, 0.6]) {
        const kick = Math.sin(f.phase * 4 + row * 5) * 0.22;
        ctx.moveTo(side * r * 0.5, row * r);
        ctx.lineTo(side * r * 1.15, (row + kick - 0.2) * r);
        ctx.lineTo(side * r * 1.45, (row + kick + 0.15) * r);
      }
      ctx.stroke();
      circle(0, 0, r, color);
      ctx.fillStyle = "rgba(30, 5, 20, .75)";
      ctx.fillRect(-1.2, -r, 2.4, r * 1.2);
      if (f.kind === "conflict") {
        ctx.font = "800 19px Unbounded, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("<<", -r * 0.48, -2);
        ctx.fillText(">>", r * 0.48, -2);
      } else {
        circle(-r * 0.45, -r * 0.3, r * 0.17, "rgba(30, 5, 20, .75)");
        circle(r * 0.45, -r * 0.3, r * 0.17, "rgba(30, 5, 20, .75)");
      }
      eyes(r, r * 0.5, 0.24);
    }
    ctx.restore();
  }

  function drawBoss() {
    const b = g.boss;
    ctx.save();
    ctx.globalAlpha = b.visible ? 1 : 0.16;
    halo(b.x, b.y, 130, b.color, b.visible ? 0.5 : 0.1);
    ctx.globalAlpha = b.visible ? 1 : 0.16;
    ctx.translate(b.x, b.y);
    ctx.save();
    ctx.rotate(b.time * 0.7);
    ctx.fillStyle = b.color;
    for (let i = 0; i < 10; i++) {
      ctx.rotate(TAU / 10);
      ctx.beginPath();
      ctx.moveTo(-11, -48);
      ctx.lineTo(0, -76 - Math.sin(b.time * 5 + i) * 7);
      ctx.lineTo(11, -48);
      ctx.fill();
    }
    ctx.restore();
    circle(0, 0, 56, "#14090f");
    ctx.lineWidth = 6;
    ctx.strokeStyle = b.color;
    ctx.beginPath();
    ctx.arc(0, 0, 53, 0, TAU);
    ctx.stroke();
    const look = Math.atan2(FLOOR - b.y, g.x - b.x);
    circle(0, 0, 30, "#fff");
    circle(Math.cos(look) * 12, Math.sin(look) * 12, 16, b.color);
    circle(Math.cos(look) * 15, Math.sin(look) * 15, 8, "#14090f");
    ctx.fillStyle = "#14090f";
    ctx.beginPath();
    ctx.moveTo(-34, -34);
    ctx.lineTo(34, -34);
    ctx.lineTo(34, b.hp < b.max * 0.45 ? -8 : -20);
    ctx.lineTo(0, b.hp < b.max * 0.45 ? 0 : -14);
    ctx.lineTo(-34, b.hp < b.max * 0.45 ? -8 : -20);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = "rgba(255, 255, 255, .15)";
    ctx.fillRect(60, 62, W - 120, 8);
    ctx.fillStyle = b.color;
    ctx.fillRect(60, 62, ((W - 120) * Math.max(0, b.hp)) / b.max, 8);
  }

  function drawShip() {
    if (g.safe > 0 && Math.floor(g.time * 18) % 2) return;
    const y = FLOOR;
    const lean = Math.max(-1, Math.min(1, (g.goal - g.x) / 60));
    ctx.save();
    ctx.translate(g.x, y);
    ctx.transform(1, 0, lean * 0.25, 1, 0, 0);
    halo(0, 8, 26, "#ff9a2e", 0.8);
    ctx.fillStyle = "#ffd98a";
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.lineTo(0, 16 + Math.random() * 12);
    ctx.lineTo(6, 0);
    ctx.fill();
    ctx.fillStyle = trim;
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.lineTo(24, 4);
    ctx.lineTo(8, 0);
    ctx.lineTo(-8, 0);
    ctx.lineTo(-24, 4);
    ctx.fill();
    ctx.fillStyle = hullColor;
    ctx.beginPath();
    ctx.moveTo(0, -52);
    ctx.quadraticCurveTo(15, -22, 9, 0);
    ctx.lineTo(-9, 0);
    ctx.quadraticCurveTo(-15, -22, 0, -52);
    ctx.fill();
    circle(0, -24, 5, "#0b2a44");
    circle(-1.5, -25.5, 1.6, theme.accent);
    ctx.restore();
    for (let i = 0; i < has("balancer"); i++) {
      const d = droneAt(i);
      halo(d.x, d.y, 16, theme.accent, 0.7);
      circle(d.x, d.y, 5, "#fff");
    }
    if (g.shield) {
      ctx.strokeStyle = theme.accent;
      ctx.globalAlpha = 0.5 + Math.sin(g.time * 6) * 0.2;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(g.x, y - 22, 40, 0, TAU);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  function draw() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, "#0a0616");
    sky.addColorStop(1, theme.bg);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);
    if (g.shake) ctx.translate((Math.random() - 0.5) * 14 * g.shake, (Math.random() - 0.5) * 14 * g.shake);
    // A perspective grid that scrolls towards the player.
    ctx.strokeStyle = theme.accent2;
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.28;
    ctx.beginPath();
    for (let i = -9; i <= 9; i++) {
      ctx.moveTo(W / 2 + i * 14, H * 0.42);
      ctx.lineTo(W / 2 + i * 95, H);
    }
    for (let i = 0; i < 12; i++) {
      const depth = ((i + g.time * 1.4) % 12) / 12;
      const y = H * 0.42 + depth ** 2.4 * H * 0.58;
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#ffffff";
    for (let i = 0; i < 60; i++) {
      ctx.globalAlpha = 0.2 + (i % 4) * 0.17;
      ctx.fillRect((i * 97) % W, (i * 151 + g.time * (20 + (i % 4) * 26)) % H, 1.8, 1.8 + (i % 4));
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = theme.accent;
    ctx.fillRect(0, FLOOR + 22, W, 2);
    ctx.globalAlpha = 0.7;
    ctx.font = "600 11px Figtree, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText("production", W - 12, FLOOR + 16);
    ctx.globalAlpha = 1;

    ctx.globalCompositeOperation = "lighter";
    for (const s of g.shots) {
      halo(s.x, s.y, s.small ? 9 : 14, theme.accent, 0.75);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(s.x - 1.5, s.y - (s.small ? 4 : 10), 3, s.small ? 8 : 18);
    }
    for (const h of g.hostile) {
      halo(h.x, h.y, h.r * 3, h.color, 0.9);
      circle(h.x, h.y, h.r * 0.6, "#ffffff");
    }
    ctx.globalCompositeOperation = "source-over";
    g.foes.forEach(drawFoe);
    if (g.boss) drawBoss();
    drawShip();
    ctx.globalCompositeOperation = "lighter";
    for (const s of g.sparks) {
      ctx.globalAlpha = Math.min(1, s.life * 2.5);
      ctx.fillStyle = s.color;
      ctx.fillRect(s.x - 2, s.y - 2, 4, 4);
    }
    ctx.globalCompositeOperation = "source-over";
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffffff";
    ctx.font = "700 14px Figtree, sans-serif";
    for (const t of g.texts) {
      ctx.globalAlpha = Math.min(1, t.life * 2);
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;
    if (g.flash) {
      ctx.fillStyle = `rgba(255, 40, 60, ${g.flash})`;
      ctx.fillRect(-20, -20, W + 40, H + 40);
    }
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 24px Unbounded, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(g.score.toLocaleString("en"), 18, 40);
    if (multiplier() > 1) {
      ctx.fillStyle = "#ffd24a";
      ctx.fillText(`x${multiplier()}`, 18, 70);
    }
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i < g.health ? "#4ae08a" : "rgba(255, 255, 255, .16)";
      ctx.beginPath();
      const x = W - 32 - i * 24;
      ctx.moveTo(x, 40);
      ctx.bezierCurveTo(x - 16, 29, x - 8, 18, x, 26);
      ctx.bezierCurveTo(x + 8, 18, x + 16, 29, x, 40);
      ctx.fill();
    }
    if (g.banner) {
      ctx.globalAlpha = Math.min(1, g.banner.life * 1.5, (2 - g.banner.life) * 5);
      ctx.textAlign = "center";
      ctx.fillStyle = "#ffffff";
      ctx.font = "800 38px Unbounded, sans-serif";
      ctx.fillText(g.banner.text, W / 2, H * 0.4, W - 40);
      ctx.font = "600 18px Figtree, sans-serif";
      ctx.fillStyle = theme.accent;
      ctx.fillText(g.banner.small, W / 2, H * 0.4 + 32);
      ctx.globalAlpha = 1;
    }
  }

  function loop(now) {
    if (!running) return;
    const dt = Math.max(0, Math.min(0.04, (now - last) / 1000));
    last = now;
    if (!g.choosing) step(dt);
    draw();
    if (g.health <= 0) {
      running = false;
      hooks.end({ score: g.score, detail: `Wave ${g.wave}, best streak ${g.bestCombo}` });
      return;
    }
    requestAnimationFrame(loop);
  }

  const follow = (event) => {
    if (!g) return;
    const box = canvas.getBoundingClientRect();
    g.goal = ((event.clientX - box.left) / box.width) * W;
  };
  canvas.parentElement.addEventListener("pointerdown", follow);
  canvas.parentElement.addEventListener("pointermove", follow);
  addEventListener("keydown", (event) => { keys.add(event.key); if (running && event.key.startsWith("Arrow")) event.preventDefault(); });
  addEventListener("keyup", (event) => keys.delete(event.key));
  addEventListener("blur", () => keys.clear());

  return {
    start(livery) {
      trim = livery.trim === "theme" ? theme.accent2 : livery.trim;
      hullColor = livery.hull;
      g = fresh();
      running = true;
      last = performance.now();
      requestAnimationFrame(loop);
    },
    stop() { running = false; },
    step(seconds) { for (let t = 0; t < seconds && !g.choosing; t += 0.03) step(0.03); },
    state: () => g,
  };
}

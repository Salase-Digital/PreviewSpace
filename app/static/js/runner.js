// Warp Runner: fly a commit through the pipeline tunnel, all the way to production.
import * as T from "../vendor/three.js";
import * as S from "./shaders.js";
import { FLAMES, Particles, makeRocket, portion } from "./models.js";
import { sound } from "./sound.js";

const RADIUS = 6.2;
const REACH = 4.7;
const SIZE = 0.42;
const FAR = -150;
const ZONES = [
  { name: "Development", one: "#36e2ff", two: "#2563ff" },
  { name: "Test", one: "#ffd24a", two: "#ff7a1a" },
  { name: "Staging", one: "#c18bff", two: "#ff2d8a" },
  { name: "Production", one: "#ff5a5a", two: "#ff9a2e" },
  { name: "Hyperspace", one: "#ffffff", two: "#3dffa2" },
];

export function createRunner(universe, theme, hooks) {
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(72, 1, 0.1, 260);
  const travel = { value: 0 };
  const time = { value: 0 };
  const colors = { one: new T.Color(ZONES[0].one), two: new T.Color(ZONES[0].two) };
  const tunnel = new T.Mesh(new T.CylinderGeometry(RADIUS + 0.6, RADIUS + 0.6, 220, 48, 1, true).rotateX(Math.PI / 2), new T.ShaderMaterial({
    side: T.BackSide, defines: { OCTAVES: 4 }, vertexShader: S.simpleVertex, fragmentShader: S.tunnelFragment,
    uniforms: { one: { value: colors.one }, two: { value: colors.two }, base: { value: new T.Color(theme.bg) }, travel, time },
  }));
  tunnel.position.z = -90;
  const lamp = new T.PointLight("#ffffff", 60, 40);
  lamp.position.set(0, 3, 6);
  const pointScale = { value: 500 };
  const particles = new Particles(700, pointScale);
  const ship = new T.Group();
  const rocket = makeRocket(theme);
  rocket.scale.setScalar(0.4);
  rocket.rotation.x = -Math.PI / 2;
  rocket.position.z = 0.7;
  ship.add(rocket);
  const bubble = new T.Mesh(new T.IcosahedronGeometry(1.05, 2), new T.MeshBasicMaterial({ color: "#ffffff", wireframe: true, transparent: true, opacity: 0.35 }));
  ship.add(bubble);
  scene.add(tunnel, lamp, new T.HemisphereLight("#dbe8ff", "#3a2a55", 2.6), ship, particles.points);

  const barShape = new T.BoxGeometry(1, 1, 0.5);
  const barMaterial = new T.MeshStandardMaterial({ color: "#2a1520", emissive: "#ff2d4d", emissiveIntensity: 0.75, roughness: 0.4 });
  const edgeMaterial = new T.MeshBasicMaterial({ color: "#ffb3bf" });
  const gemShape = new T.OctahedronGeometry(0.34);
  const gemMaterial = new T.MeshBasicMaterial({ color: "#4dff9d" });
  const ringShape = new T.TorusGeometry(1.35, 0.12, 10, 40);
  const ringMaterial = new T.MeshBasicMaterial({ color: "#ffe066" });
  const shieldMaterial = new T.MeshBasicMaterial({ color: "#7ad7ff" });

  const keys = new Set();
  const goal = { x: 0, y: 0 };
  let flame = FLAMES.fire.colors.map((c) => new T.Color(c));
  let g = null;

  // A gate is a set of long bars: { angle, offset from the axis, half width }.
  function gateBars() {
    const angle = Math.random() * Math.PI;
    const level = g.distance / 1000;
    const kinds = ["bar", "half", "pillars"];
    if (level > 0.5) kinds.push("cross", "door");
    if (level > 1.2) kinds.push("cross", "door", "triangle");
    switch (kinds[Math.floor(Math.random() * kinds.length)]) {
      case "bar": return [{ angle, offset: (Math.random() - 0.5) * 2, half: 0.9 }];
      case "half": return [{ angle: angle * 2, offset: 3.6, half: 3.4 }];
      case "pillars": return [-3.7, 0, 3.7].map((offset) => ({ angle, offset, half: 0.55 }));
      case "cross": return [{ angle, offset: 0, half: 0.6 }, { angle: angle + Math.PI / 2, offset: 0, half: 0.6 }];
      case "door": {
        const hole = (Math.random() - 0.5) * 4;
        return [{ angle, offset: hole + 5.6, half: 4 }, { angle, offset: hole - 5.6, half: 4 }];
      }
      default: return [0, 1, 2].map((i) => ({ angle: angle + (i * Math.PI * 2) / 3, offset: 3.5, half: 1.2 }));
    }
  }

  function addGate(z) {
    const group = new T.Group();
    const bars = gateBars();
    for (const bar of bars) {
      const length = 2 * Math.sqrt(Math.max(1, RADIUS ** 2 - Math.max(0, Math.abs(bar.offset) - bar.half) ** 2));
      const holder = new T.Group();
      holder.rotation.z = bar.angle;
      const block = new T.Mesh(barShape, barMaterial);
      const from = Math.max(-RADIUS, bar.offset - bar.half);
      const to = Math.min(RADIUS, bar.offset + bar.half);
      block.scale.set(to - from, length, 1);
      block.position.x = (from + to) / 2;
      holder.add(block);
      for (const x of [from, to]) {
        if (Math.abs(x) > RADIUS - 0.3) continue;
        const edge = new T.Mesh(barShape, edgeMaterial);
        edge.scale.set(0.09, 2 * Math.sqrt(RADIUS ** 2 - x ** 2), 1.15);
        edge.position.x = x;
        holder.add(edge);
      }
      group.add(holder);
    }
    group.position.z = z;
    scene.add(group);
    const spin = g.distance > 700 && Math.random() < 0.55 ? (Math.random() < 0.5 ? -1 : 1) * (0.3 + Math.min(0.9, g.distance / 5000)) : 0;
    g.things.push({ type: "gate", mesh: group, bars, spin });
  }

  function addPickup(type, x, y, z) {
    const [shape, material] = { gem: [gemShape, gemMaterial], ring: [ringShape, ringMaterial], shield: [gemShape, shieldMaterial] }[type];
    const mesh = new T.Mesh(shape, material);
    if (type === "shield") mesh.scale.setScalar(1.8);
    mesh.position.set(x, y, z);
    scene.add(mesh);
    g.things.push({ type, mesh });
  }

  function addTrail(z) {
    const angle = Math.random() * Math.PI * 2;
    const turn = (Math.random() - 0.5) * 1.6;
    const r = 1 + Math.random() * 2.8;
    const roll = Math.random();
    if (roll < 0.14) return addPickup("ring", Math.cos(angle) * r * 0.8, Math.sin(angle) * r * 0.8, z);
    if (roll < 0.2 && g.shields < 3) return addPickup("shield", Math.cos(angle) * r, Math.sin(angle) * r, z);
    for (let i = 0; i < 6; i++) addPickup("gem", Math.cos(angle + (turn * i) / 5) * r, Math.sin(angle + (turn * i) / 5) * r, z - i * 2.4);
  }

  function clear() {
    if (g) g.things.forEach((t) => scene.remove(t.mesh));
  }

  function reset() {
    clear();
    g = { x: 0, y: 0, vx: 0, vy: 0, speed: 30, distance: 0, score: 0, commits: 0, shields: 3, boost: 0, safe: 0, next: 45, zone: 0, things: [], shake: 0, over: false };
    goal.x = goal.y = 0;
    colors.one.set(ZONES[0].one);
    colors.two.set(ZONES[0].two);
    ship.visible = true;
    hooks.zone(ZONES[0].name);
  }

  function hit() {
    if (g.safe > 0 || g.boost > 0) return false;
    g.shields--;
    g.safe = 1.6;
    g.shake = 1;
    g.speed = Math.max(28, g.speed * 0.72);
    particles.burst(ship.position, [new T.Color("#ff4d5e"), new T.Color("#ffd24a"), new T.Color("#ffffff")], 70, 12, 0.7, 0.9);
    sound.damage();
    if (g.shields <= 0) {
      g.over = true;
      ship.visible = false;
      particles.burst(ship.position, flame, 160, 16, 1, 1.4);
      sound.boom();
      setTimeout(() => hooks.end({ score: Math.round(g.score), detail: `${Math.round(g.distance)} m, ${g.commits} commits, reached ${ZONES[g.zone].name}` }), 1100);
    }
    return true;
  }

  function update(dt) {
    time.value += dt;
    if (!g.over) {
      const dx = (keys.has("ArrowRight") || keys.has("d")) - (keys.has("ArrowLeft") || keys.has("a"));
      const dy = (keys.has("ArrowUp") || keys.has("w")) - (keys.has("ArrowDown") || keys.has("s"));
      if (dx || dy) { goal.x += dx * 11 * dt; goal.y += dy * 11 * dt; }
      const reach = Math.hypot(goal.x, goal.y);
      if (reach > REACH) { goal.x *= REACH / reach; goal.y *= REACH / reach; }
      g.vx = (goal.x - g.x) * 9;
      g.vy = (goal.y - g.y) * 9;
      g.x += g.vx * Math.min(dt, 0.1);
      g.y += g.vy * Math.min(dt, 0.1);
      g.speed = Math.min(88, g.speed + dt * 0.95);
      g.boost = Math.max(0, g.boost - dt);
      g.safe = Math.max(0, g.safe - dt);
    } else g.speed *= Math.exp(-2.5 * dt);
    g.shake = Math.max(0, g.shake - dt * 2);
    const speed = g.speed * (g.boost ? 1.75 : 1);
    const moved = speed * dt;
    g.distance += moved;
    if (!g.over) g.score += moved * (g.boost ? 2 : 1);
    // Plus, because the pattern has to come towards the camera.
    travel.value += moved;

    g.next -= moved;
    if (g.next <= 0) {
      const gap = Math.max(17, 34 - g.distance / 260);
      addGate(FAR);
      addTrail(FAR - gap / 2);
      g.next = gap;
    }
    const zone = Math.min(ZONES.length - 1, Math.floor(g.distance / 900));
    if (zone !== g.zone) {
      g.zone = zone;
      hooks.zone(ZONES[zone].name);
      sound.power();
    }
    colors.one.lerp(new T.Color(ZONES[g.zone].one), dt * 1.5);
    colors.two.lerp(new T.Color(ZONES[g.zone].two), dt * 1.5);

    for (const thing of g.things) {
      const before = thing.mesh.position.z;
      const z = (thing.mesh.position.z += moved);
      if (thing.type === "gate") {
        thing.mesh.rotation.z += thing.spin * dt;
        if (!thing.done && before < 0 && z >= 0) {
          thing.done = true;
          const crashed = thing.bars.some((bar) => {
            const angle = bar.angle + thing.mesh.rotation.z;
            return Math.abs(g.x * Math.cos(angle) + g.y * Math.sin(angle) - bar.offset) < bar.half + SIZE;
          });
          if (crashed && !g.over && !hit() && g.boost) { g.score += 60; g.shake = 0.5; sound.hit(); }
          else if (!crashed && !g.over) g.score += 15;
        }
      } else {
        thing.mesh.rotation.y += dt * 3;
        if (thing.type === "ring") thing.mesh.rotation.y = 0;
        const reach = thing.type === "ring" ? 1.7 : 1.15;
        if (!thing.done && !g.over && before < 0.8 && z >= -0.8 && Math.hypot(thing.mesh.position.x - g.x, thing.mesh.position.y - g.y) < reach) {
          thing.done = true;
          thing.mesh.visible = false;
          if (thing.type === "gem") { g.commits++; g.score += 25; sound.boost(); }
          if (thing.type === "ring") { g.boost = 2.6; sound.whoosh(); }
          if (thing.type === "shield") { g.shields = Math.min(3, g.shields + 1); sound.power(); }
          particles.burst(thing.mesh.position, [thing.mesh.material.color], 14, 7, 0.4, 0.5);
        }
      }
    }
    g.things = g.things.filter((t) => {
      if (t.mesh.position.z < 12) return true;
      scene.remove(t.mesh);
      return false;
    });

    ship.position.set(g.x, g.y, 0);
    ship.rotation.set(g.vy * 0.018, -g.vx * 0.012, -g.vx * 0.045);
    rocket.visible = !(g.safe > 0 && Math.floor(time.value * 16) % 2);
    bubble.visible = g.boost > 0;
    bubble.rotation.y = time.value * 4;
    if (!g.over) {
      const v = new T.Vector3();
      const at = new T.Vector3(g.x, g.y, 0.9);
      for (let n = portion(g.boost ? 90 : 55, dt); n > 0; n--) particles.emit(at, v.set((Math.random() - 0.5) * 1.5, (Math.random() - 0.5) * 1.5, 7 + Math.random() * 7), flame[Math.floor(Math.random() * 3)], g.boost ? 0.42 : 0.2, 0.2);
    }
    particles.update(dt);
    camera.position.set(g.x * 0.62 + (Math.random() - 0.5) * g.shake * 0.5, g.y * 0.62 + 0.75 + (Math.random() - 0.5) * g.shake * 0.5, 5.4);
    camera.lookAt(g.x * 0.5, g.y * 0.5, -14);
    camera.rotation.z = -g.vx * 0.008;
    camera.fov = T.MathUtils.damp(camera.fov, base + (g.boost ? 26 : 0) + g.speed * 0.12, 4, dt);
    camera.updateProjectionMatrix();
    hooks.hud({ score: Math.round(g.score), shields: Math.max(0, g.shields), distance: Math.round(g.distance), commits: g.commits, boost: g.boost > 0 });
  }

  let base = 64;
  const game = {
    scene,
    camera,
    update,
    resize(width, height) {
      camera.aspect = width / height;
      base = width < height ? 82 : 62;
      pointScale.value = height * universe.renderer.getPixelRatio() * 0.7;
    },
  };

  let drag = null;
  const steer = (event) => {
    if (!g || g.over) return;
    if (event.pointerType === "touch") {
      // On a phone the finger pulls the ship, so it never covers the view.
      if (event.type === "pointerdown") drag = { x: event.clientX, y: event.clientY, gx: goal.x, gy: goal.y };
      else if (drag) {
        const scale = 11 / Math.min(innerWidth, innerHeight);
        goal.x = drag.gx + (event.clientX - drag.x) * scale;
        goal.y = drag.gy - (event.clientY - drag.y) * scale;
      }
      return;
    }
    const reach = Math.min(innerWidth, innerHeight) * 0.36;
    goal.x = ((event.clientX - innerWidth / 2) / reach) * REACH;
    goal.y = (-(event.clientY - innerHeight / 2) / reach) * REACH;
  };

  return {
    start(area, livery, trail) {
      rocket.userData.paint(livery);
      flame = FLAMES[trail].colors.map((c) => new T.Color(c));
      reset();
      const { width, height } = universe.size();
      game.resize(width, height);
      area.onpointerdown = area.onpointermove = steer;
      universe.play(game);
    },
    stop() {
      clear();
      if (g) g.things = [];
      universe.play(null);
    },
    update,
    state: () => g,
    goal,
    key(name, down) { if (down) keys.add(name); else keys.delete(name); },
  };
}

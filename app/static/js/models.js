// Everything that is built once and placed in the universe.
import * as T from "../vendor/three.js";
import * as S from "./shaders.js";

const TAU = Math.PI * 2;
export const SUN = new T.Vector3(-0.62, 0.42, 0.66).normalize();

export const LIVERIES = {
  classic: { name: "Classic", hull: "#f2f6fb", trim: "theme", metal: 0.25 },
  midnight: { name: "Midnight", hull: "#1b2440", trim: "#ff4d6d", metal: 0.55 },
  hazard: { name: "Hazard", hull: "#ffc21a", trim: "#15181f", metal: 0.2 },
  bubblegum: { name: "Bubblegum", hull: "#ff8fd0", trim: "#ffffff", metal: 0.15 },
  chrome: { name: "Chrome", hull: "#cfd8e3", trim: "#5b6b7d", metal: 1 },
  gold: { name: "Gold", hull: "#ffcb52", trim: "#7a2bff", metal: 0.95 },
};
export const FLAMES = {
  fire: { name: "Fire", colors: ["#fff1c9", "#ff9a2e", "#ff3b1f"] },
  plasma: { name: "Plasma", colors: ["#ffffff", "#36e2ff", "#2563ff"] },
  toxic: { name: "Toxic", colors: ["#faffd0", "#8dff3a", "#0fa958"] },
  love: { name: "Love", colors: ["#ffffff", "#ff7ad1", "#a02bff"] },
};

export function glow(material, uniforms = {}) {
  return new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, ...material, uniforms });
}

export function random(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// How many particles to add in this frame, so the look does not depend on the frame rate.
export const portion = (perSecond, dt) => Math.floor(perSecond * dt + Math.random());

const KINDS = ["ocean", "lava", "ice", "gas", "jungle", "desert"];
const PALETTES = {
  ocean: (h) => ({ deep: [205 + h / 20, 0.85, 0.3], shore: [44, 0.5, 0.6], land: [95 + h / 8, 0.45, 0.3], high: [30, 0.2, 0.5], glow: [200, 0.95, 0.62], level: 0.5 }),
  lava: (h) => ({ deep: [12, 1, 0.3], shore: [350, 0.3, 0.08], land: [h, 0.16, 0.13], high: [h, 0.12, 0.3], glow: [16 + h / 24, 1, 0.5], level: 0.4 }),
  ice: (h) => ({ deep: [200 + h / 12, 0.6, 0.42], shore: [190, 0.5, 0.75], land: [195 + h / 9, 0.45, 0.8], high: [200, 0.3, 0.95], glow: [190 + h / 9, 0.9, 0.7], level: 0.38 }),
  gas: (h) => ({ deep: [h, 0.65, 0.34], shore: [h + 170, 0.75, 0.6], land: [h + 38, 0.75, 0.62], high: [h + 20, 0.6, 0.86], glow: [h + 20, 0.85, 0.65], level: 0 }),
  jungle: (h) => ({ deep: [165 + h / 14, 0.7, 0.22], shore: [80, 0.45, 0.4], land: [105 + h / 8, 0.6, 0.22], high: [285 + h / 12, 0.45, 0.45], glow: [140 + h / 8, 0.8, 0.55], level: 0.4 }),
  desert: (h) => ({ deep: [14 + h / 20, 0.6, 0.25], shore: [28, 0.6, 0.45], land: [22 + h / 16, 0.65, 0.5], high: [38, 0.65, 0.76], glow: [28 + h / 20, 0.9, 0.62], level: 0.36 }),
};
const hsl = ([h, s, l]) => new T.Color().setHSL((((h % 360) + 360) % 360) / 360, s, l);

export function makePlanet(info, radius, octaves) {
  const group = new T.Group();
  const palette = PALETTES[info.kind](info.hue);
  const next = random(info.seed);
  const seed = new T.Vector3(next() * 40, next() * 40, next() * 40);
  const time = { value: 0 };
  const defines = { OCTAVES: octaves };
  const glowColor = hsl(palette.glow);
  const surface = new T.Mesh(new T.SphereGeometry(radius, 96, 64), new T.ShaderMaterial({
    defines, vertexShader: S.planetVertex, fragmentShader: S.planetFragment,
    uniforms: {
      deep: { value: hsl(palette.deep) }, shore: { value: hsl(palette.shore) }, land: { value: hsl(palette.land) }, high: { value: hsl(palette.high) },
      glow: { value: glowColor }, sun: { value: SUN }, level: { value: palette.level }, kind: { value: KINDS.indexOf(info.kind) }, time, seed: { value: seed },
    },
  }));
  group.add(surface);
  let clouds = null;
  if (["ocean", "jungle", "ice"].includes(info.kind)) {
    clouds = new T.Mesh(new T.SphereGeometry(radius * 1.012, 64, 48), new T.ShaderMaterial({
      defines, vertexShader: S.planetVertex, fragmentShader: S.cloudFragment, transparent: true, depthWrite: false,
      uniforms: { sun: { value: SUN }, seed: { value: seed }, time },
    }));
    group.add(clouds);
  }
  group.add(new T.Mesh(new T.SphereGeometry(radius * 1.17, 64, 48), glow(
    { vertexShader: S.planetVertex, fragmentShader: S.haloFragment, side: T.BackSide }, { glow: { value: glowColor }, sun: { value: SUN } },
  )));

  if (info.rings) {
    const ring = new T.Group();
    // Rings of real rocks around a thin disk of dust.
    const count = 1400;
    const rocks = new T.InstancedMesh(new T.IcosahedronGeometry(radius * 0.012, 0), new T.MeshStandardMaterial({ color: hsl([info.hue + 30, 0.25, 0.75]), roughness: 0.9 }), count);
    const dummy = new T.Object3D();
    for (let i = 0; i < count; i++) {
      const angle = next() * TAU;
      const distance = radius * (1.42 + (next() < 0.6 ? next() * 0.3 : 0.38 + next() * 0.3));
      dummy.position.set(Math.cos(angle) * distance, (next() - 0.5) * radius * 0.02, Math.sin(angle) * distance);
      dummy.rotation.set(next() * 6, next() * 6, 0);
      dummy.scale.setScalar(0.4 + next() * 1.6);
      dummy.updateMatrix();
      rocks.setMatrixAt(i, dummy.matrix);
    }
    const dust = [[1.4, 1.73, 0.34], [1.79, 2.1, 0.18]].map(([from, to, opacity]) => new T.Mesh(
      new T.RingGeometry(radius * from, radius * to, 128),
      new T.MeshBasicMaterial({ color: hsl([info.hue + 30, 0.5, 0.65]), side: T.DoubleSide, transparent: true, opacity, depthWrite: false }),
    ));
    dust.forEach((d) => { d.rotation.x = Math.PI / 2; });
    ring.add(rocks, ...dust);
    ring.rotation.set(0.32, 0, -0.36);
    group.add(ring);
    group.userData.ring = rocks;
  }
  const moons = Array.from({ length: info.moons }, (_, i) => {
    const moon = new T.Mesh(new T.IcosahedronGeometry(radius * (0.1 - i * 0.018), 3), new T.MeshStandardMaterial({ color: ["#c9ced6", "#b99f86", "#8fa3b8"][i], roughness: 1 }));
    group.add(moon);
    return moon;
  });
  group.userData.update = (t) => {
    time.value = t;
    surface.rotation.y = t * 0.02;
    if (clouds) clouds.rotation.y = t * 0.027;
    if (group.userData.ring) group.userData.ring.rotation.y = t * 0.03;
    moons.forEach((moon, i) => {
      const angle = t * (0.12 - i * 0.025) + i * 2.2 + 0.6;
      const distance = radius * (2.05 + i * 0.4);
      moon.position.set(Math.cos(angle) * distance, Math.sin(angle * 0.7) * radius * 0.35, Math.sin(angle) * distance);
    });
  };
  return group;
}

export function makeRocket(theme) {
  const group = new T.Group();
  const hull = new T.MeshStandardMaterial({ roughness: 0.32 });
  const trim = new T.MeshStandardMaterial({ roughness: 0.4, metalness: 0.2 });
  const dark = new T.MeshStandardMaterial({ color: "#2c3543", roughness: 0.45, metalness: 0.7 });
  const light = new T.MeshBasicMaterial({ color: new T.Color(theme.accent).multiplyScalar(1.6) });
  const profile = [[0.34, 0.42], [0.46, 0.8], [0.54, 1.3], [0.55, 1.75], [0.49, 2.25], [0.38, 2.65]].map(([x, y]) => new T.Vector2(x, y));
  const nose = [[0.38, 2.65], [0.27, 2.95], [0.14, 3.2], [0.045, 3.36], [0, 3.42]].map(([x, y]) => new T.Vector2(x, y));
  const add = (geometry, material, x = 0, y = 0, z = 0) => {
    const mesh = new T.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  };
  add(new T.LatheGeometry(profile, 48), hull);
  add(new T.LatheGeometry(nose, 48), trim);
  add(new T.CylinderGeometry(0.02, 0.02, 0.35, 8), dark, 0, 3.52);
  add(new T.CylinderGeometry(0.4, 0.36, 0.12, 40), trim, 0, 0.46);
  add(new T.CylinderGeometry(0.17, 0.33, 0.36, 32, 1, true), dark, 0, 0.24).material.side = T.DoubleSide;
  for (const y of [1.02, 2.4]) {
    const band = add(new T.TorusGeometry(y > 2 ? 0.455 : 0.505, 0.018, 8, 48), dark, 0, y);
    band.rotation.x = Math.PI / 2;
  }
  // Porthole.
  add(new T.TorusGeometry(0.17, 0.045, 12, 32), dark, 0, 2.02, 0.52).rotation.x = -0.07;
  const glass = add(new T.SphereGeometry(0.16, 24, 16), new T.MeshStandardMaterial({ color: "#0b2a44", emissive: theme.accent, emissiveIntensity: 0.35, roughness: 0.08 }), 0, 2.02, 0.49);
  glass.scale.z = 0.45;
  // Fuel window in the hull.
  add(new T.BoxGeometry(0.17, 0.86, 0.05), dark, 0, 1.32, 0.52);
  const fuel = add(new T.BoxGeometry(0.1, 0.78, 0.05), light, 0, 1.32, 0.535);

  const shape = new T.Shape();
  shape.moveTo(0, 0.95);
  shape.bezierCurveTo(0.25, 0.85, 0.62, 0.45, 0.66, -0.28);
  shape.bezierCurveTo(0.5, -0.05, 0.25, 0.08, 0, 0.12);
  const fin = new T.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 });
  for (let i = 0; i < 4; i++) {
    const holder = new T.Group();
    const mesh = new T.Mesh(fin, trim);
    mesh.position.set(0.36, 0.38, -0.025);
    holder.add(mesh);
    holder.rotation.y = (i * TAU) / 4 + Math.PI / 4;
    group.add(holder);
  }
  group.userData = {
    paint(name) {
      const livery = LIVERIES[name] || LIVERIES.classic;
      hull.color.set(livery.hull);
      hull.metalness = livery.metal;
      trim.color.set(livery.trim === "theme" ? theme.rocket : livery.trim);
    },
    setFuel(share) {
      fuel.scale.y = Math.max(0.01, share);
      fuel.position.y = 0.93 + 0.39 * share;
    },
  };
  group.userData.paint("classic");
  group.userData.setFuel(0);
  return group;
}

export function makeLabel(text, { size = 1, color = "#ffffff", weight = 800 } = {}) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  const font = `${weight} 56px Unbounded, sans-serif`;
  context.font = font;
  canvas.width = Math.ceil(context.measureText(text).width) + 40;
  canvas.height = 88;
  context.font = font;
  context.textBaseline = "middle";
  context.fillStyle = color;
  context.fillText(text, 20, 46);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  const sprite = new T.Sprite(new T.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }));
  sprite.scale.set((size * canvas.width) / canvas.height, size, 1);
  return sprite;
}

export function makePad(theme) {
  const group = new T.Group();
  const next = random(11);
  const ground = new T.IcosahedronGeometry(15, 14);
  const at = ground.attributes.position;
  const v = new T.Vector3();
  for (let i = 0; i < at.count; i++) {
    v.fromBufferAttribute(at, i);
    const bump = Math.sin(v.x * 0.9) * Math.cos(v.z * 0.8 + v.y) * 0.35 + Math.sin(v.x * 2.3 + v.z * 1.9) * 0.16;
    const flat = Math.min(1, Math.max(0, (Math.hypot(v.x, v.z) - 3.4) / 2));
    v.multiplyScalar(1 + (bump * flat) / 15);
    if (v.y > 0 && flat < 1) v.y = v.y * flat + 14.72 * (1 - flat);
    at.setXYZ(i, v.x, v.y, v.z);
  }
  ground.computeVertexNormals();
  const rock = new T.Mesh(ground, new T.MeshStandardMaterial({ color: new T.Color(theme.panel).lerp(new T.Color("#8d93a8"), 0.45), roughness: 1, flatShading: true }));
  rock.position.y = -15;
  group.add(rock);
  const steel = new T.MeshStandardMaterial({ color: "#3d4a5e", roughness: 0.5, metalness: 0.65 });
  const add = (geometry, material, x, y, z) => {
    const mesh = new T.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  };
  add(new T.CylinderGeometry(2.5, 2.8, 0.34, 64), steel, 0, -0.13, 0);
  add(new T.CylinderGeometry(0.95, 1.05, 0.2, 48), new T.MeshStandardMaterial({ color: "#1c232e", roughness: 0.8 }), 0, 0.08, 0);
  // The ring of lamps shows how full the shared tank is.
  const count = 60;
  const lamps = new T.InstancedMesh(new T.BoxGeometry(0.13, 0.09, 0.3), new T.MeshBasicMaterial(), count);
  const dummy = new T.Object3D();
  const off = new T.Color("#1a2536");
  const on = new T.Color(theme.accent).multiplyScalar(1.7);
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * TAU + Math.PI / 2;
    dummy.position.set(Math.cos(angle) * 2.15, 0.09, Math.sin(angle) * 2.15);
    dummy.rotation.y = -angle + Math.PI / 2;
    dummy.updateMatrix();
    lamps.setMatrixAt(i, dummy.matrix);
    lamps.setColorAt(i, off);
  }
  group.add(lamps);
  // Service tower.
  const tower = new T.Group();
  group.add(tower);
  for (const x of [-0.32, 0.32]) for (const z of [-0.32, 0.32]) tower.add(add(new T.BoxGeometry(0.07, 4.6, 0.07), steel, 1.75 + x, 2.3, -0.9 + z));
  for (let y = 0.3; y < 4.6; y += 0.55) tower.add(add(new T.BoxGeometry(0.72, 0.05, 0.72), steel, 1.75, y, -0.9));
  const arms = [1.35, 2.75].map((y) => add(new T.BoxGeometry(1.25, 0.1, 0.16), steel, 1.12, y, -0.55));
  arms.forEach((arm) => { arm.rotation.y = 0.55; tower.add(arm); });
  const beacon = add(new T.SphereGeometry(0.1, 16, 12), new T.MeshBasicMaterial({ color: "#ff3b3b" }), 1.75, 4.75, -0.9);
  tower.add(beacon);
  // Domes and crystals make the asteroid look inhabited.
  const crystal = new T.MeshStandardMaterial({ color: theme.accent2, emissive: theme.accent2, emissiveIntensity: 0.9, roughness: 0.2, flatShading: true });
  for (let i = 0; i < 26; i++) {
    const angle = next() * TAU;
    const distance = 4.4 + next() * 4.5;
    const drop = Math.sqrt(225 - distance * distance) - 15;
    const c = add(new T.ConeGeometry(0.09 + next() * 0.16, 0.5 + next() * 1.3, 5), crystal, Math.cos(angle) * distance, drop, Math.sin(angle) * distance);
    c.rotation.set((next() - 0.5) * 0.9, next() * 3, (next() - 0.5) * 0.9);
  }
  for (const [x, z, r] of [[-5.2, -3.4, 1.05], [-4, -4.9, 0.6], [5.6, -4.4, 0.9]]) {
    const drop = Math.sqrt(225 - x * x - z * z) - 15.1;
    add(new T.SphereGeometry(r, 32, 16, 0, TAU, 0, Math.PI / 2), new T.MeshStandardMaterial({ color: "#d9e4ef", emissive: "#ffcf87", emissiveIntensity: 0.28, roughness: 0.25 }), x, drop, z);
    const door = add(new T.TorusGeometry(r * 1.02, 0.05, 8, 40), new T.MeshBasicMaterial({ color: on }), x, drop + 0.05, z);
    door.rotation.x = Math.PI / 2;
  }
  group.userData = {
    tower,
    setFuel(share) {
      for (let i = 0; i < count; i++) lamps.setColorAt(i, i < share * count ? on : off);
      lamps.instanceColor.needsUpdate = true;
    },
    openArms(open) { arms.forEach((arm) => { arm.rotation.y = 0.55 + open * 1.5; }); },
    update(t) { beacon.visible = t % 1.4 < 0.7; },
  };
  return group;
}

export function makeStation(theme) {
  const group = new T.Group();
  const spin = new T.Group();
  const white = new T.MeshStandardMaterial({ color: "#cdd6e2", roughness: 0.45, metalness: 0.35 });
  const dark = new T.MeshStandardMaterial({ color: "#2a3444", roughness: 0.5, metalness: 0.6 });
  const neonOne = new T.MeshBasicMaterial({ color: new T.Color(theme.accent).multiplyScalar(1.5) });
  const neonTwo = new T.MeshBasicMaterial({ color: new T.Color("#ff3d9a").multiplyScalar(1.5) });
  const torus = (r, tube, material, y) => {
    const mesh = new T.Mesh(new T.TorusGeometry(r, tube, 16, 120), material);
    mesh.rotation.x = Math.PI / 2;
    mesh.position.y = y;
    spin.add(mesh);
  };
  torus(11, 1.05, white, 0);
  torus(11, 0.09, neonOne, 1.08);
  torus(12.1, 0.09, neonTwo, 0);
  torus(7, 0.4, dark, 1.6);
  torus(7, 0.06, neonOne, 2.05);
  const windows = new T.InstancedMesh(new T.BoxGeometry(0.34, 0.26, 0.12), new T.MeshBasicMaterial({ color: "#ffd48a" }), 110);
  const dummy = new T.Object3D();
  for (let i = 0; i < 110; i++) {
    const angle = (i / 110) * TAU;
    dummy.position.set(Math.cos(angle) * 11.92, 0.52, Math.sin(angle) * 11.92);
    dummy.lookAt(0, 0.2, 0);
    dummy.scale.setScalar(i % 7 === 3 ? 0.01 : 1);
    dummy.updateMatrix();
    windows.setMatrixAt(i, dummy.matrix);
  }
  spin.add(windows);
  for (let i = 0; i < 4; i++) {
    const spoke = new T.Mesh(new T.CylinderGeometry(0.28, 0.28, 11, 12), white);
    spoke.rotation.set(0, (i * TAU) / 4, Math.PI / 2, "YXZ");
    spoke.position.set(Math.cos((i * TAU) / 4) * 5.5, 0, -Math.sin((i * TAU) / 4) * 5.5);
    spin.add(spoke);
  }
  group.add(spin);
  const core = [[1.9, 1.9, 4, white, 0], [2.4, 1.9, 0.7, dark, 2.3], [1.2, 2.4, 1.4, white, 3.3], [1.9, 0.7, 2.6, dark, -3.2]];
  for (const [top, bottom, height, material, y] of core) {
    const part = new T.Mesh(new T.CylinderGeometry(top, bottom, height, 32), material);
    part.position.y = y;
    group.add(part);
  }
  const mast = new T.Mesh(new T.CylinderGeometry(0.06, 0.12, 5, 8), dark);
  mast.position.y = 6.2;
  group.add(mast);
  const cells = new T.MeshStandardMaterial({ color: "#16336b", emissive: "#1c4fd0", emissiveIntensity: 0.35, roughness: 0.3, metalness: 0.7 });
  for (const side of [-1, 1]) for (const row of [0, 1]) {
    const panel = new T.Mesh(new T.BoxGeometry(5.4, 0.07, 2), cells);
    panel.position.set(side * 5.2, -4.4 - row * 0.02, row * 2.3 - 1.15);
    group.add(panel);
  }
  const sign = makeLabel("ARCADE", { size: 4, color: "#ffffff" });
  sign.position.set(0, 10.4, 0);
  sign.material.color = new T.Color("#ff8cc6").multiplyScalar(1.6);
  group.add(sign);
  const taxis = Array.from({ length: 9 }, (_, i) => {
    const taxi = new T.Mesh(new T.OctahedronGeometry(0.28), i % 2 ? neonOne : neonTwo);
    group.add(taxi);
    return taxi;
  });
  group.userData.update = (t) => {
    spin.rotation.y = t * 0.12;
    sign.material.opacity = Math.sin(t * 31) * Math.sin(t * 2.3) > 0.93 ? 0.35 : 1;
    taxis.forEach((taxi, i) => {
      const angle = t * (0.25 + (i % 4) * 0.07) * (i % 2 ? 1 : -1) + i * 1.7;
      taxi.position.set(Math.cos(angle) * (14 + (i % 3) * 2.2), Math.sin(angle * 2 + i) * 3.5, Math.sin(angle) * (14 + (i % 3) * 2.2));
    });
  };
  return group;
}

export function makeBlackHole(theme, octaves) {
  const group = new T.Group();
  const time = { value: 0 };
  group.add(new T.Mesh(new T.SphereGeometry(5, 64, 48), new T.MeshBasicMaterial({ color: "#000000" })));
  const disk = (inner, outer, strength) => new T.Mesh(new T.RingGeometry(inner, outer, 160, 1), glow(
    { defines: { OCTAVES: octaves }, vertexShader: S.simpleVertex, fragmentShader: S.diskFragment, side: T.DoubleSide },
    { hot: { value: new T.Color("#ffb055") }, cool: { value: new T.Color(theme.accent2) }, time, inner: { value: inner }, outer: { value: outer }, strength: { value: strength } },
  ));
  const flat = disk(6.4, 17, 0.95);
  flat.rotation.x = -Math.PI / 2 + 0.05;
  // Light from the far side is bent over the top, so this ring always faces the visitor.
  const lens = disk(5.05, 8.2, 0.75);
  group.add(flat, lens);
  group.userData.update = (t, camera) => {
    time.value = t;
    lens.quaternion.copy(camera.quaternion);
  };
  return group;
}

const GATES = ["GitHub", "Jenkins", "GHCR", "Traefik"];
const STATUS = { idle: "#5b7089", busy: "#ffc84a", good: "#3dff9a", bad: "#ff4056" };

export function makePipeline(theme, planetFor) {
  const group = new T.Group();
  const xs = [-18, -9, 0, 9];
  const gates = xs.map((x, i) => {
    const gate = new T.Group();
    gate.position.x = x;
    const frame = new T.Mesh(new T.TorusGeometry(2.6, 0.26, 16, 6), new T.MeshStandardMaterial({ color: "#39465a", metalness: 0.7, roughness: 0.4 }));
    const neon = new T.Mesh(new T.TorusGeometry(2.28, 0.09, 12, 6), new T.MeshBasicMaterial({ color: STATUS.idle }));
    frame.rotation.y = neon.rotation.y = Math.PI / 2;
    const label = makeLabel(GATES[i], { size: 1.05 });
    label.position.y = 3.9;
    gate.rotation.y = -0.55;
    gate.add(frame, neon, label);
    group.add(gate);
    return neon;
  });
  const track = new T.Mesh(new T.CylinderGeometry(0.035, 0.035, 45, 8), new T.MeshBasicMaterial({ color: theme.accent2 }));
  track.rotation.z = Math.PI / 2;
  track.position.x = -3;
  group.add(track);
  const commit = new T.Group();
  const cube = new T.Mesh(new T.BoxGeometry(1.15, 1.15, 1.15), new T.MeshStandardMaterial({ color: theme.accent, emissive: theme.accent, emissiveIntensity: 0.55, roughness: 0.2 }));
  const cage = new T.Mesh(new T.OctahedronGeometry(1.35), new T.MeshBasicMaterial({ color: theme.accent, wireframe: true }));
  commit.add(cube, cage);
  group.add(commit);
  const world = planetFor(2.3);
  world.position.x = 18.5;
  const worldLabel = makeLabel("Preview", { size: 1.05 });
  worldLabel.position.set(18.5, 3.9, 0);
  group.add(world, worldLabel);
  let from = -24;
  let to = -24;
  let progress = 1;
  let duration = 1;
  let size = 0;
  let worldGoal = 1;
  let worldSize = 1;
  const api = {
    reset() { from = to = -24; progress = 1; size = 0; gates.forEach((_, i) => api.gate(i, "idle")); },
    gate(index, status) { gates[index].material.color.set(STATUS[status]).multiplyScalar(status === "idle" ? 1 : 1.6); },
    move(target, seconds) { from = commit.position.x; to = target; progress = 0; duration = seconds; size = 1; },
    hideCommit() { size = 0; },
    preview(show) { worldGoal = show ? 1 : 0; },
    stops: [-21.5, ...xs, 14.5],
    where: () => commit.position.clone().add(group.position),
    world: () => world.position.clone().add(group.position),
    update(t, dt) {
      progress = Math.min(1, progress + dt / duration);
      const eased = progress * progress * (3 - 2 * progress);
      commit.position.set(from + (to - from) * eased, Math.sin(t * 2) * 0.12, 0);
      cube.rotation.set(t * 0.9, t * 1.2, 0);
      cage.rotation.set(-t * 0.5, t * 0.7, 0);
      commit.scale.setScalar(T.MathUtils.damp(commit.scale.x, size, 9, dt) || 0.0001);
      worldSize = T.MathUtils.damp(worldSize, worldGoal, 4, dt);
      world.scale.setScalar(Math.max(0.0001, worldSize));
      worldLabel.material.opacity = worldSize;
      world.userData.update(t);
    },
  };
  group.userData = api;
  api.reset();
  return group;
}

// One pool of additive particles for flames, sparks and fireworks.
export class Particles {
  constructor(count, scale) {
    this.count = count;
    this.next = 0;
    this.velocity = new Float32Array(count * 3);
    this.life = new Float32Array(count);
    this.span = new Float32Array(count).fill(1);
    this.drag = new Float32Array(count);
    this.size = new Float32Array(count);
    const geometry = new T.BufferGeometry();
    this.position = new T.BufferAttribute(new Float32Array(count * 3), 3).setUsage(T.DynamicDrawUsage);
    this.color = new T.BufferAttribute(new Float32Array(count * 3), 3).setUsage(T.DynamicDrawUsage);
    this.look = new T.BufferAttribute(new Float32Array(count * 2), 2).setUsage(T.DynamicDrawUsage);
    geometry.setAttribute("position", this.position);
    geometry.setAttribute("color", this.color);
    geometry.setAttribute("look", this.look);
    this.points = new T.Points(geometry, glow({
      vertexColors: true,
      vertexShader: `attribute vec2 look; varying vec3 vColor; varying float vAlpha; uniform float scale;
        void main() { vColor = color; vAlpha = look.y; vec4 p = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = min(90.0, look.x * scale / -p.z); gl_Position = projectionMatrix * p; }`,
      fragmentShader: `varying vec3 vColor; varying float vAlpha;
        void main() { float d = length(gl_PointCoord - .5) * 2.0; gl_FragColor = vec4(vColor, pow(max(0.0, 1.0 - d), 1.7) * vAlpha); }`,
    }, { scale }));
    this.points.frustumCulled = false;
  }

  emit(at, velocity, color, size, life, drag = 0) {
    const i = this.next;
    this.next = (i + 1) % this.count;
    this.position.setXYZ(i, at.x, at.y, at.z);
    this.velocity.set([velocity.x, velocity.y, velocity.z], i * 3);
    this.color.setXYZ(i, color.r, color.g, color.b);
    this.size[i] = size;
    this.life[i] = this.span[i] = life;
    this.drag[i] = drag;
  }

  burst(at, colors, count, speed, size = 0.5, life = 1.5) {
    const v = new T.Vector3();
    for (let i = 0; i < count; i++) {
      v.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(speed * (0.35 + Math.random() * 0.65));
      this.emit(at, v, colors[i % colors.length], size * (0.5 + Math.random()), life * (0.5 + Math.random() * 0.7), 1.4);
    }
  }

  update(dt) {
    const p = this.position.array;
    for (let i = 0; i < this.count; i++) {
      if (this.life[i] <= 0) continue;
      this.life[i] -= dt;
      const slow = Math.exp(-this.drag[i] * dt);
      for (let k = i * 3; k < i * 3 + 3; k++) {
        this.velocity[k] *= slow;
        p[k] += this.velocity[k] * dt;
      }
      const share = Math.max(0, this.life[i] / this.span[i]);
      this.look.setXY(i, share > 0 ? this.size[i] * (1.5 - share * 0.5) : 0, share);
    }
    this.position.needsUpdate = this.color.needsUpdate = this.look.needsUpdate = true;
  }
}

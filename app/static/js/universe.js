// The 3D world behind every page. Pages are places; opening one flies the camera there.
import * as T from "../vendor/three.js";
import * as S from "./shaders.js";
import { FLAMES, Particles, SUN, glow, makeBlackHole, makeLabel, makePad, makePipeline, makePlanet, makeRocket, makeStation, portion, random } from "./models.js";

const TAU = Math.PI * 2;
const vec = (x, y, z) => new T.Vector3(x, y, z);
const PLANET = vec(17, 8, -66);
const PLANET_RADIUS = 19;
const STATION = vec(-120, 22, -40);
const HOLE = vec(120, -34, -130);
const PIPELINE = vec(0, -95, -70);
const DEEP = vec(0, 500, 0);
export const COUNTDOWN = 3;
const LIFTOFF = 4.5;
const WARP = 3;
export const ARRIVAL = COUNTDOWN + LIFTOFF + WARP;

// shift: how far the subject moves from the middle of the screen, [wide, tall].
// back: how much further away the camera stays on a tall screen.
const PLACES = {
  home: { at: vec(-0.6, 2.7, 10.8), look: vec(0, 2.5, 0), fov: 46, shift: [[0.17, 0.02], [0, 0.23]], back: 1.3 },
  hangar: { at: vec(0.5, 2.5, 6.2), look: vec(0, 1.8, 0), fov: 44, shift: [[0.2, 0.02], [0, 0.23]], back: 1.6 },
  arcade: { at: STATION.clone().add(vec(6, 9, 37)), look: STATION.clone().add(vec(0, 2, 0)), fov: 48, shift: [[0.2, 0], [0, 0.25]], back: 1.85 },
  quiz: { at: HOLE.clone().add(vec(-4, 6.5, 33)), look: HOLE.clone(), fov: 50, shift: [[0.2, 0], [0, 0.24]], back: 1.5 },
  pipeline: { at: PIPELINE.clone().add(vec(0, 6, 45)), look: PIPELINE.clone().add(vec(0, 0.5, 0)), fov: 46, shift: [[0, 0.16], [0, 0.25]], back: 2.5 },
};

export function createUniverse(canvas, boot, sound) {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const small = Math.min(innerWidth, innerHeight) < 700;
  const renderer = new T.WebGLRenderer({ canvas, antialias: small, powerPreference: "high-performance" });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(46, 1, 0.1, 900);
  const octaves = small ? 4 : 5;
  const theme = boot.colors;
  const accent = new T.Color(theme.accent);
  const accent2 = new T.Color(theme.accent2);
  const pointScale = { value: 600 };
  let ratio = Math.min(devicePixelRatio || 1, small ? 1.4 : 1.75);
  let composer = null;
  let width = 1;
  let height = 1;
  let place = "home";
  let flight = null;
  let clock = 0;
  let last = performance.now();
  let launchedAt = null;
  let arrived = false;
  let stage = null;
  let shake = 0;
  let fuelGoal = 0;
  let fuelShown = 0;
  let thrust = 0;
  let flame = FLAMES.fire.colors.map((c) => new T.Color(c));
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  const view = { at: PLACES.home.at.clone(), look: PLACES.home.look.clone(), fov: 46, shift: [0, 0] };

  // The sky is expensive, so it is drawn once into a cube map.
  {
    const sky = new T.Scene();
    sky.add(new T.Mesh(new T.SphereGeometry(10, 48, 32), new T.ShaderMaterial({
      defines: { OCTAVES: 5 }, side: T.BackSide, vertexShader: S.simpleVertex, fragmentShader: S.skyFragment,
      uniforms: { base: { value: new T.Color(theme.bg) }, one: { value: accent2 }, two: { value: new T.Color("#e0208f").lerp(accent, 0.12) } },
    })));
    const target = new T.WebGLCubeRenderTarget(small ? 512 : 1024, { type: T.HalfFloatType });
    new T.CubeCamera(0.1, 100, target).update(renderer, sky);
    scene.background = target.texture;
    scene.environment = target.texture;
    scene.environmentIntensity = 1;
  }

  const sun = new T.DirectionalLight("#fff2de", 2.5);
  sun.position.copy(SUN);
  const padLight = new T.PointLight(theme.accent, 26, 14);
  padLight.position.set(-2.4, 1, 2.6);
  const fire = new T.PointLight("#ff8a3a", 0, 24);
  scene.add(sun, new T.HemisphereLight("#9fc3ff", "#231a35", 0.55), padLight, fire);

  const planet = makePlanet(boot.planet, PLANET_RADIUS, octaves);
  planet.position.copy(PLANET);
  const pad = makePad(theme);
  const rocket = makeRocket(theme);
  const station = makeStation(theme);
  station.position.copy(STATION);
  const hole = makeBlackHole(theme, octaves);
  hole.position.copy(HOLE);
  const pipeline = makePipeline(theme, (radius) => makePlanet({ ...boot.planet, moons: 1 }, radius, 4));
  pipeline.position.copy(PIPELINE);
  const particles = new Particles(small ? 900 : 1800, pointScale);
  scene.add(planet, pad, rocket, station, hole, pipeline, particles.points);

  // Round stars, always equally far away.
  const stars = (() => {
    const next = random(9);
    const count = small ? 1500 : 3200;
    const position = new Float32Array(count * 3);
    const look = new Float32Array(count * 2);
    const at = vec(0, 0, 0);
    for (let i = 0; i < count; i++) {
      at.set(next() - 0.5, next() - 0.5, next() - 0.5).normalize().multiplyScalar(420);
      position.set([at.x, at.y, at.z], i * 3);
      look.set([1.6 + next() ** 7 * 7, next() * TAU], i * 2);
    }
    const geometry = new T.BufferGeometry().setAttribute("position", new T.BufferAttribute(position, 3)).setAttribute("look", new T.BufferAttribute(look, 2));
    const points = new T.Points(geometry, glow({
      vertexShader: `attribute vec2 look; varying float vShine; uniform float time, ratio;
        void main() { vShine = .65 + .35 * sin(time * 1.3 + look.y); gl_PointSize = look.x * ratio * 1.5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `varying float vShine;
        void main() { float d = length(gl_PointCoord - .5) * 2.0; gl_FragColor = vec4(vec3(.86, .92, 1.0), pow(max(0.0, 1.0 - d), 2.2) * vShine); }`,
    }, { time: { value: 0 }, ratio: { value: 1 } }));
    points.frustumCulled = false;
    scene.add(points);
    return points;
  })();

  // Loose rocks give the camera flights a sense of speed.
  {
    const next = random(5);
    const rocks = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), new T.MeshStandardMaterial({ color: "#6d7488", roughness: 1, flatShading: true }), 170);
    const dummy = new T.Object3D();
    for (let i = 0; i < 170; i++) {
      do dummy.position.set((next() - 0.5) * 300, (next() - 0.5) * 170 - 20, -next() * 190 + 30);
      while (Object.values(PLACES).some((p) => dummy.position.distanceTo(p.at) < 26 || dummy.position.distanceTo(p.look) < 24)
        || dummy.position.distanceTo(PLANET) < 32 || (Math.abs(dummy.position.x) < 30 && dummy.position.z > -45 && Math.abs(dummy.position.y) < 25)
        || (Math.abs(dummy.position.x) < 45 && Math.abs(dummy.position.y - PIPELINE.y) < 28));
      dummy.rotation.set(next() * 6, next() * 6, next() * 6);
      const size = 0.25 + next() ** 4 * 2.6;
      dummy.scale.set(size, size * (0.65 + next() * 0.4), size * (0.7 + next() * 0.4));
      dummy.updateMatrix();
      rocks.setMatrixAt(i, dummy.matrix);
    }
    scene.add(rocks);
  }

  // Streaks for the jump to light speed; they surround the camera.
  const streaks = (() => {
    const next = random(3);
    const points = [];
    for (let i = 0; i < 700; i++) {
      const angle = next() * TAU;
      const r = 3 + next() * 26;
      const z = -next() * 200;
      points.push(Math.cos(angle) * r, Math.sin(angle) * r, z, Math.cos(angle) * r, Math.sin(angle) * r, z - 9 - next() * 14);
    }
    const geometry = new T.BufferGeometry().setAttribute("position", new T.BufferAttribute(new Float32Array(points), 3));
    const lines = new T.LineSegments(geometry, new T.LineBasicMaterial({ color: accent.clone().lerp(new T.Color("#ffffff"), 0.5), transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false }));
    lines.frustumCulled = false;
    lines.visible = false;
    scene.add(lines);
    return lines;
  })();

  // Every crew member that is online flies a small drone around the rocket.
  const drones = [];
  function setCrew(names) {
    if (names.join() === drones.map((d) => d.name).join()) return;
    for (const drone of drones.splice(0)) {
      drone.group.removeFromParent();
      drone.label.material.map.dispose();
      drone.label.material.dispose();
    }
    names.forEach((name, i) => {
      const hue = [...name].reduce((sum, c) => sum * 31 + c.charCodeAt(0), 7) % 360;
      const color = new T.Color(`hsl(${hue}, 90%, 65%)`);
      const group = new T.Group();
      const body = new T.Mesh(droneShape, new T.MeshBasicMaterial({ color: color.clone().multiplyScalar(1.5) }));
      const label = makeLabel(name, { size: 0.24, weight: 600 });
      label.position.y = 0.32;
      group.add(body, label);
      scene.add(group);
      drones.push({ name, color, group, label, angle: i * 2.399, radius: 2.9 + (i % 4) * 0.42, height: 1.1 + ((i * 0.83) % 3.1) });
    });
  }
  const droneShape = new T.OctahedronGeometry(0.11);

  function resize() {
    // The canvas ignores the address bar of a phone, so scrolling does not resize the scene.
    width = canvas.clientWidth || innerWidth;
    height = canvas.clientHeight || innerHeight;
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    pointScale.value = height * ratio * 0.9;
    if (composer) {
      composer.setPixelRatio(ratio);
      composer.setSize(width, height);
    }
  }

  function setBloom(on) {
    composer = null;
    if (on) {
      composer = new T.EffectComposer(renderer, new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, samples: 4 }));
      composer.addPass(new T.RenderPass(scene, camera));
      composer.addPass(new T.UnrealBloomPass(new T.Vector2(256, 256), 0.3, 0.6, 1));
      composer.addPass(new T.OutputPass());
    }
    resize();
  }

  const wide = () => width > height && (width > 900 || height <= 500);
  function targetOf(name) {
    const p = PLACES[name];
    return { at: p.look.clone().lerp(p.at, wide() ? 1 : p.back), look: p.look, fov: p.fov, shift: p.shift[wide() ? 0 : 1] };
  }

  function go(name, instant = calm) {
    if (place === "hangar" && launchedAt === null) rocket.rotation.y = 0;
    place = name;
    const to = targetOf(name);
    if (instant) {
      Object.assign(view, { at: to.at.clone(), look: to.look.clone(), fov: to.fov, shift: [...to.shift] });
      flight = null;
      return;
    }
    const from = { at: view.at.clone(), look: view.look.clone(), fov: view.fov, shift: [...view.shift] };
    const distance = from.at.distanceTo(to.at);
    const middle = from.at.clone().lerp(to.at, 0.5).add(vec(0, distance * 0.12, distance * 0.22));
    flight = { from, to, t: 0, seconds: Math.min(2.6, 1.1 + distance / 80), curve: new T.CatmullRomCurve3([from.at, middle, to.at]), rush: Math.min(38, distance * 0.35) };
    if (distance > 30) sound.whoosh();
  }

  function moveCamera(dt) {
    if (flight) {
      flight.t = Math.min(1, flight.t + dt / flight.seconds);
      const e = flight.t < 0.5 ? 4 * flight.t ** 3 : 1 - (2 - 2 * flight.t) ** 3 / 2;
      flight.curve.getPoint(e, view.at);
      view.look.lerpVectors(flight.from.look, flight.to.look, Math.min(1, e * 1.15));
      view.fov = T.MathUtils.lerp(flight.from.fov, flight.to.fov, e) + Math.sin(e * Math.PI) * flight.rush;
      view.shift = flight.from.shift.map((s, i) => T.MathUtils.lerp(s, flight.to.shift[i], e));
      if (flight.t === 1) flight = null;
    }
    pointer.sx = T.MathUtils.damp(pointer.sx, pointer.x, 3, dt);
    pointer.sy = T.MathUtils.damp(pointer.sy, pointer.y, 3, dt);
    camera.position.copy(view.at);
    if (!calm && !flight) {
      const reach = view.at.distanceTo(view.look) * 0.05;
      camera.position.x += (Math.sin(clock * 0.23) * 0.5 - pointer.sx) * reach;
      camera.position.y += (Math.sin(clock * 0.31) * 0.3 + pointer.sy * 0.6) * reach;
    }
    camera.lookAt(view.look);
    camera.fov = view.fov;
  }

  const spray = vec(0, 0, 0);
  const speed = vec(0, 0, 0);
  let tick = 0;
  function exhaust(amount, scale = 1, power = 1) {
    const down = vec(0, -1, 0).applyQuaternion(rocket.quaternion);
    for (let n = portion(amount * 20, tick); n > 0; n--) {
      spray.copy(rocket.position).addScaledVector(down, -0.1 * scale);
      spray.x += (Math.random() - 0.5) * 0.24 * scale;
      spray.z += (Math.random() - 0.5) * 0.24 * scale;
      speed.copy(down).multiplyScalar((5 + Math.random() * 5) * scale * power);
      speed.x += (Math.random() - 0.5) * 1.6 * scale;
      speed.z += (Math.random() - 0.5) * 1.6 * scale;
      particles.emit(spray, speed, flame[Math.floor(Math.random() * 3)], (0.5 + Math.random() * 0.5) * scale, 0.25 + Math.random() * 0.4);
    }
  }

  function steam(amount) {
    const grey = new T.Color("#7f8da0");
    for (let n = portion(amount * 20, tick); n > 0; n--) {
      const angle = Math.random() * TAU;
      spray.set(Math.cos(angle) * 0.8, 0.1, Math.sin(angle) * 0.8);
      speed.set(Math.cos(angle) * (3 + Math.random() * 5), 0.4 + Math.random(), Math.sin(angle) * (3 + Math.random() * 5));
      particles.emit(spray, speed, grey, 1.1 + Math.random(), 1 + Math.random(), 1.5);
    }
  }

  function parkRocket() {
    launchedAt = null;
    rocket.position.set(0, 0.16, 0);
    rocket.rotation.set(0, 0, 0);
    rocket.scale.setScalar(1);
    streaks.visible = false;
    pad.userData.openArms(0);
    fire.intensity = 0;
    fuelShown = 0;
  }

  // The film of a launch, as a function of the time since the tank was full.
  function film(t, dt) {
    const own = place === "home" && !flight;
    const shot = t < COUNTDOWN ? "countdown" : t < COUNTDOWN + LIFTOFF ? "liftoff" : t < ARRIVAL ? "warp" : "arrival";
    if (shot !== stage) {
      stage = shot;
      if (shot === "liftoff") shake = 1;
      if (shot === "arrival" && own) sound.arrive();
    }
    let fov = 46;
    const at = vec(0, 0, 0);
    const look = vec(0, 0, 0);
    if (shot === "countdown") {
      const e = T.MathUtils.smoothstep(t, 0, 1.6);
      pad.userData.openArms(T.MathUtils.smoothstep(t, 1, 2.4));
      rocket.position.set((Math.random() - 0.5) * 0.02 * t, 0.16, 0);
      if (t > 1.8) { exhaust(3, 1, 0.5); steam(2); }
      at.copy(targetOf("home").at).lerp(vec(-3.4, 0.7, 6.4), e);
      look.set(0, 2.3, 0);
      fov = 46 + e * 12;
      fire.position.set(0, 0.6, 0);
      fire.intensity = t > 1.8 ? 60 : 0;
    } else if (shot === "liftoff") {
      const s = t - COUNTDOWN;
      const y = 0.16 + 1.1 * s ** 2.5;
      rocket.position.set(0, y, 0);
      rocket.rotation.y = s * 0.5;
      exhaust(small ? 7 : 14, 1.15);
      if (s < 1.6) steam(5);
      fire.position.set(0, y - 0.6, 0);
      fire.intensity = 120;
      at.set(-3.4 - s * 1.1, 0.7 + y * 0.62, 6.4 + s * 1.9);
      look.set(0, y + 1.6, 0);
      fov = 58;
      shake = Math.max(shake, 0.7 - s * 0.12);
    } else if (shot === "warp") {
      const s = (t - COUNTDOWN - LIFTOFF) / WARP;
      rocket.position.copy(DEEP).add(vec(Math.sin(t * 3) * 0.3, Math.cos(t * 2.3) * 0.2, -8 - s * 6));
      rocket.rotation.set(-Math.PI / 2, t * 1.4, 0, "YXZ");
      exhaust(small ? 8 : 16, 1, 3.4);
      at.copy(DEEP).add(vec(0, 1.4, 4));
      look.copy(DEEP).add(vec(0, 0, -30));
      streaks.visible = own;
      streaks.position.copy(DEEP).add(vec(0, 0, ((t * 190) % 200) - 40));
      streaks.scale.z = 1 + s * 2.5;
      streaks.material.opacity = Math.min(1, s * 3);
      fov = 60 + s * 55;
      shake = Math.max(shake, 0.25 + s * 0.35);
      fire.intensity = 0;
    } else {
      const s = t - ARRIVAL;
      streaks.visible = false;
      const angle = -0.7 + s * 0.24;
      const orbit = PLANET_RADIUS * 1.24;
      const eye = vec(Math.sin(angle), 0.24, Math.cos(angle)).multiplyScalar(orbit).add(PLANET);
      const ahead = vec(Math.sin(angle + 0.02), 0.24, Math.cos(angle + 0.02)).multiplyScalar(orbit).add(PLANET);
      rocket.position.copy(eye);
      rocket.quaternion.setFromUnitVectors(vec(0, 1, 0), ahead.clone().sub(eye).normalize());
      exhaust(4, 1, 1);
      at.copy(vec(Math.sin(angle - 0.34), 0.36, Math.cos(angle - 0.34)).multiplyScalar(PLANET_RADIUS * 1.62 - s * 0.35).add(PLANET));
      look.copy(eye).lerp(PLANET, 0.22);
      fov = 58;
      if (!arrived) { arrived = true; if (own) api.onArrive(); }
      if (Math.random() < dt * 5) {
        const spot = vec(Math.random() - 0.5, Math.random() * 0.7, Math.random() - 0.5).multiplyScalar(11).add(eye);
        particles.burst(spot, [accent, new T.Color("#ff4d9a"), new T.Color("#ffd24a"), new T.Color("#ffffff")], 60, 8, 0.6, 1.5);
      }
    }
    if (!own) return;
    camera.position.copy(at);
    camera.lookAt(look);
    camera.fov = fov;
    view.shift = [0, 0];
  }

  function applyLens() {
    if (shake > 0.01 && !calm) {
      camera.position.x += (Math.random() - 0.5) * shake * 0.12;
      camera.position.y += (Math.random() - 0.5) * shake * 0.12;
    }
    const [sx, sy] = view.shift;
    camera.setViewOffset(width, height, -sx * width, sy * height, width, height);
    camera.updateProjectionMatrix();
  }

  function update(dt) {
    clock += dt;
    tick = dt;
    shake *= Math.exp(-3 * dt);
    thrust = Math.max(0, thrust - dt * 1.8);
    fuelShown = T.MathUtils.damp(fuelShown, fuelGoal, 6, dt);
    rocket.userData.setFuel(fuelShown);
    pad.userData.setFuel(fuelShown);
    pad.userData.update(clock);
    planet.userData.update(clock);
    if (place === "arcade" || flight) station.userData.update(clock);
    if (place === "pipeline" || flight) pipeline.userData.update(clock, dt);
    for (const d of drones) {
      const angle = d.angle + clock * 0.16;
      d.group.position.set(Math.cos(angle) * d.radius * (wide() ? 0.74 : 0.62), d.height + Math.sin(clock * 0.9 + d.angle) * 0.18, Math.sin(angle) * d.radius);
      d.group.visible = place !== "hangar" && launchedAt === null;
      d.group.children[0].rotation.y = clock * 2;
    }
    moveCamera(dt);
    pad.userData.tower.visible = place !== "hangar";
    if (place === "hangar" && launchedAt === null) rocket.rotation.y = calm ? 0.4 : clock * 0.6;
    if (launchedAt !== null) film((performance.now() - launchedAt) / 1000, dt);
    else if (thrust > 0.05 && place === "home") {
      exhaust(2, 0.6, 0.35);
      rocket.position.x = calm ? 0 : (Math.random() - 0.5) * 0.015 * thrust;
    }
    hole.userData.update(clock, camera);
    particles.update(dt);
    applyLens();
    stars.position.copy(camera.position);
    stars.material.uniforms.time.value = clock;
    stars.material.uniforms.ratio.value = ratio;
  }

  let game = null;
  let slow = 0;
  let judged = 0;
  let before = Infinity;
  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden || api.paused) { last = now; return; }
    // The first frame can carry a time from before this script started.
    const real = Math.max(0, (now - last) / 1000);
    last = now;
    const dt = Math.min(0.05, real);
    // Weak devices get fewer pixels first and lose the glow after that.
    // Phones are watched all the time, because they slow down when they get warm.
    if (!api.locked && real < 0.5 && (small || judged < 400)) {
      judged++;
      slow = slow * 0.95 + real * 0.05;
      if (judged > 50 && slow > (small ? 0.024 : 0.03)) {
        // No gain from fewer pixels means that the browser itself limits the speed.
        const helps = slow < before * 0.92;
        if (composer) setBloom(false);
        else if (helps && ratio > 0.8) { before = slow; ratio *= 0.75; resize(); }
        else {
          if (!helps) { ratio /= 0.75; resize(); }
          api.locked = true;
        }
        judged = 0;
        slow = 0;
      }
    }
    if (game) {
      game.update(dt);
      renderer.render(game.scene, game.camera);
      return;
    }
    update(dt);
    if (composer) composer.render();
    else renderer.render(scene, camera);
  }

  const api = {
    paused: false,
    locked: false,
    onArrive: () => {},
    pipeline: pipeline.userData,
    go,
    setCrew,
    paint(livery, trail) {
      rocket.userData.paint(livery);
      flame = FLAMES[trail].colors.map((c) => new T.Color(c));
      if (place === "hangar") { thrust = 1; particles.burst(vec(0, 1.8, 0), flame, 50, 5, 0.35, 0.9); }
    },
    setFuel(share) {
      const added = Math.round((share - fuelGoal) * 60);
      fuelGoal = share;
      if (added <= 0 || launchedAt !== null || !drones.length) return;
      thrust = 1;
      for (let i = 0; i < Math.min(16, added * 2); i++) {
        const drone = drones[Math.floor(Math.random() * drones.length)];
        spray.copy(drone.group.position);
        speed.set(0, 1.3, 0).sub(spray).multiplyScalar(1.6);
        particles.emit(spray, speed, drone.color, 0.45, 0.62);
      }
    },
    launch(secondsAgo) {
      launchedAt = performance.now() - secondsAgo * 1000;
      arrived = secondsAgo > ARRIVAL;
      stage = null;
    },
    land() {
      const own = place === "home" && launchedAt !== null;
      parkRocket();
      if (own) go("home", true);
    },
    burstAt(spot, colors, count = 120, power = 9) {
      particles.burst(spot, colors.map((c) => new T.Color(c)), count, power, 0.7, 1.4);
      shake = 1;
    },
    play(next) { game = next; },
    renderer,
    setBloom,
    step: (seconds) => { for (let t = 0; t < seconds; t += 0.05) update(0.05); },
    size: () => ({ width, height }),
  };

  addEventListener("resize", () => { resize(); if (!flight) go(place, true); if (game) game.resize(width, height); });
  addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch") return;
    pointer.x = event.clientX / width - 0.5;
    pointer.y = event.clientY / height - 0.5;
  });
  setBloom(!small);
  parkRocket();
  go("home", true);
  if (!calm) {
    // Opening shot: come in from deep space.
    view.at.set(-46, 34, 120);
    view.fov = 75;
    go("home");
  }
  requestAnimationFrame(frame);
  return api;
}

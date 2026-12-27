// The launch scene: stars, the planet of this commit and the rocket.
const Scene = (() => {
  const canvas = document.getElementById("scene");
  const ctx = canvas.getContext("2d");
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const TAU = Math.PI * 2;
  const COUNTDOWN = 3;
  const FLIGHT = 4.5;

  let boot;
  let width = 0;
  let height = 0;
  let layout = {};
  let stars = [];
  let sphere;
  let fuelShown = 0;
  let fuelGoal = 0;
  let thrust = 0;
  let launchStart = null;
  let arrived = false;
  let drops = [];
  let confetti = [];
  let lastFrame = 0;

  function randomFrom(seed) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hsl(h, s, l) {
    h = ((h % 360) + 360) % 360;
    const a = s * Math.min(l, 1 - l);
    const channel = (n) => {
      const k = (n + h / 30) % 12;
      return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
    };
    return [channel(0), channel(8), channel(4)];
  }

  // Colour per surface height (0..1) for every kind of planet.
  const SURFACES = {
    ocean: (n, h) => (n < 0.56 ? hsl(200 + h / 18, 0.75, 0.2 + n * 0.45) : n < 0.59 ? hsl(45, 0.5, 0.65) : hsl(95 + h / 9, 0.4, 0.62 - n * 0.4)),
    lava: (n, h) => (n > 0.44 && n < 0.52 ? hsl(18 + h / 20, 1, 0.55) : hsl(350 + h / 18, 0.35, 0.08 + n * 0.28)),
    ice: (n, h) => (n > 0.47 && n < 0.51 ? hsl(205, 0.7, 0.45) : hsl(185 + h / 12, 0.45, 0.6 + n * 0.35)),
    gas: (n, h, lat) => hsl(h + Math.sin(lat * 16 + n * 7) * 26, 0.6, 0.5 + Math.sin(lat * 23 + n * 9) * 0.16),
    jungle: (n, h) => (n < 0.42 ? hsl(175 + h / 20, 0.6, 0.28) : hsl(90 + h / 7, 0.55, 0.16 + n * 0.42)),
    desert: (n, h) => hsl(18 + h / 14, 0.55, 0.28 + n * 0.45 + Math.sin(n * 40) * 0.03),
  };

  function buildTexture(planet) {
    const w = 1024;
    const h = 512;
    const random = randomFrom(planet.seed);
    const grids = [4, 8, 16, 32, 64].map((size) => ({
      size,
      values: Float32Array.from({ length: size * (size / 2 + 2) }, random),
    }));
    const noise = (u, v) => {
      let total = 0;
      let weight = 0.5;
      let sum = 0;
      for (const { size, values } of grids) {
        const x = u * size;
        const y = v * (size / 2);
        const x0 = Math.floor(x);
        const y0 = Math.floor(y);
        const fx = (x - x0) ** 2 * (3 - 2 * (x - x0));
        const fy = (y - y0) ** 2 * (3 - 2 * (y - y0));
        const at = (i, j) => values[j * size + (i % size)];
        const top = at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx;
        const low = at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx;
        total += (top * (1 - fy) + low * fy) * weight;
        sum += weight;
        weight *= 0.55;
      }
      return total / sum;
    };
    const pixels = new Uint8ClampedArray(w * h * 3);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const lat = (y / h) * Math.PI;
        const n = Math.min(1, Math.max(0, (noise(x / w, y / h) - 0.5) * 1.7 + 0.5));
        pixels.set(SURFACES[planet.kind](n, planet.hue, lat), (y * w + x) * 3);
      }
    }
    return { w, h, pixels };
  }

  function buildSphere(planet, size) {
    const texture = buildTexture(planet);
    const surface = document.createElement("canvas");
    surface.width = surface.height = size;
    const context = surface.getContext("2d");
    const image = context.createImageData(size, size);
    const spots = [];
    const r = size / 2;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const dx = (x + 0.5 - r) / r;
        const dy = (y + 0.5 - r) / r;
        const d = dx * dx + dy * dy;
        if (d >= 1) continue;
        const dz = Math.sqrt(1 - d);
        // Light from the upper left.
        const light = Math.max(0.07, dx * -0.55 + dy * -0.45 + dz * 0.7);
        const u = Math.atan2(dx, dz) / TAU;
        const row = Math.min(texture.h - 1, Math.floor((Math.acos(-dy) / Math.PI) * texture.h));
        spots.push({ to: (y * size + x) * 4, row: row * texture.w, u: u * texture.w, light, alpha: Math.min(255, (1 - Math.sqrt(d)) * r * 255) });
      }
    }
    return {
      surface,
      paint(turn) {
        const offset = turn * texture.w;
        const mask = texture.w - 1;
        for (const s of spots) {
          const from = (s.row + ((s.u + offset) & mask)) * 3;
          image.data[s.to] = texture.pixels[from] * s.light;
          image.data[s.to + 1] = texture.pixels[from + 1] * s.light;
          image.data[s.to + 2] = texture.pixels[from + 2] * s.light;
          image.data[s.to + 3] = s.alpha;
        }
        context.putImageData(image, 0, 0);
      },
    };
  }

  function resize() {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const wide = width > 820;
    layout = wide
      ? { px: width * 0.76, py: height * 0.36, pr: Math.min(width * 0.15, height * 0.25), rx: width * 0.54, ground: height * 0.93, scale: Math.min(1.5, height / 560) }
      : { px: width * 0.7, py: 150, pr: Math.min(width * 0.2, 92), rx: width * 0.22, ground: 352, scale: 0.85 };
    const random = randomFrom(7);
    stars = Array.from({ length: Math.round((width * height) / 5200) }, () => ({
      x: random() * width, y: random() * height, r: 0.4 + random() * 1.2, phase: random() * TAU,
    }));
  }

  function drawPlanet(time) {
    const { px, py, pr } = layout;
    const { hue, rings, moons } = boot.planet;
    const glow = ctx.createRadialGradient(px, py, pr * 0.9, px, py, pr * 1.5);
    glow.addColorStop(0, `hsla(${hue}, 80%, 65%, .32)`);
    glow.addColorStop(1, `hsla(${hue}, 80%, 65%, 0)`);
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(px, py, pr * 1.5, 0, TAU);
    ctx.fill();

    const ring = (from, to) => {
      if (!rings) return;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(-0.32);
      [[1.45, 0.5, 9], [1.66, 0.34, 6], [1.8, 0.2, 3]].forEach(([size, alpha, line]) => {
        ctx.strokeStyle = `hsla(${hue + 30}, 60%, 75%, ${alpha})`;
        ctx.lineWidth = (line * pr) / 110;
        ctx.beginPath();
        ctx.ellipse(0, 0, pr * size, pr * size * 0.26, 0, from, to);
        ctx.stroke();
      });
      ctx.restore();
    };
    const orbits = Array.from({ length: moons }, (_, i) => {
      const angle = time * (0.22 - i * 0.05) + i * 2.3;
      return { x: px + Math.cos(angle) * pr * (1.5 + i * 0.22), y: py + Math.sin(angle) * pr * (0.4 + i * 0.1), z: Math.sin(angle), r: pr * (0.09 - i * 0.015) };
    });
    const moon = (m) => {
      const shade = ctx.createRadialGradient(m.x - m.r * 0.4, m.y - m.r * 0.4, m.r * 0.2, m.x, m.y, m.r);
      shade.addColorStop(0, "#e9eef5");
      shade.addColorStop(1, "#5b6675");
      ctx.fillStyle = shade;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, TAU);
      ctx.fill();
    };
    orbits.filter((m) => m.z < 0).forEach(moon);
    ring(Math.PI, TAU);
    sphere.paint(calm ? 0.2 : time * 0.012);
    ctx.drawImage(sphere.surface, px - pr, py - pr, pr * 2, pr * 2);
    ring(0, Math.PI);
    orbits.filter((m) => m.z >= 0).forEach(moon);
  }

  function drawGround() {
    const { rx, ground, scale } = layout;
    const radius = Math.max(width, 900) * 1.4;
    const fill = ctx.createLinearGradient(0, ground, 0, ground + 130);
    fill.addColorStop(0, boot.colors.panel);
    fill.addColorStop(1, boot.colors.bg);
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(rx, ground + radius, radius, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = boot.colors.accent;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#41546a";
    ctx.fillRect(rx - 46 * scale, ground - 5 * scale, 92 * scale, 9 * scale);
    ctx.fillRect(rx + 40 * scale, ground - 150 * scale, 6 * scale, 150 * scale);
    for (let i = 0; i < 4; i++) ctx.fillRect(rx + 22 * scale, ground - (30 + i * 34) * scale, 20 * scale, 3 * scale);
  }

  // Origin is the bottom of the rocket; it is about 150 units tall.
  function drawRocket(x, y, scale, angle, flame, fuel) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale, scale);
    if (flame > 0.02) {
      const length = (34 + Math.random() * 14) * flame + 8;
      const fire = ctx.createLinearGradient(0, -8, 0, length);
      fire.addColorStop(0, "#fff6d8");
      fire.addColorStop(0.35, "#ffb020");
      fire.addColorStop(1, "rgba(255, 70, 30, 0)");
      ctx.fillStyle = fire;
      ctx.beginPath();
      ctx.moveTo(-11, -10);
      ctx.quadraticCurveTo(-15, length * 0.4, 0, length);
      ctx.quadraticCurveTo(15, length * 0.4, 11, -10);
      ctx.fill();
    }
    ctx.fillStyle = boot.colors.accent2;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 18, -58);
      ctx.quadraticCurveTo(side * 42, -34, side * 38, -2);
      ctx.lineTo(side * 16, -18);
      ctx.fill();
    }
    ctx.fillStyle = "#41546a";
    ctx.fillRect(-12, -16, 24, 10);
    const body = new Path2D("M-20 -14 C-28 -70 -20 -118 0 -150 C20 -118 28 -70 20 -14 Z");
    ctx.fillStyle = "#eef4fa";
    ctx.fill(body);
    ctx.save();
    ctx.clip(body);
    // The fuel level is visible in the hull.
    ctx.fillStyle = boot.colors.accent;
    ctx.fillRect(-30, -14 - 82 * fuel, 60, 82 * fuel);
    ctx.fillStyle = "rgba(10, 25, 45, .16)";
    ctx.fillRect(7, -150, 24, 140);
    ctx.fillStyle = boot.colors.accent2;
    ctx.fillRect(-30, -152, 60, 34);
    ctx.restore();
    ctx.fillStyle = "#0d1c2e";
    ctx.beginPath();
    ctx.arc(0, -98, 10, 0, TAU);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#8fa5bb";
    ctx.stroke();
    ctx.restore();
  }

  function flightPath(t) {
    const { rx, ground, px, py, pr } = layout;
    const eased = t * t * (3 - 2 * t);
    const from = { x: rx, y: ground };
    const bend = { x: rx, y: py - pr * 0.6 };
    const to = { x: px, y: py };
    const at = (a, b, c) => (1 - eased) ** 2 * a + 2 * (1 - eased) * eased * b + eased ** 2 * c;
    const slope = (a, b, c) => 2 * (1 - eased) * (b - a) + 2 * eased * (c - b);
    return {
      x: at(from.x, bend.x, to.x),
      y: at(from.y, bend.y, to.y),
      angle: Math.atan2(slope(from.x, bend.x, to.x), -slope(from.y, bend.y, to.y)),
      scale: layout.scale * (1 - 0.88 * eased),
    };
  }

  function burst(x, y) {
    const colors = [boot.colors.accent, boot.colors.accent2, "#ffffff", "#ffb020"];
    for (let i = 0; i < 90; i++) {
      const angle = Math.random() * TAU;
      const speed = 60 + Math.random() * 260;
      confetti.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: 1.6 + Math.random(), color: colors[i % 4], spin: Math.random() * 6 });
    }
  }

  function drawParticles(dt) {
    const { rx, ground, scale } = layout;
    drops = drops.filter((d) => (d.t += dt * 1.7) < 1);
    ctx.fillStyle = boot.colors.accent;
    for (const d of drops) {
      const x = d.x + (rx - d.x) * d.t;
      const y = d.y + (ground - 60 * scale - d.y) * d.t - Math.sin(d.t * Math.PI) * 60;
      ctx.globalAlpha = 1 - d.t * 0.5;
      ctx.beginPath();
      ctx.arc(x, y, 5 - d.t * 2, 0, TAU);
      ctx.fill();
    }
    confetti = confetti.filter((c) => (c.life -= dt) > 0);
    for (const c of confetti) {
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.vx *= 0.985;
      c.vy = c.vy * 0.985 + 60 * dt;
      ctx.globalAlpha = Math.min(1, c.life);
      ctx.fillStyle = c.color;
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.spin + c.life * 5);
      ctx.fillRect(-4, -2, 8, 4);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  function draw(now) {
    const time = now / 1000;
    const dt = Math.min(0.1, time - lastFrame);
    lastFrame = time;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = "#ffffff";
    for (const s of stars) {
      ctx.globalAlpha = calm ? 0.6 : 0.45 + 0.4 * Math.sin(time + s.phase);
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    drawPlanet(time);
    drawGround();

    fuelShown += (fuelGoal - fuelShown) * Math.min(1, dt * 6);
    thrust = Math.max(0, thrust - dt * 1.6);
    const { rx, ground, scale } = layout;
    const flight = launchStart === null ? -1 : (now - launchStart) / 1000 - COUNTDOWN;
    if (flight < 0) {
      const shake = calm ? 0 : (launchStart === null ? thrust * 1.5 : 2.5) * (Math.random() - 0.5);
      drawRocket(rx + shake, ground - 5 * scale, scale, 0, launchStart === null ? thrust * 0.5 : 0.6, fuelShown);
    } else if (flight < FLIGHT) {
      const p = flightPath(flight / FLIGHT);
      drawRocket(p.x, p.y, p.scale, p.angle, 1.6, Math.max(0.1, 1 - flight / FLIGHT));
    } else if (!arrived) {
      arrived = true;
      burst(layout.px, layout.py);
      Sound.arrive();
    }
    drawParticles(dt);
  }

  function loop(now) {
    const visible = canvas.getBoundingClientRect().bottom > 0;
    // About 30 frames per second is enough here and saves phone batteries.
    if (visible && now / 1000 - lastFrame > 0.03) draw(now);
    requestAnimationFrame(loop);
  }

  return {
    COUNTDOWN,
    FLIGHT,
    start(data) {
      boot = data;
      sphere = buildSphere(boot.planet, innerWidth > 820 ? 300 : 200);
      new ResizeObserver(resize).observe(canvas);
      resize();
      requestAnimationFrame(loop);
    },
    setFuel(share) {
      if (share > fuelGoal) thrust = 1;
      fuelGoal = share;
    },
    drop(clientX, clientY) {
      const box = canvas.getBoundingClientRect();
      if (drops.length < 60) drops.push({ x: clientX - box.left, y: clientY - box.top, t: 0 });
      thrust = 1;
    },
    launch(secondsAgo) {
      launchStart = performance.now() - secondsAgo * 1000;
      arrived = secondsAgo > COUNTDOWN + FLIGHT;
    },
    reset() {
      launchStart = null;
      fuelShown = 0;
    },
  };
})();

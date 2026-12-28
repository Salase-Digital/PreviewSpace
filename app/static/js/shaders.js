// GLSL shared by the planets, the sky, the black hole and the warp tunnel.
export const noise = /* glsl */ `
  float hash(vec3 p) {
    p = fract(p * 0.3183099 + vec3(.1, .2, .3));
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }
  float noise(vec3 x) {
    vec3 i = floor(x), f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
  float fbm(vec3 p) {
    float sum = 0.0, size = 0.5;
    for (int i = 0; i < OCTAVES; i++) { sum += size * noise(p); p = p * 2.03 + 17.1; size *= 0.5; }
    return sum;
  }`;

export const planetVertex = /* glsl */ `
  varying vec3 vLocal; varying vec3 vNormalW; varying vec3 vWorld;
  void main() {
    vLocal = normalize(position);
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }`;

// kind: 0 ocean, 1 lava, 2 ice, 3 gas, 4 jungle, 5 desert
export const planetFragment = /* glsl */ `
  uniform vec3 deep, shore, land, high, glow, sun;
  uniform float level, kind, time; uniform vec3 seed;
  varying vec3 vLocal; varying vec3 vNormalW; varying vec3 vWorld;
  ${noise}
  void main() {
    vec3 p = vLocal * 2.1 + seed;
    vec3 color; vec3 emit = vec3(0.0); float gloss = 0.0;
    vec3 n = normalize(vNormalW);
    vec3 view = normalize(cameraPosition - vWorld);
    float light = dot(n, sun);
    if (kind > 2.5 && kind < 3.5) {
      float swirl = fbm(vec3(p.x * 1.4, p.y * 3.0, p.z * 1.4) + time * .02);
      float band = sin(vLocal.y * 17.0 + swirl * 7.0) * .5 + .5;
      color = mix(mix(deep, land, band), high, smoothstep(.55, .9, swirl + band * .25));
      vec3 storm = vLocal - normalize(vec3(-.55, -.3, .8));
      color = mix(color, shore, smoothstep(.24, .1, length(storm * vec3(1.0, 1.9, 1.0))));
    } else {
      float height = fbm(p + fbm(p * 1.7) * .9);
      float slope = fbm(p + fbm(p * 1.7) * .9 + sun * .035) - height;
      float edge = smoothstep(level - .012, level + .012, height);
      vec3 ground = mix(shore, land, smoothstep(level, level + .05, height));
      ground = mix(ground, high, smoothstep(level + .14, level + .27, height));
      ground *= 1.0 - clamp(slope * 9.0, -.45, .55);
      vec3 low = deep * (.65 + height * .9);
      color = mix(low, ground, edge);
      if (kind < .5 || kind > 3.5 && kind < 4.5) gloss = 1.0 - edge;
      if (kind > .5 && kind < 1.5) {
        float crack = smoothstep(.045, .0, abs(height - level)) + (1.0 - edge) * .55;
        emit = glow * crack * (1.1 + .35 * sin(time * .8 + height * 30.0));
      }
      if (kind < 2.5 || kind > 3.5) color = mix(color, vec3(.93, .96, 1.0), smoothstep(.8, .9, abs(vLocal.y) + height * .12) * step(kind, .5));
      float city = step(.66, noise(vLocal * 60.0)) * step(.52, fbm(p * 3.0)) * edge;
      emit += vec3(1.0, .72, .35) * city * smoothstep(.05, -.2, light) * (kind < .5 || kind > 3.5 ? 1.3 : .0);
    }
    float day = smoothstep(-.12, .55, light);
    vec3 result = color * (day * .8 + .02) + emit;
    result += vec3(1.0, .95, .85) * pow(max(dot(reflect(-sun, n), view), 0.0), 38.0) * gloss * .8;
    float rim = pow(1.0 - max(dot(n, view), 0.0), 3.0);
    result += glow * rim * (day * .6 + .06);
    gl_FragColor = vec4(result, 1.0);
  }`;

export const cloudFragment = /* glsl */ `
  uniform vec3 sun, seed; uniform float time;
  varying vec3 vLocal; varying vec3 vNormalW; varying vec3 vWorld;
  ${noise}
  void main() {
    vec3 p = vLocal * 2.6 + seed.yzx + vec3(time * .012, 0.0, 0.0);
    float cover = smoothstep(.5, .72, fbm(p + fbm(p * 2.0) * .7));
    float day = smoothstep(-.1, .5, dot(normalize(vNormalW), sun));
    gl_FragColor = vec4(vec3(day), cover * .85 * (day + .03));
  }`;

export const haloFragment = /* glsl */ `
  uniform vec3 glow, sun;
  varying vec3 vLocal; varying vec3 vNormalW; varying vec3 vWorld;
  void main() {
    vec3 n = normalize(vNormalW), view = normalize(cameraPosition - vWorld);
    float rim = pow(clamp(dot(n, -view) * 1.55, 0.0, 1.0), 3.2);
    gl_FragColor = vec4(glow, .75 * rim * (.2 + .8 * smoothstep(-.5, .5, dot(-view, -sun) * .3 + dot(n, sun))));
  }`;

export const skyFragment = /* glsl */ `
  uniform vec3 base, one, two;
  varying vec3 vLocal;
  ${noise}
  void main() {
    vec3 p = vLocal * 2.2;
    float warp = fbm(p + 4.0);
    float cloud = fbm(p * 1.3 + warp * 2.4);
    float veil = fbm(p * 2.4 - warp * 1.5 + 9.0);
    vec3 color = base * .55;
    color += one * pow(smoothstep(.45, .85, cloud), 2.0) * .5;
    color += two * pow(smoothstep(.42, .85, veil), 1.6) * .42;
    color *= .35 + smoothstep(.65, .25, fbm(p * 3.5 + 2.0)) * .9;
    gl_FragColor = vec4(color, 1.0);
  }`;

export const diskFragment = /* glsl */ `
  uniform vec3 hot, cool; uniform float time, inner, outer, strength;
  varying vec3 vLocal; varying vec2 vPlane;
  ${noise}
  void main() {
    float r = length(vPlane), t = (r - inner) / (outer - inner);
    if (t < 0.0 || t > 1.0) discard;
    float angle = atan(vPlane.y, vPlane.x) + time * 1.6 / sqrt(r) + r * .5;
    float dust = fbm(vec3(cos(angle) * 2.2, sin(angle) * 2.2, r * 1.6));
    float streak = fbm(vec3(cos(angle) * .9, sin(angle) * .9, r * 6.0));
    float fade = smoothstep(0.0, .06, t) * pow(1.0 - t, 1.5);
    float beam = 1.0 + .75 * vPlane.x / r;
    vec3 color = mix(hot, cool, smoothstep(.0, .75, t)) + vec3(.9, .85, .7) * smoothstep(.22, .0, t);
    gl_FragColor = vec4(color * beam * (.35 + dust * 1.1 + streak * 1.1) * strength, fade);
  }`;

export const tunnelFragment = /* glsl */ `
  uniform vec3 one, two, base; uniform float travel, time;
  varying vec2 vTube;
  ${noise}
  void main() {
    float z = vTube.y - travel;
    float around = vTube.x;
    float ribs = smoothstep(.93, 1.0, abs(fract(z / 9.0) * 2.0 - 1.0));
    float lanes = smoothstep(.95, 1.0, abs(fract(around * 12.0) * 2.0 - 1.0));
    float a = around * 6.28318;
    float plasma = fbm(vec3(cos(a) * 1.6, sin(a) * 1.6, z * .05));
    float pulse = pow(fract(z * .02 + time * .5), 6.0);
    vec3 color = base * .5 + two * pow(plasma, 2.0) * .9;
    color += one * ribs * 1.1 + two * lanes * .55 + one * pulse * lanes * 1.6;
    float far = smoothstep(150.0, 20.0, -vTube.y);
    gl_FragColor = vec4(mix(one * .5 + .1, color, far), 1.0);
  }`;

export const simpleVertex = /* glsl */ `
  varying vec3 vLocal; varying vec2 vPlane; varying vec2 vTube;
  void main() {
    vLocal = normalize(position); vPlane = position.xy;
    vTube = vec2(uv.x, (modelMatrix * vec4(position, 1.0)).z);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;

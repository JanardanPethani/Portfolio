// GLSL for the photo wall: photos, their light on the wall, the wall, the wet floor and film grain.

// Shared value noise used by the wall and the floor.
const noise = /* glsl */ `
  float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float vnoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
               mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float s = 0.0, a = 0.5;
    for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = p * 2.03 + 17.1; a *= 0.5; }
    return s;
  }
`;

// Curves a photo onto the wall, bends it with speed, and morphs it flat in front of the viewer.
export const photoVertex = /* glsl */ `
  uniform float uAngle, uY, uRadius, uVelocity, uLift, uIntro;
  uniform vec2 uSize;
  uniform vec4 uCorners;
  uniform vec3 uOpenCenter, uOpenRight, uOpenUp;
  varying vec2 vUv;
  varying float vOpen;

  void main() {
    vUv = uv;
    vec2 p = position.xy;
    float billow = sin(uv.y * 3.14159);
    float angle = uAngle + p.x * uSize.x / uRadius - uVelocity * 0.055 * billow;
    float r = uRadius - uLift - abs(uVelocity) * 0.75 * billow - (1.0 - uIntro) * 3.0;
    vec3 wall = vec3(sin(angle) * r, uY + p.y * uSize.y, -cos(angle) * r);
    vec3 open = uOpenCenter + uOpenRight * p.x + uOpenUp * p.y;
    vOpen = mix(mix(uCorners.x, uCorners.y, uv.x), mix(uCorners.z, uCorners.w, uv.x), uv.y);
    gl_Position = projectionMatrix * viewMatrix * vec4(mix(wall, open, vOpen), 1.0);
  }
`;

// Draws the photo with rounded corners and a colour split at speed, sharpening as larger copies load.
export const photoFragment = /* glsl */ `
  uniform sampler2D uBlur, uMap, uMapFull;
  uniform float uReady, uFull, uDim, uVelocity, uIntro;
  uniform vec2 uSize;
  varying vec2 vUv;
  varying float vOpen;

  float edge(vec2 uv) {
    vec2 q = abs(uv - 0.5) * uSize - uSize * 0.5 + 0.045;
    float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.045;
    return 1.0 - smoothstep(-fwidth(d), 0.0, d);
  }

  void main() {
    vec2 split = vec2(uVelocity * 0.014 * (1.0 - vOpen), 0.0);
    vec3 small = vec3(texture2D(uMap, vUv + split).r, texture2D(uMap, vUv).g, texture2D(uMap, vUv - split).b);
    vec3 photo = mix(texture2D(uBlur, vUv).rgb, small, uReady);
    photo = mix(photo, texture2D(uMapFull, vUv).rgb, uFull);
    gl_FragColor = vec4(photo * uDim, edge(vUv) * uIntro);
    #include <colorspace_fragment>
  }
`;

// Places the light a photo throws on the wall just behind it.
export const glowVertex = /* glsl */ `
  uniform float uAngle, uY, uRadius, uMargin;
  uniform vec2 uSize;
  varying vec2 vPos;

  void main() {
    vPos = position.xy * (uSize + 2.0 * uMargin);
    float angle = uAngle + vPos.x / uRadius;
    float r = uRadius + 0.12;
    gl_Position = projectionMatrix * viewMatrix * vec4(sin(angle) * r, uY + vPos.y, -cos(angle) * r, 1.0);
  }
`;

// Samples the tiny preview so the glow carries the photo's own colours.
export const glowFragment = /* glsl */ `
  uniform sampler2D uBlur;
  uniform float uDim, uIntro, uMargin, uStrength;
  uniform vec2 uSize;
  varying vec2 vPos;

  void main() {
    vec2 uv = clamp(vPos / uSize + 0.5, 0.12, 0.88);
    vec3 light = vec3(0.0);
    for (int i = 0; i < 4; i++) {
      vec2 o = vec2(i < 2 ? -0.1 : 0.1, (i == 0 || i == 2) ? -0.1 : 0.1);
      light += textureLod(uBlur, uv + o, 3.0).rgb * 0.25;
    }
    vec2 q = max(abs(vPos) - uSize * 0.5, 0.0);
    float d = length(q) / uMargin;
    float fall = pow(max(1.0 - d, 0.0), 2.2);
    gl_FragColor = vec4(light * fall * uStrength * uDim * uIntro, 1.0);
    #include <colorspace_fragment>
  }
`;

// Places a fairy light on the wall as a camera-facing square, swinging a little as the wall turns.
export const bulbVertex = /* glsl */ `
  uniform float uRadius, uRotation, uVelocity, uSpread;
  attribute vec3 bulb;
  varying vec2 vPos;
  varying float vSeed, vAngle;

  void main() {
    vPos = position.xy * 2.0;
    vSeed = bulb.z;
    vAngle = bulb.x;
    float angle = bulb.x + uRotation - uVelocity * 0.02 * (0.5 + bulb.z);
    float r = uRadius + 0.1;
    vec4 view = viewMatrix * vec4(sin(angle) * r, bulb.y - 0.05, -cos(angle) * r, 1.0);
    view.xy += position.xy * uSpread;
    gl_Position = projectionMatrix * view;
  }
`;

// A warm filament with a soft halo that spills onto the plaster; each bulb twinkles in its own time.
export const bulbFragment = /* glsl */ `
  uniform float uTime, uDim, uIntro;
  varying vec2 vPos;
  varying float vSeed, vAngle;

  void main() {
    float d = length(vPos);
    float core = smoothstep(0.11, 0.045, d);
    float halo = pow(max(1.0 - d, 0.0), 3.0);
    float twinkle = 0.72 + 0.28 * sin(uTime * (0.7 + vSeed * 1.6) + vSeed * 40.0);
    twinkle *= mix(1.0, 0.45, smoothstep(0.93, 1.0, sin(uTime * 0.9 + vSeed * 90.0)));
    float on = smoothstep(0.0, 0.12, uIntro * 1.12 - vSeed * 0.7 - 0.3);
    vec3 light = vec3(1.0, 0.78, 0.46) * core * 1.1 + vec3(1.0, 0.42, 0.11) * halo * 0.16;
    gl_FragColor = vec4(light * twinkle * on * uDim, 1.0);
    #include <colorspace_fragment>
  }
`;

// Runs the wire along the same curve as the bulbs.
export const wireVertex = /* glsl */ `
  uniform float uRadius, uRotation, uVelocity;
  void main() {
    float angle = position.x + uRotation - uVelocity * 0.02;
    float r = uRadius + 0.1;
    gl_Position = projectionMatrix * viewMatrix * vec4(sin(angle) * r, position.y, -cos(angle) * r, 1.0);
  }
`;

// Dark copper wire, just visible against the wall.
export const wireFragment = /* glsl */ `
  uniform float uDim, uIntro;
  void main() {
    gl_FragColor = vec4(vec3(0.05, 0.026, 0.012) * uDim * uIntro, 1.0);
    #include <colorspace_fragment>
  }
`;

// Passes wall position through for the plaster texture.
export const wallVertex = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

// Dark, uneven plaster that fades to black towards the ceiling.
export const wallFragment = /* glsl */ `
  uniform float uRotation;
  varying vec3 vWorld;
  ${noise}
  void main() {
    float angle = atan(vWorld.x, -vWorld.z) - uRotation;
    vec2 p = vec2(cos(angle), sin(angle)) * 7.0;
    float stain = fbm(vec2(p.x * 0.5 + p.y * 0.31, vWorld.y * 0.35 + p.y * 0.4));
    float grit = fbm(vec2(p.x + p.y * 0.7, vWorld.y) * 5.0);
    float base = 0.0008 + 0.006 * stain * stain * (0.4 + grit);
    base *= 1.0 - smoothstep(4.0, 11.0, vWorld.y);
    gl_FragColor = vec4(vec3(1.0, 0.96, 0.92) * base, 1.0);
    #include <colorspace_fragment>
  }
`;

// Wet asphalt: mirror-sharp in puddles, long vertical streaks where the ground is only damp.
export const floorShader = {
  name: "WetFloor",
  uniforms: {
    tDiffuse: { value: null },
    color: { value: null },
    textureMatrix: { value: null },
    uRotation: { value: 0 },
    uTime: { value: 0 },
  },
  vertexShader: /* glsl */ `
    uniform mat4 textureMatrix;
    varying vec4 vProjected;
    varying vec3 vWorld;
    void main() {
      vProjected = textureMatrix * vec4(position, 1.0);
      vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uRotation, uTime;
    varying vec4 vProjected;
    varying vec3 vWorld;
    ${noise}
    void main() {
      float s = sin(uRotation), c = cos(uRotation);
      vec2 ground = mat2(c, -s, s, c) * vWorld.xz;
      float puddle = smoothstep(0.36, 0.52, fbm(ground * 0.6));
      float grain = vnoise(ground * 42.0) * 0.6 + vnoise(ground * 95.0) * 0.4;
      vec2 ripple = vec2(vnoise(ground * 3.0 + uTime * 0.15), vnoise(ground * 3.0 - uTime * 0.12)) - 0.5;
      vec2 uv = vProjected.xy / vProjected.w;
      uv += ripple * mix(0.012, 0.004, puddle) + (grain - 0.5) * mix(0.02, 0.0, puddle);
      float spread = mix(0.06, 0.005, puddle);
      vec3 light = vec3(0.0);
      float total = 0.0;
      for (int i = -6; i <= 6; i++) {
        float t = float(i) / 6.0;
        float w = exp(-t * t * 2.5);
        float x = (hash(gl_FragCoord.xy + float(i)) - 0.5) * spread * 0.5;
        light += texture2D(tDiffuse, uv + vec2(x, t * spread)).rgb * w;
        total += w;
      }
      light /= total;
      vec3 view = normalize(cameraPosition - vWorld);
      float fresnel = 0.22 + 0.78 * pow(1.0 - clamp(view.y, 0.0, 1.0), 2.0);
      vec3 asphalt = vec3(0.0016, 0.0017, 0.002) * (0.3 + grain);
      vec3 color = asphalt + light * fresnel * mix(1.0 * (0.4 + grain), 1.35, puddle);
      gl_FragColor = vec4(color, 1.0);
      #include <colorspace_fragment>
    }
  `,
};

// Covers the whole screen regardless of the camera.
export const filmVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = position.xy * 0.5 + 0.5;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

// Vignette plus film grain, which also hides banding in the dark areas.
export const filmFragment = /* glsl */ `
  uniform float uTime, uAspect;
  varying vec2 vUv;
  ${noise}
  void main() {
    float n = hash(gl_FragCoord.xy + floor(uTime * 24.0) * 7.31) - 0.5;
    vec2 q = (vUv - 0.5) * vec2(min(uAspect, 1.4), 1.0);
    float shade = smoothstep(0.42, 1.05, length(q)) * 0.75;
    shade = max(shade, smoothstep(0.84, 1.02, vUv.y) * 0.8);
    shade = max(shade, smoothstep(0.2, 0.0, vUv.y) * 0.45);
    float grain = abs(n) * 0.05;
    float alpha = shade + grain;
    gl_FragColor = vec4(vec3(step(0.0, n) * grain / max(alpha, 1e-4)), alpha);
  }
`;

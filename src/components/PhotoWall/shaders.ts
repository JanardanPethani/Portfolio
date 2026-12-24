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

// Turns an angle on the wall into the nearest copy in front of the viewer, for a wall that is
// longer than one trip around the room.
const wrap = /* glsl */ `
  uniform float uRotation, uLoop;
  float facing(float angle) {
    float a = angle + uRotation;
    return a - uLoop * floor(a / uLoop + 0.5);
  }
  // Anything further round than this is behind the viewer; sending it here hides it.
  const float BEHIND = 2.4;
  const vec4 HIDDEN = vec4(2.0, 2.0, 2.0, 1.0);
`;

// Hangs a print from its string: it turns around the clip, trails behind when the wall moves and
// lifts from the bottom, then morphs flat in front of the viewer.
export const photoVertex = /* glsl */ `
  uniform float uAngle, uY, uRadius, uVelocity, uLift, uIntro, uTurn, uDrop;
  uniform vec2 uSize;
  uniform vec4 uCorners;
  uniform vec3 uOpenCenter, uOpenRight, uOpenUp;
  varying vec2 vUv;
  varying float vOpen;

  void main() {
    vUv = uv;
    float hang = 1.0 - uv.y;
    vec2 pivot = vec2(0.0, uSize.y * 0.5 + uDrop);
    vec2 p = position.xy * uSize - pivot;
    float s = sin(uTurn), c = cos(uTurn);
    p = vec2(p.x * c - p.y * s, p.x * s + p.y * c) + pivot;
    float angle = uAngle + p.x / uRadius - uVelocity * 0.016 * hang * hang;
    float r = uRadius - uLift * hang - abs(uVelocity) * 0.55 * hang * hang - (1.0 - uIntro) * 3.0;
    vec3 wall = vec3(sin(angle) * r, uY + p.y, -cos(angle) * r);
    vec3 open = uOpenCenter + uOpenRight * position.x + uOpenUp * position.y;
    vOpen = mix(mix(uCorners.x, uCorners.y, uv.x), mix(uCorners.z, uCorners.w, uv.x), uv.y);
    gl_Position = projectionMatrix * viewMatrix * vec4(mix(wall, open, vOpen), 1.0);
  }
`;

// Draws the photo inside a white paper edge that slides away as it opens, with a colour split at
// speed, sharpening as larger copies load.
export const photoFragment = /* glsl */ `
  uniform sampler2D uBlur, uMap, uMapFull;
  uniform float uReady, uFull, uDim, uVelocity, uIntro, uBorder;
  uniform vec2 uSize;
  varying vec2 vUv;
  varying float vOpen;

  float edge(vec2 uv) {
    float corner = mix(0.018, 0.045, vOpen);
    vec2 q = abs(uv - 0.5) * uSize - uSize * 0.5 + corner;
    float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - corner;
    return 1.0 - smoothstep(-fwidth(d), 0.0, d);
  }

  void main() {
    // The photo itself, inside the paper edge.
    vec2 inner = uSize - 2.0 * uBorder * (1.0 - vOpen);
    vec2 uv = (vUv - 0.5) * uSize / inner + 0.5;
    vec2 split = vec2(uVelocity * 0.014 * (1.0 - vOpen), 0.0);
    vec3 small = vec3(texture2D(uMap, uv + split).r, texture2D(uMap, uv).g, texture2D(uMap, uv - split).b);
    vec3 photo = mix(texture2D(uBlur, uv).rgb, small, uReady);
    photo = mix(photo, texture2D(uMapFull, uv).rgb, uFull);

    // Warm white paper, brightest at the top where the bulbs are.
    vec2 q = (abs(uv - 0.5) - 0.5) * inner;
    float d = max(q.x, q.y);
    float paper = smoothstep(-fwidth(d), 0.0, d) * (1.0 - smoothstep(0.9, 1.0, vOpen));
    vec3 light = mix(vec3(0.40, 0.37, 0.33), vec3(0.78, 0.66, 0.50), pow(vUv.y, 3.0));
    gl_FragColor = vec4(mix(photo, light, paper) * uDim, edge(vUv) * uIntro);
    #include <colorspace_fragment>
  }
`;

// Places a clothespin where the string meets its photo, turning with the photo.
export const clipVertex = /* glsl */ `
  uniform float uRadius;
  attribute vec3 hang, state;
  varying vec2 vPos;
  varying float vDim, vIntro, vSeed;
  ${wrap}
  void main() {
    // A little larger than the clip, to leave room for its shadow.
    vPos = position.xy * vec2(0.3, 0.62);
    vDim = state.y;
    vIntro = state.z;
    vSeed = fract(hang.x * 7.31 + hang.z);
    vec2 p = vec2(hang.z, -0.075) + vPos;
    float s = sin(state.x), c = cos(state.x);
    p = vec2(p.x * c - p.y * s, p.x * s + p.y * c);
    float middle = facing(hang.x);
    float angle = middle + p.x / uRadius;
    float r = uRadius - 0.03 - (1.0 - vIntro) * 3.0;
    gl_Position = abs(middle) > BEHIND
      ? HIDDEN
      : projectionMatrix * viewMatrix * vec4(sin(angle) * r, hang.y + p.y, -cos(angle) * r, 1.0);
  }
`;

// A mini wooden clothespin seen from the front: tapered wood, a steel spring and a soft shadow.
export const clipFragment = /* glsl */ `
  varying vec2 vPos;
  varying float vDim, vIntro, vSeed;

  float box(vec2 p, vec2 size, float corner) {
    vec2 q = abs(p) - size + corner;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - corner;
  }

  void main() {
    // Narrower at the handle, wider at the jaws.
    vec2 size = vec2(mix(0.058, 0.046, smoothstep(-0.2, 0.2, vPos.y)), 0.2);
    float wood = box(vPos, size, 0.014);
    float spring = box(vPos - vec2(0.0, 0.03), vec2(0.066, 0.013), 0.012);
    float soft = fwidth(vPos.y);

    // Wood: round across its width, with faint grain, dark at the groove below the spring.
    float across = vPos.x / size.x;
    float grain = 0.93 + 0.07 * sin(vPos.x * 320.0 + sin(vPos.y * 24.0 + vSeed * 30.0) * 1.6);
    vec3 color = mix(vec3(0.62, 0.36, 0.16), vec3(0.74, 0.47, 0.23), vSeed) * grain;
    color *= 1.0 - 0.55 * across * across;
    color *= 1.0 - 0.5 * smoothstep(0.035, 0.0, abs(vPos.y - 0.002));
    color *= mix(0.72, 1.12, smoothstep(-0.2, 0.12, vPos.y));
    float steel = 1.0 - smoothstep(-soft, 0.0, spring);
    color = mix(color, vec3(0.62, 0.58, 0.52) * (0.5 + 0.5 * smoothstep(0.012, -0.012, abs(vPos.y - 0.034) - 0.004)), steel);

    // Shadow on the photo, down and to the side of the clip.
    float shape = max(1.0 - smoothstep(-soft, 0.0, wood), steel);
    float shadow = 0.5 * (1.0 - smoothstep(-0.02, 0.05, box(vPos - vec2(0.018, -0.03), size, 0.014)));
    float alpha = max(shape, shadow);
    gl_FragColor = vec4(color * shape / max(alpha, 1e-3) * vDim, alpha * vIntro);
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

// Places a fairy light on its string as a camera-facing square.
export const bulbVertex = /* glsl */ `
  uniform float uRadius, uSpread;
  attribute vec3 bulb;
  varying vec2 vPos;
  varying float vSeed;
  ${wrap}
  void main() {
    vPos = position.xy * 2.0;
    vSeed = bulb.z;
    float angle = facing(bulb.x);
    vec4 view = viewMatrix * vec4(sin(angle) * uRadius, bulb.y - (bulb.z < 0.0 ? 0.0 : 0.03), -cos(angle) * uRadius, 1.0);
    view.xy += position.xy * uSpread;
    gl_Position = abs(angle) > BEHIND ? HIDDEN : projectionMatrix * view;
  }
`;

// A warm filament with a soft halo that spills onto the plaster; each bulb twinkles in its own time.
export const bulbFragment = /* glsl */ `
  uniform float uTime, uDim, uIntro;
  varying vec2 vPos;
  varying float vSeed;

  void main() {
    float d = length(vPos);
    // A brass nail holding the string: a small dome with one highlight.
    if (vSeed < 0.0) {
      float dome = smoothstep(0.105, 0.075, d);
      float shine = smoothstep(0.07, 0.0, length(vPos - vec2(-0.025, 0.035)));
      gl_FragColor = vec4((vec3(0.3, 0.17, 0.07) + vec3(0.5, 0.4, 0.25) * shine) * dome * uDim * uIntro, 1.0);
      #include <colorspace_fragment>
      return;
    }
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
  uniform float uRadius;
  ${wrap}
  void main() {
    float middle = facing(position.z);
    float angle = middle + position.x - position.z;
    gl_Position = abs(middle) > BEHIND
      ? HIDDEN
      : projectionMatrix * viewMatrix * vec4(sin(angle) * uRadius, position.y, -cos(angle) * uRadius, 1.0);
  }
`;

// Copper wire, lit by its own bulbs.
export const wireFragment = /* glsl */ `
  uniform float uDim, uIntro;
  void main() {
    gl_FragColor = vec4(vec3(0.2, 0.11, 0.055) * uDim * uIntro, 1.0);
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

// GLSL for the photo wall: photos, clips, lights and posts, and the sky, shore and lake around them.

// Rings that can spread on the water at once, and the colour of the lake below its surface.
export const RINGS = 6;
export const WATER = ["0.021", "0.052", "0.047"];

// Shared value noise used by the clouds and the water.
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
  // One step of dither, which hides banding in the smooth sky.
  float dither(vec2 p) { return (hash(p) - 0.5) / 255.0; }
`;

// Turns an angle on the wall into the nearest copy in front of the viewer, for a wall that is
// longer than one trip around the lake.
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

// Draws the photo inside a white paper edge that slides away as it opens, sharpening as larger copies
// load. A photo that steps back fades into the mist.
export const photoFragment = /* glsl */ `
  uniform sampler2D uBlur, uMap, uMapFull;
  uniform float uReady, uFull, uDim, uIntro, uBorder;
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
    vec3 photo = mix(texture2D(uBlur, uv).rgb, texture2D(uMap, uv).rgb, uReady);
    photo = mix(photo, texture2D(uMapFull, uv).rgb, uFull);

    // White paper, a little darker towards the bottom.
    vec2 q = (abs(uv - 0.5) - 0.5) * inner;
    float d = max(q.x, q.y);
    float paper = smoothstep(-fwidth(d), 0.0, d) * (1.0 - smoothstep(0.9, 1.0, vOpen));
    vec3 white = vec3(0.93, 0.90, 0.84) * mix(0.86, 1.0, vUv.y);
    gl_FragColor = vec4(mix(photo, white, paper), edge(vUv) * uIntro * uDim);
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
    gl_FragColor = vec4(1.25 * color * shape / max(alpha, 1e-3), alpha * vIntro * vDim);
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
    vec4 view = viewMatrix * vec4(sin(angle) * uRadius, bulb.y - 0.03, -cos(angle) * uRadius, 1.0);
    view.xy += position.xy * uSpread;
    gl_Position = abs(angle) > BEHIND ? HIDDEN : projectionMatrix * view;
  }
`;

// An amber glass bulb in a dark cap, with a soft warm halo; each one twinkles in its own time.
export const bulbFragment = /* glsl */ `
  uniform float uTime, uDim, uIntro;
  varying vec2 vPos;
  varying float vSeed;

  void main() {
    float d = length(vPos);
    float twinkle = 0.8 + 0.2 * sin(uTime * (0.5 + vSeed) + vSeed * 40.0);
    float on = smoothstep(0.0, 0.12, uIntro * 1.12 - vSeed * 0.7 - 0.3);
    float glass = smoothstep(0.135, 0.11, d);
    float cap = smoothstep(0.055, 0.035, abs(vPos.x)) * smoothstep(0.05, 0.07, vPos.y) * smoothstep(0.2, 0.17, vPos.y);
    float halo = pow(max(1.0 - d, 0.0), 3.0) * 0.42 * twinkle * on;
    vec3 lit = mix(vec3(1.0, 0.45, 0.07), vec3(1.0, 0.90, 0.55), smoothstep(0.12, 0.0, d) * twinkle * on);
    vec3 color = mix(mix(vec3(1.0, 0.55, 0.16), vec3(0.16, 0.12, 0.09), cap), lit, glass);
    gl_FragColor = vec4(color, max(max(glass, cap), halo) * uIntro * uDim);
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

// Thin dark wire.
export const wireFragment = /* glsl */ `
  uniform float uDim, uIntro;
  void main() {
    gl_FragColor = vec4(0.09, 0.065, 0.045, 0.9 * uDim * uIntro);
    #include <colorspace_fragment>
  }
`;

// Stands a post in the water, just behind the strings.
export const postVertex = /* glsl */ `
  uniform float uRadius, uHeight;
  attribute float angle;
  varying vec2 vPos;
  varying float vSeed;
  ${wrap}
  void main() {
    float middle = facing(angle);
    // Slightly thinner towards the top
    float side = middle + position.x * mix(0.1, 0.075, position.y + 0.5) / uRadius;
    float r = uRadius + 0.12;
    vSeed = fract(angle * 3.17) * 10.0;
    // A short piece goes on below the surface
    vPos = vec2(position.x * 2.0, mix(-0.4, uHeight, position.y + 0.5));
    gl_Position = abs(middle) > BEHIND
      ? HIDDEN
      : projectionMatrix * viewMatrix * vec4(sin(side) * r, vPos.y, -cos(side) * r, 1.0);
  }
`;

// Round, weathered wood: silver-grey with long cracks and knots, and a dark, wet foot.
export const postFragment = /* glsl */ `
  uniform float uDim, uIntro;
  varying vec2 vPos;
  varying float vSeed;
  ${noise}
  void main() {
    // Around the post rather than across it, so the grain crowds together at the edges
    float round_ = asin(clamp(vPos.x, -0.999, 0.999));
    float bend = (vnoise(vec2(vPos.y * 1.7, vSeed)) - 0.5) * 0.7;
    vec2 at = vec2(round_ * 5.0 + bend + vSeed, vPos.y * 0.9);
    float grain = vnoise(at * vec2(2.2, 1.6)) * 0.55 + vnoise(at * vec2(6.0, 2.4)) * 0.45;
    float crack = smoothstep(0.80, 0.93, vnoise(at * vec2(3.2, 0.8) + 31.0));
    float knot = smoothstep(0.16, 0.0, length(vec2(round_ * 0.5 - sin(vSeed * 9.0) * 0.3, fract(vPos.y * 0.31 + vSeed) - 0.5) * vec2(1.0, 2.6)));
    vec3 wood = mix(vec3(0.135, 0.108, 0.085), vec3(0.42, 0.37, 0.31), grain);
    wood *= (1.0 - 0.72 * crack) * (1.0 - 0.5 * knot);
    // Light falls from the right; the left side only gets the sky
    float light = 0.34 + 0.75 * max(sin(round_ + 0.75) * 0.75 + 0.2, 0.0);
    wood *= light * (1.0 - 0.45 * pow(abs(vPos.x), 6.0));
    // Damp at the foot, with a green line of algae at the water
    float damp_ = 1.0 - smoothstep(0.12, 0.55 + 0.2 * grain, vPos.y);
    wood = mix(wood, wood * vec3(0.36, 0.40, 0.30), damp_);
    float under = smoothstep(0.01, -0.02, vPos.y);
    wood = mix(wood, vec3(${WATER.join(", ")}), 0.6 * under);
    float seen = mix(1.0, 0.6 * smoothstep(-0.4, 0.0, vPos.y), under);
    gl_FragColor = vec4(wood, seen * uIntro * mix(0.15, 1.0, uDim));
    #include <colorspace_fragment>
  }
`;

// Passes the position on the dome through.
export const skyVertex = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
    gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
  }
`;

// Reads the waterline in a direction around the lake, in the same frame as the panorama.
const shore = /* glsl */ `
  uniform sampler2D uShoreline;
  uniform float uStart, uTilt;
  float turnOf(vec3 view) { return (atan(view.x, -view.z) - uRotation) / 6.2831853 + uStart; }
  float shoreAt(float turn) { return texture2D(uShoreline, vec2(turn, 0.5)).r; }
`;

// The photographed morning: hills and trees in front of a sky that drifts and slowly changes shape.
export const skyFragment = /* glsl */ `
  uniform sampler2D uSky, uShore;
  uniform float uRotation, uTime, uReady;
  varying vec3 vWorld;
  ${noise}
  ${shore}
  const vec3 HIGH = vec3(0.30, 0.45, 0.70);
  const vec3 LOW = vec3(0.78, 0.80, 0.82);

  void main() {
    vec3 view = normalize(vWorld - cameraPosition);
    float turn = turnOf(view);
    float up = asin(clamp(view.y, -1.0, 1.0));
    // Seen from under the water this is the reflection. The land stands on the shore below eye level, so
    // it has to mirror around the waterline instead of the horizon.
    if (cameraPosition.y < 0.0) {
      float line = shoreAt(turn);
      up = max(up + 2.0 * line, line + 0.002);
    }
    up += uTilt;

    // The angle jumps from one end of the picture to the other; take the smaller step on both sides.
    vec2 dx = vec2(dFdx(turn), dFdx(up)), dy = vec2(dFdy(turn), dFdy(up));
    float other = fract(turn + 0.5);
    if (abs(dFdx(other)) < abs(dx.x)) dx.x = dFdx(other);
    if (abs(dFdy(other)) < abs(dy.x)) dy.x = dFdy(other);

    // Clouds: the whole sky moves round, and slow swirls keep reshaping it.
    vec2 swirl = vec2(vnoise(vec2(turn * 40.0, up * 9.0) + uTime * 0.03), vnoise(vec2(turn * 40.0 + 9.0, up * 9.0) - uTime * 0.025)) - 0.5;
    // The best clouds hang high in the photo; pulling them down brings them into view above the hills
    float lift = 1.0 + 0.75 * smoothstep(0.02, 0.4, up);
    vec2 at = vec2(turn - 0.47 - uTime * 0.0008 + swirl.x * 0.006, min(max(up, 0.004) * lift / 1.5707963 + swirl.y * 0.012, 0.98));
    vec2 skyScale = vec2(1.0, 0.63662 * lift);
    vec3 color = textureGrad(uSky, at, dx * skyScale, dy * skyScale).rgb;
    // Deeper blue between the clouds, so their shapes stand out
    color *= 1.0 - vec3(0.95, 0.62, 0.28) * smoothstep(0.08, 0.5, color.b - color.r);

    // Shore: rows 1600 to 2304 of the panorama, 704 of them.
    float row = 2048.0 - up * 1303.7973;
    vec2 landScale = vec2(1.0, 1.85198);
    vec4 land = textureGrad(uShore, vec2(turn, 1.0 - (row - 1600.0) / 704.0), dx * landScale, dy * landScale);
    land.a *= step(1601.0, row);
    // Lift the shadows a little: the camera saw the hills darker than an eye would
    vec3 hills = pow(land.rgb, vec3(0.82)) * 1.2;
    color = mix(color, hills, land.a);

    color = mix(mix(LOW, HIGH, smoothstep(0.0, 0.9, up)), color, uReady);
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
    gl_FragColor.rgb += dither(gl_FragCoord.xy);
  }
`;

// The water, seen the way real water is: a mirror far away, clear and dark near the viewer, with small
// wind waves that bend the reflection. The handwritten note lies on it.
export const lakeShader = {
  name: "Lake",
  uniforms: {
    tDiffuse: { value: null },
    color: { value: null },
    textureMatrix: { value: null },
    uRotation: { value: 0 },
    uTime: { value: 0 },
    uWaves: { value: null },
    uShoreline: { value: null },
    uStart: { value: 0 },
    uTilt: { value: 0 },
    // Rings on the water: place, age in seconds and strength.
    uRings: { value: null },
    uNote: { value: null },
    // Where the note lies, seen from uNoteEye: its angle, near edge, far edge and turn to the side.
    uNoteArea: { value: null },
    uNoteEye: { value: 0 },
    uNoteInk: { value: 0 },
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
    uniform sampler2D tDiffuse, uNote, uWaves;
    uniform vec4 uNoteArea, uRings[${RINGS}];
    uniform float uRotation, uTime, uNoteEye, uNoteInk;
    varying vec4 vProjected;
    varying vec3 vWorld;
    ${noise}
    ${shore}
    const vec3 DEEP = vec3(${WATER.join(", ")});
    const vec3 INK = vec3(0.93, 0.95, 0.90);

    vec2 lean(vec2 at) { return texture2D(uWaves, at).rg; }

    void main() {
      vec3 toEye = cameraPosition - vWorld;
      float far = length(toEye);
      vec3 view = toEye / far;

      // The water ends at the photographed shore.
      float turn = turnOf(-view);
      float below = shoreAt(turn) - asin(-view.y);
      // Grass and mud make the edge uneven, more so where the land is close
      float close = max(asin(view.y) - below, 0.0);
      below += ((vnoise(vec2(turn * 300.0, 3.0)) - 0.5) * 0.07 + (vnoise(vec2(turn * 1900.0, 7.0)) - 0.5) * 0.02) * close;
      // Shallow water lets the photographed bank shine through, so the two melt together
      float soft = fwidth(below) + 0.0004 + 0.11 * close;
      float wet = smoothstep(-0.25 * soft, soft, below);
      if (wet <= 0.0) discard;

      // Waves of three sizes that travel at their own speed. Patches of calm drift between them.
      float s = sin(uRotation), c = cos(uRotation);
      vec2 water = mat2(c, -s, s, c) * vWorld.xz;
      float breeze = smoothstep(0.25, 0.8, vnoise(water * vec2(0.035, 0.09) + uTime * 0.02));
      vec2 slope = lean(water * 0.038 + vec2(0.003, 0.009) * uTime) * 0.55
                 + lean(water * 0.11 + vec2(-0.009, 0.015) * uTime + 0.37) * mix(0.25, 0.5, breeze)
                 + lean(water * 0.33 + vec2(0.02, -0.03) * uTime + 0.71) * mix(0.05, 0.28, breeze);
      slope = mat2(c, s, -s, c) * slope * 0.36;

      // Rings where a fish touched the surface.
      for (int i = 0; i < ${RINGS}; i++) {
        vec4 ring = uRings[i];
        if (ring.w <= 0.0) continue;
        vec2 out_ = vWorld.xz - ring.xy;
        float r = length(out_), front = ring.z * 0.85;
        float shape = exp(-pow((r - front * 0.72) / (0.12 + front * 0.3), 2.0));
        slope += out_ / max(r, 0.05) * cos((r - front) * 15.0) * shape * ring.w * 0.22 * exp(-ring.z * 0.75);
      }

      // Far away the waves are smaller than a pixel: there they only stretch the reflection.
      vec2 mirror = vProjected.xy / vProjected.w;
      vec2 ahead = normalize(view.xz);
      float along = dot(slope, ahead), across = dot(slope, vec2(ahead.y, -ahead.x));
      float grazing = clamp(view.y, 0.0, 1.0);
      vec2 bend = vec2(across * grazing * 1.6, along * 1.7) / (1.0 + far * 0.012);
      float stretch = mix(0.003, 0.05, smoothstep(6.0, 70.0, far)) * mix(0.5, 1.0, breeze);
      // Near the shore the reflection may not reach past the waterline.
      float room = below * 1.02;
      vec3 light = vec3(0.0);
      for (int i = 0; i < 6; i++) {
        // Distant waves are seen on the side that faces the viewer, which mirrors the higher, brighter sky
        float t = 0.3 - float(i) * 0.24 + (hash(gl_FragCoord.xy + float(i)) - 0.5) * 0.16;
        vec2 uv = mirror + bend + vec2(0.0, t * stretch);
        uv.y = min(uv.y, mirror.y + room);
        light += texture2D(tDiffuse, uv).rgb;
      }
      light /= 6.0;

      // How much is mirrored depends on the angle, so every small wave shades itself.
      float facing = clamp(dot(normalize(vec3(-slope.x, 1.0, -slope.y)), view), 0.0, 1.0);
      float shine = 0.02 + 0.98 * pow(1.0 - facing, 5.0);

      // The note lies curved around the viewer, so every letter stands upright, and it stays put while the
      // lake turns beneath it.
      vec2 ray = vec2(vWorld.x, uNoteEye - vWorld.z);
      vec2 at = vec2((atan(ray.x, ray.y) - uNoteArea.w) / uNoteArea.x + 0.5,
                     (length(ray) - uNoteArea.y) / (uNoteArea.z - uNoteArea.y));
      at += slope * vec2(0.03, 0.16);
      float stroke = texture2D(uNote, at).r;
      float around = textureLod(uNote, at, 4.0).r;
      // Calmer, darker water around the letters keeps them readable
      shine *= 1.0 - 0.7 * around * uNoteInk;

      vec3 color = mix(DEEP, light, shine);
      // A dark, wet edge where the water meets the land
      color *= mix(0.7, 1.0, smoothstep(0.0, 0.01, below));
      color = mix(color, INK, min(stroke * 1.4, 1.0) * uNoteInk);
      gl_FragColor = vec4(color, wet);
      #include <colorspace_fragment>
      gl_FragColor.rgb += dither(gl_FragCoord.xy);
    }
  `,
};

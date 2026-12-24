// GLSL for the animals of the lake: egrets above the water, koi below it, and drops between the two.
import { WATER } from "./shaders";

// Direction of the low sun behind the clouds, and the light from it and from the sky.
const daylight = /* glsl */ `
  const vec3 SUN_FROM = vec3(0.62, 0.42, -0.66);
  const vec3 SUN = vec3(1.0, 0.86, 0.66);
  const vec3 SKY = vec3(0.60, 0.70, 0.86);
`;

// Beats the wings: the inner half lifts from the shoulder, and the hand follows late, so it bends down on
// the way up and trails on the way down.
export const birdVertex = /* glsl */ `
  attribute vec3 part;
  attribute vec4 place, wings;
  varying vec3 vPart, vWorld;
  void main() {
    vPart = part;
    vec3 p = position;
    float side = sign(p.x), out_ = abs(p.x);
    if (part.z > 1.5) {
      float phase = wings.x, beat = wings.y;
      float arm = mix(0.12, 0.10 + 0.62 * sin(phase), beat);
      float hand = arm + mix(-0.10, 0.60 * sin(phase - 1.05) - 0.12, beat);
      float joint = 0.44;
      float inner = min(out_, joint), outer = max(out_ - joint, 0.0);
      // The back edge gives way to the air
      float give = -(p.z - 0.2) * 0.35 * cos(phase) * beat * part.x;
      float y = p.y + sin(arm) * inner + sin(hand) * outer + give;
      float x = cos(arm) * inner + cos(hand) * outer * mix(1.0, 0.86, beat * smoothstep(0.0, 1.0, -cos(phase - 0.4) * 0.5 + 0.5));
      // Wings reach forward on the way down and fold back on the way up
      p = vec3(side * x, y, p.z - 0.16 * beat * cos(phase - 1.6) * part.x * part.x);
    }
    // The body rises as the wings press down
    p.y -= 0.05 * wings.y * sin(wings.x - 0.5);
    float lean = wings.z, s = sin(lean), c = cos(lean);
    p.xy = vec2(p.x * c - p.y * s, p.x * s + p.y * c);
    p *= wings.w;
    s = sin(place.w); c = cos(place.w);
    vWorld = vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c) + place.xyz;
    gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
  }
`;

// White feathers: soft shade from below, light shining through the wings, yellow bill and dark legs.
export const birdFragment = /* glsl */ `
  uniform float uDim;
  varying vec3 vPart, vWorld;
  ${daylight}
  void main() {
    vec3 n = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
    if (dot(n, cameraPosition - vWorld) < 0.0) n = -n;
    vec3 base = vec3(0.90, 0.89, 0.85);
    if (vPart.z > 1.5) {
      // Rows of feathers, a little darker towards the back edge
      float quill = 0.5 + 0.5 * sin(vPart.x * 150.0);
      base *= 1.0 - 0.10 * quill * smoothstep(0.35, 1.0, vPart.y) - 0.10 * smoothstep(0.3, 1.0, vPart.y);
    } else if (vPart.z < 0.5) {
      if (vPart.y < 0.13) base = vec3(0.86, 0.55, 0.12);
      if (vPart.y > 0.78) base = vec3(0.10, 0.09, 0.08);
    }
    float sun = max(dot(n, normalize(SUN_FROM)), 0.0);
    float through = vPart.z > 1.5 ? 0.30 * max(dot(-n, normalize(SUN_FROM)), 0.0) : 0.0;
    vec3 color = base * (SKY * mix(0.34, 0.72, n.y * 0.5 + 0.5) + SUN * (0.62 * sun + through));
    // Air between the bird and the viewer
    float haze = 1.0 - exp(-length(cameraPosition - vWorld) * 0.004);
    gl_FragColor = vec4(mix(color, vec3(0.62, 0.68, 0.74), haze), uDim);
    #include <colorspace_fragment>
  }
`;

// Bends a koi along its spine: a wave runs from the head to the tail and grows on the way. "part" holds the
// place along the body, the place around it (or across the fin) and the kind of part.
export const fishVertex = /* glsl */ `
  uniform float uTime;
  attribute vec3 part;
  attribute vec4 place, swim;
  attribute vec3 look;
  varying vec3 vPart, vLocal, vWorld, vLook, vNormal_;
  void main() {
    vPart = part;
    vLook = look;
    vec3 p = position;
    vLocal = position;
    // Side fins paddle slowly
    if (part.z > 1.5 && part.z < 2.5) {
      float flap = sin(swim.x * 0.45 + look.x * 20.0 + sign(p.x) * 0.5) * 0.35 - 0.15;
      float reach = max(abs(p.x) - 0.09, 0.0);
      p.y += reach * flap;
      p.z -= reach * (0.25 + 0.2 * flap);
    }
    float along = 0.5 - p.z;
    float sway = swim.z * (0.012 + 0.02 * along + 0.085 * along * along);
    float wave = swim.x - along * 5.2;
    float curve = swim.y * (along - 0.35) * (along - 0.35) * 0.55;
    float slope = swim.z * (0.02 + 0.17 * along) * sin(wave) - sway * 5.2 * cos(wave) + swim.y * (along - 0.35) * 1.1;
    p.z += p.x * slope * 0.9;
    p.x += sway * sin(wave) + curve;
    p *= look.z;
    vec3 n = normal;
    n.z -= n.x * slope * 0.9;
    // Nose up or down, only while leaping
    float s = sin(swim.w), c = cos(swim.w);
    p.yz = vec2(p.y * c + p.z * s, p.z * c - p.y * s);
    n.yz = vec2(n.y * c + n.z * s, n.z * c - n.y * s);
    s = sin(place.w); c = cos(place.w);
    vWorld = vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c) + place.xyz;
    vNormal_ = vec3(n.x * c + n.z * s, n.y, -n.x * s + n.z * c);
    // Below the surface the ripples make it waver
    float under = smoothstep(0.0, -0.1, vWorld.y);
    vWorld.x += under * 0.018 * sin(vWorld.z * 5.0 + uTime * 1.3);
    vWorld.z += under * 0.03 * sin(vWorld.x * 4.0 - uTime * 1.1);
    gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
  }
`;

// Koi skin: white, with orange or red patches and sometimes black ones, seen through green water.
export const fishFragment = /* glsl */ `
  uniform vec4 uNoteArea;
  // Corner of the screen that holds the page title, in pixels
  uniform vec4 uQuiet;
  uniform float uNoteEye, uNoteInk, uDim;
  varying vec3 vPart, vLocal, vWorld, vLook, vNormal_;
  ${daylight}
  float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float vnoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  void main() {
    vec3 n = normalize(vNormal_);
    if (dot(n, cameraPosition - vWorld) < 0.0) n = -n;
    bool fin = vPart.z > 0.5;

    // Patches with soft, uneven edges, in the colours of this fish
    vec2 at = vec2(vLocal.z * 5.5, atan(vLocal.x, vLocal.y + 0.05) * 1.1) + vLook.x * 37.0;
    at += (vec2(vnoise(at * 4.0), vnoise(at * 4.0 + 5.0)) - 0.5) * 0.45;
    float patches = vnoise(at) * 0.75 + vnoise(at * 2.6) * 0.25;
    // The belly stays pale
    patches -= 0.35 * smoothstep(0.0, -0.09, vLocal.y);
    vec3 white = vec3(0.86, 0.82, 0.73), red = mix(vec3(0.80, 0.12, 0.02), vec3(0.92, 0.36, 0.04), fract(vLook.x * 7.0));
    vec3 skin = mix(white, red, smoothstep(vLook.y - 0.035, vLook.y + 0.035, patches));
    float black = vnoise(at * 2.1 + 11.0);
    if (fract(vLook.x * 13.0) > 0.6) skin = mix(skin, vec3(0.035, 0.035, 0.04), smoothstep(0.70, 0.80, black) * 0.9);

    float alpha = 1.0;
    if (fin) {
      // Thin fins with fine rays that end in a clear edge
      float ray = 0.5 + 0.5 * sin(vPart.y * 60.0);
      skin = mix(skin, white, 0.55) * (0.8 + 0.2 * ray);
      alpha = mix(0.85, 0.30, smoothstep(0.1, 1.0, vPart.x));
    } else {
      // Scales, a paler head and dark eyes
      vec2 cell = vec2(vLocal.z * 46.0, atan(vLocal.x, vLocal.y + 0.02) * 9.0);
      cell.y += 0.5 * mod(floor(cell.x), 2.0);
      float scale = smoothstep(0.55, 0.2, length(fract(cell) - 0.5));
      skin *= mix(1.0, 0.94 + 0.08 * scale, smoothstep(0.32, 0.24, vLocal.z));
      float eye = length(vec3(abs(vLocal.x) - 0.062, vLocal.y - 0.022, vLocal.z - 0.40));
      skin = mix(vec3(0.02), skin, smoothstep(0.013, 0.018, eye));
    }
    vec3 color = skin * (SKY * mix(0.22, 0.85, n.y * 0.5 + 0.5) + SUN * 0.5 * max(dot(n, normalize(SUN_FROM)), 0.0));
    // A wet back shines
    vec3 view = normalize(cameraPosition - vWorld);
    vec3 halfway = normalize(view + normalize(SUN_FROM));
    float gloss = pow(max(dot(n, halfway), 0.0), 40.0);

    // Under water: colour fades with depth, and the surface mirrors part of the view
    float depth = max(-vWorld.y, 0.0);
    float under = smoothstep(0.02, -0.03, vWorld.y);
    float path = depth / max(view.y, 0.12);
    vec3 clear = exp(-path * vec3(0.50, 0.36, 0.52));
    vec3 deep = vec3(${WATER.join(", ")});
    color = mix(color + gloss * 0.35, mix(deep, color * vec3(0.90, 0.95, 0.80), clear), under);
    alpha *= mix(1.0, (0.12 + 0.88 * clear.g) * (1.0 - 0.7 * pow(1.0 - view.y, 4.0)), under);

    // Fish step back below the handwriting
    vec2 ray = vec2(vWorld.x, uNoteEye - vWorld.z);
    float across = abs((atan(ray.x, ray.y) - uNoteArea.w) / uNoteArea.x) * 2.0;
    float deepness = abs((length(ray) - 0.5 * (uNoteArea.y + uNoteArea.z)) / (uNoteArea.z - uNoteArea.y)) * 2.0;
    alpha *= 1.0 - 0.9 * uNoteInk * (1.0 - smoothstep(0.95, 1.2, max(across, deepness)));
    vec2 past = max(gl_FragCoord.xy - uQuiet.xy, 0.0) / uQuiet.zw;
    alpha *= mix(0.22, 1.0, max(under < 0.5 ? 1.0 : 0.0, smoothstep(0.0, 1.0, max(past.x, past.y))));
    gl_FragColor = vec4(color, alpha * uDim);
    #include <colorspace_fragment>
  }
`;

// Drops thrown up by a leaping fish.
export const dropVertex = /* glsl */ `
  uniform float uHeight;
  attribute vec4 drop;
  varying float vLife;
  void main() {
    vLife = drop.w;
    vec4 view = viewMatrix * vec4(drop.xyz, 1.0);
    gl_Position = projectionMatrix * view;
    gl_PointSize = drop.w > 0.0 ? clamp(uHeight * 0.034 / -view.z, 1.5, 9.0) : 0.0;
  }
`;

// A clear bead with a bright rim.
export const dropFragment = /* glsl */ `
  varying float vLife;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    if (d > 1.0) discard;
    gl_FragColor = vec4(mix(vec3(0.75, 0.84, 0.90), vec3(1.0), 1.0 - d), (0.35 + 0.5 * d) * min(vLife * 3.0, 1.0));
    #include <colorspace_fragment>
  }
`;

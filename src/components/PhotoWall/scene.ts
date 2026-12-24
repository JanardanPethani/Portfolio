// Three.js engine for the photo wall. Framework-free: the React component only calls its methods.
import {
  CircleGeometry,
  ImageBitmapLoader,
  Mesh,
  PerspectiveCamera,
  PlaneGeometry,
  Raycaster,
  Scene,
  ShaderMaterial,
  SRGBColorSpace,
  Texture,
  TextureLoader,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderer,
} from "three";
import { Reflector } from "three/addons/objects/Reflector.js";
import { photoFullSrc, photoSrc, type Photo } from "@/lib/photos-data";
import { createBirds } from "./birds";
import { createClips } from "./clips";
import { createFish } from "./fish";
import {
  BORDER,
  buildTiles,
  DROP,
  hitTile,
  RADIUS,
  wrapAngle,
  type Tile,
} from "./layout";
import { createLandscape, SHORE_SRC, SKY_SRC } from "./landscape";
import { createLights } from "./lights";
import { createNote } from "./note";
import { createPosts } from "./posts";
import { lakeShader, photoFragment, photoVertex } from "./shaders";
import { createWaves } from "./waves";

// Camera placement and motion feel.
const CAMERA = { y: 2.5, z: 3.9, lookY: 3.3, fov: 52 };
const OPEN_DISTANCE = 2.4;
const OPEN_SECONDS = 1.05;
// How far the lake reaches, and how much of a photo stays visible when another one is open or
// pointed at.
const LAKE_RADIUS = 700;
// Where the nearest bank begins; the koi stay on this side of it.
const SHALLOWS = 12.6;
const FADED = { open: 0.04, hover: 0.5 };

// The note on the water: its top edge as a share of the screen height, just in front of the posts, its height in pixels, and the room it leaves at the sides.
const NOTE = { top: 0.835, height: { share: 0.088, min: 50, max: 104 }, side: 38 };

// Pixels taken by the page's title (bottom left) and view button (bottom right), which the note must
// not touch. The small title has no hint below it on short screens; see PhotoWall.tsx.
const pageControls = (width: number, height: number) =>
  width > 768
    ? { title: 392, button: 190, above: 140 }
    : { title: 215, button: 160, above: height <= 700 ? 78 : 98 };

// Angles beyond the visible arc at which photos start to load and are let go again, and the
// turning speed above which nothing new is requested.
const LOAD_MARGIN = 0.35;
const RELEASE_MARGIN = 2;
const LOAD_SPEED = 4;

// When photo details sit beside the photo. Matches the "beside" variant in globals.css.
const SIDE_BY_SIDE =
  "(min-width: 1024px), (min-width: 640px) and (min-aspect-ratio: 7/5)";

export interface PhotoWallOptions {
  photos: Photo[];
  note: string[];
  noteFont: string;
  onHover: (photo: number | null) => void;
  onPick: (photo: number | null) => void;
  onSwipe: (direction: 1 | -1) => void;
  onMove: () => void;
  onLost: () => void;
}

export interface PhotoWallScene {
  open: (photo: number | null) => void;
  focus: (photo: number | null) => void;
  turn: (direction: 1 | -1) => void;
  dispose: () => void;
}

interface TileView extends Tile {
  mesh: Mesh<PlaneGeometry, ShaderMaterial>;
  lift: number;
  dim: number;
  open: number;
  delay: number;
  // Swing around the clip, its speed, and how heavy the print feels.
  swing: number;
  swingSpeed: number;
  weight: number;
}

// Frame-rate independent easing towards a target.
const damp = (from: number, to: number, speed: number, dt: number) =>
  to + (from - to) * Math.exp(-speed * dt);
const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));
const easeInOut = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeOut = (t: number) => 1 - Math.pow(1 - t, 4);

export function createPhotoWall(
  canvas: HTMLCanvasElement,
  options: PhotoWallOptions
): PhotoWallScene {
  const { photos } = options;
  const coarse = window.matchMedia("(pointer: coarse)").matches;

  const renderer = new WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
  });
  // The colour of the sky near the horizon, shown for the moment before the first frame
  renderer.setClearColor(0xe4e8ec);
  const scene = new Scene();
  const camera = new PerspectiveCamera(CAMERA.fov, 1, 0.1, 2000);

  let disposed = false;

  // Clock and turn of the lake, shared by the sky, the water and what lives there.
  const world = { uRotation: { value: 0 }, uTime: { value: 0 } };
  const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

  // Sky, shore and the lake that mirrors them.
  const landscape = createLandscape(world);
  const mirrorSize = coarse ? 512 : 1024;
  const lake = new Reflector(new CircleGeometry(LAKE_RADIUS, 96), {
    textureWidth: mirrorSize,
    textureHeight: mirrorSize,
    clipBias: 0.001,
    multisample: coarse ? 0 : 4,
    shader: lakeShader,
  });
  lake.rotation.x = -Math.PI / 2;
  const lakeMaterial = lake.material as ShaderMaterial;
  // See-through where the shore begins, and never in the way of the fish below it
  lakeMaterial.transparent = true;
  lakeMaterial.depthWrite = false;
  const lakeUniforms = lakeMaterial.uniforms;
  const waves = createWaves(Math.min(8, maxAnisotropy));
  Object.assign(lakeUniforms, world);
  lakeUniforms.uWaves.value = waves;
  for (const name of ["uShoreline", "uStart", "uTilt"] as const)
    lakeUniforms[name] = landscape.uniforms[name];
  scene.add(landscape.sky, lake);

  // The note on the water; laid out again when its font arrives.
  const note = createNote(
    options.note,
    options.noteFont,
    maxAnisotropy,
    () => {
      if (!disposed) resize();
    }
  );
  const noteArea = new Vector4(1, 0, -1, 0);
  lakeUniforms.uNote.value = note.texture;
  lakeUniforms.uNoteArea.value = noteArea;
  // A little behind the camera, so the letters still lean very slightly away.
  const noteEye = CAMERA.z + 0.8;
  lakeUniforms.uNoteEye.value = noteEye;

  // Egrets over the lake and koi in it. The mirror leaves the fish out: they are under the water.
  const birds = createBirds();
  const pond = { eye: CAMERA.z, near: 6.6, far: 15, side: 0.62 };
  const fish = createFish(coarse ? 7 : 11, pond, {
    uNoteArea: lakeUniforms.uNoteArea,
    uNoteEye: lakeUniforms.uNoteEye,
    uNoteInk: lakeUniforms.uNoteInk,
  });
  lakeUniforms.uRings.value = fish.rings;
  const drawMirror = lake.onBeforeRender;
  lake.onBeforeRender = function (...parts) {
    fish.group.visible = false;
    drawMirror.apply(this, parts);
    fish.group.visible = true;
  };
  scene.add(birds.mesh, fish.group);

  // Textures of each photo: an inline preview, the wall copy, and the full copy once opened.
  const loader = new TextureLoader();
  // Decodes photos off the main thread, so walking stays smooth while new ones arrive.
  const bitmapLoader = new ImageBitmapLoader();
  bitmapLoader.setOptions({ imageOrientation: "flipY", premultiplyAlpha: "none" });
  const blank = new Texture();
  const slot = () => ({
    map: { value: blank },
    shown: { value: 0 },
    state: "idle" as "idle" | "loading" | "ready",
  });
  type Slot = ReturnType<typeof slot>;
  const media = photos.map(() => ({ blur: { value: blank }, wall: slot(), full: slot() }));
  const prepare = (texture: Texture) => {
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = Math.min(8, maxAnisotropy);
    renderer.initTexture(texture);
    return texture;
  };
  let previews = 0;
  photos.forEach((photo, i) => {
    loader.load(photo.blur, (texture) => {
      if (disposed) return texture.dispose();
      media[i].blur.value = prepare(texture);
      previews++;
    });
  });

  // The pictures of the sky and the shore. The wall waits for them, but not for ever: without them the lake
  // lies under a plain morning sky.
  let scenery: "loading" | "ready" | "missing" = "loading";
  // Holds the sharp photos back at the start, so they do not slow the scenery down. Previews show meanwhile.
  let sceneryFirst = true;
  const picture = (src: string) =>
    bitmapLoader.loadAsync(src).then((bitmap) => {
      const texture = new Texture(bitmap as unknown as HTMLImageElement);
      texture.flipY = false;
      return texture;
    });
  Promise.all([picture(SKY_SRC), picture(SHORE_SRC)]).then(
    (pictures) => {
      if (disposed) return pictures.forEach((texture) => texture.dispose());
      const [sky, shore] = pictures;
      landscape.show(sky, shore);
      pictures.forEach(prepare);
      scenery = "ready";
    },
    () => (scenery = "missing")
  );

  // Decoded photos waiting for the GPU; the main loop uploads one per frame.
  const uploads: { target: Slot; bitmap: ImageBitmap }[] = [];
  const load = (target: Slot, src: string) => {
    if (target.state !== "idle") return;
    target.state = "loading";
    bitmapLoader.load(
      src,
      (bitmap) => {
        if (disposed || target.state !== "loading") return bitmap.close();
        uploads.push({ target, bitmap });
      },
      undefined,
      () => (target.state = "idle")
    );
  };
  const uploadNext = () => {
    const next = uploads.shift();
    if (!next) return;
    const texture = new Texture(next.bitmap as unknown as HTMLImageElement);
    texture.flipY = false;
    texture.needsUpdate = true;
    next.target.map.value = prepare(texture);
    next.target.state = "ready";
    next.bitmap.close();
  };
  // Frees a photo the visitor has walked away from. It comes back from the browser cache.
  const release = (target: Slot) => {
    if (target.state !== "ready") return;
    target.map.value.dispose();
    target.map.value = blank;
    target.shown.value = 0;
    target.state = "idle";
  };

  const { tiles: layout, strings, posts: postAngles, loop } = buildTiles(photos);

  // Uniforms every tile, string and clip shares.
  const shared = {
    uRadius: { value: RADIUS },
    uRotation: { value: 0 },
    uLoop: { value: loop },
    uDrop: { value: DROP },
    uBorder: { value: BORDER },
    uVelocity: { value: 0 },
    uOpenCenter: { value: new Vector3() },
  };

  // Photo tiles.
  const photoGeometry = new PlaneGeometry(1, 1, 20, 16);
  const tiles: TileView[] = layout.map((tile, i) => {
    const { blur, wall: small, full } = media[i];
    const own = {
      uAngle: { value: tile.angle },
      uY: { value: tile.y },
      uSize: { value: new Vector2(tile.width, tile.height) },
      uIntro: { value: 0 },
    };
    const mesh = new Mesh(
      photoGeometry,
      new ShaderMaterial({
        vertexShader: photoVertex,
        fragmentShader: photoFragment,
        transparent: true,
        uniforms: {
          ...shared,
          ...own,
          uBlur: blur,
          uMap: small.map,
          uMapFull: full.map,
          uReady: small.shown,
          uFull: full.shown,
          uDim: { value: 1 },
          uLift: { value: 0 },
          uTurn: { value: tile.tilt },
          uCorners: { value: new Vector4() },
          uOpenRight: { value: new Vector3() },
          uOpenUp: { value: new Vector3() },
        },
      })
    );
    mesh.frustumCulled = false;
    mesh.renderOrder = 2;
    scene.add(mesh);
    return {
      ...tile, mesh, lift: 0, dim: 1, open: 0, delay: Math.random(),
      swing: 0, swingSpeed: 0, weight: 0.8 + Math.random() * 0.5,
    };
  });

  // Fairy lights that carry the photos, the posts they are tied to, and the clips.
  const lights = createLights(strings, shared);
  const clips = createClips(layout, shared);
  const posts = createPosts(postAngles, shared);
  scene.add(posts.mesh, lights.group, clips.mesh);

  // Motion and interaction state. The wall starts turned away and swings into place.
  let rotation = -1.5;
  let targetRotation = 0;
  let velocity = 0;
  let speed = 0;
  let intro = 0;
  let hovered = -1;
  let opened = -1;
  let moved = false;
  let width = 1;
  let height = 1;
  let visibleAngle = 1.3;
  let sideBySide = false;
  let mouse: { x: number; y: number } | null = null;
  const pointer = new Vector2();
  const look = new Vector2();
  const raycaster = new Raycaster();
  const drag = { active: false, id: -1, x: 0, startX: 0, startY: 0, speed: 0, time: 0, far: false };

  // Tells the page once that the visitor has started exploring.
  const noteMove = () => {
    if (moved) return;
    moved = true;
    options.onMove();
  };

  // Finds the tile under a screen position by intersecting the view ray with the cylinder.
  const pickAt = (clientX: number, clientY: number) => {
    const rect = canvas.getBoundingClientRect();
    const ndc = new Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      1 - ((clientY - rect.top) / rect.height) * 2
    );
    raycaster.setFromCamera(ndc, camera);
    const { origin: o, direction: d } = raycaster.ray;
    const a = d.x * d.x + d.z * d.z;
    const b = o.x * d.x + o.z * d.z;
    const c = o.x * o.x + o.z * o.z - RADIUS * RADIUS;
    const t = (-b + Math.sqrt(b * b - a * c)) / a;
    const x = o.x + d.x * t;
    const z = o.z + d.z * t;
    return hitTile(tiles, loop, Math.atan2(x, -z) - rotation, o.y + d.y * t);
  };

  // Turns the wall by the shortest way until a tile faces the viewer.
  const faceTile = (index: number) => {
    targetRotation = rotation + wrapAngle(-tiles[index].angle - rotation, loop);
  };
  const setHovered = (index: number) => {
    if (index === hovered) return;
    hovered = index;
    canvas.style.cursor = opened >= 0 ? "zoom-out" : index >= 0 ? "pointer" : "grab";
    options.onHover(index >= 0 ? index : null);
  };
  const open = (photo: number | null) => {
    if (photo === null) {
      opened = -1;
      canvas.style.cursor = "grab";
      return;
    }
    opened = photo;
    tiles[opened].delay = Math.random();
    faceTile(opened);
    load(media[photo].full, photoFullSrc(photos[photo]));
    setHovered(-1);
    canvas.style.cursor = "zoom-out";
    noteMove();
  };

  // Pointer input: drag to turn, tap to open, swipe between photos while one is open.
  const radiansPerPixel = () =>
    (2 * (RADIUS + CAMERA.z) * Math.tan((camera.fov * Math.PI) / 360)) / height / RADIUS;
  const onPointerDown = (e: PointerEvent) => {
    if (e.button !== 0 || drag.active) return;
    canvas.setPointerCapture(e.pointerId);
    Object.assign(drag, {
      active: true, id: e.pointerId, x: e.clientX, startX: e.clientX,
      startY: e.clientY, speed: 0, time: e.timeStamp, far: false,
    });
    if (opened < 0) targetRotation = rotation;
  };
  const onPointerMove = (e: PointerEvent) => {
    if (e.pointerType === "mouse") {
      mouse = { x: e.clientX, y: e.clientY };
      pointer.set((e.clientX / width) * 2 - 1, (e.clientY / height) * 2 - 1);
    }
    if (!drag.active) {
      if (e.pointerType === "mouse" && opened < 0) setHovered(pickAt(e.clientX, e.clientY));
      return;
    }
    if (e.pointerId !== drag.id) return;
    if (Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > 6) {
      if (!drag.far && opened < 0) {
        canvas.style.cursor = "grabbing";
        noteMove();
      }
      drag.far = true;
    }
    if (opened >= 0) return;
    const turn = (e.clientX - drag.x) * radiansPerPixel();
    const dt = Math.max(e.timeStamp - drag.time, 1) / 1000;
    drag.speed = drag.speed * 0.6 + (turn / dt) * 0.4;
    drag.x = e.clientX;
    drag.time = e.timeStamp;
    targetRotation += turn;
  };
  const onPointerUp = (e: PointerEvent) => {
    if (!drag.active || e.pointerId !== drag.id) return;
    drag.active = false;
    const dx = e.clientX - drag.startX;
    if (e.type === "pointercancel") return;
    if (opened >= 0) {
      if (!drag.far) options.onPick(null);
      else if (Math.abs(dx) > 40) options.onSwipe(dx < 0 ? 1 : -1);
    } else if (drag.far) {
      // Let go: carry the throw on, unless the finger had already stopped.
      if (e.timeStamp - drag.time < 80) targetRotation += clamp(drag.speed, -5, 5) * 0.45;
      canvas.style.cursor = "grab";
    } else {
      const index = pickAt(e.clientX, e.clientY);
      if (index >= 0) {
        hovered = index;
        options.onPick(index);
      }
    }
  };
  const onPointerLeave = () => {
    if (!drag.active) setHovered(-1);
    pointer.set(0, 0);
    mouse = null;
  };
  const onWheel = (e: WheelEvent) => {
    // Leave pinch and ctrl-wheel zoom to the browser.
    if (e.ctrlKey) return;
    e.preventDefault();
    if (opened >= 0) return;
    const raw = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    const pixels = e.deltaMode === 1 ? raw * 32 : raw;
    targetRotation -= clamp(pixels, -240, 240) * 0.0016;
    noteMove();
  };
  const onLost = (e: Event) => {
    e.preventDefault();
    options.onLost();
  };
  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("pointercancel", onPointerUp);
  canvas.addEventListener("pointerleave", onPointerLeave);
  canvas.addEventListener("wheel", onWheel, { passive: false });
  canvas.addEventListener("webglcontextlost", onLost);

  // Keeps the canvas, camera and visible arc in step with the window.
  let pixelRatio = Math.min(window.devicePixelRatio, coarse ? 1.75 : 2);
  // Finds the patch of water that shows the note at the wanted size on this screen, stretched away
  // from the viewer like road markings so the letters keep their shape. Beside the title if there is
  // room; above it otherwise, looking down a little further on small phones to make space.
  let lookY = CAMERA.lookY;
  const layNote = () => {
    const slope = Math.tan((camera.fov * Math.PI) / 360);
    const angleAt = (y: number) => Math.atan((2 * y - 1) * slope);
    const reach = CAMERA.z + RADIUS;
    const controls = pageControls(width, height);
    const aspect = note.width / note.height;
    const wanted = clamp(height * NOTE.height.share, NOTE.height.min, NOTE.height.max);
    let tall = Math.min(wanted, (width - 2 * NOTE.side) / aspect);
    let top = NOTE.top;
    let shift = 0;
    const crowded = (width - tall * aspect) / 2 < controls.title;
    const above = (height - controls.above - tall) / height;
    if (crowded && above < top) {
      if (width > 768) {
        tall = Math.min(tall, (width - controls.title - controls.button) / aspect);
        shift = Math.max(0, controls.title - (width - tall * aspect) / 2);
      } else top = above;
    }
    // Keep the posts standing just behind the note.
    const pitch = Math.atan((CAMERA.lookY - CAMERA.y) / reach) - angleAt(NOTE.top) + angleAt(top);
    lookY = CAMERA.y + Math.tan(pitch) * reach;
    const distanceAt = (y: number) => CAMERA.y / Math.tan(angleAt(y) - pitch);
    const far = distanceAt(top);
    const near = distanceAt(top + tall / height);
    const middle = (near + far) / 2;
    const unit = (2 * slope * Math.hypot(middle, CAMERA.y)) / height;
    // From pixels to angles and distances as seen from the note's eye, with room for the pool.
    const back = noteEye - CAMERA.z;
    const angle = (tall * aspect * unit) / (middle + back);
    const spread = (note.pool / note.height) * (far - near);
    noteArea.set(
      angle * (1 + (2 * note.pool) / note.width),
      near + back - spread,
      far + back + spread,
      (shift * unit) / (middle + back)
    );
  };
  const resize = () => {
    width = canvas.clientWidth || 1;
    height = canvas.clientHeight || 1;
    sideBySide = window.matchMedia(SIDE_BY_SIDE).matches;
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    const half = Math.atan(Math.tan((camera.fov * Math.PI) / 360) * camera.aspect);
    layNote();
    fish.uniforms.uHeight.value = height * pixelRatio;
    // The koi keep to the water in view, and pale down where the page title stands
    const bottom = Math.atan(Math.tan((camera.fov * Math.PI) / 360)) - Math.atan((lookY - CAMERA.y) / (CAMERA.z + RADIUS));
    pond.near = Math.max(4.5, (CAMERA.y / Math.tan(bottom)) * 1.04);
    pond.far = Math.min(pond.near * 2, SHALLOWS);
    // On a narrow screen the note takes up the whole width, so they swim in the open water beyond it
    if (noteArea.x > half * 1.3) {
      pond.near = noteArea.z - (noteEye - CAMERA.z) + 0.2;
      pond.far = Math.max(SHALLOWS, pond.near + 2);
    }
    pond.side = Math.min(0.62, half * 0.95);
    const controls = pageControls(width, height);
    const edge = 50 * pixelRatio;
    fish.uniforms.uQuiet.value.set((controls.title - 40) * pixelRatio, (controls.above - 10) * pixelRatio, edge, edge);
    visibleAngle = half + Math.asin((CAMERA.z * Math.sin(half)) / RADIUS) + 0.4;
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  // Where an opened photo floats: beside its caption on wide screens, above it on phones.
  const right = new Vector3();
  const up = new Vector3();
  const forward = new Vector3();
  const updateOpenTarget = () => {
    camera.updateMatrixWorld();
    camera.matrixWorld.extractBasis(right, up, forward);
    const unit = (2 * OPEN_DISTANCE * Math.tan((camera.fov * Math.PI) / 360)) / height;
    const edge = Math.min(48, height * 0.05);
    const box = sideBySide
      ? { x: width * 0.06, y: 60 + edge / 2, w: width * 0.58, h: height - 60 - edge * 1.5 }
      : { x: 16, y: 68, w: width - 32, h: height - 68 - 200 };
    const cx = (box.x + box.w / 2 - width / 2) * unit;
    const cy = (height / 2 - (box.y + box.h / 2)) * unit;
    shared.uOpenCenter.value
      .copy(camera.position)
      .addScaledVector(forward, -OPEN_DISTANCE)
      .addScaledVector(right, cx)
      .addScaledVector(up, cy);
    return { w: Math.max(box.w, 80) * unit, h: Math.max(box.h, 80) * unit };
  };

  // Loads a photo as it comes near, fades it in, and lets it go once it is far behind.
  const updateMedia = (index: number, distance: number, margin: number, dt: number) => {
    const { wall: small, full } = media[index];
    if (index === opened || (distance < visibleAngle + margin && Math.abs(speed) < LOAD_SPEED))
      if (!sceneryFirst) load(small, photoSrc(photos[index]));
    else if (distance > visibleAngle + RELEASE_MARGIN && tiles[index].open === 0) {
      release(small);
      release(full);
    }
    if (small.state === "ready") small.shown.value = damp(small.shown.value, 1, 4, dt);
    if (full.state === "ready") full.shown.value = damp(full.shown.value, 1, 6, dt);
  };

  // Swings a print around its clip: it trails behind the moving wall, overshoots and settles, and
  // stirs a little at rest. Two clips hold a print level, so that one only lifts.
  const updateSwing = (tile: TileView, dt: number) => {
    if (tile.clips.length > 1) return;
    const breeze = Math.sin(time * 0.9 * tile.weight + tile.delay * 40) * 0.009;
    const pull = (breeze - velocity * 0.1 - tile.swing) * 38 * tile.weight;
    tile.swingSpeed += (pull - tile.swingSpeed * 3) * dt;
    tile.swing = clamp(tile.swing + tile.swingSpeed * dt, -0.14, 0.14);
  };

  // Advances one tile's lift, dimming, entrance and open morph.
  const updateTile = (tile: TileView, index: number, dt: number, box: { w: number; h: number }) => {
    const isOpen = index === opened;
    const away = wrapAngle(tile.angle + rotation, loop);
    // During the entrance, load what will be in view at the end, not what swings past.
    if (intro < 1) updateMedia(index, Math.abs(wrapAngle(tile.angle + targetRotation, loop)), 0, dt);
    else updateMedia(index, Math.abs(away), LOAD_MARGIN, dt);
    tile.open = clamp(tile.open + (isOpen ? dt : -dt) / OPEN_SECONDS, 0, 1);
    tile.lift = damp(tile.lift, index === hovered ? 0.7 : 0, 9, dt);
    updateSwing(tile, dt);
    const dimTo = isOpen ? 1 : opened >= 0 ? FADED.open : hovered >= 0 && index !== hovered ? FADED.hover : 1;
    tile.dim = damp(tile.dim, dimTo, 6, dt);
    tile.mesh.visible = Math.abs(away) < visibleAngle || tile.open > 0;
    if (!tile.mesh.visible) return;

    const u = tile.mesh.material.uniforms;
    u.uAngle.value = away;
    u.uDim.value = tile.dim;
    u.uLift.value = tile.lift + 0.03 + Math.sin(time * 0.7 * tile.weight + tile.delay * 25) * 0.03;
    u.uTurn.value = tile.tilt + tile.swing;
    u.uIntro.value = easeOut(clamp(intro * 1.6 - Math.abs(away) * 0.35 - tile.row * 0.12, 0, 1));
    const flying = tile.open > 0;
    tile.mesh.renderOrder = flying ? 10 + tile.open : 2;
    tile.mesh.material.depthTest = !flying;
    if (!flying) {
      u.uCorners.value.set(0, 0, 0, 0);
      return;
    }
    // Each corner leaves at a slightly different moment, so the photo peels off the wall.
    const corner = (n: number) => {
      const wait = ((tile.delay + n * 0.37) % 1) * 0.35;
      return easeInOut(clamp(tile.open * 1.35 - wait, 0, 1));
    };
    u.uCorners.value.set(corner(0), corner(1), corner(2), corner(3));
    // Opened, the photo fills the frame without its paper edge.
    const photoWidth = tile.width - 2 * BORDER;
    const photoHeight = tile.height - 2 * BORDER;
    const scale = Math.min(box.w / photoWidth, box.h / photoHeight);
    u.uOpenRight.value.copy(right).multiplyScalar(photoWidth * scale);
    u.uOpenUp.value.copy(up).multiplyScalar(photoHeight * scale);
  };

  // Lowers the resolution if the device cannot keep up.
  let slowFrames = 0;
  const watchSpeed = (ms: number) => {
    slowFrames = ms > 24 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
    if (slowFrames < 45 || pixelRatio <= 1) return;
    pixelRatio = Math.max(1, pixelRatio - 0.4);
    slowFrames = 0;
    resize();
  };

  // Main loop.
  let last = performance.now();
  let time = 0;
  const started = last;
  const frame = (now: number) => {
    const ms = now - last;
    const dt = Math.min(ms / 1000, 0.05);
    last = now;
    time += dt;
    if (time > 3 && ms < 200) watchSpeed(ms);

    if (scenery !== "loading" || now - started > 4000) sceneryFirst = false;

    // Start the entrance as soon as the inline previews are decoded.
    if ((previews === photos.length && scenery !== "loading") || now - started > 2500) intro = Math.min(1, intro + dt / 2);
    const before = rotation;
    const follow = drag.active && drag.far ? 22 : intro < 1 ? 2.2 : 5;
    if (intro > 0) rotation = damp(rotation, targetRotation, follow, dt);
    speed = dt > 0 ? (rotation - before) / dt : 0;
    velocity = damp(velocity, clamp(speed / 2.6, -1, 1), 9, dt);
    shared.uVelocity.value = velocity;
    // The wall can turn under a still mouse, so refresh what it points at.
    if (mouse && !drag.active && opened < 0 && Math.abs(speed) > 0.02)
      setHovered(pickAt(mouse.x, mouse.y));

    // Camera: a slow, gentle sway plus a small parallax towards the pointer.
    look.x = damp(look.x, opened >= 0 ? 0 : pointer.x, 3, dt);
    look.y = damp(look.y, opened >= 0 ? 0 : pointer.y, 3, dt);
    const swayX = Math.sin(time * 0.41) * 0.018;
    const swayY = Math.sin(time * 0.53 + 1) * 0.014;
    camera.position.set(look.x * 0.45 + swayX, CAMERA.y - look.y * 0.25 + swayY, CAMERA.z);
    camera.lookAt(look.x * 0.75, lookY - look.y * 0.35, -RADIUS);
    camera.rotateZ(-velocity * 0.01);

    uploadNext();
    const box = updateOpenTarget();
    tiles.forEach((tile, i) => updateTile(tile, i, dt, box));
    world.uRotation.value = rotation;
    world.uTime.value = time;
    if (scenery === "ready")
      landscape.uniforms.uReady.value = Math.min(1, landscape.uniforms.uReady.value + dt * 1.5);
    birds.update(dt, rotation - before);
    fish.update(dt, rotation - before);
    shared.uRotation.value = rotation;
    // Clips stay on the string and fade back while their photo is open.
    clips.update((photo) => ({
      turn: tiles[photo].tilt + tiles[photo].swing,
      dim: photo === opened ? FADED.open : tiles[photo].dim,
      intro: tiles[photo].mesh.material.uniforms.uIntro.value,
    }));
    // The lights come on as the photos land; lights and posts fade back while one is open.
    lights.uniforms.uTime.value = time;
    lights.uniforms.uIntro.value = intro;
    lights.uniforms.uDim.value = damp(lights.uniforms.uDim.value, opened >= 0 ? 0.12 : 1, 5, dt);
    posts.uniforms.uIntro.value = Math.min(1, intro * 3);
    posts.uniforms.uDim.value = lights.uniforms.uDim.value;
    // The note appears last and steps back while a photo is open.
    const noteInk = opened >= 0 ? 0 : clamp(intro * 3 - 2, 0, 1);
    lakeUniforms.uNoteInk.value = damp(lakeUniforms.uNoteInk.value, noteInk, 4, dt);
    renderer.render(scene, camera);
  };
  renderer.setAnimationLoop(frame);

  return {
    open,
    // Keyboard focus: bring the photo round and highlight it.
    focus(photo) {
      if (opened >= 0) return;
      if (photo === null) return setHovered(-1);
      // Ignore a resting mouse until it moves again, so it cannot steal the highlight.
      mouse = null;
      faceTile(photo);
      setHovered(photo);
      noteMove();
    },
    turn(direction) {
      if (opened >= 0) return;
      targetRotation -= direction * 0.38;
      noteMove();
    },
    // Releases every GPU resource and listener.
    dispose() {
      disposed = true;
      renderer.setAnimationLoop(null);
      observer.disconnect();
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointercancel", onPointerUp);
      canvas.removeEventListener("pointerleave", onPointerLeave);
      canvas.removeEventListener("wheel", onWheel);
      canvas.removeEventListener("webglcontextlost", onLost);
      uploads.forEach(({ bitmap }) => bitmap.close());
      media.forEach((item) => {
        item.blur.value.dispose();
        release(item.wall);
        release(item.full);
      });
      tiles.forEach(({ mesh }) => mesh.material.dispose());
      photoGeometry.dispose();
      lake.geometry.dispose();
      lake.dispose();
      landscape.dispose();
      waves.dispose();
      birds.dispose();
      fish.dispose();
      posts.dispose();
      lights.dispose();
      clips.dispose();
      note.texture.dispose();
      renderer.dispose();
    },
  };
}

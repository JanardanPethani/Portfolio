// Three.js engine for the photo wall. Framework-free: the React component only calls its methods.
import {
  AdditiveBlending,
  BackSide,
  CircleGeometry,
  CylinderGeometry,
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
import { createClips } from "./clips";
import {
  BORDER,
  buildTiles,
  DROP,
  hitTile,
  RADIUS,
  wrapAngle,
  type Tile,
} from "./layout";
import { createLights } from "./lights";
import {
  filmFragment,
  filmVertex,
  floorShader,
  glowFragment,
  glowVertex,
  photoFragment,
  photoVertex,
  wallFragment,
  wallVertex,
} from "./shaders";

// Camera placement and motion feel.
const CAMERA = { y: 2.5, z: 3.9, lookY: 3.3, fov: 52 };
const OPEN_DISTANCE = 2.4;
const OPEN_SECONDS = 1.05;
const GLOW_MARGIN = 1.1;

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
  glow: Mesh<PlaneGeometry, ShaderMaterial>;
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
  renderer.setClearColor(0x000000);
  const scene = new Scene();
  const camera = new PerspectiveCamera(CAMERA.fov, 1, 0.1, 40);

  // Wall, floor and film overlay.
  const wall = new Mesh(
    new CylinderGeometry(RADIUS + 0.2, RADIUS + 0.2, 14, 96, 1, true),
    new ShaderMaterial({
      vertexShader: wallVertex,
      fragmentShader: wallFragment,
      uniforms: { uRotation: { value: 0 } },
      side: BackSide,
    })
  );
  wall.position.y = 7;
  const mirrorSize = coarse ? 512 : 1024;
  const floor = new Reflector(new CircleGeometry(RADIUS + 0.2, 64), {
    textureWidth: mirrorSize,
    textureHeight: mirrorSize,
    clipBias: 0.001,
    multisample: coarse ? 0 : 4,
    shader: floorShader,
  });
  floor.rotation.x = -Math.PI / 2;
  const floorUniforms = (floor.material as ShaderMaterial).uniforms;
  const film = new Mesh(
    new PlaneGeometry(2, 2),
    new ShaderMaterial({
      vertexShader: filmVertex,
      fragmentShader: filmFragment,
      uniforms: { uTime: { value: 0 }, uAspect: { value: 1 } },
      transparent: true,
      depthTest: false,
      depthWrite: false,
    })
  );
  film.frustumCulled = false;
  film.renderOrder = 100;
  // Keep the film overlay out of the mirror image, or its grain turns the wet floor grey.
  const renderMirror = floor.onBeforeRender;
  floor.onBeforeRender = function (...args) {
    film.visible = false;
    renderMirror.apply(this, args);
    film.visible = true;
  };
  scene.add(wall, floor, film);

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
    texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    renderer.initTexture(texture);
    return texture;
  };
  let disposed = false;
  let previews = 0;
  photos.forEach((photo, i) => {
    loader.load(photo.blur, (texture) => {
      if (disposed) return texture.dispose();
      media[i].blur.value = prepare(texture);
      previews++;
    });
  });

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

  const { tiles: layout, strings, loop } = buildTiles(photos);

  // Uniforms every tile, string and clip shares.
  const shared = {
    uRadius: { value: RADIUS },
    uRotation: { value: 0 },
    uLoop: { value: loop },
    uDrop: { value: DROP },
    uBorder: { value: BORDER },
    uVelocity: { value: 0 },
    uOpenCenter: { value: new Vector3() },
    uMargin: { value: GLOW_MARGIN },
    uStrength: { value: 0.03 },
  };

  // Photo tiles and their glow.
  const photoGeometry = new PlaneGeometry(1, 1, 20, 16);
  const glowGeometry = new PlaneGeometry(1, 1, 16, 1);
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
    const glow = new Mesh(
      glowGeometry,
      new ShaderMaterial({
        vertexShader: glowVertex,
        fragmentShader: glowFragment,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        uniforms: { ...shared, ...own, uBlur: blur, uDim: { value: 1 } },
      })
    );
    mesh.frustumCulled = glow.frustumCulled = false;
    mesh.renderOrder = 2;
    glow.renderOrder = 1;
    scene.add(glow, mesh);
    return {
      ...tile, mesh, glow, lift: 0, dim: 1, open: 0, delay: Math.random(),
      swing: 0, swingSpeed: 0, weight: 0.8 + Math.random() * 0.5,
    };
  });

  // Fairy lights that carry the photos, and the clips that hold them.
  const lights = createLights(strings, shared);
  const clips = createClips(layout, shared);
  scene.add(lights.group, clips.mesh);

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
  const resize = () => {
    width = canvas.clientWidth || 1;
    height = canvas.clientHeight || 1;
    sideBySide = window.matchMedia(SIDE_BY_SIDE).matches;
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    film.material.uniforms.uAspect.value = camera.aspect;
    const half = Math.atan(Math.tan((camera.fov * Math.PI) / 360) * camera.aspect);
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
      load(small, photoSrc(photos[index]));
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
    const dimTo = isOpen ? 1 : opened >= 0 ? 0.02 : hovered >= 0 && index !== hovered ? 0.4 : 1;
    tile.dim = damp(tile.dim, dimTo, 6, dt);
    tile.mesh.visible = tile.glow.visible = Math.abs(away) < visibleAngle || tile.open > 0;
    if (!tile.mesh.visible) return;

    const u = tile.mesh.material.uniforms;
    u.uAngle.value = away;
    u.uDim.value = tile.dim;
    tile.glow.material.uniforms.uDim.value = isOpen ? 0.05 : tile.dim;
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

    // Start the entrance as soon as the inline previews are decoded.
    if (previews === photos.length || now - started > 1500) intro = Math.min(1, intro + dt / 2);
    const before = rotation;
    const follow = drag.active && drag.far ? 22 : intro < 1 ? 2.2 : 5;
    if (intro > 0) rotation = damp(rotation, targetRotation, follow, dt);
    speed = dt > 0 ? (rotation - before) / dt : 0;
    velocity = damp(velocity, clamp(speed / 2.6, -1, 1), 9, dt);
    shared.uVelocity.value = velocity;
    // The wall can turn under a still mouse, so refresh what it points at.
    if (mouse && !drag.active && opened < 0 && Math.abs(speed) > 0.02)
      setHovered(pickAt(mouse.x, mouse.y));

    // Camera: slow handheld sway plus a small parallax towards the pointer.
    look.x = damp(look.x, opened >= 0 ? 0 : pointer.x, 3, dt);
    look.y = damp(look.y, opened >= 0 ? 0 : pointer.y, 3, dt);
    const swayX = Math.sin(time * 0.61) * 0.03 + Math.sin(time * 1.37) * 0.012;
    const swayY = Math.sin(time * 0.83 + 1) * 0.022 + Math.sin(time * 1.71) * 0.008;
    camera.position.set(look.x * 0.45 + swayX, CAMERA.y - look.y * 0.25 + swayY, CAMERA.z);
    camera.lookAt(look.x * 0.75, CAMERA.lookY - look.y * 0.35, -RADIUS);
    camera.rotateZ(-velocity * 0.02 + Math.sin(time * 0.47) * 0.0025);

    uploadNext();
    const box = updateOpenTarget();
    tiles.forEach((tile, i) => updateTile(tile, i, dt, box));
    wall.material.uniforms.uRotation.value = rotation;
    shared.uRotation.value = rotation;
    // Clips stay on the string and wait in the dark while their photo is open.
    clips.update((photo) => ({
      turn: tiles[photo].tilt + tiles[photo].swing,
      dim: photo === opened ? 0.02 : tiles[photo].dim,
      intro: tiles[photo].mesh.material.uniforms.uIntro.value,
    }));
    // The lights come on as the photos land, and dim while one is open.
    lights.uniforms.uTime.value = time;
    lights.uniforms.uIntro.value = intro;
    lights.uniforms.uDim.value = damp(lights.uniforms.uDim.value, opened >= 0 ? 0.12 : 1, 5, dt);
    floorUniforms.uRotation.value = rotation;
    floorUniforms.uTime.value = time;
    film.material.uniforms.uTime.value = time;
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
      tiles.forEach(({ mesh, glow }) => {
        mesh.material.dispose();
        glow.material.dispose();
      });
      [photoGeometry, glowGeometry, wall.geometry, floor.geometry, film.geometry].forEach((g) => g.dispose());
      lights.dispose();
      clips.dispose();
      wall.material.dispose();
      film.material.dispose();
      floor.dispose();
      renderer.dispose();
    },
  };
}

// The morning around the photo wall: a real lake shore under a slowly drifting sky.
// Photo: "Bell Park Pier" by Greg Zaal, polyhaven.com (CC0), split into a sky and a shore layer.
import {
  BackSide,
  ClampToEdgeWrapping,
  DataTexture,
  DataUtils,
  HalfFloatType,
  LinearFilter,
  Mesh,
  RedFormat,
  RepeatWrapping,
  ShaderMaterial,
  SphereGeometry,
  Texture,
  type IUniform,
} from "three";
import { skyFragment, skyVertex } from "./shaders";

export const SKY_SRC = "/images/lake/sky.webp";
export const SHORE_SRC = "/images/lake/shore.webp";

// The waterline, traced on the full panorama in pixels: distance from the left edge, then from the top.
const PANORAMA_WIDTH = 8192;
const HORIZON = PANORAMA_WIDTH / 4;
const WATERLINE: [number, number][] = [
  [0, 2095], [370, 2098], [480, 2118], [680, 2186], [1065, 2246], [1310, 2262], [1560, 2246],
  [1800, 2240], [2200, 2258], [2400, 2250], [2600, 2238], [2800, 2225], [2930, 2212], [3180, 2178],
  [3260, 2165], [3400, 2155], [3686, 2120], [3891, 2114], [4014, 2100], [4096, 2095], [4342, 2096],
  [4560, 2090], [4640, 2046], [4915, 2036], [5530, 2034], [6144, 2036], [6513, 2040], [6656, 2053],
  [6963, 2069], [7475, 2079], [7782, 2081], [8192, 2095],
];
// Lowers the panorama a touch, so that even the furthest shore lies below eye level.
export const TILT = 0.0157;
// The part of the panorama ahead of the first photo: blue mountains, with the light on the right.
const START = 6150 / PANORAMA_WIDTH;
const SHORE_POINTS = 2048;
const DOME_RADIUS = 900;

// Angle of the waterline above (or below) eye level, all the way round.
export function shoreline(size: number): Float32Array {
  const line = new Float32Array(size);
  let n = 0;
  for (let i = 0; i < size; i++) {
    const x = ((i + 0.5) / size) * PANORAMA_WIDTH;
    while (WATERLINE[n + 1][0] < x) n++;
    const [[x0, y0], [x1, y1]] = [WATERLINE[n], WATERLINE[n + 1]];
    const y = y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
    line[i] = ((HORIZON - y) / PANORAMA_WIDTH) * Math.PI * 2 - TILT;
  }
  return line;
}

export function createLandscape(shared: Record<string, IUniform>) {
  const shore = new DataTexture(
    Uint16Array.from(shoreline(SHORE_POINTS), (angle) => DataUtils.toHalfFloat(angle)),
    SHORE_POINTS,
    1,
    RedFormat,
    HalfFloatType
  );
  shore.wrapS = RepeatWrapping;
  shore.minFilter = shore.magFilter = LinearFilter;
  shore.needsUpdate = true;

  const uniforms = {
    ...shared,
    uShoreline: { value: shore },
    uStart: { value: START },
    uTilt: { value: TILT },
    uSky: { value: new Texture() },
    uShore: { value: new Texture() },
    // 0 while the pictures load, 1 once they are shown
    uReady: { value: 0 },
  };
  const sky = new Mesh(
    new SphereGeometry(DOME_RADIUS, 32, 24),
    new ShaderMaterial({
      vertexShader: skyVertex,
      fragmentShader: skyFragment,
      uniforms,
      side: BackSide,
      depthWrite: false,
    })
  );
  // Behind everything else
  sky.renderOrder = -1;
  sky.frustumCulled = false;

  return {
    sky,
    uniforms,
    // Shows the pictures once both have arrived.
    show(skyPicture: Texture, shorePicture: Texture) {
      for (const picture of [skyPicture, shorePicture]) {
        picture.wrapS = RepeatWrapping;
        picture.wrapT = ClampToEdgeWrapping;
        picture.needsUpdate = true;
      }
      uniforms.uSky.value = skyPicture;
      uniforms.uShore.value = shorePicture;
    },
    // Releases the GPU resources.
    dispose() {
      shore.dispose();
      uniforms.uSky.value.dispose();
      uniforms.uShore.value.dispose();
      sky.geometry.dispose();
      sky.material.dispose();
    },
  };
}

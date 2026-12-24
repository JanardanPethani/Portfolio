// A seamless tile of small wind waves: how steeply the water leans at each point.
import {
  DataTexture,
  DataUtils,
  HalfFloatType,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  RGBAFormat,
} from "three";

const TILE = 512;
const WAVES = 44;

// Repeatable random numbers, so the lake looks the same on every visit.
const randomFrom = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

// Adds up many waves that each fit the tile a whole number of times, longer ones being stronger.
// Returns the lean towards x and y for every point.
export function waveSlopes(size: number): Float32Array {
  const random = randomFrom(7);
  const slopes = new Float32Array(size * size * 2);
  for (let n = 0; n < WAVES; n++) {
    const length = 1.5 + 26 * Math.pow(random(), 1.7);
    // Mostly along the wind, some across it
    const direction = (random() + random() + random() - 1.5) * 1.9 + Math.PI / 2;
    const kx = Math.round(Math.cos(direction) * length);
    const ky = Math.round(Math.sin(direction) * length) || 1;
    const lean = 0.075 / Math.pow(Math.hypot(kx, ky), 0.55);
    const phase = random() * Math.PI * 2;
    const step = (Math.PI * 2) / size;
    const long = Math.hypot(kx, ky);
    // cos(a + b) from two short tables, which is much faster than a cosine for every point
    const column = Float32Array.from({ length: size * 2 }, (_, i) =>
      i < size ? Math.cos(kx * i * step + phase) : Math.sin(kx * i * step + phase)
    );
    for (let y = 0; y < size; y++) {
      const [c, s] = [Math.cos(ky * y * step), Math.sin(ky * y * step)];
      for (let x = 0; x < size; x++) {
        const slope = (column[x] * c - column[x + size] * s) * lean;
        const i = (y * size + x) * 2;
        slopes[i] += (slope * kx) / long;
        slopes[i + 1] += (slope * ky) / long;
      }
    }
  }
  return slopes;
}

// The tile as a picture for the water shader.
export function createWaves(anisotropy: number) {
  const slopes = waveSlopes(TILE);
  const pixels = new Uint16Array(TILE * TILE * 4);
  for (let i = 0; i < TILE * TILE; i++) {
    pixels[i * 4] = DataUtils.toHalfFloat(slopes[i * 2]);
    pixels[i * 4 + 1] = DataUtils.toHalfFloat(slopes[i * 2 + 1]);
  }
  const texture = new DataTexture(pixels, TILE, TILE, RGBAFormat, HalfFloatType);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = anisotropy;
  texture.needsUpdate = true;
  return texture;
}

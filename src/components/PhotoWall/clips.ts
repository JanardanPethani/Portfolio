// Mini wooden clothespins that hold the photos on the light strings, drawn as one mesh.
import {
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  type IUniform,
} from "three";
import { DROP, type Tile } from "./layout";
import { clipFragment, clipVertex } from "./shaders";

export function createClips(tiles: Tile[], shared: Record<string, IUniform>) {
  // One entry per clip: the point its photo turns around, and how far along the photo it sits.
  const clips = tiles.flatMap((tile, photo) =>
    tile.clips.map((dx) => ({ photo, hang: [tile.angle, tile.y + tile.height / 2 + DROP, dx] }))
  );
  const square = new PlaneGeometry(1, 1);
  const geometry = new InstancedBufferGeometry();
  geometry.index = square.index;
  geometry.setAttribute("position", square.getAttribute("position"));
  geometry.setAttribute(
    "hang",
    new InstancedBufferAttribute(new Float32Array(clips.flatMap((clip) => clip.hang)), 3)
  );
  // Turn, brightness and entrance of each clip, refreshed every frame.
  const state = new InstancedBufferAttribute(new Float32Array(clips.length * 3), 3);
  state.setUsage(DynamicDrawUsage);
  geometry.setAttribute("state", state);

  const mesh = new Mesh(
    geometry,
    new ShaderMaterial({
      uniforms: shared,
      vertexShader: clipVertex,
      fragmentShader: clipFragment,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    })
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;

  return {
    mesh,
    // Moves every clip with its photo.
    update(stateOf: (photo: number) => { turn: number; dim: number; intro: number }) {
      clips.forEach(({ photo }, i) => {
        const { turn, dim, intro } = stateOf(photo);
        state.setXYZ(i, turn, dim, intro);
      });
      state.needsUpdate = true;
    },
    // Releases the GPU resources.
    dispose() {
      square.dispose();
      geometry.dispose();
      mesh.material.dispose();
    },
  };
}

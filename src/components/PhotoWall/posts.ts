// Wooden posts that stand in the lake and carry the strings of lights, drawn as one mesh.
import {
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  type IUniform,
} from "three";
import { POST_HEIGHT } from "./layout";
import { postFragment, postVertex } from "./shaders";

export function createPosts(posts: number[], shared: Record<string, IUniform>) {
  const uniforms = {
    ...shared,
    uHeight: { value: POST_HEIGHT },
    uIntro: { value: 0 },
    uDim: { value: 1 },
  };
  const plane = new PlaneGeometry(1, 1);
  const geometry = new InstancedBufferGeometry();
  geometry.index = plane.index;
  geometry.setAttribute("position", plane.getAttribute("position"));
  geometry.setAttribute("angle", new InstancedBufferAttribute(new Float32Array(posts), 1));
  const mesh = new Mesh(
    geometry,
    new ShaderMaterial({
      uniforms,
      vertexShader: postVertex,
      fragmentShader: postFragment,
      transparent: true,
      depthWrite: false,
    })
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;

  return {
    mesh,
    uniforms,
    // Releases the GPU resources.
    dispose() {
      plane.dispose();
      geometry.dispose();
      mesh.material.dispose();
    },
  };
}

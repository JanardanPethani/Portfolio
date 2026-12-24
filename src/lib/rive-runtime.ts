// Serves the Rive engine from this site instead of a CDN, so animations start sooner.
import { RuntimeLoader } from "@rive-app/canvas";

// Bundled with a hashed name, so it always matches the installed Rive version and caches forever.
export const riveWasmUrl = new URL(
  "@rive-app/canvas/rive.wasm",
  import.meta.url
).href;

RuntimeLoader.setWasmUrl(riveWasmUrl);

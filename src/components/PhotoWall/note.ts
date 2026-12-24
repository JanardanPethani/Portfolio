// The handwritten line on the water below the photo wall.
import { CanvasTexture, LinearMipmapLinearFilter } from "three";

// Size of the writing in canvas pixels, and the space around it for the lighter pool it lies in.
const FONT_SIZE = 190;
const LINE = 200;
const POOL = 160;

// Writes the lines, centred, in the given font. `width` and `height` measure the writing without its
// pool; `ready` runs after it is redrawn, once the font has loaded.
export function createNote(
  lines: string[],
  fontFamily: string,
  anisotropy: number,
  ready: () => void
) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d")!;
  const font = `${FONT_SIZE}px ${fontFamily}`;
  const texture = new CanvasTexture(canvas);
  texture.minFilter = LinearMipmapLinearFilter;
  texture.anisotropy = anisotropy;
  const note = { texture, width: 1, height: lines.length * LINE, pool: POOL };

  const draw = () => {
    context.font = font;
    note.width = Math.ceil(Math.max(...lines.map((line) => context.measureText(line).width)));
    // Changing the size clears the canvas and its settings.
    canvas.width = note.width + 2 * POOL;
    canvas.height = note.height + 2 * POOL;
    context.fillStyle = "#000";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.font = font;
    context.fillStyle = context.strokeStyle = "#fff";
    context.lineWidth = 3;
    context.lineJoin = "round";
    context.textAlign = "center";
    context.textBaseline = "middle";
    // A thin outline keeps the hairline strokes visible at a distance.
    lines.forEach((line, i) => {
      const y = POOL + (i + 0.5) * LINE;
      context.fillText(line, canvas.width / 2, y);
      context.strokeText(line, canvas.width / 2, y);
    });
    // Drop the old GPU copy, because the size may have changed.
    texture.dispose();
    texture.needsUpdate = true;
  };
  draw();
  document.fonts.load(font, lines.join(" ")).then(() => {
    draw();
    ready();
  }, () => {});
  return note;
}

// Small building blocks for the animals: a rounded body and a thin curved sheet.
export interface Shape {
  position: number[];
  uv: number[];
  index: number[];
}

// Joins a grid of points into triangles.
const grid = (columns: number, rows: number) => {
  const index: number[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < columns; c++) {
      const a = r * (columns + 1) + c;
      const b = a + columns + 1;
      index.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  return index;
};

// A body made of rings: each has a place along the spine (z), a half width, the height of its middle and,
// if it is not round, a half height. uv runs around the ring and along the body.
export function loft(rings: number[][], sides: number): Shape {
  const position: number[] = [];
  const uv: number[] = [];
  rings.forEach(([z, width, y, height = width], r) => {
    for (let i = 0; i <= sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      position.push(Math.sin(a) * width, y + Math.cos(a) * height, z);
      uv.push(i / sides, r / (rings.length - 1));
    }
  });
  return { position, uv, index: grid(sides, rings.length - 1) };
}

// A sheet of points placed by a function of u and v, both from 0 to 1.
export function sheet(columns: number, rows: number, at: (u: number, v: number) => number[]): Shape {
  const position: number[] = [];
  const uv: number[] = [];
  for (let r = 0; r <= rows; r++) {
    for (let c = 0; c <= columns; c++) {
      position.push(...at(c / columns, r / rows));
      uv.push(c / columns, r / rows);
    }
  }
  return { position, uv, index: grid(columns, rows) };
}

// Joins shapes into flat lists, with three numbers per point that say which part it belongs to.
export function join(parts: { shape: Shape; part: (u: number, v: number) => number[] }[]) {
  const position: number[] = [];
  const part: number[] = [];
  const index: number[] = [];
  for (const { shape, part: describe } of parts) {
    const start = position.length / 3;
    position.push(...shape.position);
    for (let i = 0; i < shape.uv.length; i += 2) part.push(...describe(shape.uv[i], shape.uv[i + 1]));
    index.push(...shape.index.map((i) => i + start));
  }
  return { position, part, index };
}

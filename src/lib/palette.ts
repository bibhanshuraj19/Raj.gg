/* The colors of the garden. Keep these in step with the variables in globals.css. */
export const SAND = "#e4e5de";
export const PAPER = "#f6f6f2";
export const INK = "#1f231f";
export const STONE = "#8b9088";
export const MOSS = "#4d6135";
export const SHU = "#c23f27"; // The vermilion of a seal. Only for the seal and for faults.

/** For shaders: "vec3(r, g, b)" of a color, in the same space it is written in. */
export const glsl = (hex: string) =>
  `vec3(${[1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255).toFixed(4)).join(", ")})`;
export const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

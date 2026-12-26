/* The colors of the garden at night. Keep these in step with the variables in globals.css. */
export const GROUND = "#161a19"; // The page, and bare sand out of the moonlight.
export const MOON = "#e4e6de"; // Lines and points drawn on the dark.
export const PAPER = "#e6e7df"; // Sheets and cards.
export const INK = "#1f231f"; // Writing on paper.
export const STONE = "#8f968d";
export const MOSS = "#a6bb7b";
export const SHU = "#e8664a"; // Vermilion. Only for faults, and a deeper one for the seal.

/** The three channels of a color, from 0 to 1, in the same space it is written in. */
export const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
/** The same, written for a shader. */
export const glsl = (hex: string) => `vec3(${rgb(hex).map((v) => v.toFixed(4)).join(", ")})`;

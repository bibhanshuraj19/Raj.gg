/*
 * The colors the scenes draw with: neutral black, graphite, silver and off-white.
 * Keep these in step with the variables in globals.css.
 */
export const GROUND = "#090909"; // The page.
export const MOON = "#c7c7c2"; // Lines and points at rest.
export const STONE = "#8a8a86"; // Quieter lines, and things waiting their turn.
export const LIT = "#f4f4f1"; // Found, passed, cited or selected. It stands out by brightness, not hue.
export const PAPER = "#ecece7"; // Sheets and cards.
export const INK = "#111111"; // Writing on paper.
export const FAULT = "#d66a5a"; // Faults only.

/** The three channels of a color, from 0 to 1, in the same space it is written in. */
export const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
/** The same, written for a shader. */
export const glsl = (hex: string) => `vec3(${rgb(hex).map((v) => v.toFixed(4)).join(", ")})`;

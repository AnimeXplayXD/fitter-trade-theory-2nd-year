/**
 * Single-line SVG stroke handwriting engine for calculation panels.
 *
 * Draws every letter, digit, and mathematical symbol stroke-by-stroke in natural
 * pen order using open SVG paths animated via `stroke-dashoffset`.
 * No handwriting font fade/wipe, no hollow font outline tracing.
 *
 * Rendered inside a solid-black panel with no visible marks before a stroke starts
 * (stays black in both dark and light themes).
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

function svgEl(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  return el;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/*
 * Single-line glyph dictionary.
 * Coordinate box: cap top y=2, x-height y=7, baseline y=14, descender y=18.
 * Each entry: { w: advanceWidth, s: [strokePathData, ...] }
 * Paths are listed in natural human pen-stroke order.
 */
const GLYPHS = {
  // Digits
  '0': { w: 8.6, s: ['M4.8 2.2 C1.4 2.4 0.8 7.5 1.4 11.4 C1.9 13.7 4.0 14.3 5.6 13.6 C8.1 12.4 8.0 6.8 7.1 3.7 C6.6 2.4 5.7 2.1 4.6 2.3'] },
  '1': { w: 6.2, s: ['M1.6 4.7 Q3.1 3.4 4.1 2.2 L3.8 14.0', 'M1.8 14.0 Q3.8 13.8 5.6 14.0'] },
  '2': { w: 8.4, s: ['M1.3 4.8 C1.8 1.9 6.6 1.6 7.3 4.4 C7.9 7.0 4.0 9.8 1.0 13.9 L7.8 13.8'] },
  '3': { w: 8.2, s: ['M1.4 3.4 C3.2 1.7 7.1 2.1 7.0 4.9 C6.9 7.0 4.6 7.7 3.0 7.9 C5.4 7.9 7.6 9.3 7.2 11.7 C6.7 14.4 2.8 14.6 1.1 12.8'] },
  '4': { w: 8.8, s: ['M6.1 14.0 L6.0 2.3 L1.0 9.9 L8.1 9.6'] },
  '5': { w: 8.4, s: ['M7.1 2.5 L2.2 2.6 L1.7 7.7 C3.6 6.4 7.2 7.0 7.4 10.2 C7.6 13.2 4.3 14.7 1.3 13.0'] },
  '6': { w: 8.4, s: ['M6.5 2.4 C3.0 2.5 1.1 6.7 1.3 10.5 C1.5 13.7 4.4 14.5 6.3 13.4 C8.0 12.4 8.0 9.3 6.1 8.2 C4.1 7.2 1.8 8.7 1.4 10.7'] },
  '7': { w: 8.2, s: ['M1.1 2.6 L7.5 2.4 C5.4 6.1 3.7 9.8 2.9 14.0'] },
  '8': { w: 8.4, s: ['M4.4 7.8 C1.6 7.0 1.4 3.2 4.3 2.3 C7.2 1.6 7.7 5.5 4.8 7.5 C1.5 9.2 0.9 13.4 4.1 14.0 C7.6 14.5 8.1 9.7 4.4 7.8'] },
  '9': { w: 8.2, s: ['M7.2 5.4 C6.8 2.2 2.4 1.6 1.6 4.7 C1.0 7.5 3.6 9.3 6.2 7.8 L7.2 5.4 C7.1 8.8 6.4 12.0 3.7 14.0'] },

  // Uppercase
  'A': { w: 9.2, s: ['M1.0 14.0 L4.7 2.2 L8.3 14.0', 'M2.3 9.7 L7.1 9.5'] },
  'B': { w: 8.6, s: ['M1.6 2.3 L1.5 14.0', 'M1.5 2.4 C5.6 1.8 7.4 3.6 6.8 5.8 C6.4 7.3 4.4 8.0 1.6 8.0 C5.6 7.8 7.9 9.5 7.2 12.0 C6.6 13.8 4.4 14.1 1.5 13.9'] },
  'C': { w: 8.4, s: ['M7.4 4.2 C5.6 1.6 1.5 2.4 1.2 8.0 C0.9 13.2 4.8 14.9 7.6 12.3'] },
  'D': { w: 8.8, s: ['M1.6 2.3 L1.5 14.0', 'M1.5 2.4 C6.6 2.0 8.2 5.5 7.7 9.0 C7.2 12.8 4.8 14.1 1.5 13.9'] },
  'E': { w: 8.0, s: ['M1.6 2.4 L1.5 14.0', 'M1.6 2.4 L7.1 2.2', 'M1.5 8.0 L6.0 7.9', 'M1.5 13.9 L7.3 13.8'] },
  'F': { w: 7.8, s: ['M1.6 2.4 L1.5 14.0', 'M1.6 2.4 L7.0 2.2', 'M1.5 8.1 L5.8 7.9'] },
  'G': { w: 9.0, s: ['M7.6 4.2 C5.7 1.6 1.4 2.5 1.2 8.0 C1.0 13.4 4.9 14.9 7.6 12.5 L7.6 8.6 L4.6 8.7'] },
  'H': { w: 9.0, s: ['M1.6 2.3 L1.5 14.0', 'M7.5 2.3 L7.4 14.0', 'M1.5 8.0 L7.5 7.9'] },
  'I': { w: 5.2, s: ['M1.2 2.4 L4.2 2.3', 'M2.7 2.4 L2.6 14.0', 'M1.1 14.0 L4.3 13.9'] },
  'J': { w: 7.2, s: ['M1.8 2.4 L6.4 2.3', 'M5.2 2.4 L5.0 11.4 C4.8 14.3 1.8 14.8 0.9 12.1'] },
  'K': { w: 8.4, s: ['M1.6 2.3 L1.5 14.0', 'M7.2 2.4 L1.7 8.4 L7.6 14.0'] },
  'L': { w: 7.8, s: ['M1.8 2.2 L1.6 13.9 L7.1 13.8'] },
  'M': { w: 10.2, s: ['M1.4 14.0 L2.0 2.3 L5.1 9.8 L8.2 2.3 L8.9 14.0'] },
  'N': { w: 8.8, s: ['M1.5 14.0 L1.8 2.3 L7.4 13.9 L7.5 2.2'] },
  'O': { w: 9.0, s: ['M4.8 2.2 C1.4 2.5 0.9 7.8 1.5 11.2 C2.1 14.2 5.4 14.7 7.1 12.7 C8.6 10.6 8.6 4.8 6.8 3.0 C6.1 2.3 5.4 2.1 4.6 2.3'] },
  'P': { w: 8.2, s: ['M1.6 2.3 L1.5 14.0', 'M1.5 2.4 C6.2 1.8 7.8 3.8 7.2 6.3 C6.7 8.2 4.3 8.8 1.5 8.6'] },
  'Q': { w: 9.2, s: ['M4.8 2.2 C1.4 2.5 0.9 7.8 1.5 11.2 C2.1 14.2 5.4 14.7 7.1 12.7 C8.6 10.6 8.6 4.8 6.8 3.0 C6.1 2.3 5.4 2.1 4.6 2.3', 'M5.2 11.1 L8.5 14.7'] },
  'R': { w: 8.6, s: ['M1.6 2.3 L1.5 14.0', 'M1.5 2.4 C6.0 1.8 7.6 3.7 7.0 6.1 C6.5 7.9 4.2 8.5 1.5 8.4', 'M4.2 8.4 L7.7 14.0'] },
  'S': { w: 8.2, s: ['M7.1 4.0 C5.6 1.6 1.4 2.1 1.4 4.8 C1.4 7.7 7.5 7.4 7.4 11.2 C7.3 14.1 3.1 15.0 1.1 12.4'] },
  'T': { w: 8.2, s: ['M0.8 2.5 L7.5 2.3', 'M4.1 2.4 L3.9 14.0'] },
  'U': { w: 8.6, s: ['M1.5 2.3 L1.6 10.2 C1.8 14.3 7.2 14.5 7.4 10.0 L7.4 2.3'] },
  'V': { w: 8.6, s: ['M1.1 2.4 L4.4 14.0 L7.8 2.3'] },
  'W': { w: 10.6, s: ['M1.0 2.4 L2.9 14.0 L5.4 6.6 L7.8 14.0 L9.7 2.3'] },
  'X': { w: 8.4, s: ['M1.2 2.5 L7.4 14.0', 'M7.3 2.5 L1.2 14.0'] },
  'Y': { w: 8.2, s: ['M1.2 2.4 L4.2 8.4 L7.2 2.3', 'M4.2 8.4 L4.0 14.0'] },
  'Z': { w: 8.2, s: ['M1.3 2.6 L7.2 2.4 L1.1 13.9 L7.5 13.8'] },

  // Lowercase
  'a': { w: 7.4, s: ['M5.8 8.3 C3.4 6.4 0.9 8.6 1.2 11.6 C1.5 14.1 4.4 14.6 5.9 11.9', 'M5.9 7.6 L6.0 14.0'] },
  'b': { w: 7.4, s: ['M1.5 2.0 L1.6 14.0', 'M1.6 9.8 C3.1 6.7 6.7 7.1 6.7 10.7 C6.7 13.7 3.7 14.7 1.6 12.6'] },
  'c': { w: 6.6, s: ['M6.0 8.5 C4.2 6.5 1.1 7.6 1.2 11.0 C1.3 13.9 4.2 14.6 6.2 12.7'] },
  'd': { w: 7.4, s: ['M5.9 9.0 C4.1 6.4 1.0 7.7 1.2 11.2 C1.4 14.1 4.4 14.6 5.9 12.0', 'M6.1 2.0 L6.0 14.0'] },
  'e': { w: 7.0, s: ['M1.2 10.8 C3.4 10.6 6.4 10.2 6.1 8.5 C5.8 6.8 1.9 6.8 1.2 10.1 C0.7 13.4 3.5 14.7 6.2 13.0'] },
  'f': { w: 5.8, s: ['M5.1 3.1 C3.6 1.4 2.4 2.8 2.5 5.4 L2.6 14.0', 'M1.0 7.8 L4.7 7.6'] },
  'g': { w: 7.4, s: ['M5.9 8.7 C4.1 6.5 1.1 7.6 1.2 10.9 C1.3 13.8 4.4 14.3 5.9 11.8', 'M6.0 7.6 L5.8 15.2 C5.6 18.0 2.6 18.4 1.4 16.5'] },
  'h': { w: 7.4, s: ['M1.5 2.0 L1.6 14.0', 'M1.6 10.1 C3.1 7.1 5.9 6.8 6.1 9.8 L6.2 14.0'] },
  'i': { w: 4.0, s: ['M2.1 7.7 L2.0 14.0', 'M2.1 4.3 L2.2 4.6'] },
  'j': { w: 4.8, s: ['M3.2 7.7 L3.0 15.4 C2.8 17.6 1.3 18.0 0.7 16.6', 'M3.2 4.3 L3.3 4.6'] },
  'k': { w: 7.0, s: ['M1.6 2.0 L1.6 14.0', 'M5.9 7.6 L1.7 11.0 L6.3 14.0'] },
  'l': { w: 3.8, s: ['M2.0 2.0 L1.9 12.7 C1.9 13.8 2.5 14.1 3.1 13.8'] },
  'm': { w: 10.2, s: ['M1.3 7.6 L1.3 14.0', 'M1.3 9.7 C2.5 7.0 4.9 7.0 5.1 9.6 L5.1 14.0', 'M5.1 9.7 C6.3 7.0 8.7 7.0 8.9 9.6 L9.0 14.0'] },
  'n': { w: 7.4, s: ['M1.5 7.6 L1.5 14.0', 'M1.5 9.9 C2.9 7.0 5.9 6.9 6.1 9.8 L6.1 14.0'] },
  'o': { w: 7.4, s: ['M3.9 7.4 C1.2 7.6 0.8 11.1 1.7 12.9 C2.7 14.5 5.4 14.2 6.2 12.1 C7.0 10.0 6.1 7.4 3.8 7.4'] },
  'p': { w: 7.4, s: ['M1.6 7.5 L1.5 17.6', 'M1.6 9.4 C3.3 6.8 6.5 7.1 6.6 10.4 C6.7 13.3 3.9 14.6 1.6 12.8'] },
  'q': { w: 7.4, s: ['M5.9 9.1 C4.3 6.6 1.2 7.5 1.2 10.8 C1.2 13.8 4.1 14.5 5.9 12.1', 'M6.0 7.6 L5.9 17.6'] },
  'r': { w: 5.6, s: ['M1.6 7.7 L1.6 14.0', 'M1.6 10.2 C2.4 7.8 4.1 7.0 5.1 7.9'] },
  's': { w: 6.4, s: ['M5.5 8.5 C4.2 6.7 1.3 7.2 1.4 9.1 C1.5 11.0 5.8 10.5 5.8 12.6 C5.8 14.2 2.7 14.7 1.1 13.0'] },
  't': { w: 5.4, s: ['M2.7 3.6 L2.6 12.4 C2.6 13.9 3.6 14.3 4.8 13.6', 'M1.0 7.6 L4.6 7.5'] },
  'u': { w: 7.2, s: ['M1.5 7.6 L1.5 11.6 C1.6 14.4 5.0 14.4 5.9 11.6', 'M5.9 7.6 L6.0 14.0'] },
  'v': { w: 6.8, s: ['M1.0 7.6 L3.5 14.0 L6.0 7.5'] },
  'w': { w: 9.2, s: ['M0.9 7.6 L2.5 14.0 L4.6 9.2 L6.7 14.0 L8.4 7.5'] },
  'x': { w: 6.8, s: ['M1.1 7.7 L5.8 14.0', 'M5.7 7.6 L1.1 14.0'] },
  'y': { w: 7.0, s: ['M1.2 7.6 L3.5 13.6', 'M6.1 7.6 L2.2 17.5'] },
  'z': { w: 6.6, s: ['M1.1 7.8 L5.7 7.6 L1.1 13.9 L5.9 13.8'] },

  // Space & punctuation
  ' ': { w: 4.6, s: [] },
  '.': { w: 3.6, s: ['M1.6 13.6 L1.9 13.8'] },
  ',': { w: 3.8, s: ['M2.1 13.2 C2.2 14.2 1.6 15.2 1.0 15.7'] },
  ':': { w: 3.8, s: ['M1.9 8.2 L2.0 8.5', 'M1.9 13.4 L2.0 13.7'] },
  ';': { w: 3.8, s: ['M1.9 8.2 L2.0 8.5', 'M2.1 13.2 C2.1 14.3 1.5 15.3 0.9 15.8'] },
  '(': { w: 4.6, s: ['M3.5 1.8 C1.2 5.4 1.2 11.4 3.5 15.2'] },
  ')': { w: 4.6, s: ['M1.3 1.8 C3.6 5.4 3.6 11.4 1.3 15.2'] },
  '[': { w: 4.8, s: ['M3.7 2.0 L1.5 2.0 L1.5 15.0 L3.7 15.0'] },
  ']': { w: 4.8, s: ['M1.1 2.0 L3.3 2.0 L3.3 15.0 L1.1 15.0'] },
  '/': { w: 6.0, s: ['M5.0 2.0 L1.2 15.0'] },
  '%': { w: 9.2, s: ['M7.4 2.4 L1.8 14.0', 'M2.3 3.4 C1.0 3.5 1.0 6.2 2.4 6.2 C3.8 6.2 3.7 3.4 2.3 3.4', 'M6.8 11.0 C5.5 11.1 5.5 13.8 6.9 13.8 C8.3 13.8 8.2 11.0 6.8 11.0'] },
  '_': { w: 7.0, s: ['M0.8 14.6 L6.2 14.6'] },

  // Math & engineering symbols
  '=': { w: 8.6, s: ['M1.2 7.2 L7.4 7.0', 'M1.2 10.6 L7.4 10.5'] },
  '+': { w: 8.2, s: ['M4.1 4.6 L4.1 12.6', 'M1.0 8.7 L7.2 8.6'] },
  '-': { w: 7.2, s: ['M1.2 8.9 L6.0 8.7'] },
  '−': { w: 7.6, s: ['M1.2 8.9 L6.4 8.7'] },
  '×': { w: 8.2, s: ['M1.5 5.4 L6.7 11.8', 'M6.6 5.4 L1.5 11.8'] },
  '÷': { w: 8.2, s: ['M1.1 8.8 L7.1 8.7', 'M4.1 5.0 L4.2 5.3', 'M4.1 12.4 L4.2 12.7'] },
  '±': { w: 8.2, s: ['M4.1 3.8 L4.1 10.4', 'M1.2 7.2 L7.0 7.1', 'M1.2 13.2 L7.0 13.1'] },
  '·': { w: 4.4, s: ['M2.1 8.6 L2.4 8.8'] },
  '≈': { w: 8.8, s: ['M1.1 7.2 C2.6 5.4 4.1 8.6 5.7 7.1 C6.4 6.5 7.0 6.2 7.6 6.7', 'M1.1 10.8 C2.6 9.0 4.1 12.2 5.7 10.7 C6.4 10.1 7.0 9.8 7.6 10.3'] },
  '≤': { w: 8.2, s: ['M6.8 4.1 L1.4 7.3 L6.8 10.4', 'M1.4 13.0 L6.9 12.9'] },
  '≥': { w: 8.2, s: ['M1.4 4.1 L6.8 7.3 L1.4 10.4', 'M1.4 13.0 L6.9 12.9'] },
  '→': { w: 10.0, s: ['M1.0 8.8 L8.7 8.6', 'M6.1 5.8 L8.8 8.6 L6.0 11.5'] },
  '°': { w: 4.8, s: ['M2.4 2.3 C0.9 2.4 0.9 5.1 2.4 5.2 C3.9 5.2 4.0 2.4 2.4 2.3'] },
  '′': { w: 3.4, s: ['M2.0 2.1 L1.3 5.4'] },
  '″': { w: 5.0, s: ['M1.9 2.1 L1.2 5.4', 'M3.8 2.1 L3.1 5.4'] },
  'θ': { w: 7.8, s: ['M4.2 2.2 C1.4 2.5 0.9 8.2 1.5 11.6 C2.1 14.3 5.1 14.4 6.3 12.0 C7.6 9.2 7.3 3.3 4.8 2.2', 'M1.4 8.2 L6.7 8.0'] },
  'α': { w: 8.0, s: ['M6.9 7.8 C5.0 11.2 3.2 14.5 1.7 13.7 C0.5 12.8 1.2 8.2 3.4 7.6 C5.2 7.2 5.4 11.3 7.2 14.0'] },
  'β': { w: 7.6, s: ['M2.0 16.8 L2.2 4.6 C2.3 1.8 5.9 1.6 6.1 4.1 C6.2 6.0 4.5 7.2 3.0 7.5 C5.4 7.7 7.1 9.4 6.5 11.9 C5.9 14.0 3.7 14.3 2.1 13.2'] },
  'φ': { w: 8.4, s: ['M4.1 6.7 C1.4 7.1 0.8 11.4 2.4 13.1 C4.2 14.6 7.0 13.3 7.2 10.2 C7.3 7.7 5.7 6.5 4.1 6.7', 'M4.7 2.2 L3.4 17.2'] },
  'π': { w: 8.4, s: ['M0.9 7.6 L7.6 7.4', 'M2.9 7.6 L2.4 14.0', 'M5.7 7.5 L5.6 12.7 C5.6 13.9 6.5 14.2 7.4 13.5'] },
  'μ': { w: 7.8, s: ['M2.0 7.5 L1.3 17.2', 'M1.8 11.5 C2.5 14.3 5.2 14.2 6.0 11.0', 'M6.0 7.6 L6.0 12.6 C6.0 13.8 6.8 14.1 7.4 13.6'] },
  'Δ': { w: 8.8, s: ['M1.1 13.9 L4.5 2.4 L7.7 13.8 L1.1 13.9'] },
  '√': { w: 8.4, s: ['M1.0 9.4 L2.6 8.4 L4.4 14.4 L7.9 2.4'] },
  '²': { w: 5.4, s: ['M1.1 3.5 C1.5 1.7 4.3 1.6 4.4 3.4 C4.5 5.0 2.1 6.4 1.0 8.0 L4.6 7.9'] },
  '³': { w: 5.4, s: ['M1.2 2.9 C2.3 1.6 4.3 2.0 4.2 3.6 C4.1 4.8 2.9 5.2 2.2 5.2 C3.7 5.2 4.6 6.1 4.3 7.3 C4.0 8.5 1.9 8.6 1.0 7.7'] },
  '⁻': { w: 4.6, s: ['M0.8 5.2 L3.8 5.1'] },
  '¹': { w: 4.0, s: ['M1.1 3.4 L2.4 2.0 L2.3 8.0', 'M1.2 8.0 L3.6 7.9'] },
};

function makeFallbackGlyph() {
  return { w: 6.5, s: ['M1.4 4.0 L5.2 4.0 L5.2 13.0 L1.4 13.0 Z'] };
}

function measureTextUnits(str, scale = 1) {
  let width = 0;
  for (const ch of String(str)) {
    const g = GLYPHS[ch] || makeFallbackGlyph();
    width += g.w * scale;
  }
  return width;
}

function estimatePathLength(pathEl) {
  try {
    return Math.max(1, pathEl.getTotalLength());
  } catch {
    return 18;
  }
}

export function createHandwriter(container, options = {}) {
  const {
    title = 'Worked Calculation',
    steps = [],
    ariaSummary = '',
    mathml = '',
    footerNote = '',
    speed: initialSpeed = 1,
    getReducedMotion = () => false,
  } = options;

  let speed = initialSpeed;
  let currentSteps = steps;
  let currentAria = ariaSummary;
  let currentMathml = mathml;
  let currentFooter = footerNote;

  let seedCounter = 104729;
  let strokes = []; // { el, length, durationMs, delayBeforeMs, startTime, endTime }
  let totalDurationMs = 1;
  let elapsedMs = 0;
  let playing = false;
  let rafId = 0;
  let lastFrameTs = 0;
  let destroyed = false;

  // Build panel DOM
  container.innerHTML = '';
  const panel = document.createElement('section');
  panel.className = 'calc-panel';
  panel.setAttribute('aria-label', title);

  const toolbar = document.createElement('div');
  toolbar.className = 'calc-toolbar';

  const titleEl = document.createElement('div');
  titleEl.className = 'calc-title';
  titleEl.innerHTML = `<span aria-hidden="true">✎</span><span>${title}</span>`;

  const controls = document.createElement('div');
  controls.className = 'calc-controls';

  const playPauseBtn = document.createElement('button');
  playPauseBtn.type = 'button';
  playPauseBtn.className = 'calc-btn';
  playPauseBtn.textContent = 'Pause';

  const replayBtn = document.createElement('button');
  replayBtn.type = 'button';
  replayBtn.className = 'calc-btn';
  replayBtn.textContent = 'Replay';

  const speedSelect = document.createElement('select');
  speedSelect.className = 'calc-select';
  speedSelect.setAttribute('aria-label', 'Handwriting playback speed');
  for (const [val, label] of [['0.75', '0.75×'], ['1', '1×'], ['1.5', '1.5×'], ['2', '2×']]) {
    const opt = document.createElement('option');
    opt.value = val;
    opt.textContent = label;
    if (Number(val) === speed) opt.selected = true;
    speedSelect.appendChild(opt);
  }

  const showAllBtn = document.createElement('button');
  showAllBtn.type = 'button';
  showAllBtn.className = 'calc-btn';
  showAllBtn.textContent = 'Show all';

  controls.append(playPauseBtn, replayBtn, speedSelect, showAllBtn);

  const progressTrack = document.createElement('div');
  progressTrack.className = 'calc-progress-track';
  progressTrack.setAttribute('aria-hidden', 'true');
  const progressFill = document.createElement('div');
  progressFill.className = 'calc-progress-fill';
  progressTrack.appendChild(progressFill);

  toolbar.append(titleEl, controls, progressTrack);

  const canvasWrap = document.createElement('div');
  canvasWrap.className = 'calc-canvas';

  const svg = svgEl('svg', {
    viewBox: '0 0 520 220',
    'aria-hidden': 'true',
    focusable: 'false',
  });
  canvasWrap.appendChild(svg);

  const srBlock = document.createElement('div');
  srBlock.className = 'sr-only';

  const altNote = document.createElement('div');
  altNote.className = 'calc-alt-note';

  panel.append(toolbar, canvasWrap, srBlock, altNote);
  container.appendChild(panel);

  function addStrokePath(parent, d, {
    color = 'var(--calc-ink)',
    strokeWidth = 2.05,
    delayBeforeMs = 36,
    speedFactor = 1,
    rand,
    transform = '',
  }) {
    const p = svgEl('path', {
      d,
      fill: 'none',
      stroke: color,
      'stroke-width': strokeWidth.toFixed(2),
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
    });
    if (transform) p.setAttribute('transform', transform);
    p.style.visibility = 'hidden';
    parent.appendChild(p);

    const len = estimatePathLength(p);
    p.style.strokeDasharray = `${len} ${len + strokeWidth * 2}`;
    p.style.strokeDashoffset = `${len}`;

    // Human-like stroke speed variation (~13–17 px/100ms base)
    const pace = (0.145 + (rand() - 0.5) * 0.045) * speedFactor;
    const durationMs = Math.max(48, len / pace);

    strokes.push({
      el: p,
      length: len,
      durationMs,
      delayBeforeMs: Math.max(0, delayBeforeMs),
      startTime: 0,
      endTime: 0,
    });
  }

  function renderTextRun({
    parent,
    text,
    startX,
    baseY,
    scale = 1.65,
    color = 'var(--calc-ink)',
    strokeWidth = 2.0,
    rand,
    extraGapAfterEq = true,
  }) {
    let x = startX;
    let pendingPause = 20;

    for (const ch of String(text)) {
      const g = GLYPHS[ch] || makeFallbackGlyph();

      if (ch === ' ') {
        x += (g.w + (rand() - 0.5) * 0.5) * scale;
        pendingPause += 62 + rand() * 34;
        continue;
      }

      if (extraGapAfterEq && (ch === '=' || ch === '≈')) {
        pendingPause += 160 + rand() * 80;
      }

      const baselineJit = (rand() - 0.5) * 1.15;
      const rotDeg = (rand() - 0.5) * 2.8;
      const sJit = scale * (0.97 + rand() * 0.06);
      const yOffset = baseY - 14 * sJit + baselineJit;
      const tx = `translate(${x.toFixed(2)}, ${yOffset.toFixed(2)}) rotate(${rotDeg.toFixed(2)}, ${(g.w * sJit * 0.5).toFixed(2)}, ${(10 * sJit).toFixed(2)}) scale(${sJit.toFixed(3)})`;

      g.s.forEach((pathD, sIdx) => {
        addStrokePath(parent, pathD, {
          color,
          strokeWidth: strokeWidth / sJit,
          delayBeforeMs: sIdx === 0 ? pendingPause : 24 + rand() * 24,
          rand,
          transform: tx,
        });
        pendingPause = 0;
      });

      x += (g.w + (rand() - 0.42) * 0.55) * scale;
      pendingPause = 28 + rand() * 26;
    }

    return x;
  }

  function buildDrawing(lines, { instant = false } = {}) {
    stopLoop();
    svg.innerHTML = '';
    strokes = [];

    const rand = mulberry32(seedCounter);
    const baseScale = 1.65;
    const lineHeight = 44;
    const padLeft = 26;
    const padTop = 36;
    let maxRight = 320;
    let curY = padTop;

    lines.forEach((rawLine, lineIdx) => {
      const line = typeof rawLine === 'string' ? { runs: [{ text: rawLine }] } : rawLine;
      const runs = line.runs || [{ text: line.text || '' }];
      const lineColor = line.accent ? 'var(--calc-accent)' : 'var(--calc-ink)';
      const lineScale = line.scale || baseScale;

      if (line.gapBefore) curY += line.gapBefore;

      // Add a thoughtful pause before a new line (and longer pause before final answer)
      const beforeLinePause = line.pauseBefore !== undefined
        ? line.pauseBefore
        : (lineIdx === 0 ? 80 : 180 + rand() * 90);

      let x = padLeft + (rand() - 0.5) * 2.5;
      const lineStartX = x;
      const lineStartStrokeIdx = strokes.length;
      const lineYTop = curY - 22;
      const lineYBot = curY + 7;

      const lineGroup = svgEl('g');
      svg.appendChild(lineGroup);

      let hasFrac = false;
      runs.forEach((rawRun, rIdx) => {
        const run = typeof rawRun === 'string' ? { text: rawRun } : rawRun;
        const color = run.accent ? 'var(--calc-accent)' : lineColor;

        if (run.frac) {
          hasFrac = true;
          const fracScale = lineScale * 0.78;
          const numW = measureTextUnits(run.frac.num, fracScale);
          const denW = measureTextUnits(run.frac.den, fracScale);
          const barW = Math.max(numW, denW) + 14;

          // Draw numerator centered above the fraction bar
          const numX = x + (barW - numW) / 2;
          renderTextRun({
            parent: lineGroup,
            text: run.frac.num,
            startX: numX,
            baseY: curY - 12,
            scale: fracScale,
            color,
            strokeWidth: 1.8,
            rand,
          });

          // Draw fraction bar left-to-right
          const barY = curY - 4 + (rand() - 0.5) * 0.7;
          addStrokePath(lineGroup, `M${x.toFixed(1)} ${barY.toFixed(1)} Q${(x + barW * 0.5).toFixed(1)} ${(barY + (rand() - 0.5) * 1.1).toFixed(1)} ${(x + barW).toFixed(1)} ${(barY + (rand() - 0.5) * 0.8).toFixed(1)}`, {
            color,
            strokeWidth: 2.0,
            delayBeforeMs: 55,
            rand,
          });

          // Draw denominator centered below the fraction bar
          const denX = x + (barW - denW) / 2;
          renderTextRun({
            parent: lineGroup,
            text: run.frac.den,
            startX: denX,
            baseY: curY + 13,
            scale: fracScale,
            color,
            strokeWidth: 1.8,
            rand,
          });

          x += barW + 6;
        } else if (run.text) {
          const prevCount = strokes.length;
          x = renderTextRun({
            parent: lineGroup,
            text: run.text,
            startX: x,
            baseY: curY,
            scale: run.scale || lineScale,
            color,
            strokeWidth: run.bold || line.accent ? 2.45 : 2.05,
            rand,
          });
          if (rIdx === 0 && strokes[prevCount]) {
            strokes[prevCount].delayBeforeMs += beforeLinePause;
          }
        }
      });

      // Slight extra breathing room if the line had a stacked fraction
      if (hasFrac && lineIdx < lines.length - 1) {
        curY += 12;
      }

      const lineEndX = x;
      if (lineEndX > maxRight) maxRight = lineEndX;

      // Optional hand-drawn underline or box around the result
      if (line.underline && strokes.length > lineStartStrokeIdx) {
        const uy = lineYBot + 2;
        addStrokePath(lineGroup, `M${(lineStartX - 2).toFixed(1)} ${uy.toFixed(1)} Q${((lineStartX + lineEndX) * 0.5).toFixed(1)} ${(uy + 1.6).toFixed(1)} ${(lineEndX + 2).toFixed(1)} ${(uy - 0.6).toFixed(1)}`, {
          color: 'var(--calc-accent)',
          strokeWidth: 2.1,
          delayBeforeMs: 140,
          speedFactor: 1.15,
          rand,
        });
      }

      if (line.box && strokes.length > lineStartStrokeIdx) {
        const bx1 = lineStartX - 8;
        const bx2 = lineEndX + 8;
        const by1 = lineYTop - 4;
        const by2 = lineYBot + 4;
        maxRight = Math.max(maxRight, bx2 + 12);

        addStrokePath(lineGroup, `M${bx1.toFixed(1)} ${(by1 + 1).toFixed(1)} Q${((bx1 + bx2) / 2).toFixed(1)} ${(by1 - 1.4).toFixed(1)} ${bx2.toFixed(1)} ${(by1 + 0.5).toFixed(1)}`, {
          color: 'var(--calc-accent)', strokeWidth: 2.0, delayBeforeMs: 180, speedFactor: 1.25, rand,
        });
        addStrokePath(lineGroup, `M${bx2.toFixed(1)} ${by1.toFixed(1)} L${(bx2 + 1).toFixed(1)} ${(by2 + 0.5).toFixed(1)}`, {
          color: 'var(--calc-accent)', strokeWidth: 2.0, delayBeforeMs: 28, speedFactor: 1.35, rand,
        });
        addStrokePath(lineGroup, `M${(bx2 + 1).toFixed(1)} ${by2.toFixed(1)} Q${((bx1 + bx2) / 2).toFixed(1)} ${(by2 + 1.5).toFixed(1)} ${(bx1 - 1).toFixed(1)} ${(by2 - 0.5).toFixed(1)}`, {
          color: 'var(--calc-accent)', strokeWidth: 2.0, delayBeforeMs: 28, speedFactor: 1.25, rand,
        });
        addStrokePath(lineGroup, `M${(bx1 - 1).toFixed(1)} ${by2.toFixed(1)} L${bx1.toFixed(1)} ${(by1 - 1).toFixed(1)}`, {
          color: 'var(--calc-accent)', strokeWidth: 2.0, delayBeforeMs: 28, speedFactor: 1.35, rand,
        });
      }

      // Apply pause before line even if line started with a fraction
      if (line.runs && line.runs[0] && line.runs[0].frac && strokes[lineStartStrokeIdx]) {
        strokes[lineStartStrokeIdx].delayBeforeMs += beforeLinePause;
      }

      curY += lineHeight;
    });

    // Compute exact stroke timeline
    let cursor = 0;
    strokes.forEach((s) => {
      cursor += s.delayBeforeMs;
      s.startTime = cursor;
      cursor += s.durationMs;
      s.endTime = cursor;
    });
    totalDurationMs = Math.max(1, cursor + 120);

    const viewW = Math.max(380, Math.ceil(maxRight + 24));
    const viewH = Math.max(168, Math.ceil(curY - 12));
    svg.setAttribute('viewBox', `0 0 ${viewW} ${viewH}`);

    // Update accessible text / MathML mirror
    if (currentMathml) {
      srBlock.innerHTML = `<p>${escapeHtml(currentAria)}</p>${currentMathml}`;
    } else {
      srBlock.textContent = currentAria;
    }

    altNote.innerHTML = `<span>${escapeHtml(currentFooter || 'Worked calculation')}</span><span>${lines.length} steps</span>`;

    if (instant || getReducedMotion()) {
      showAll();
    } else {
      elapsedMs = 0;
      applyTime(0);
      play();
    }
  }

  function applyTime(ms) {
    const clamped = Math.max(0, Math.min(totalDurationMs, ms));
    for (let i = 0; i < strokes.length; i += 1) {
      const s = strokes[i];
      const started = clamped > s.startTime;
      if (started !== s.started) {
        s.el.style.visibility = started ? 'visible' : 'hidden';
        s.started = started;
      }
      if (!started) continue;
      if (clamped >= s.endTime) {
        s.el.style.strokeDashoffset = '0';
      } else {
        const p = (clamped - s.startTime) / s.durationMs;
        // Slight ease-in-out mimicking pen acceleration & deceleration
        const eased = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        s.el.style.strokeDashoffset = `${(s.length * (1 - eased)).toFixed(2)}`;
      }
    }
    const pct = (clamped / totalDurationMs) * 100;
    progressFill.style.width = `${pct.toFixed(1)}%`;
  }

  function stopLoop() {
    playing = false;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    playPauseBtn.textContent = elapsedMs >= totalDurationMs ? 'Replay' : 'Play';
  }

  function tick(now) {
    if (!playing || destroyed) return;
    const dt = Math.min(60, now - lastFrameTs);
    lastFrameTs = now;
    elapsedMs += dt * speed;

    applyTime(elapsedMs);

    if (elapsedMs >= totalDurationMs) {
      elapsedMs = totalDurationMs;
      stopLoop();
      playPauseBtn.textContent = 'Play';
      return;
    }
    rafId = requestAnimationFrame(tick);
  }

  function play() {
    if (destroyed) return;
    if (elapsedMs >= totalDurationMs) {
      elapsedMs = 0;
    }
    playing = true;
    playPauseBtn.textContent = 'Pause';
    lastFrameTs = performance.now();
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(tick);
  }

  function pause() {
    stopLoop();
  }

  function replay() {
    seedCounter += 17;
    buildDrawing(currentSteps, { instant: false });
    if (getReducedMotion()) {
      // If user explicitly clicks Replay while reduced motion is on, still respect instant finished state
      // so we never force unrequested motion — just give clear feedback.
      showAll();
    }
  }

  function showAll() {
    stopLoop();
    elapsedMs = totalDurationMs;
    applyTime(totalDurationMs);
    playPauseBtn.textContent = 'Play';
  }

  function update({ steps: nextSteps, ariaSummary: nextAria, mathml: nextMathml, footerNote: nextFooter, instant = false }) {
    currentSteps = nextSteps;
    if (nextAria !== undefined) currentAria = nextAria;
    if (nextMathml !== undefined) currentMathml = nextMathml;
    if (nextFooter !== undefined) currentFooter = nextFooter;
    seedCounter += 3;
    buildDrawing(currentSteps, { instant });
  }

  // Event wiring
  const onPlayPause = () => {
    if (playing) {
      pause();
    } else if (elapsedMs >= totalDurationMs) {
      elapsedMs = 0;
      applyTime(0);
      play();
    } else {
      play();
    }
  };
  const onReplay = () => {
    seedCounter += 17;
    // Direct Replay click starts playback cleanly from 0 unless reduced motion is enforced
    elapsedMs = 0;
    buildDrawing(currentSteps, { instant: getReducedMotion() });
  };
  const onSpeedChange = () => {
    speed = Number(speedSelect.value) || 1;
  };
  const onShowAll = () => showAll();

  playPauseBtn.addEventListener('click', onPlayPause);
  replayBtn.addEventListener('click', onReplay);
  speedSelect.addEventListener('change', onSpeedChange);
  showAllBtn.addEventListener('click', onShowAll);

  buildDrawing(currentSteps, { instant: getReducedMotion() });

  function destroy() {
    destroyed = true;
    stopLoop();
    playPauseBtn.removeEventListener('click', onPlayPause);
    replayBtn.removeEventListener('click', onReplay);
    speedSelect.removeEventListener('change', onSpeedChange);
    showAllBtn.removeEventListener('click', onShowAll);
    container.innerHTML = '';
  }

  return { update, play, pause, replay, showAll, destroy };
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

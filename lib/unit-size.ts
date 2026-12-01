// Floor area in square feet from a unit name such as "10 x 15" or "O Matters Misc (20 x 9)".
// Apartment-style names like "A 1 BR (1 x 1)" are bedroom counts, not feet, so they get no area.
export function unitArea(name: string): number | null {
  if (/\bBR\b/i.test(name)) return null;
  const match = name.match(/(\d+(?:\.\d+)?)\s*[x\u00d7]\s*(\d+(?:\.\d+)?)/i);
  if (!match) return null;
  const area = Math.round(Number(match[1]) * Number(match[2]));
  return area >= 9 ? area : null;
}

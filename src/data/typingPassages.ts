/**
 * Curated pool of rhythmic, mechanical-keyboard-friendly passages.
 * Uses clean lowercase ASCII letters, spaces, commas, and periods so every
 * character maps 1:1 to both physical typing and direct 3D keycap clicks.
 */
export const TYPING_PASSAGES: readonly string[] = [
  'precision milled aluminum frames hold sixty seven switches in crisp alignment while acoustic foam deepens every keystroke into a resonant studio thock.',
  'custom mechanical keyboards blend tactile engineering with luminous rgb waves, turning everyday typing into an effortless rhythm of motion and sound.',
  'crafted for accuracy and speed, this compact sixty five percent layout keeps arrow keys close while freeing space across a clean dark desk.',
  'smooth linear stems glide down through frosted housings, sending glowing neon ripples across every sculpted keycap with zero latency and soft rebound.',
  'every layer inside the chassis works together, from the matte black hot swap circuit board to the brushed aluminum plate and textured pbt keycaps.',
  'the quick brown fox jumps over the lazy dog while crisp clicky switches echo across the quiet studio with steady cadence and clear focus.',
  'balanced stabilizers keep wide keys like space and enter feeling solid and deep, rewarding fast fingers with consistent travel and clean feedback.',
  'switch profiles shape the voice of your board, shifting seamlessly from a deep muted thock to a rounded creamy pop or a sharp tactile click.',
  'good posture and steady finger rhythm matter more than raw rush, letting your hands flow across home row keys with calm precision and high speed.',
  'soft studio light traces the chamfered edges of anodized metal while per key glow responds instantaneously to every tap across the matrix.',
];

export function pickRandomPassage(exclude?: string): string {
  const candidates = exclude
    ? TYPING_PASSAGES.filter((p) => p !== exclude)
    : TYPING_PASSAGES;
  const idx = Math.floor(Math.random() * candidates.length);
  return candidates[idx] ?? TYPING_PASSAGES[0];
}

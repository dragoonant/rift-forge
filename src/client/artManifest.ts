// Art Manifest for Rift Forge — populated by tools/art/slice-gemini-sheets.mjs & verified by tools/check-art.mjs
export const PLAYMAT_URL = './art/rift-mat.webp';

export const CARD_ART: Record<string, string> = {};

export function cardArtUrl(cardId: string): string | null {
  return CARD_ART[cardId] || null;
}

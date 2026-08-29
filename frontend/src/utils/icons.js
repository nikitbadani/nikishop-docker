// Deterministic emoji icon per product name so the same item always gets the
// same look across the store grid, the modal, and the cart - no image assets
// or backend changes required.
const ICONS = ['🍎', '🍊', '🥦', '🍞', '🥛', '🧀', '🍇', '🥕', '🥩', '🍌', '🥔', '🍋', '🍓', '🥬', '🐟', '☕', '🍯', '🥚', '🌽', '🍅'];

export function iconFor(name = '') {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return ICONS[hash % ICONS.length];
}

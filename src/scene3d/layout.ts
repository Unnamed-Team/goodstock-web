export const PALETTE = {
  background: '#DDE7F5',
  floor: '#E9E4D8',
  wall: '#2F6F73',
  accent: '#F2B134',
  shelf: '#FFFFFF',
  shelfBase: '#A9AFB8',
  dark: '#2B3440',
  wood: '#A87B4F',
  cardboard: '#C9975B',
  reserved: '#2B3440',
  status: { ok: '#2E9E4F', low: '#E8871E', empty: '#C8323C', review: '#7B4FC9' },
} as const;

export const LAYOUT = {
  width: 16,
  depth: 12,
  wallHeight: 3,
  lowWallHeight: 0.4,
  entrance: { zMin: 1.6, zMax: 4.2 },
  mainShelf: { x: 0.2, z: -1.6, slotWidth: 2.1, depth: 0.9, levels: [0.25, 1.35] },
  decorShelves: [
    { x: -6.0, z: 1.7, length: 3.6 },
    { x: -3.0, z: 2.1, length: 3.2 },
  ],
  checkout: { x: 5.8, z: -0.6, width: 1.0, length: 2.8 },
  checkoutLabel: { x: 7.2, y: 3.2, z: 0.4 },
  checkoutZone: { x: 5.8, z: 1.6, width: 1.8, depth: 1.3 },
  storage: { xMax: -3.4, zMax: -2.8, doorMin: -5.2, doorMax: -3.9, wallHeight: 1.3 },
  fridge: { x: 5.2, z: -5.55, width: 2.4, height: 2.2, depth: 0.8 },
  carts: [
    { x: 7.0, z: 5.1 },
    { x: 5.8, z: 5.1 },
  ],
  spawnPoint: { x: 2.8, z: 3.4 },
} as const;

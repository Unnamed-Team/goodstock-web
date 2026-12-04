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
  width: 24,
  depth: 14,
  wallHeight: 3,
  lowWallHeight: 0.4,
  entrance: { zMin: 1.8, zMax: 4.6 },
  mainShelf: { x: 0.25, z: -2.0, slotWidth: 1.85, depth: 0.9, levels: [0.25, 1.35] },
  decorShelves: [
    { x: -5.2, z: 3.8, length: 2.8 },
    { x: -1.2, z: 3.8, length: 2.8 },
  ],
  checkout: { x: 8.9, z: -0.4, width: 1.0, length: 2.8 },
  checkoutLabel: { x: 10.2, y: 3.2, z: 0.6 },
  checkoutZone: { x: 8.9, z: 2.0, width: 1.8, depth: 1.3 },
  storage: { xMax: -7.2, zMax: -3.6, doorMin: -9.1, doorMax: -7.7, wallHeight: 1.3 },
  fridge: { x: 7.4, z: -6.55, width: 2.6, height: 2.2, depth: 0.8 },
  carts: [
    { x: 10.7, z: 5.9 },
    { x: 9.4, z: 5.9 },
  ],
  spawnPoint: { x: 4.5, z: 4.2 },
} as const;

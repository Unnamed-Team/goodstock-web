export type PlayerActionKey = 'primary' | 'return' | 'restock';

export function resolveActionKey(code: string): PlayerActionKey | null {
  switch (code) {
    case 'KeyE':
    case 'Space':
      return 'primary';
    case 'KeyR':
      return 'return';
    case 'KeyF':
      return 'restock';
    default:
      return null;
  }
}

const MOVEMENT_KEYS = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
]);

export function isMovementKey(code: string): boolean {
  return MOVEMENT_KEYS.has(code);
}

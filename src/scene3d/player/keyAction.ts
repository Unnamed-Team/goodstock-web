export function isPrimaryActionKey(code: string): boolean {
  return code === 'KeyE' || code === 'Space';
}

const MOVEMENT_KEYS = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
]);

export function isMovementKey(code: string): boolean {
  return MOVEMENT_KEYS.has(code);
}

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { keyAction, type KeyContext, type KeyPress } from './keyAction';
import { Player } from './Player';

const press = (code: string): KeyPress => ({ code, repeat: false, ctrlKey: false, metaKey: false, altKey: false });
const atShelf: KeyContext = { inputEnabled: true, activeSku: 'SKU001', selectedSku: 'SKU003', inCheckoutZone: false };
const atCheckout: KeyContext = { ...atShelf, activeSku: null, inCheckoutZone: true };

describe('teclas con la boleta abierta', () => {
  it('con los controles activos, E y R actúan', () => {
    expect(keyAction(press('KeyE'), atShelf)).toEqual({ type: 'pick', sku: 'SKU001' });
    expect(keyAction(press('KeyR'), atShelf)).toEqual({ type: 'return', sku: 'SKU003' });
    expect(keyAction(press('KeyE'), atCheckout)).toEqual({ type: 'checkout' });
  });

  it('con los controles pausados, E y R no hacen nada', () => {
    for (const context of [atShelf, atCheckout]) {
      for (const code of ['KeyE', 'KeyR']) {
        expect(keyAction(press(code), { ...context, inputEnabled: false })).toBeNull();
      }
    }
  });
});

describe('movimiento con la boleta abierta', () => {
  let target: EventTarget;

  beforeEach(() => {
    target = new EventTarget();
    vi.stubGlobal('window', target);
    vi.stubGlobal('HTMLInputElement', class {});
    vi.stubGlobal('HTMLSelectElement', class {});
  });

  afterEach(() => vi.unstubAllGlobals());

  it('WASD, flechas y clic no mueven al personaje hasta cerrar', () => {
    const player = new Player({ x: 0, z: 0 }, []);
    const keydown = (code: string): boolean =>
      target.dispatchEvent(Object.assign(new Event('keydown'), { code }));

    player.setEnabled(false);
    ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft'].forEach(keydown);
    player.moveTo(3, 3);
    player.update(0.05);
    expect([player.position.x, player.position.z]).toEqual([0, 0]);

    player.setEnabled(true);
    keydown('ArrowUp');
    player.update(0.05);
    expect(player.position.x).toBeLessThan(0);
  });
});

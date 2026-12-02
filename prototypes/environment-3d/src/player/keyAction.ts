export type KeyAction =
  | { type: 'pick'; sku: string }
  | { type: 'return'; sku: string }
  | { type: 'checkout' };

export type KeyContext = {
  inputEnabled: boolean;
  activeSku: string | null;
  selectedSku: string | null;
  inCheckoutZone: boolean;
};

export type KeyPress = Pick<KeyboardEvent, 'code' | 'repeat' | 'ctrlKey' | 'metaKey' | 'altKey'>;

export function keyAction(key: KeyPress, context: KeyContext): KeyAction | null {
  const { inputEnabled, activeSku, selectedSku, inCheckoutZone } = context;
  if (!inputEnabled || key.repeat || key.ctrlKey || key.metaKey || key.altKey) return null;
  if (key.code === 'KeyE') {
    if (activeSku) return { type: 'pick', sku: activeSku };
    return inCheckoutZone ? { type: 'checkout' } : null;
  }
  if (key.code === 'KeyR' && activeSku && selectedSku) return { type: 'return', sku: selectedSku };
  return null;
}

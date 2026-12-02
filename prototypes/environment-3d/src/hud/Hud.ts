import type { View, ViewModel } from '../gateway/StoreController';
import type { CatalogProduct } from '../fixtures/catalog';
import type { SaleLine } from '../gateway/types';
import './hud.css';

export type HudActions = {
  selectCartLine(sku: string): void;
  reserve(sku: string, qty: number): void;
  cancelLastReservation(): void;
  reset(): void;
};

const clp = new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' });

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...children: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

const row = (cells: (string | number)[], tag: 'td' | 'th' = 'td'): HTMLTableRowElement =>
  el('tr', {}, ...cells.map((c) => el(tag, {}, String(c))));

export class Hud implements View {
  readonly root = el('aside', { className: 'hud' });
  onModalChange: (open: boolean) => void = () => {};
  private actions?: HudActions;
  private model?: ViewModel;

  private readonly cart = el('div');
  private readonly inventory = el('tbody');
  private readonly log = el('tbody');
  private readonly latency = el('span', { className: 'latency' }, 'Latencia: —');
  private readonly sku = el('select', { ariaLabel: 'SKU del pedido' });
  private readonly qty = el('input', { type: 'number', min: '1', value: '2', ariaLabel: 'Cantidad' });
  private readonly reserveButton = el('button', { type: 'button' }, 'Reservar');
  private readonly cancelButton = el('button', { type: 'button' }, 'Cancelar última reserva');
  private readonly resetButton = el('button', { type: 'button' }, 'Reiniciar escenario');
  private readonly toasts = el('div', { className: 'toasts', role: 'status' });
  private readonly dialog = el('dialog', { className: 'receipt' });
  private readonly body = el('div', { id: 'hud-body' });
  private readonly toggle = el('button', { type: 'button', className: 'toggle' }, 'Ocultar panel');

  constructor(parent: HTMLElement, private readonly catalog: readonly CatalogProduct[]) {
    for (const p of catalog) this.sku.add(new Option(`${p.sku} · ${p.nombre}`, p.sku));
    const section = (title: string, ...children: Node[]): HTMLElement => el('section', {}, el('h2', {}, title), ...children);
    const table = (heads: string[], body: HTMLElement): HTMLTableElement => el('table', {}, el('thead', {}, row(heads, 'th')), body);

    this.body.append(
      section('Carrito', this.cart),
      section('Inventario (gateway)', table(['SKU', 'Regis.', 'Observ.', 'Pend.', 'Reserv.', 'Disp.'], this.inventory)),
      section('Pedido online',
        el('div', { className: 'order' }, this.sku, this.qty),
        el('div', { className: 'buttons' }, this.reserveButton, this.cancelButton)),
      section('Últimos eventos', table(['Hora', 'Tipo', 'SKU', 'Estado'], this.log)),
      el('footer', {}, this.latency, this.resetButton),
    );
    this.toggle.setAttribute('aria-controls', this.body.id);
    this.toggle.ariaExpanded = 'true';
    this.toggle.onclick = () => this.setCollapsed(!this.body.hidden);
    this.root.append(this.toggle, this.body);
    this.setCollapsed(true);
    parent.append(this.root, this.toasts, this.dialog);

    this.reserveButton.onclick = () => this.actions?.reserve(this.sku.value, Number(this.qty.value));
    this.cancelButton.onclick = () => this.actions?.cancelLastReservation();
    this.resetButton.onclick = () => this.actions?.reset();
    this.sku.onchange = () => { this.sku.blur(); if (this.model) this.render(this.model); };
    this.dialog.addEventListener('close', () => this.onModalChange(false));
  }

  bind(actions: HudActions): void {
    this.actions = actions;
  }

  insets(containerWidth: number): { right: number; bottom: number } {
    if (this.body.hidden) return { right: 0, bottom: 0 };
    return this.root.offsetWidth >= containerWidth
      ? { right: 0, bottom: this.root.offsetHeight }
      : { right: this.root.offsetWidth, bottom: 0 };
  }

  private setCollapsed(collapsed: boolean): void {
    this.body.hidden = collapsed;
    this.root.classList.toggle('collapsed', collapsed);
    this.toggle.textContent = collapsed ? 'Mostrar panel' : 'Ocultar panel';
    this.toggle.ariaExpanded = String(!collapsed);
    this.toggle.blur();
  }

  render(model: ViewModel): void {
    this.model = model;
    this.renderCart(model);
    this.inventory.replaceChildren(...model.inventory.map((s) => {
      const tr = row([s.sku, s.registered, s.observed, s.pending, s.reserved, s.available]);
      tr.cells[0].append(el('small', { className: 'name' }, this.name(s.sku)));
      if (s.available < 0) {
        const cell = tr.cells[tr.cells.length - 1];
        cell.className = 'risk';
        cell.append(el('small', {}, 'reserva en riesgo'));
      }
      return tr;
    }));
    this.log.replaceChildren(...model.log.map((e) => {
      const tr = row([new Date(e.time).toLocaleTimeString('es-CL'), e.type, e.sku, e.ok ? 'ok' : 'rechazado']);
      tr.className = e.ok ? '' : 'rejected';
      return tr;
    }));
    this.latency.textContent = `Latencia: ${model.latencyMs === null ? '—' : `${model.latencyMs} ms`}`;
    const last = model.lastReservation;
    this.reserveButton.disabled = model.isBusy(this.sku.value);
    this.cancelButton.disabled = !last || model.isBusy(last.sku);
    this.cancelButton.title = last ? `${last.sku} × ${last.qty}` : 'Sin reservas';
    this.resetButton.disabled = model.anyBusy;
  }

  toast(message: string): void {
    const node = el('div', {}, message);
    this.toasts.append(node);
    setTimeout(() => node.remove(), 3500);
  }

  receipt(lines: SaleLine[]): void {
    const close = el('button', { type: 'button' }, 'Cerrar');
    close.onclick = () => this.dialog.close();
    this.dialog.replaceChildren(
      el('h2', {}, 'Mercado Pehuén'),
      el('p', { className: 'warning' }, 'BOLETA DE PRUEBA — no es documento tributario'),
      el('table', {},
        el('thead', {}, row(['SKU', 'Producto', 'Cantidad', 'Precio', 'Subtotal'], 'th')),
        el('tbody', {}, ...lines.map((l) =>
          row([l.sku, this.name(l.sku), l.qty, clp.format(this.price(l.sku)), clp.format(this.price(l.sku) * l.qty)])))),
      el('p', { className: 'total' }, `Total: ${clp.format(this.total(lines))}`),
      close,
    );
    this.onModalChange(true);
    this.dialog.showModal();
  }

  private renderCart({ cart, selected }: ViewModel): void {
    if (cart.length === 0) {
      this.cart.replaceChildren(el('p', { className: 'empty' }, 'Vacío'));
      return;
    }
    const lines = cart.map((l) => {
      const button = el('button', { type: 'button', className: 'line', ariaPressed: String(l.sku === selected) },
        el('span', {}, `${l.sku} · ${this.name(l.sku)}`),
        el('span', {}, `× ${l.qty}`),
        el('span', {}, clp.format(this.price(l.sku) * l.qty)));
      button.onclick = () => { button.blur(); this.actions?.selectCartLine(l.sku); };
      return button;
    });
    this.cart.replaceChildren(
      ...lines,
      el('p', { className: 'total' }, `Total: ${clp.format(this.total(cart))}`),
      el('p', { className: 'empty' }, 'R devuelve el producto marcado'),
    );
  }

  private name(sku: string): string {
    return this.catalog.find((p) => p.sku === sku)?.nombre ?? '';
  }

  private price(sku: string): number {
    return this.catalog.find((p) => p.sku === sku)?.precio ?? 0;
  }

  private total(lines: SaleLine[]): number {
    return lines.reduce((sum, l) => sum + this.price(l.sku) * l.qty, 0);
  }
}

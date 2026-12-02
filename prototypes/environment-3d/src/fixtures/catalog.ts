import type { EnvironmentProduct } from '../environment';

export type CatalogProduct = EnvironmentProduct & { nombre: string; precio: number };

export const STORE_NAME = 'Mercado Pehuén';

export const CATALOG: readonly CatalogProduct[] = [
  {
    sku: 'SKU001', nombreCorto: 'Leche', nombre: 'Leche entera 1 L', color: '#F7F9FC', acento: '#2563C9',
    forma: 'caja-alta', tamano: { ancho: 0.26, alto: 0.5, fondo: 0.26 }, precio: 1190,
  },
  {
    sku: 'SKU003', nombreCorto: 'Pan', nombre: 'Pan de molde blanco', color: '#F6CF3E', acento: '#B7791F',
    forma: 'caja-ancha', tamano: { ancho: 0.34, alto: 0.24, fondo: 0.28 }, precio: 2490,
  },
  {
    sku: 'SKU009', nombreCorto: 'Bebida', nombre: 'Bebida cola 3 L', color: '#8E1B25', acento: '#F4F1EA',
    forma: 'cilindro', tamano: { ancho: 0.26, alto: 0.56, fondo: 0.26 }, precio: 2990,
  },
];

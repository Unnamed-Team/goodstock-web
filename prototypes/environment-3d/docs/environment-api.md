# API del entorno

Todo se importa desde `src/environment`. El entorno solo dibuja: no guarda inventario ni conoce al
personaje, al gateway o al panel.

```ts
const environment = createEnvironment({ catalog, quantities, storeName });
environment.mount(element);
```

## `createEnvironment(options): EnvironmentHandle`

| Opción | Tipo | Descripción |
|---|---|---|
| `catalog` | `readonly EnvironmentProduct[]` | Un producto por bahía, de izquierda a derecha |
| `quantities` | `Readonly<Record<string, number>>` | Unidades iniciales por SKU. Si falta un SKU, 0 |
| `storeName` | `string` | Texto del cartel de la tienda |
| `lowFx` | `boolean` (opcional) | Sin sombras ni antialias, pixelRatio 1 |
| `debug` | `boolean` (opcional) | Dibuja zonas de interacción y puntos de anclaje |

### `EnvironmentProduct`

| Campo | Tipo | Descripción |
|---|---|---|
| `sku` | `string` | Identificador usado en todos los métodos |
| `nombreCorto` | `string` | Prefijo de la etiqueta de la bahía (`Leche`) |
| `color`, `acento` | `string` | Colores principal y secundario |
| `forma` | `'caja-alta' \| 'caja-ancha' \| 'cilindro'` | Geometría de la unidad |
| `tamano` | `{ ancho, alto, fondo }` | Unidades de escena. En cilindros, `ancho` es el diámetro |

Puede traer más campos (el ejemplo agrega `nombre` y `precio`); el entorno los ignora.

## Métodos de `EnvironmentHandle`

"Arranque" es el código que une los módulos (`src/main.ts`).

| Método | Quién lo usa |
|---|---|
| `mount(el: HTMLElement): void` | Arranque |
| `dispose(): void` | Arranque |
| `setObservedCount(sku: string, n: number): void` | Sincronización |
| `setBayStatus(sku: string, status: BayStatus): void` | Sincronización |
| `setBayLabel(sku: string, text: string \| null): void` | Sincronización |
| `setViewInsets(right: number, bottom: number): void` | Sincronización (panel) |
| `getAnchors(): Record<string, Vec3>` | Personaje |
| `getCollisionBoxes(): AABB[]` | Personaje |
| `getInteractionZones(): InteractionZone[]` | Personaje |
| `getSpawnPoint(): Vec3` | Personaje |
| `getFloorPlane(): FloorPlane` | Personaje |
| `getCamera(): THREE.OrthographicCamera` | Personaje |
| `getDomElement(): HTMLCanvasElement \| null` | Personaje |
| `addToScene(object: THREE.Object3D): () => void` | Personaje |
| `onFrame(cb: (dt: number) => void): () => void` | Personaje |
| `setCameraTarget(target: Vec3 \| null): void` | Personaje |
| `setHighlightedBay(sku: string \| null): void` | Personaje |

### Ciclo de vida

- `mount(el)`: crea el canvas como primer hijo de `el`, sigue su tamaño y empieza a dibujar. `el` debe
  tener tamaño y posición relativa. Lanza error si ya está montado o liberado.
- `dispose()`: detiene el dibujo, quita el canvas y libera geometrías, materiales y texturas, incluidos
  los objetos que sigan agregados con `addToScene`. Se puede llamar más de una vez.

### Estado dibujado

- `setObservedCount(sku, n)`: unidades visibles en la bahía. Redondea y limita a 0–10 (`MAX_UNITS`).
- `setBayStatus(sku, status)`: contorno al fondo de la bahía. `status` es `'ok'` (verde), `'low'`
  (naranja), `'empty'` (rojo) o `'review'` (morado). No hay contorno hasta la primera llamada. El
  entorno no decide el estado.
- `setBayLabel(sku, text)`: etiqueta en el piso frente a la bahía con el texto
  `nombreCorto · text`. Con `setBayLabel('SKU001', '2 reservadas')` se lee `Leche · 2 reservadas`.
  `null` la quita.
- `setHighlightedBay(sku)`: resalta una bahía; `null` quita el resaltado.

Un SKU desconocido, o un `n` no finito, se ignora con `console.warn`. `setHighlightedBay` con un SKU
desconocido quita el resaltado sin aviso.

### Geometría

El piso es el plano XZ y `y` es la altura. `AABB` es `{ minX, maxX, minZ, maxZ }`.

- `getAnchors()`: por SKU, centro de la bahía a la altura superior de la góndola.
- `getCollisionBoxes()`: copias de los obstáculos (muros, muebles, carros).
- `getSpawnPoint()`: punto inicial del personaje, con `y = 0`.
- `getFloorPlane()`: `{ plane: THREE.Plane, bounds: AABB }`, para convertir un clic en un punto.

### Zonas de interacción

`getInteractionZones()` devuelve una zona por bahía, en el orden del catálogo, y una de caja al final.

```ts
type InteractionZone =
  | { kind: 'bay'; sku: string; area: AABB; labelAnchor: Vec3 }
  | { kind: 'checkout'; area: AABB; labelAnchor: Vec3 };
```

- `area`: rectángulo del piso donde la interacción está disponible. Las zonas de bahía son contiguas,
  del ancho de la bahía y con 1,4 de fondo desde su frente.
- `labelAnchor`: punto del mundo donde apoyar el borde inferior del aviso ("E: retirar", "E: pagar").
  No coincide con `getAnchors()`: en las bahías está más arriba, y en la caja está desplazado para no
  tapar productos.

El entorno no detecta al personaje: quien lo mueve comprueba en qué `area` está.

### Cámara, actores y vista

- `getCamera()`: la cámara isométrica en uso, para proyectar o lanzar rayos. No moverla.
- `getDomElement()`: el canvas, o `null` antes de `mount`.
- `addToScene(object)`: agrega un objeto y devuelve la función que lo quita.
- `onFrame(cb)`: llama `cb(dt)` antes de cada cuadro, con `dt` en segundos (máximo 0,05). Devuelve la
  función para dejar de escuchar.
- `setCameraTarget(point)`: punto que la cámara sigue al acercar el zoom. Con el zoom inicial se ve la
  tienda completa y no sigue. La rueda del mouse la maneja el entorno.
- `setViewInsets(right, bottom)`: píxeles tapados por la interfaz; la tienda se centra en el resto.

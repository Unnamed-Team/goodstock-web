# Cuadra · Entorno 3D

Supermercado isométrico en Vite, TypeScript y three.js, conectado a un gateway de inventario simulado.

## Cómo correrlo

```bash
pnpm i && pnpm dev
```

WASD, flechas o clic para caminar; rueda para zoom; **E** retira o paga; **R** devuelve.

## Parámetros de URL

| Parámetro | Efecto |
|---|---|
| `?debug=1` | Zonas y puntos de anclaje en el piso, y sliders que solo cambian el dibujo |
| `?lowfx=1` | Sin sombras ni antialias, pixelRatio 1 |
| `?scenario=nombre` | `scenarioId` de los eventos (por defecto `sim`) |

Se combinan con `&`.

## Propiedad de carpetas

| Carpeta | Dueño | Contenido |
|---|---|---|
| `src/environment/` | Pato | Escena, cámara, luces y API de render |
| `src/player/` | ayh_kq | Movimiento, colisiones, teclas y aviso de acción |
| `src/gateway/` | Mapacheee | Eventos, mock, mapping, carrito y reservas |
| `src/hud/` | Mapacheee | Panel HTML |

`src/fixtures/` (datos de prueba) y `src/main.ts` (unión de los módulos) son compartidos.
`environment/` no importa nada de las otras carpetas; el lint lo exige.

API del entorno: [docs/environment-api.md](docs/environment-api.md).

## Verificación

```bash
pnpm exec tsc --noEmit && pnpm lint && pnpm test && pnpm build
```

## Pendiente

- No hay contrato del backend: los tipos de `src/gateway/types.ts` están escritos a mano y
  `mapping.ts` supone snake_case.
- El mock rechaza retirar solo con observado = 0, así que el disponible puede quedar negativo.

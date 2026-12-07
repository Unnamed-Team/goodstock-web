# goodstock-web

Frontend de **GoodStock**. Su núcleo —y el producto real que ofrecemos a los comercios— es el **panel operativo de GoodStock (`/panel`)**, diseñado para cerrar la brecha entre lo que registra el sistema y lo que realmente ocurre en la sala de ventas, adaptándose a la realidad de los distintos tipos de tiendas en Chile:

- **Grandes cadenas con e-commerce robusto:** complementa sus ERPs y WMS cerrando el punto ciego entre la góndola y la caja (stock fantasma, productos desplazados y quiebres de *picking* en sala) con priorización en vivo y sin requerir despliegues masivos de hardware propietario.
- **Tiendas medianas, mayoristas y ferreterías enfocadas en venta física:** actúa como una capa operativa visual y simple sobre ERPs tradicionales (como Softland, Defontana o BICOM), eliminando planillas Excel paralelas y atacando el quiebre de última milla interna entre bodega y góndola.
- **Minimarkets, almacenes y PyMEs:** da un salto directo desde el cuaderno, Excel o POS básicos hacia un tablero claro que muestra qué falta en sala, cuánto dinero está en riesgo y qué conviene reponer primero, sin la complejidad de un ERP pesado.

Dentro de **`/panel`** el equipo de tienda centraliza en tiempo real la cola de reposiciones con vista interactiva de la sala, las alertas accionables, el control de inventario, las métricas de impacto comercial y la configuración operativa.

> **Entorno de demostración — Cuadra (`/tienda`):** este repositorio incluye adicionalmente a **Cuadra**, una tienda virtual ficticia que funciona como caso demostrativo interactivo. No es el producto que vendemos, sino un escaparate en vivo para ilustrar cómo un comercio cliente integra su propio e-commerce con los servicios, el motor de conciliación y el panel de GoodStock para reflejar stock real al instante y rescatar ventas cuando un producto se agota en el carrito.

## Servidor MCP para Agentes IA

Desde **`/panel/mcp`** *(exclusivo para usuarios con rol activo de `Supervisor`)*, cada tienda puede exponer su operación viva hacia agentes IA externos mediante el **Servidor MCP** integrado:

- **Token único y rotación segura:** permite regenerar el único token de acceso de la sucursal (revocando el anterior automáticamente) y pausar o reactivar el endpoint `/mcp` en un clic.
- **Matriz de permisos uniforme:** ofrece toggles de 3 espacios por módulo (`Desactivado`, `Solo lectura`, `Lectura y escritura` cuando aplica, o `No aplica`) y una fila dedicada para habilitar o bloquear la eliminación de productos (`Permitido`).
- **Conexión inmediata y documentación viva:** al generar un token, la interfaz entrega bloques listos para copiar en formato JSON (`Authorization: Bearer`), link directo (`/mcp?token=...`) y comando CLI, además de exponer el endpoint y capacidades en `/llms.txt` y en el recorrido guiado inicial del panel.
- **Reflejo en tiempo real:** cada cambio o reposición ejecutada por el agente IA se refleja al instante tanto en `/panel` como en la disponibilidad de Cuadra (`/tienda`) vía WebSocket.

## Tecnologías

- **Framework y UI:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Lucide
- **Estado y comunicación:** Zustand, `openapi-fetch`, WebSockets + MessagePack
- **Visualización interactiva de sala:** Three.js
- **Gestor de paquetes:** `pnpm` 12

## Prerrequisitos

- Node.js 22+
- [pnpm](https://pnpm.io/) 12+
- Instancia de [`goodstock-core`](https://github.com/Unnamed-Team/goodstock-core) en ejecución *(para datos y eventos en vivo)*

## Inicio rápido

```bash
# 1. Clonar el repositorio e ingresar a la carpeta
git clone https://github.com/Unnamed-Team/goodstock-web.git
cd goodstock-web

# 2. Instalar dependencias respetando el lockfile
pnpm install --frozen-lockfile

# 3. Iniciar el servidor de desarrollo (http://localhost:3000)
pnpm dev

# 4. Verificar tipos de TypeScript
pnpm typecheck

# 5. Generar el build de producción y ejecutarlo localmente
pnpm build
pnpm start
```

"use client";

import { useMemo, useState, type ReactElement } from "react";
import { Info, Pencil, Plus, RotateCcw, Search, Trash2 } from "lucide-react";
import Link from "next/link";
import { ProductDeleteDialog } from "../components/ops_dashboard/product_delete_dialog";
import { ProductEditorDrawer } from "../components/ops_dashboard/product_editor_drawer";
import { formatClp, ProductImageBox } from "../components/storefront/product_card";
import { RestockAction, ShelfMeter } from "../components/ui/restock_action_button";
import { useOperatorAccess } from "../hooks/use_operator_access";
import { formatAisle } from "../lib/format_aisle";
import { useGoodStockStore } from "../lib/ws_store";
import { APP_ROUTES } from "../routes_config";
import type { ProductSpec } from "../services/api_client";

type StockFilter = "all" | "low" | "full";

type EditorState =
  | { open: false }
  | { open: true; mode: "create"; product: null }
  | { open: true; mode: "edit"; product: ProductSpec };

export function InventarioPage(): ReactElement {
  const scenarioId = useGoodStockStore((state) => state.scenarioId);
  const products = useGoodStockStore((state) => state.products);
  const anchors = useGoodStockStore((state) => state.anchors);
  const inventoryBySku = useGoodStockStore((state) => state.inventoryBySku);
  const tasks = useGoodStockStore((state) => state.tasks);
  const pendingAction = useGoodStockStore((state) => state.pendingAction);
  const dispatchRestock = useGoodStockStore((state) => state.dispatchRestock);
  const cancelDispatch = useGoodStockStore((state) => state.cancelDispatch);
  const createProduct = useGoodStockStore((state) => state.createProduct);
  const updateProduct = useGoodStockStore((state) => state.updateProduct);
  const deleteProduct = useGoodStockStore((state) => state.deleteProduct);
  const uploadProductImage = useGoodStockStore((state) => state.uploadProductImage);
  const resetScenario = useGoodStockStore((state) => state.resetScenario);
  const connectionStatus = useGoodStockStore((state) => state.connectionStatus);

  const { can, isRestocker } = useOperatorAccess();
  const canCreateCatalog = can("catalog:create");
  const canEditCatalog = can("catalog:update");
  const canDeleteCatalog = can("catalog:delete");
  const canManageCatalog = canEditCatalog || canDeleteCatalog;
  const canDispatchRestock = can("restock:dispatch");
  const canResetCatalog = can("scenarios:reset");

  const [query, setQuery] = useState("");
  const [stockFilter, setStockFilter] = useState<StockFilter>("all");
  const [editorState, setEditorState] = useState<EditorState>({ open: false });
  const [deleteTarget, setDeleteTarget] = useState<ProductSpec | null>(null);

  const tasksBySku = useMemo(() => {
    const map: Record<string, (typeof tasks)[number]> = {};
    for (const task of tasks) {
      map[task.sku_id] = task;
    }
    return map;
  }, [tasks]);

  const rows = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return products
      .map((product) => {
        const inv = inventoryBySku[product.sku_id] ?? null;
        const task = tasksBySku[product.sku_id] ?? null;
        const observed = inv?.observed_shelf_stock ?? 0;
        const backroom = inv?.backroom_stock ?? 0;
        const pending = inv?.pending_removals ?? 0;
        const totalStore = observed + pending + backroom;
        return { product, inv, task, observed, backroom, pending, totalStore };
      })
      .filter((row) => {
        if (normalized.length > 0) {
          const hit =
            row.product.name.toLowerCase().includes(normalized) ||
            row.product.sku_id.toLowerCase().includes(normalized) ||
            row.product.brand.toLowerCase().includes(normalized) ||
            row.product.category.toLowerCase().includes(normalized) ||
            row.product.aisle.toLowerCase().includes(normalized);
          if (!hit) {
            return false;
          }
        }
        if (stockFilter === "low") {
          return row.observed < row.product.shelf_capacity * 0.45;
        }
        if (stockFilter === "full") {
          return row.observed >= row.product.shelf_capacity;
        }
        return true;
      });
  }, [inventoryBySku, products, query, stockFilter, tasksBySku]);

  const items = rows.map(({ product, inv, task, observed, backroom, pending, totalStore }) => {
    const assignmentStatus = task?.assignment_status ?? "IDLE";
    const isLoading =
      pendingAction === `dispatch:${product.sku_id}` ||
      pendingAction === `cancel:${product.sku_id}`;
    return {
      product,
      backroom,
      pending,
      totalStore,
      accounting: inv?.erp_stock ?? 0,
      online: inv?.available_online ?? 0,
      meter: (
        <ShelfMeter
          observedStock={observed}
          shelfCapacity={product.shelf_capacity}
          backroomStock={backroom}
          pendingRemovals={pending}
          activeCartQty={inv?.active_cart_qty ?? 0}
          misplacedQty={inv?.misplaced_qty ?? 0}
          storeTotalStock={totalStore}
          assignmentStatus={assignmentStatus}
          urgency={task?.urgency ?? "LOW"}
        />
      ),
      action: (
        <RestockAction
          observedStock={observed}
          shelfCapacity={product.shelf_capacity}
          backroomStock={backroom}
          assignmentStatus={assignmentStatus}
          isLoading={isLoading}
          canDispatch={canDispatchRestock}
          onDispatch={() => void dispatchRestock(product.sku_id)}
          onCancel={() => void cancelDispatch(product.sku_id)}
        />
      ),
    };
  });

  const clearFilters = (): void => {
    setQuery("");
    setStockFilter("all");
  };

  const openCreateDrawer = (): void => {
    if (!canCreateCatalog) {
      return;
    }
    setEditorState({ open: true, mode: "create", product: null });
  };

  const openEditDrawer = (product: ProductSpec): void => {
    if (!canEditCatalog) {
      return;
    }
    setEditorState({ open: true, mode: "edit", product });
  };

  const openDeleteDialog = (product: ProductSpec): void => {
    if (!canDeleteCatalog) {
      return;
    }
    setDeleteTarget(product);
  };

  const closeEditorDrawer = (): void => {
    setEditorState({ open: false });
  };

  const editingProduct = editorState.open ? editorState.product : null;
  const editingInventoryState =
    editingProduct !== null ? (inventoryBySku[editingProduct.sku_id] ?? null) : null;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Inventario</h1>
          <p className="text-[var(--ink-secondary)]">
            Cuánto hay de cada producto en sala, en bodega y en el sistema.
          </p>
        </div>

        {canCreateCatalog ? (
          <button
            type="button"
            onClick={openCreateDrawer}
            className="btn btn-primary shrink-0"
          >
            <Plus aria-hidden="true" className="size-4" />
            <span>Nuevo producto</span>
          </button>
        ) : null}
      </div>

      {isRestocker ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-panel)] px-3 py-2 text-sm text-[var(--ink-secondary)]">
          <span className="flex items-center gap-2">
            <Info aria-hidden="true" className="size-4 shrink-0 text-[var(--ink-muted)]" />
            <span>
              Vista de reponedor: consulta de stock y reposición. Para editar el catálogo cambia a Supervisor.
            </span>
          </span>
          <Link
            href={APP_ROUTES.sesion}
            className="font-bold text-[var(--action-text)] underline underline-offset-4"
          >
            Cambiar rol
          </Link>
        </div>
      ) : null}

      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <label className="relative flex items-center md:w-80">
          <span className="sr-only">Buscar producto, marca o pasillo</span>
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 size-5 text-[var(--ink-muted)]"
          />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar producto, SKU o pasillo"
            className="min-h-12 w-full rounded-md border border-[var(--border-strong)] bg-[var(--surface-panel)] pr-3 pl-10 text-base placeholder:text-[var(--ink-muted)]"
          />
        </label>

        <div role="group" aria-label="Filtrar por stock" className="segmented">
          {(
            [
              { id: "all", label: "Todos" },
              { id: "low", label: "Stock bajo" },
              { id: "full", label: "Llenos" },
            ] as const
          ).map((option) => (
            <button
              key={option.id}
              type="button"
              aria-pressed={stockFilter === option.id}
              onClick={() => setStockFilter(option.id)}
              className="segment"
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {items.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-lg border-2 border-dashed border-[var(--border-strong)] px-4 py-12 text-center">
          {products.length === 0 ? (
            <>
              <p className="font-display text-lg font-bold">
                {connectionStatus === "live"
                  ? "Todavía no hay productos"
                  : "Esperando el inventario"}
              </p>
              <p className="max-w-sm text-[var(--ink-secondary)]">
                {connectionStatus === "live"
                  ? canCreateCatalog || canResetCatalog
                    ? "Agrega un producto nuevo a tu catálogo o restaura el catálogo demo."
                    : "Un Supervisor activo puede añadir productos o restaurar el catálogo demo."
                  : "Si no aparece en unos segundos, revisa la red y vuelve a cargar la página."}
              </p>
              {connectionStatus === "live" && (canCreateCatalog || canResetCatalog) ? (
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  {canCreateCatalog ? (
                    <button
                      type="button"
                      onClick={openCreateDrawer}
                      className="btn btn-primary"
                    >
                      <Plus aria-hidden="true" className="size-4" />
                      <span>Agregar producto</span>
                    </button>
                  ) : null}
                  {canResetCatalog ? (
                    <button
                      type="button"
                      disabled={pendingAction === "reset_scenario"}
                      onClick={() => void resetScenario()}
                      className="btn btn-secondary"
                    >
                      <RotateCcw aria-hidden="true" className="size-4" />
                      <span>Restablecer catálogo demo</span>
                    </button>
                  ) : null}
                </div>
              ) : null}
            </>
          ) : (
            <>
              <p className="font-display text-lg font-bold">Ningún producto coincide</p>
              <button type="button" onClick={clearFilters} className="btn btn-secondary">
                Quitar filtros
              </button>
            </>
          )}
        </div>
      ) : (
        <>
          <ul className="grid gap-2.5 md:grid-cols-2 xl:hidden">
            {items.map((item) => (
              <li
                key={item.product.sku_id}
                className="flex flex-col gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-3"
              >
                <div className="flex items-start gap-2.5">
                  <ProductImageBox
                    imageUrl={item.product.image_url}
                    alt={item.product.name}
                    className="size-12 shrink-0 border border-[var(--border-subtle)]"
                    paddingClassName="p-1"
                    iconClassName="size-5 text-[#6f5d54]"
                  />
                  <div className="min-w-0 flex-1">
                    <h2 className="text-base font-bold leading-tight">{item.product.name}</h2>
                    <p className="text-xs font-bold text-[var(--ink-secondary)]">
                      {formatAisle(item.product.aisle)} · {formatClp(item.product.price_clp)}
                    </p>
                  </div>
                  {canManageCatalog ? (
                    <div className="flex shrink-0 items-center gap-1">
                      {canEditCatalog ? (
                        <button
                          type="button"
                          aria-label={`Editar ${item.product.name}`}
                          title={`Editar ${item.product.name}`}
                          onClick={() => openEditDrawer(item.product)}
                          className="grid size-9 cursor-pointer place-items-center rounded border border-[var(--border-subtle)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-elevated)] hover:text-[var(--ink-primary)]"
                        >
                          <Pencil aria-hidden="true" className="size-4" />
                        </button>
                      ) : null}
                      {canDeleteCatalog ? (
                        <button
                          type="button"
                          aria-label={`Eliminar ${item.product.name}`}
                          title={`Eliminar ${item.product.name}`}
                          onClick={() => openDeleteDialog(item.product)}
                          className="grid size-9 cursor-pointer place-items-center rounded border border-[var(--border-subtle)] text-[var(--ink-muted)] hover:border-[var(--signal-critical)] hover:text-[var(--signal-critical)]"
                        >
                          <Trash2 aria-hidden="true" className="size-4" />
                        </button>
                      ) : null}
                    </div>
                  ) : null}
                </div>
                {item.meter}
                <dl className="grid grid-cols-3 gap-2 text-sm">
                  {[
                    ["En bodega", item.backroom],
                    ["En carros", item.pending],
                    ["Total tienda", item.totalStore],
                    ["En sistema", item.accounting],
                    ["Venta online", item.online],
                  ].map(([label, value]) => (
                    <div key={label} className="flex flex-col">
                      <dt className="text-[var(--ink-muted)]">{label}</dt>
                      <dd className="text-base font-bold tabular-nums">{value}</dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-auto flex justify-end pt-1">{item.action}</div>
              </li>
            ))}
          </ul>

          <div className="hidden overflow-x-auto rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-panel)] xl:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b-2 border-[var(--border-strong)] text-[var(--ink-secondary)]">
                  <th scope="col" className="px-4 py-3">Producto</th>
                  <th scope="col" className="w-44 px-3 py-3">En sala</th>
                  <th scope="col" className="px-3 py-3 text-right">Bodega</th>
                  <th scope="col" className="px-3 py-3 text-right">En carros</th>
                  <th scope="col" className="px-3 py-3 text-right">Sistema</th>
                  <th scope="col" className="px-3 py-3 text-right">Online</th>
                  <th scope="col" className="px-3 py-3 text-right">Total</th>
                  <th scope="col" className="px-3 py-3">Reposición</th>
                  {canManageCatalog ? (
                    <th scope="col" className="px-4 py-3 text-right">Catálogo</th>
                  ) : null}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {items.map((item) => (
                  <tr key={item.product.sku_id} className="hover:bg-[var(--surface-elevated)]">
                    <th scope="row" className="px-4 py-2 font-normal">
                      <div className="flex items-center gap-2.5">
                        <ProductImageBox
                          imageUrl={item.product.image_url}
                          alt={item.product.name}
                          className="size-10 shrink-0 border border-[var(--border-subtle)]"
                          paddingClassName="p-1"
                          iconClassName="size-4 text-[#6f5d54]"
                        />
                        <div className="min-w-0">
                          <span className="block font-bold">{item.product.name}</span>
                          <span className="block text-[var(--ink-muted)]">
                            {formatAisle(item.product.aisle)} · {formatClp(item.product.price_clp)}
                          </span>
                        </div>
                      </div>
                    </th>
                    <td className="px-3 py-2">{item.meter}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{item.backroom}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{item.pending}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{item.accounting}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{item.online}</td>
                    <td className="px-3 py-2 text-right font-bold tabular-nums">{item.totalStore}</td>
                    <td className="px-3 py-2">{item.action}</td>
                    {canManageCatalog ? (
                      <td className="px-4 py-2 text-right">
                        <div className="inline-flex items-center justify-end gap-1">
                          {canEditCatalog ? (
                            <button
                              type="button"
                              aria-label={`Editar ${item.product.name}`}
                              title={`Editar ${item.product.name}`}
                              onClick={() => openEditDrawer(item.product)}
                              className="grid size-9 cursor-pointer place-items-center rounded border border-[var(--border-subtle)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-canvas)] hover:text-[var(--ink-primary)]"
                            >
                              <Pencil aria-hidden="true" className="size-4" />
                            </button>
                          ) : null}
                          {canDeleteCatalog ? (
                            <button
                              type="button"
                              aria-label={`Eliminar ${item.product.name}`}
                              title={`Eliminar ${item.product.name}`}
                              onClick={() => openDeleteDialog(item.product)}
                              className="grid size-9 cursor-pointer place-items-center rounded border border-[var(--border-subtle)] text-[var(--ink-muted)] hover:border-[var(--signal-critical)] hover:bg-[var(--signal-critical)]/10 hover:text-[var(--signal-critical)]"
                            >
                              <Trash2 aria-hidden="true" className="size-4" />
                            </button>
                          ) : null}
                        </div>
                      </td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <ProductEditorDrawer
        isOpen={
          editorState.open &&
          (editorState.mode === "create" ? canCreateCatalog : canEditCatalog)
        }
        mode={editorState.open ? editorState.mode : "create"}
        product={editingProduct}
        inventoryState={editingInventoryState}
        anchors={anchors}
        existingProducts={products}
        scenarioId={scenarioId}
        onClose={closeEditorDrawer}
        onUploadImage={uploadProductImage}
        onCreateProduct={createProduct}
        onUpdateProduct={updateProduct}
      />

      <ProductDeleteDialog
        product={canDeleteCatalog ? deleteTarget : null}
        onClose={() => setDeleteTarget(null)}
        onConfirmDelete={async (skuId) => {
          await deleteProduct(skuId);
        }}
      />
    </div>
  );
}

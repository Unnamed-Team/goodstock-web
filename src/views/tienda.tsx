"use client";

import { useMemo, type ReactElement } from "react";
import { ChevronRight, RotateCcw, SearchX } from "lucide-react";
import { AddedToCartDrawer } from "../components/storefront/added_to_cart_drawer";
import { CategoryStrip } from "../components/storefront/category_strip";
import { ProductCard } from "../components/storefront/product_card";
import { ProductDetailDrawer } from "../components/storefront/product_detail_drawer";
import { PromoBanners } from "../components/storefront/promo_banners";
import { StoreFooter } from "../components/storefront/store_footer";
import { StoreHeader } from "../components/storefront/store_header";
import { useGoodStockStore } from "../lib/ws_store";
import type {
  CausalLink,
  ProductSpec,
  SkuInventoryState,
} from "../services/api_client";
import { useStorefrontStore } from "../stores/storefront_store";

export type TiendaPageProps = {
  initialStoreName?: string;
  initialProducts?: ProductSpec[];
  initialCausalLinks?: CausalLink[];
  initialInventoryBySku?: Record<string, SkuInventoryState>;
};

const DEAL_SKU_IDS = new Set<string>([
  "SKU-PAN-COMPLETO",
  "SKU-VIENESA-5UN",
  "SKU-PALTA-HASS",
  "SKU-FIDEOS-CAROZZI",
  "SKU-SALSA-POMAROLA",
  "SKU-LECHE-COLUN",
]);

export function TiendaPage({
  initialStoreName = "Cuadra",
  initialProducts = [],
  initialCausalLinks = [],
  initialInventoryBySku = {},
}: TiendaPageProps): ReactElement {
  const storeNameState = useGoodStockStore((state) => state.storeName);
  const productsState = useGoodStockStore((state) => state.products);
  const productsBySkuState = useGoodStockStore((state) => state.productsBySku);
  const inventoryBySkuState = useGoodStockStore((state) => state.inventoryBySku);
  const causalLinksState = useGoodStockStore((state) => state.causalLinks);
  const connectionStatus = useGoodStockStore((state) => state.connectionStatus);
  const initialize = useGoodStockStore((state) => state.initialize);

  const storeName =
    productsState.length > 0 ? storeNameState : initialStoreName;
  const products =
    productsState.length > 0 ? productsState : initialProducts;
  const productsBySku = useMemo((): Record<string, ProductSpec> => {
    if (productsState.length > 0) {
      return productsBySkuState;
    }
    const map: Record<string, ProductSpec> = {};
    for (const product of initialProducts) {
      map[product.sku_id] = product;
    }
    return map;
  }, [initialProducts, productsBySkuState, productsState.length]);
  const inventoryBySku =
    Object.keys(inventoryBySkuState).length > 0
      ? inventoryBySkuState
      : initialInventoryBySku;
  const causalLinks =
    causalLinksState.length > 0 ? causalLinksState : initialCausalLinks;

  const items = useStorefrontStore((state) => state.items);
  const fulfillmentMode = useStorefrontStore((state) => state.fulfillmentMode);
  const selectedCategory = useStorefrontStore((state) => state.selectedCategory);
  const searchQuery = useStorefrontStore((state) => state.searchQuery);
  const dealsOnly = useStorefrontStore((state) => state.dealsOnly);
  const activeDetailSku = useStorefrontStore((state) => state.activeDetailSku);
  const lastAddedSku = useStorefrontStore((state) => state.lastAddedSku);

  const addItem = useStorefrontStore((state) => state.addItem);
  const setQuantity = useStorefrontStore((state) => state.setQuantity);
  const setSelectedCategory = useStorefrontStore((state) => state.setSelectedCategory);
  const setSearchQuery = useStorefrontStore((state) => state.setSearchQuery);
  const setDealsOnly = useStorefrontStore((state) => state.setDealsOnly);
  const openDetail = useStorefrontStore((state) => state.openDetail);
  const closeDetail = useStorefrontStore((state) => state.closeDetail);
  const closeAddedDrawer = useStorefrontStore((state) => state.closeAddedDrawer);

  const categories = useMemo((): string[] => {
    const seen = new Set<string>();
    const ordered: string[] = [];
    for (const product of products) {
      if (!seen.has(product.category)) {
        seen.add(product.category);
        ordered.push(product.category);
      }
    }
    return ordered;
  }, [products]);

  const cartQtyBySku = useMemo((): Record<string, number> => {
    const map: Record<string, number> = {};
    for (const line of items) {
      map[line.product.sku_id] = line.quantity;
    }
    return map;
  }, [items]);

  const cartCount = useMemo(
    () => items.reduce((sum, line) => sum + line.quantity, 0),
    [items],
  );

  const subtotalClp = useMemo(
    () => items.reduce((sum, line) => sum + line.product.price_clp * line.quantity, 0),
    [items],
  );

  const filteredProducts = useMemo((): ProductSpec[] => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((product) => {
      if (selectedCategory !== null && product.category !== selectedCategory) {
        return false;
      }
      if (dealsOnly && !DEAL_SKU_IDS.has(product.sku_id)) {
        return false;
      }
      if (q.length > 0) {
        const hay = `${product.name} ${product.brand} ${product.category}`.toLowerCase();
        if (!hay.includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [dealsOnly, products, searchQuery, selectedCategory]);

  const trendingProducts = useMemo((): ProductSpec[] => {
    return [...products]
      .sort((a, b) => b.hourly_velocity - a.hourly_velocity)
      .slice(0, 6);
  }, [products]);

  const addedProduct = lastAddedSku !== null ? (productsBySku[lastAddedSku] ?? null) : null;
  const detailProduct = activeDetailSku !== null ? (productsBySku[activeDetailSku] ?? null) : null;

  const companionProducts = useMemo((): ProductSpec[] => {
    if (addedProduct === null) {
      return [];
    }
    const matchingLinks = causalLinks
      .filter((link) => link.trigger_sku_id === addedProduct.sku_id)
      .sort((a, b) => b.drop_probability - a.drop_probability);
    const seen = new Set<string>([addedProduct.sku_id]);
    const list: ProductSpec[] = [];
    for (const link of matchingLinks) {
      const target = productsBySku[link.dependent_sku_id];
      if (target !== undefined && !seen.has(target.sku_id)) {
        seen.add(target.sku_id);
        list.push(target);
      }
    }
    if (list.length < 4) {
      for (const candidate of products) {
        if (!seen.has(candidate.sku_id) && candidate.category === addedProduct.category) {
          seen.add(candidate.sku_id);
          list.push(candidate);
          if (list.length >= 4) {
            break;
          }
        }
      }
    }
    return list.slice(0, 4);
  }, [addedProduct, causalLinks, products, productsBySku]);

  const handleGoHome = (): void => {
    setSelectedCategory(null);
    setSearchQuery("");
    setDealsOnly(false);
  };

  const handleAddCombo = (skuIds: string[]): void => {
    let lastAdded: ProductSpec | null = null;
    for (const skuId of skuIds) {
      const product = productsBySku[skuId];
      if (product === undefined) {
        continue;
      }
      const available = inventoryBySku[skuId]?.available_online ?? product.initial_stock;
      const inCart = cartQtyBySku[skuId] ?? 0;
      if (available > inCart) {
        addItem(product, 1, false);
        lastAdded = product;
      }
    }
    if (lastAdded !== null) {
      addItem(lastAdded, 0, true);
    }
  };

  const isFilteredView =
    selectedCategory !== null || dealsOnly || searchQuery.trim().length > 0;

  const headingTitle = dealsOnly
    ? "Ofertas de la semana"
    : selectedCategory !== null
      ? selectedCategory
      : searchQuery.trim().length > 0
        ? `Resultados para "${searchQuery.trim()}"`
        : "Supermercado";

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--surface-canvas)] text-[var(--ink-primary)]">
      <StoreHeader
        storeName={storeName}
        categories={categories}
        selectedCategory={selectedCategory}
        dealsOnly={dealsOnly}
        searchQuery={searchQuery}
        cartCount={cartCount}
        onSelectCategory={(cat) => {
          setDealsOnly(false);
          setSelectedCategory(cat);
        }}
        onToggleDeals={() => {
          setSelectedCategory(null);
          setDealsOnly(!dealsOnly);
        }}
        onSearchChange={setSearchQuery}
        onGoHome={handleGoHome}
      />

      <main className="mx-auto flex w-full max-w-[90rem] flex-1 flex-col gap-8 px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center gap-2 text-center">
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
            {headingTitle}
          </h1>
          <nav
            aria-label="Ruta de navegación"
            className="flex items-center gap-1.5 text-xs text-[var(--ink-secondary)]"
          >
            <button
              type="button"
              onClick={handleGoHome}
              className="cursor-pointer hover:text-[var(--ink-primary)] hover:underline"
            >
              {storeName}
            </button>
            <ChevronRight aria-hidden="true" className="size-3.5" />
            <span>Comestibles</span>
            {selectedCategory !== null ? (
              <>
                <ChevronRight aria-hidden="true" className="size-3.5" />
                <span className="font-medium text-[var(--ink-primary)]">{selectedCategory}</span>
              </>
            ) : null}
          </nav>
        </div>

        <CategoryStrip
          categories={categories}
          selectedCategory={selectedCategory}
          onSelectCategory={(cat) => {
            setDealsOnly(false);
            setSelectedCategory(cat);
          }}
        />

        {!isFilteredView && products.length > 0 ? (
          <>
            <PromoBanners
              onAddCombo={handleAddCombo}
              onSelectCategory={(cat) => {
                setDealsOnly(false);
                setSelectedCategory(cat);
              }}
            />

            <section aria-labelledby="trending-heading" className="flex flex-col gap-4">
              <div className="flex items-baseline justify-between gap-2">
                <h2
                  id="trending-heading"
                  className="font-display text-xl font-bold text-[var(--ink-primary)]"
                >
                  Más llevados hoy
                </h2>
                <button
                  type="button"
                  onClick={() => setDealsOnly(true)}
                  className="cursor-pointer text-xs font-semibold text-[var(--cuadra-accent)] hover:underline"
                >
                  Ver ofertas
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                {trendingProducts.map((product) => {
                  const available =
                    inventoryBySku[product.sku_id]?.available_online ?? product.initial_stock;
                  return (
                    <ProductCard
                      key={product.sku_id}
                      product={product}
                      availableOnline={available}
                      cartQuantity={cartQtyBySku[product.sku_id] ?? 0}
                      featuredBadge={DEAL_SKU_IDS.has(product.sku_id) ? "Oferta" : "Destacado"}
                      onAdd={() => addItem(product, 1, true)}
                      onChangeQty={(qty) => setQuantity(product.sku_id, qty)}
                      onOpenDetail={() => openDetail(product.sku_id)}
                    />
                  );
                })}
              </div>
            </section>
          </>
        ) : null}

        <section aria-labelledby="catalog-heading" className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="catalog-heading"
              className="font-display text-xl font-bold text-[var(--ink-primary)]"
            >
              {isFilteredView ? `${filteredProducts.length} productos` : "Explora toda la tienda"}
            </h2>
            {isFilteredView ? (
              <button
                type="button"
                onClick={handleGoHome}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-panel)] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
              >
                <RotateCcw aria-hidden="true" className="size-3.5" />
                <span>Limpiar filtros</span>
              </button>
            ) : null}
          </div>

          {products.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] px-6 py-14 text-center">
              <p className="text-sm text-[var(--ink-secondary)]">
                {connectionStatus === "offline"
                  ? "No fue posible conectar con el catálogo de la tienda."
                  : "Cargando catálogo de productos…"}
              </p>
              {connectionStatus === "offline" ? (
                <button
                  type="button"
                  onClick={() => void initialize()}
                  className="cursor-pointer rounded-full bg-[var(--cuadra-accent)] px-5 py-2.5 text-sm font-semibold text-[var(--cuadra-accent-ink)] hover:bg-[var(--cuadra-accent-hover)]"
                >
                  Reintentar conexión
                </button>
              ) : null}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-panel)] px-6 py-14 text-center">
              <SearchX aria-hidden="true" className="size-8 text-[var(--ink-muted)]" />
              <p className="text-sm font-medium text-[var(--ink-primary)]">
                No encontramos productos con ese filtro.
              </p>
              <button
                type="button"
                onClick={handleGoHome}
                className="cursor-pointer rounded-full bg-[var(--cuadra-accent)] px-5 py-2 text-xs font-semibold text-[var(--cuadra-accent-ink)] hover:bg-[var(--cuadra-accent-hover)]"
              >
                Ver todo el catálogo
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
              {filteredProducts.map((product) => {
                const available =
                  inventoryBySku[product.sku_id]?.available_online ?? product.initial_stock;
                return (
                  <ProductCard
                    key={product.sku_id}
                    product={product}
                    availableOnline={available}
                    cartQuantity={cartQtyBySku[product.sku_id] ?? 0}
                    featuredBadge={DEAL_SKU_IDS.has(product.sku_id) ? "Oferta" : undefined}
                    onAdd={() => addItem(product, 1, true)}
                    onChangeQty={(qty) => setQuantity(product.sku_id, qty)}
                    onOpenDetail={() => openDetail(product.sku_id)}
                  />
                );
              })}
            </div>
          )}
        </section>
      </main>

      <StoreFooter />

      <AddedToCartDrawer
        product={addedProduct}
        cartCount={cartCount}
        subtotalClp={subtotalClp}
        cartQtyBySku={cartQtyBySku}
        companions={companionProducts}
        inventoryBySku={inventoryBySku}
        onClose={closeAddedDrawer}
        onChangeQty={setQuantity}
        onAddCompanion={(companion) => addItem(companion, 1, false)}
      />

      <ProductDetailDrawer
        product={detailProduct}
        availableOnline={
          detailProduct !== null
            ? (inventoryBySku[detailProduct.sku_id]?.available_online ??
              detailProduct.initial_stock)
            : 0
        }
        fulfillmentMode={fulfillmentMode}
        onClose={closeDetail}
        onAddWithQty={(product, qty) => {
          closeDetail();
          addItem(product, qty, true);
        }}
      />
    </div>
  );
}

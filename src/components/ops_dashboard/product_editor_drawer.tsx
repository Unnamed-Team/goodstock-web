"use client";

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type ReactElement,
} from "react";
import { ChevronDown, LoaderCircle, Trash2, Upload, X } from "lucide-react";
import { formatAisle } from "../../lib/format_aisle";
import {
  GoodStockApiError,
  type CreateProductRequest,
  type ProductImageUploadResponse,
  type ProductMutationResponse,
  type ProductSpec,
  type ScenarioId,
  type SkuInventoryState,
  type StoreAnchorsContract,
  type UpdateProductRequest,
} from "../../services/api_client";
import { ProductImageBox } from "../storefront/product_card";

export type ProductEditorDrawerProps = {
  isOpen: boolean;
  mode: "create" | "edit";
  product: ProductSpec | null;
  inventoryState: SkuInventoryState | null;
  anchors: StoreAnchorsContract | null;
  existingProducts: ProductSpec[];
  scenarioId: ScenarioId;
  onClose: () => void;
  onUploadImage: (file: File) => Promise<ProductImageUploadResponse>;
  onCreateProduct: (payload: CreateProductRequest) => Promise<ProductMutationResponse>;
  onUpdateProduct: (
    skuId: string,
    payload: UpdateProductRequest,
  ) => Promise<ProductMutationResponse>;
};

const DEFAULT_CATEGORIES = [
  "Panadería",
  "Cecinas",
  "Verduras",
  "Despensa",
  "Lácteos",
  "Bebidas",
];

const CUSTOM_CATEGORY_VALUE = "__custom__";

function buildSkuPreview(name: string): string {
  const normalized = name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toUpperCase()
    .slice(0, 28)
    .replace(/-+$/g, "");
  if (!normalized) {
    return "SKU-PRODUCTO";
  }
  return normalized.startsWith("SKU-") ? normalized : `SKU-${normalized}`;
}

export function ProductEditorDrawer({
  isOpen,
  mode,
  product,
  inventoryState,
  anchors,
  existingProducts,
  scenarioId,
  onClose,
  onUploadImage,
  onCreateProduct,
  onUpdateProduct,
}: ProductEditorDrawerProps): ReactElement {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const titleId = useId();

  const availableCategories = useMemo((): string[] => {
    const set = new Set<string>(DEFAULT_CATEGORIES);
    for (const item of existingProducts) {
      if (item.category.trim().length > 0) {
        set.add(item.category.trim());
      }
    }
    if (product?.category && product.category.trim().length > 0) {
      set.add(product.category.trim());
    }
    return Array.from(set);
  }, [existingProducts, product]);

  const bayOptions = useMemo(() => {
    const anchorBays = anchors?.bays ?? [];
    if (anchorBays.length > 0) {
      return anchorBays.map((bay) => ({
        bay_id: bay.bay_id,
        aisle: bay.aisle,
      }));
    }
    const seen = new Map<string, string>();
    for (const item of existingProducts) {
      if (!seen.has(item.bay_id)) {
        seen.set(item.bay_id, item.aisle);
      }
    }
    if (seen.size === 0) {
      seen.set("BAY-A1", "Pasillo 1 · Panadería");
    }
    return Array.from(seen.entries()).map(([bay_id, aisle]) => ({
      bay_id,
      aisle,
    }));
  }, [anchors, existingProducts]);

  const [name, setName] = useState("");
  const [brand, setBrand] = useState("");
  const [selectedCategory, setSelectedCategory] = useState(DEFAULT_CATEGORIES[0] ?? "Panadería");
  const [customCategory, setCustomCategory] = useState("");
  const [priceClp, setPriceClp] = useState("2490");
  const [bayId, setBayId] = useState("BAY-A1");
  const [shelfCapacity, setShelfCapacity] = useState("24");
  const [shelfStock, setShelfStock] = useState("16");
  const [backroomStock, setBackroomStock] = useState("48");
  const [imageUrl, setImageUrl] = useState("");
  const [skuIdInput, setSkuIdInput] = useState("");
  const [unitMarginClp, setUnitMarginClp] = useState("");
  const [hourlyVelocity, setHourlyVelocity] = useState("8");
  const [restockSeconds, setRestockSeconds] = useState("40");
  const [substituteSkuIds, setSubstituteSkuIds] = useState<string[]>([]);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    setFormError(null);
    setSubmitting(false);
    setUploadingImage(false);

    if (mode === "edit" && product !== null) {
      const catInList = availableCategories.includes(product.category);
      setName(product.name);
      setBrand(product.brand);
      setSelectedCategory(catInList ? product.category : CUSTOM_CATEGORY_VALUE);
      setCustomCategory(catInList ? "" : product.category);
      setPriceClp(String(product.price_clp));
      setBayId(product.bay_id);
      setShelfCapacity(String(product.shelf_capacity));
      setShelfStock(
        String(inventoryState?.observed_shelf_stock ?? product.initial_stock),
      );
      setBackroomStock(
        String(inventoryState?.backroom_stock ?? product.shelf_capacity * 2),
      );
      setImageUrl(product.image_url);
      setSkuIdInput(product.sku_id);
      setUnitMarginClp(String(product.unit_margin_clp));
      setHourlyVelocity(String(product.hourly_velocity));
      setRestockSeconds(String(product.restock_seconds));
      setSubstituteSkuIds(product.substitute_sku_ids);
      return;
    }

    const defaultBay = bayOptions[0]?.bay_id ?? "BAY-A1";
    setName("");
    setBrand("");
    setSelectedCategory(availableCategories[0] ?? "Panadería");
    setCustomCategory("");
    setPriceClp("2490");
    setBayId(defaultBay);
    setShelfCapacity("24");
    setShelfStock("18");
    setBackroomStock("48");
    setImageUrl("");
    setSkuIdInput("");
    setUnitMarginClp("");
    setHourlyVelocity("8");
    setRestockSeconds("40");
    setSubstituteSkuIds([]);
  }, [isOpen, mode, product, inventoryState, availableCategories, bayOptions]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog === null) {
      return;
    }
    if (isOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }
      return;
    }
    if (dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) {
      return;
    }
    setFormError(null);
    setUploadingImage(true);
    try {
      const uploaded = await onUploadImage(file);
      setImageUrl(uploaded.image_url);
    } catch (error: unknown) {
      if (error instanceof GoodStockApiError) {
        setFormError(error.message);
      } else {
        setFormError("No se pudo subir la imagen. Usa WebP, PNG o JPEG (máx. 2 MB).");
      }
    } finally {
      setUploadingImage(false);
    }
  };

  const toggleSubstitute = (targetSku: string): void => {
    setSubstituteSkuIds((prev) =>
      prev.includes(targetSku)
        ? prev.filter((item) => item !== targetSku)
        : [...prev, targetSku],
    );
  };

  const handleQuickBackroomAdd = (delta: number): void => {
    const current = Number.parseInt(backroomStock, 10);
    const base = Number.isFinite(current) ? Math.max(0, current) : 0;
    setBackroomStock(String(Math.min(2000, base + delta)));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (submitting || uploadingImage) {
      return;
    }

    const cleanedName = name.trim();
    const cleanedBrand = brand.trim();
    const resolvedCategory =
      selectedCategory === CUSTOM_CATEGORY_VALUE
        ? customCategory.trim()
        : selectedCategory.trim();

    if (!cleanedName || !cleanedBrand || !resolvedCategory) {
      setFormError("Completa nombre, marca y categoría.");
      return;
    }

    const parsedPrice = Number.parseInt(priceClp, 10);
    const parsedCapacity = Number.parseInt(shelfCapacity, 10);
    const parsedShelfStock = Number.parseInt(shelfStock, 10);
    const parsedBackroom = Number.parseInt(backroomStock, 10);
    const parsedMargin = unitMarginClp.trim()
      ? Number.parseInt(unitMarginClp, 10)
      : null;
    const parsedVelocity = Number.parseFloat(hourlyVelocity);
    const parsedRestockSec = Number.parseInt(restockSeconds, 10);

    if (!Number.isFinite(parsedPrice) || parsedPrice < 1) {
      setFormError("Ingresa un precio válido mayor a $0.");
      return;
    }
    if (!Number.isFinite(parsedCapacity) || parsedCapacity < 1 || parsedCapacity > 500) {
      setFormError("La capacidad de góndola debe estar entre 1 y 500 unidades.");
      return;
    }
    if (
      !Number.isFinite(parsedShelfStock) ||
      parsedShelfStock < 0 ||
      parsedShelfStock > parsedCapacity
    ) {
      setFormError("El stock en sala debe estar entre 0 y la capacidad de la góndola.");
      return;
    }
    if (!Number.isFinite(parsedBackroom) || parsedBackroom < 0 || parsedBackroom > 2000) {
      setFormError("El stock en bodega debe estar entre 0 y 2000 unidades.");
      return;
    }

    const resolvedBay = bayOptions.find((entry) => entry.bay_id === bayId);
    const safeMargin =
      parsedMargin !== null && Number.isFinite(parsedMargin) && parsedMargin >= 0
        ? Math.min(parsedPrice, parsedMargin)
        : null;
    const safeVelocity =
      Number.isFinite(parsedVelocity) && parsedVelocity >= 0.1
        ? parsedVelocity
        : 8.0;
    const safeRestockSec =
      Number.isFinite(parsedRestockSec) && parsedRestockSec >= 5 && parsedRestockSec <= 600
        ? parsedRestockSec
        : 40;

    setFormError(null);
    setSubmitting(true);
    try {
      if (mode === "edit" && product !== null) {
        await onUpdateProduct(product.sku_id, {
          name: cleanedName,
          brand: cleanedBrand,
          category: resolvedCategory,
          price_clp: parsedPrice,
          unit_margin_clp: safeMargin,
          shelf_capacity: parsedCapacity,
          bay_id: bayId,
          aisle: resolvedBay?.aisle ?? null,
          aisle_distance_m: null,
          restock_seconds: safeRestockSec,
          hourly_velocity: safeVelocity,
          substitute_sku_ids: substituteSkuIds,
          image_url: imageUrl.trim(),
          observed_shelf_stock: parsedShelfStock,
          backroom_stock: parsedBackroom,
          scenario_id: scenarioId,
        });
      } else {
        await onCreateProduct({
          sku_id: skuIdInput.trim() ? skuIdInput.trim().toUpperCase() : null,
          name: cleanedName,
          brand: cleanedBrand,
          category: resolvedCategory,
          price_clp: parsedPrice,
          unit_margin_clp: safeMargin,
          shelf_capacity: parsedCapacity,
          initial_stock: parsedShelfStock,
          backroom_stock: parsedBackroom,
          bay_id: bayId,
          aisle: resolvedBay?.aisle ?? null,
          aisle_distance_m: null,
          restock_seconds: safeRestockSec,
          hourly_velocity: safeVelocity,
          substitute_sku_ids: substituteSkuIds,
          image_url: imageUrl.trim(),
          scenario_id: scenarioId,
        });
      }
      onClose();
    } catch (error: unknown) {
      if (error instanceof GoodStockApiError) {
        setFormError(error.message);
      } else {
        setFormError("No se pudo guardar el producto. Intenta nuevamente.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const candidateSubstitutes = useMemo(
    () =>
      existingProducts.filter((item) =>
        mode === "edit" && product !== null ? item.sku_id !== product.sku_id : true,
      ),
    [existingProducts, mode, product],
  );

  const generatedSkuHint = buildSkuPreview(name);

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby={titleId}
      onClose={() => {
        if (isOpen) {
          onCloseRef.current();
        }
      }}
      style={{
        margin: 0,
        marginInlineStart: "auto",
        insetBlock: 0,
        blockSize: "100dvh",
        maxBlockSize: "100dvh",
        inlineSize: "min(33rem, 100vw)",
        maxInlineSize: "100vw",
        borderRadius: 0,
        borderBlock: "none",
        borderInlineEnd: "none",
        borderInlineStart: "1px solid var(--border-strong)",
        backgroundColor: "var(--surface-panel)",
        color: "var(--ink-primary)",
      }}
      className="shadow-2xl"
    >
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-4">
        <div>
          <h2 id={titleId} className="text-lg font-bold">
            {mode === "edit" ? "Editar producto" : "Nuevo producto"}
          </h2>
          <p className="text-xs text-[var(--ink-muted)]">
            {mode === "edit" && product !== null
              ? product.sku_id
              : "Se sincroniza al instante con tienda, reposiciones y mapa 3D."}
          </p>
        </div>
        <button
          type="button"
          aria-label="Cerrar panel de producto"
          onClick={onClose}
          className="grid size-10 cursor-pointer place-items-center rounded-md border border-[var(--border-subtle)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-elevated)] hover:text-[var(--ink-primary)]"
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      </div>

      <form
        onSubmit={(event) => void handleSubmit(event)}
        className="flex flex-1 flex-col gap-5 overflow-y-auto p-5"
      >
        {formError !== null ? (
          <div
            role="alert"
            className="rounded-md border border-[var(--signal-critical)] bg-[var(--signal-critical)]/10 px-3 py-2 text-sm font-medium text-[var(--signal-critical)]"
          >
            {formError}
          </div>
        ) : null}

        <section className="flex flex-col gap-3">
          <h3 className="text-sm font-bold text-[var(--ink-secondary)]">
            Información principal
          </h3>

          <label className="flex flex-col gap-1">
            <span className="text-sm font-bold">Nombre</span>
            <input
              type="text"
              required
              maxLength={120}
              value={name}
              onChange={(event) => setName(event.currentTarget.value)}
              placeholder="Ej.: Queso Gauda Colun 250 g"
              className="min-h-11 rounded-md border border-[var(--border-strong)] bg-[var(--surface-canvas)] px-3 text-base"
            />
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1">
              <span className="text-sm font-bold">Marca</span>
              <input
                type="text"
                required
                maxLength={64}
                value={brand}
                onChange={(event) => setBrand(event.currentTarget.value)}
                placeholder="Ej.: Colun"
                className="min-h-11 rounded-md border border-[var(--border-strong)] bg-[var(--surface-canvas)] px-3 text-base"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-sm font-bold">Precio (CLP)</span>
              <input
                type="number"
                required
                min={1}
                max={10000000}
                step={10}
                value={priceClp}
                onChange={(event) => setPriceClp(event.currentTarget.value)}
                className="min-h-11 rounded-md border border-[var(--border-strong)] bg-[var(--surface-canvas)] px-3 text-base tabular-nums"
              />
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1">
              <span className="text-sm font-bold">Categoría</span>
              <select
                value={selectedCategory}
                onChange={(event) => setSelectedCategory(event.currentTarget.value)}
                className="min-h-11 rounded-md border border-[var(--border-strong)] bg-[var(--surface-canvas)] px-3 text-base"
              >
                {availableCategories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
                <option value={CUSTOM_CATEGORY_VALUE}>Otra categoría...</option>
              </select>
            </label>

            {selectedCategory === CUSTOM_CATEGORY_VALUE ? (
              <label className="flex flex-col gap-1">
                <span className="text-sm font-bold">Nueva categoría</span>
                <input
                  type="text"
                  required
                  maxLength={64}
                  value={customCategory}
                  onChange={(event) => setCustomCategory(event.currentTarget.value)}
                  placeholder="Ej.: Congelados"
                  className="min-h-11 rounded-md border border-[var(--border-strong)] bg-[var(--surface-canvas)] px-3 text-base"
                />
              </label>
            ) : null}
          </div>
        </section>

        <section className="flex flex-col gap-3 border-t border-[var(--border-subtle)] pt-4">
          <h3 className="text-sm font-bold text-[var(--ink-secondary)]">
            Ubicación y stock
          </h3>

          <label className="flex flex-col gap-1">
            <span className="text-sm font-bold">Góndola / Pasillo</span>
            <select
              value={bayId}
              onChange={(event) => setBayId(event.currentTarget.value)}
              className="min-h-11 rounded-md border border-[var(--border-strong)] bg-[var(--surface-canvas)] px-3 text-base"
            >
              {bayOptions.map((option) => (
                <option key={option.bay_id} value={option.bay_id}>
                  {formatAisle(option.aisle)} ({option.bay_id})
                </option>
              ))}
            </select>
          </label>

          <div className="grid gap-3 sm:grid-cols-3">
            <label className="flex flex-col gap-1">
              <span className="text-sm font-bold">Capacidad góndola</span>
              <input
                type="number"
                required
                min={1}
                max={500}
                value={shelfCapacity}
                onChange={(event) => setShelfCapacity(event.currentTarget.value)}
                className="min-h-11 rounded-md border border-[var(--border-strong)] bg-[var(--surface-canvas)] px-3 text-base tabular-nums"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-sm font-bold">Stock en sala</span>
              <input
                type="number"
                required
                min={0}
                max={Math.max(1, Number.parseInt(shelfCapacity, 10) || 500)}
                value={shelfStock}
                onChange={(event) => setShelfStock(event.currentTarget.value)}
                className="min-h-11 rounded-md border border-[var(--border-strong)] bg-[var(--surface-canvas)] px-3 text-base tabular-nums"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-sm font-bold">Stock en bodega</span>
              <input
                type="number"
                required
                min={0}
                max={2000}
                value={backroomStock}
                onChange={(event) => setBackroomStock(event.currentTarget.value)}
                className="min-h-11 rounded-md border border-[var(--border-strong)] bg-[var(--surface-canvas)] px-3 text-base tabular-nums"
              />
            </label>
          </div>

          {mode === "edit" ? (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-[var(--ink-muted)]">Ingreso rápido a bodega:</span>
              <button
                type="button"
                onClick={() => handleQuickBackroomAdd(10)}
                className="cursor-pointer rounded border border-[var(--border-strong)] px-2.5 py-1 font-bold hover:bg-[var(--surface-elevated)]"
              >
                +10 u.
              </button>
              <button
                type="button"
                onClick={() => handleQuickBackroomAdd(24)}
                className="cursor-pointer rounded border border-[var(--border-strong)] px-2.5 py-1 font-bold hover:bg-[var(--surface-elevated)]"
              >
                +24 u.
              </button>
            </div>
          ) : null}
        </section>

        <section className="flex flex-col gap-3 border-t border-[var(--border-subtle)] pt-4">
          <h3 className="text-sm font-bold text-[var(--ink-secondary)]">
            Imagen del producto
          </h3>

          <div className="flex items-start gap-3">
            <ProductImageBox
              imageUrl={imageUrl}
              alt={name.trim() || "Vista previa"}
              className="size-20 shrink-0 border border-[var(--border-subtle)]"
              paddingClassName="p-2"
              iconClassName="size-7 text-[#6f5d54]"
            />
            <div className="flex flex-1 flex-col gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/webp,image/png,image/jpeg"
                onChange={(event) => void handleFileChange(event)}
                className="sr-only"
              />
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={uploadingImage}
                  onClick={() => fileInputRef.current?.click()}
                  className="btn btn-secondary min-h-10 px-3 text-sm"
                >
                  {uploadingImage ? (
                    <>
                      <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
                      <span>Subiendo...</span>
                    </>
                  ) : (
                    <>
                      <Upload aria-hidden="true" className="size-4" />
                      <span>Subir imagen</span>
                    </>
                  )}
                </button>
                {imageUrl.trim().length > 0 ? (
                  <button
                    type="button"
                    onClick={() => setImageUrl("")}
                    className="btn btn-quiet min-h-10 px-2 text-sm"
                  >
                    <Trash2 aria-hidden="true" className="size-4" />
                    <span>Quitar</span>
                  </button>
                ) : null}
              </div>
              <p className="text-xs text-[var(--ink-muted)]">
                Imagen WebP, PNG o JPG (máx. 2 MB). Si no subes una, se mostrará un ícono por defecto.
              </p>
            </div>
          </div>

          <label className="flex flex-col gap-1">
            <span className="text-xs font-bold text-[var(--ink-secondary)]">
              O pega una URL de imagen (opcional)
            </span>
            <input
              type="text"
              maxLength={2048}
              value={imageUrl}
              onChange={(event) => setImageUrl(event.currentTarget.value)}
              placeholder="/products/... o https://..."
              className="min-h-10 rounded-md border border-[var(--border-strong)] bg-[var(--surface-canvas)] px-3 text-sm"
            />
          </label>
        </section>

        <details className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-3">
          <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-bold text-[var(--ink-secondary)]">
            <span>Opciones avanzadas</span>
            <ChevronDown aria-hidden="true" className="size-4" />
          </summary>

          <div className="mt-3 flex flex-col gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-xs font-bold text-[var(--ink-secondary)]">
                Código del producto {mode === "edit" ? "(no editable)" : "(opcional)"}
              </span>
              <input
                type="text"
                disabled={mode === "edit"}
                maxLength={64}
                value={skuIdInput}
                onChange={(event) => setSkuIdInput(event.currentTarget.value)}
                placeholder={`Autogenerado: ${generatedSkuHint}`}
                className="min-h-10 rounded-md border border-[var(--border-strong)] bg-[var(--surface-panel)] px-3 text-sm disabled:opacity-65"
              />
            </label>

            <div className="grid gap-3 sm:grid-cols-3">
              <label className="flex flex-col gap-1">
                <span className="text-xs font-bold text-[var(--ink-secondary)]">
                  Margen CLP
                </span>
                <input
                  type="number"
                  min={0}
                  max={10000000}
                  value={unitMarginClp}
                  onChange={(event) => setUnitMarginClp(event.currentTarget.value)}
                  placeholder={String(
                    Math.max(1, Math.round((Number.parseInt(priceClp, 10) || 2490) * 0.35)),
                  )}
                  className="min-h-10 rounded-md border border-[var(--border-strong)] bg-[var(--surface-panel)] px-3 text-sm tabular-nums"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-xs font-bold text-[var(--ink-secondary)]">
                  Rotación (un./h)
                </span>
                <input
                  type="number"
                  min={0.1}
                  max={500}
                  step={0.5}
                  value={hourlyVelocity}
                  onChange={(event) => setHourlyVelocity(event.currentTarget.value)}
                  className="min-h-10 rounded-md border border-[var(--border-strong)] bg-[var(--surface-panel)] px-3 text-sm tabular-nums"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-xs font-bold text-[var(--ink-secondary)]">
                  Reposición (s)
                </span>
                <input
                  type="number"
                  min={5}
                  max={600}
                  value={restockSeconds}
                  onChange={(event) => setRestockSeconds(event.currentTarget.value)}
                  className="min-h-10 rounded-md border border-[var(--border-strong)] bg-[var(--surface-panel)] px-3 text-sm tabular-nums"
                />
              </label>
            </div>

            {candidateSubstitutes.length > 0 ? (
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-bold text-[var(--ink-secondary)]">
                  Alternativas sugeridas si se agota online
                </span>
                <div className="grid max-h-36 gap-1 overflow-y-auto rounded border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-2">
                  {candidateSubstitutes.map((candidate) => {
                    const checked = substituteSkuIds.includes(candidate.sku_id);
                    return (
                      <label
                        key={candidate.sku_id}
                        className="flex cursor-pointer items-center gap-2 rounded px-1.5 py-1 text-xs hover:bg-[var(--surface-elevated)]"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleSubstitute(candidate.sku_id)}
                        />
                        <span className="truncate font-medium">{candidate.name}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </div>
        </details>

        <div className="mt-auto flex items-center justify-end gap-2 border-t border-[var(--border-subtle)] pt-4">
          <button type="button" onClick={onClose} className="btn btn-quiet">
            Cancelar
          </button>
          <button
            type="submit"
            disabled={submitting || uploadingImage}
            className="btn btn-primary"
          >
            {submitting
              ? "Guardando..."
              : mode === "edit"
                ? "Guardar cambios"
                : "Crear producto"}
          </button>
        </div>
      </form>
    </dialog>
  );
}

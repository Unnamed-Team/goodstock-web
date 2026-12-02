import { z } from "zod";

export const ScenarioIdSchema = z.enum(["sim_lider", "live_camera"]);
export type ScenarioId = z.infer<typeof ScenarioIdSchema>;

export const EventTypeSchema = z.enum(["SHELF_REMOVAL", "SHELF_RETURN", "POS_SALE", "ORDER_RESERVED", "ORDER_DELIVERED", "ORDER_CANCELLED", "RESTOCK_COMPLETED", "HUMAN_ADJUSTMENT", "PHANTOM_INJECTED"]);
export type EventType = z.infer<typeof EventTypeSchema>;

export const AlertStatusSchema = z.enum(["PENDING_REVIEW", "APPROVED_ADJUSTMENT", "RETURNED_TO_SHELF", "DISMISSED"]);
export type AlertStatus = z.infer<typeof AlertStatusSchema>;

export const AlertKindSchema = z.enum(["UNRECONCILED_REMOVAL_WINDOW", "LOW_CONFIDENCE_VISION", "PHANTOM_STOCK_DETECTED"]);
export type AlertKind = z.infer<typeof AlertKindSchema>;

export const HumanResolutionActionSchema = z.enum(["APPROVE_ADJUSTMENT", "MARK_RETURNED", "DISMISS"]);
export type HumanResolutionAction = z.infer<typeof HumanResolutionActionSchema>;

export const UrgencyLevelSchema = z.enum(["CRITICAL", "HIGH", "MEDIUM", "LOW"]);
export type UrgencyLevel = z.infer<typeof UrgencyLevelSchema>;

export const WsFrameTypeSchema = z.enum(["STATE_SNAPSHOT", "INVENTORY_UPDATED", "ALERT_UPDATED", "SCENARIO_RESET", "EVENT_ACK"]);
export type WsFrameType = z.infer<typeof WsFrameTypeSchema>;

export const RescueSourceSchema = z.enum(["gemini_flash", "groq_fast", "deterministic_ram"]);
export type RescueSource = z.infer<typeof RescueSourceSchema>;

export const Vec3Schema = z.strictObject({
  x: z.number(),
  y: z.number(),
  z: z.number(),
});
export type Vec3 = z.infer<typeof Vec3Schema>;

export const BackroomOriginSchema = z.strictObject({
  x: z.number(),
  y: z.number(),
  z: z.number(),
  label: z.string(),
});
export type BackroomOrigin = z.infer<typeof BackroomOriginSchema>;

export const CameraAnchorSchema = z.strictObject({
  camera_id: z.string(),
  label: z.string(),
  position: Vec3Schema,
  look_at: Vec3Schema,
  reference_frame_url: z.string(),
});
export type CameraAnchor = z.infer<typeof CameraAnchorSchema>;

export const BayAnchorSchema = z.strictObject({
  bay_id: z.string(),
  aisle: z.string(),
  camera_id: z.string(),
  sku_ids: z.array(z.string()),
  bounds_min: Vec3Schema,
  bounds_max: Vec3Schema,
  camera_focus: Vec3Schema,
  route_waypoints: z.array(Vec3Schema),
});
export type BayAnchor = z.infer<typeof BayAnchorSchema>;

export const StoreAnchorsContractSchema = z.strictObject({
  scene_id: z.string(),
  spz_asset_url: z.string(),
  backroom_origin: BackroomOriginSchema,
  cameras: z.array(CameraAnchorSchema),
  bays: z.array(BayAnchorSchema),
});
export type StoreAnchorsContract = z.infer<typeof StoreAnchorsContractSchema>;

export const ProductSpecSchema = z.strictObject({
  sku_id: z.string(),
  name: z.string(),
  brand: z.string(),
  category: z.string(),
  price_clp: z.int(),
  unit_margin_clp: z.int(),
  shelf_capacity: z.int(),
  initial_stock: z.int(),
  bay_id: z.string(),
  aisle: z.string(),
  aisle_distance_m: z.number(),
  restock_seconds: z.int(),
  hourly_velocity: z.number(),
  substitute_sku_ids: z.array(z.string()),
  image_slug: z.string(),
});
export type ProductSpec = z.infer<typeof ProductSpecSchema>;

export const CausalLinkSchema = z.strictObject({
  trigger_sku_id: z.string(),
  dependent_sku_id: z.string(),
  drop_probability: z.number(),
  rationale: z.string(),
});
export type CausalLink = z.infer<typeof CausalLinkSchema>;

export const CatalogContractSchema = z.strictObject({
  store_id: z.string(),
  store_name: z.string(),
  currency: z.string(),
  reconciliation_window_seconds: z.int(),
  low_confidence_threshold: z.number(),
  products: z.array(ProductSpecSchema),
  causal_links: z.array(CausalLinkSchema),
});
export type CatalogContract = z.infer<typeof CatalogContractSchema>;

export const SkuInventoryStateSchema = z.strictObject({
  scenario_id: ScenarioIdSchema,
  sku_id: z.string(),
  erp_stock: z.int().min(0),
  accounting_stock: z.int().min(0),
  observed_shelf_stock: z.int().min(0),
  pending_removals: z.int().min(0),
  active_reservations: z.int().min(0),
  available_online: z.int().min(0),
  estimated_cart_stock: z.number().min(0),
  stockout_probability: z.number().min(0).max(1),
  updated_at_ms: z.int(),
});
export type SkuInventoryState = z.infer<typeof SkuInventoryStateSchema>;

export const RestockTaskSchema = z.strictObject({
  task_id: z.string(),
  scenario_id: ScenarioIdSchema,
  sku_id: z.string(),
  product_name: z.string(),
  bay_id: z.string(),
  aisle: z.string(),
  camera_id: z.string(),
  priority_rank: z.int(),
  urgency: UrgencyLevelSchema,
  units_to_restock: z.int(),
  observed_shelf_stock: z.int(),
  estimated_cart_stock: z.number(),
  stockout_probability: z.number(),
  direct_loss_clp: z.int(),
  cascade_loss_clp: z.int(),
  total_cbar_clp: z.int(),
  affected_companion_skus: z.array(z.string()),
  aisle_distance_m: z.number(),
  transport_weight: z.number(),
});
export type RestockTask = z.infer<typeof RestockTaskSchema>;

export const ReconciliationAlertSchema = z.strictObject({
  alert_id: z.string(),
  scenario_id: ScenarioIdSchema,
  sku_id: z.string(),
  product_name: z.string(),
  bay_id: z.string(),
  alert_kind: AlertKindSchema,
  status: AlertStatusSchema,
  quantity: z.int(),
  confidence: z.number(),
  message: z.string(),
  created_at_ms: z.int(),
  resolved_at_ms: z.int().nullable().default(null),
  resolution_note: z.string().nullable().default(null),
});
export type ReconciliationAlert = z.infer<typeof ReconciliationAlertSchema>;

export const ABMetricsSchema = z.strictObject({
  scenario_id: ScenarioIdSchema,
  erp_blind_stockouts: z.int(),
  erp_lost_revenue_clp: z.int(),
  goodstock_rescued_sales: z.int(),
  goodstock_rescued_revenue_clp: z.int(),
  prevented_online_oversells: z.int(),
  completed_restocks: z.int(),
  engine_latency_ms: z.number(),
});
export type ABMetrics = z.infer<typeof ABMetricsSchema>;

export const RescueOfferSchema = z.strictObject({
  original_sku_id: z.string(),
  substitute_sku_id: z.string(),
  substitute_name: z.string(),
  original_price_clp: z.int(),
  discounted_price_clp: z.int(),
  discount_pct: z.int(),
  reason: z.string(),
  source: RescueSourceSchema,
  latency_ms: z.number(),
});
export type RescueOffer = z.infer<typeof RescueOfferSchema>;

export const StoreEventPayloadSchema = z.strictObject({
  event_id: z.string(),
  scenario_id: ScenarioIdSchema,
  sku_id: z.string(),
  event_type: EventTypeSchema,
  quantity: z.int().min(1),
  confidence: z.number().min(0).max(1).optional(),
  camera_id: z.string().nullable().optional(),
  reservation_id: z.string().nullable().optional(),
  timestamp_ms: z.int().nullable().optional(),
});
export type StoreEventPayload = z.infer<typeof StoreEventPayloadSchema>;

export const CartLineItemSchema = z.strictObject({
  sku_id: z.string(),
  quantity: z.int().min(1),
});
export type CartLineItem = z.infer<typeof CartLineItemSchema>;

export const CheckoutRequestSchema = z.strictObject({
  scenario_id: ScenarioIdSchema,
  items: z.array(CartLineItemSchema),
});
export type CheckoutRequest = z.infer<typeof CheckoutRequestSchema>;

export const CheckoutLineResultSchema = z.strictObject({
  sku_id: z.string(),
  requested_qty: z.int(),
  reserved_qty: z.int(),
  status: z.enum(["RESERVED", "RESCUE_OFFERED", "OUT_OF_STOCK"]),
  rescue_offer: RescueOfferSchema.nullable().default(null),
});
export type CheckoutLineResult = z.infer<typeof CheckoutLineResultSchema>;

export const CheckoutResponseSchema = z.strictObject({
  order_id: z.string(),
  scenario_id: ScenarioIdSchema,
  approved: z.boolean(),
  results: z.array(CheckoutLineResultSchema),
  inventory_seq: z.int(),
});
export type CheckoutResponse = z.infer<typeof CheckoutResponseSchema>;

export const AcceptSubstituteRequestSchema = z.strictObject({
  scenario_id: ScenarioIdSchema,
  order_id: z.string(),
  original_sku_id: z.string(),
  substitute_sku_id: z.string(),
  quantity: z.int().min(1),
  discounted_price_clp: z.int().min(0),
});
export type AcceptSubstituteRequest = z.infer<typeof AcceptSubstituteRequestSchema>;

export const AlertReviewRequestSchema = z.strictObject({
  scenario_id: ScenarioIdSchema,
  action: HumanResolutionActionSchema,
  note: z.string().optional(),
});
export type AlertReviewRequest = z.infer<typeof AlertReviewRequestSchema>;

export const RestockCompleteRequestSchema = z.strictObject({
  scenario_id: ScenarioIdSchema,
  quantity: z.int().nullable().optional(),
});
export type RestockCompleteRequest = z.infer<typeof RestockCompleteRequestSchema>;

export const WsInboundTelemetrySchema = z.strictObject({
  kind: z.enum(["INGEST_EVENT", "PING", "REQUEST_SNAPSHOT"]),
  scenario_id: ScenarioIdSchema,
  last_seq: z.int().optional(),
  event: StoreEventPayloadSchema.nullable().optional(),
});
export type WsInboundTelemetry = z.infer<typeof WsInboundTelemetrySchema>;

export const WsEnvelopeSchema = z.strictObject({
  frame_type: WsFrameTypeSchema,
  scenario_id: ScenarioIdSchema,
  seq: z.int(),
  sent_at_ms: z.int(),
  inventory: z.array(SkuInventoryStateSchema),
  tasks: z.array(RestockTaskSchema),
  alerts: z.array(ReconciliationAlertSchema),
  metrics: ABMetricsSchema,
  ack_event_id: z.string().nullable().default(null),
});
export type WsEnvelope = z.infer<typeof WsEnvelopeSchema>;

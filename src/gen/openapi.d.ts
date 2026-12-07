export type components = {
  schemas: {
    ABMetrics: {
      "scenario_id": components["schemas"]["ScenarioId"];
      "erp_blind_stockouts": number;
      "erp_lost_revenue_clp": number;
      "goodstock_rescued_sales": number;
      "goodstock_rescued_revenue_clp": number;
      "prevented_online_oversells": number;
      "completed_restocks": number;
      "engine_latency_ms": number;
    };
    AcceptSubstituteRequest: {
      "scenario_id": components["schemas"]["ScenarioId"];
      "order_id": string;
      "original_sku_id": string;
      "substitute_sku_id": string;
      "quantity": number;
      "discounted_price_clp": number;
    };
    AcceptSubstituteResponse: {
      "order_id": string;
      "scenario_id": components["schemas"]["ScenarioId"];
      "substitute_sku_id": string;
      "reserved_qty": number;
      "saved_revenue_clp": number;
      "seq": number;
    };
    ActiveShopperCart: {
      "cart_id": string;
      "shopper_slot": number;
      "phase": "BROWSING" | "PICKING" | "DROPPING_MISPLACED" | "CHECKOUT";
      "max_capacity": number;
      "total_units": number;
      "items": components["schemas"]["CartLineItem"][];
      "target_sku_id": string | null;
      "target_position": components["schemas"]["Vec3"] | null;
    };
    AlertKind: "UNRECONCILED_REMOVAL_WINDOW" | "LOW_CONFIDENCE_VISION" | "PHANTOM_STOCK_DETECTED" | "MISPLACED_STOCK_DETECTED";
    AlertReviewRequest: {
      "scenario_id": components["schemas"]["ScenarioId"];
      "action": components["schemas"]["HumanResolutionAction"];
      "note"?: string;
    };
    AlertStatus: "PENDING_REVIEW" | "APPROVED_ADJUSTMENT" | "RETURNED_TO_SHELF" | "DISMISSED";
    ApiErrorResponse: {
      "error_code": string;
      "message": string;
      "details": Record<string, string | number>;
    };
    AssignmentStatus: "IDLE" | "DISPATCHED" | "RESTOCKING";
    BackroomOrigin: {
      "x": number;
      "y": number;
      "z": number;
      "label": string;
    };
    BayAnchor: {
      "bay_id": string;
      "aisle": string;
      "camera_id": string;
      "sku_ids": string[];
      "bounds_min": components["schemas"]["Vec3"];
      "bounds_max": components["schemas"]["Vec3"];
      "camera_focus": components["schemas"]["Vec3"];
      "route_waypoints": components["schemas"]["Vec3"][];
    };
    Body_upload_product_image: {
      "file": string;
    };
    CameraAnchor: {
      "camera_id": string;
      "label": string;
      "position": components["schemas"]["Vec3"];
      "look_at": components["schemas"]["Vec3"];
      "reference_frame_url": string;
    };
    CartLineItem: {
      "sku_id": string;
      "quantity": number;
    };
    CatalogContract: {
      "store_id": string;
      "store_name": string;
      "currency": string;
      "reconciliation_window_seconds": number;
      "low_confidence_threshold": number;
      "products": components["schemas"]["ProductSpec"][];
      "causal_links": components["schemas"]["CausalLink"][];
    };
    CausalLink: {
      "trigger_sku_id": string;
      "dependent_sku_id": string;
      "drop_probability": number;
      "rationale": string;
    };
    CheckoutLineResult: {
      "sku_id": string;
      "requested_qty": number;
      "reserved_qty": number;
      "status": "RESERVED" | "RESCUE_OFFERED" | "OUT_OF_STOCK";
      "rescue_offer": components["schemas"]["RescueOffer"] | null;
    };
    CheckoutRequest: {
      "scenario_id": components["schemas"]["ScenarioId"];
      "items": components["schemas"]["CartLineItem"][];
    };
    CheckoutResponse: {
      "order_id": string;
      "scenario_id": components["schemas"]["ScenarioId"];
      "approved": boolean;
      "results": components["schemas"]["CheckoutLineResult"][];
      "inventory_seq": number;
    };
    CreateProductRequest: {
      "sku_id"?: string | null;
      "name": string;
      "brand": string;
      "category": string;
      "price_clp": number;
      "unit_margin_clp"?: number | null;
      "shelf_capacity": number;
      "initial_stock"?: number | null;
      "backroom_stock"?: number | null;
      "bay_id": string;
      "aisle"?: string | null;
      "aisle_distance_m"?: number | null;
      "restock_seconds"?: number;
      "hourly_velocity"?: number;
      "substitute_sku_ids"?: string[];
      "image_url"?: string;
      "scenario_id"?: components["schemas"]["ScenarioId"];
    };
    EventIngestResponse: {
      "event_id": string;
      "deduplicated": boolean;
      "scenario_id": components["schemas"]["ScenarioId"];
      "seq": number;
      "state": components["schemas"]["SkuInventoryState"];
      "generated_alert": components["schemas"]["ReconciliationAlert"] | null;
    };
    EventType: "SHELF_REMOVAL" | "SHELF_RETURN" | "POS_SALE" | "ORDER_RESERVED" | "ORDER_DELIVERED" | "ORDER_CANCELLED" | "RESTOCK_COMPLETED" | "SHELF_REPLENISH" | "HUMAN_ADJUSTMENT" | "PHANTOM_INJECTED" | "ITEM_MISPLACED" | "MISPLACED_RECOVERED";
    HTTPValidationError: {
      "detail": components["schemas"]["ValidationError"][];
    };
    HealthResponse: {
      "status": "ok";
      "scenarios": components["schemas"]["ScenarioId"][];
      "uptime_ms": number;
      "live_camera_connected": boolean;
    };
    HumanResolutionAction: "APPROVE_ADJUSTMENT" | "MARK_RETURNED" | "DISMISS";
    McpAccessLevel: "off" | "read" | "read_write";
    McpConfigResponse: {
      "workspace_id": string;
      "enabled": boolean;
      "has_token": boolean;
      "token_prefix": string | null;
      "token_created_at_ms": number | null;
      "last_used_at_ms": number | null;
      "total_calls": number;
      "permissions": components["schemas"]["McpPermissions"];
      "active_tools": components["schemas"]["McpToolSummary"][];
      "updated_at_ms": number;
    };
    McpModuleId: "catalog" | "inventory" | "restock" | "alerts" | "metrics" | "store_layout" | "settings";
    McpPermissions: {
      "catalog"?: components["schemas"]["McpAccessLevel"];
      "allow_catalog_delete"?: boolean;
      "inventory"?: components["schemas"]["McpAccessLevel"];
      "restock"?: components["schemas"]["McpAccessLevel"];
      "alerts"?: components["schemas"]["McpAccessLevel"];
      "metrics"?: components["schemas"]["McpReadOnlyLevel"];
      "store_layout"?: components["schemas"]["McpReadOnlyLevel"];
      "settings"?: components["schemas"]["McpAccessLevel"];
    };
    McpReadOnlyLevel: "off" | "read";
    McpTokenRotatedResponse: {
      "token": string;
      "config": components["schemas"]["McpConfigResponse"];
    };
    McpToolMode: "read" | "write" | "delete";
    McpToolSummary: {
      "name": string;
      "module": components["schemas"]["McpModuleId"];
      "mode": components["schemas"]["McpToolMode"];
      "description": string;
    };
    MetricsHistoryPoint: {
      "scenario_id": components["schemas"]["ScenarioId"];
      "seq": number;
      "ts_ms": number;
      "erp_blind_stockouts": number;
      "erp_lost_revenue_clp": number;
      "goodstock_rescued_revenue_clp": number;
      "completed_restocks": number;
      "total_cbar_clp": number;
    };
    MisplacedItem: {
      "drop_id": string;
      "scenario_id": components["schemas"]["ScenarioId"];
      "sku_id": string;
      "product_name": string;
      "home_bay_id": string;
      "found_zone_id": string;
      "found_label": string;
      "position": components["schemas"]["Vec3"];
      "quantity": number;
      "status": "MISPLACED" | "RETRIEVAL_DISPATCHED" | "RECOVERED";
      "created_at_ms": number;
    };
    OperatorAccessState: "SUPERVISOR_ACTIVE" | "RESTOCKER_ACTIVE" | "SHIFT_PAUSED";
    OperatorCapability: "restock:dispatch" | "alerts:confirm_return" | "alerts:approve_adjustment" | "alerts:dismiss" | "catalog:create" | "catalog:update" | "catalog:delete" | "catalog:upload_media" | "settings:update" | "scenarios:simulate" | "scenarios:reset" | "session:edit_store" | "mcp:manage";
    OperatorRole: "SUPERVISOR" | "RESTOCKER";
    OperatorSession: {
      "session_id": string;
      "operator_name": string;
      "role": components["schemas"]["OperatorRole"];
      "store_name": string;
      "active": boolean;
      "access_state": components["schemas"]["OperatorAccessState"];
      "capabilities": components["schemas"]["OperatorCapability"][];
      "updated_at_ms": number;
    };
    ProductDeleteResponse: {
      "sku_id": string;
      "deleted": boolean;
      "seq": number;
    };
    ProductImageUploadResponse: {
      "image_url": string;
      "content_type": string;
      "size_bytes": number;
    };
    ProductMutationResponse: {
      "product": components["schemas"]["ProductSpec"];
      "state": components["schemas"]["SkuInventoryState"];
      "seq": number;
    };
    ProductSpec: {
      "sku_id": string;
      "name": string;
      "brand": string;
      "category": string;
      "price_clp": number;
      "unit_margin_clp": number;
      "shelf_capacity": number;
      "initial_stock": number;
      "bay_id": string;
      "aisle": string;
      "aisle_distance_m": number;
      "restock_seconds": number;
      "hourly_velocity": number;
      "substitute_sku_ids": string[];
      "image_slug": string;
      "image_url": string;
    };
    ReconciliationAlert: {
      "alert_id": string;
      "scenario_id": components["schemas"]["ScenarioId"];
      "sku_id": string;
      "product_name": string;
      "bay_id": string;
      "alert_kind": components["schemas"]["AlertKind"];
      "status": components["schemas"]["AlertStatus"];
      "quantity": number;
      "confidence": number;
      "message": string;
      "created_at_ms": number;
      "resolved_at_ms": number | null;
      "resolution_note": string | null;
    };
    RescueOffer: {
      "original_sku_id": string;
      "substitute_sku_id": string;
      "substitute_name": string;
      "original_price_clp": number;
      "discounted_price_clp": number;
      "discount_pct": number;
      "reason": string;
      "source": components["schemas"]["RescueSource"];
      "latency_ms": number;
    };
    RescueSource: "gemini_flash" | "groq_fast" | "deterministic_ram";
    RestockDispatchRequest: {
      "scenario_id": components["schemas"]["ScenarioId"];
    };
    RestockDispatchResponse: {
      "scenario_id": components["schemas"]["ScenarioId"];
      "sku_id": string;
      "assignment_status": components["schemas"]["AssignmentStatus"];
      "seq": number;
    };
    RestockTask: {
      "task_id": string;
      "scenario_id": components["schemas"]["ScenarioId"];
      "sku_id": string;
      "product_name": string;
      "bay_id": string;
      "aisle": string;
      "camera_id": string;
      "priority_rank": number;
      "urgency": components["schemas"]["UrgencyLevel"];
      "units_to_restock": number;
      "observed_shelf_stock": number;
      "shelf_capacity": number;
      "backroom_stock": number;
      "pending_removals": number;
      "active_cart_qty": number;
      "misplaced_qty": number;
      "store_total_stock": number;
      "assignment_status": components["schemas"]["AssignmentStatus"];
      "dispatched_at_ms": number | null;
      "estimated_cart_stock": number;
      "stockout_probability": number;
      "direct_loss_clp": number;
      "cascade_loss_clp": number;
      "total_cbar_clp": number;
      "affected_companion_skus": string[];
      "aisle_distance_m": number;
      "transport_weight": number;
    };
    RushSimulationResponse: {
      "scenario_id": components["schemas"]["ScenarioId"];
      "events_applied": number;
      "seq": number;
      "top_task_sku_id": string | null;
    };
    ScenarioId: "sim_lider" | "live_camera";
    ScenarioResetResponse: {
      "scenario_id": components["schemas"]["ScenarioId"];
      "seq": number;
      "sku_count": number;
    };
    SkuInventoryState: {
      "scenario_id": components["schemas"]["ScenarioId"];
      "sku_id": string;
      "erp_stock": number;
      "accounting_stock": number;
      "observed_shelf_stock": number;
      "pending_removals": number;
      "active_cart_qty": number;
      "misplaced_qty": number;
      "backroom_stock": number;
      "active_reservations": number;
      "available_online": number;
      "estimated_cart_stock": number;
      "stockout_probability": number;
      "updated_at_ms": number;
    };
    StoreAnchorsContract: {
      "scene_id": string;
      "spz_asset_url": string;
      "backroom_origin": components["schemas"]["BackroomOrigin"];
      "cameras": components["schemas"]["CameraAnchor"][];
      "bays": components["schemas"]["BayAnchor"][];
    };
    StoreEventPayload: {
      "event_id": string;
      "scenario_id": components["schemas"]["ScenarioId"];
      "sku_id": string;
      "event_type": components["schemas"]["EventType"];
      "quantity": number;
      "confidence"?: number;
      "camera_id"?: string | null;
      "reservation_id"?: string | null;
      "cart_id"?: string | null;
      "drop_id"?: string | null;
      "found_zone_id"?: string | null;
      "found_label"?: string | null;
      "position"?: components["schemas"]["Vec3"] | null;
      "timestamp_ms"?: number | null;
    };
    StoreSettings: {
      "scenario_id": components["schemas"]["ScenarioId"];
      "reconciliation_window_seconds": number;
      "low_confidence_threshold": number;
      "shopper_sim_enabled": boolean;
      "updated_at_ms": number;
    };
    UpdateMcpConfigRequest: {
      "enabled": boolean;
      "permissions": components["schemas"]["McpPermissions"];
    };
    UpdateProductImageRequest: {
      "image_url": string;
    };
    UpdateProductRequest: {
      "name": string;
      "brand": string;
      "category": string;
      "price_clp": number;
      "unit_margin_clp"?: number | null;
      "shelf_capacity": number;
      "bay_id": string;
      "aisle"?: string | null;
      "aisle_distance_m"?: number | null;
      "restock_seconds"?: number;
      "hourly_velocity"?: number;
      "substitute_sku_ids"?: string[];
      "image_url"?: string;
      "observed_shelf_stock"?: number | null;
      "backroom_stock"?: number | null;
      "scenario_id"?: components["schemas"]["ScenarioId"];
    };
    UpdateSessionRequest: {
      "operator_name": string;
      "role": components["schemas"]["OperatorRole"];
      "store_name": string;
      "active"?: boolean;
    };
    UpdateStoreSettingsRequest: {
      "scenario_id": components["schemas"]["ScenarioId"];
      "reconciliation_window_seconds": number;
      "low_confidence_threshold": number;
      "shopper_sim_enabled": boolean;
    };
    UrgencyLevel: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
    ValidationError: {
      "loc": (string | number)[];
      "msg": string;
      "type": string;
      "input": unknown;
      "ctx": Record<string, unknown>;
    };
    Vec3: {
      "x": number;
      "y": number;
      "z": number;
    };
    WorkspaceSessionResponse: {
      "workspace_id": string;
      "created_at_ms": number;
      "expires_at_ms": number;
    };
    WsEnvelope: {
      "frame_type": components["schemas"]["WsFrameType"];
      "scenario_id": components["schemas"]["ScenarioId"];
      "seq": number;
      "sent_at_ms": number;
      "inventory": components["schemas"]["SkuInventoryState"][];
      "tasks": components["schemas"]["RestockTask"][];
      "alerts": components["schemas"]["ReconciliationAlert"][];
      "active_carts": components["schemas"]["ActiveShopperCart"][];
      "misplaced_items": components["schemas"]["MisplacedItem"][];
      "metrics": components["schemas"]["ABMetrics"];
      "ack_event_id": string | null;
    };
    WsFrameType: "STATE_SNAPSHOT" | "INVENTORY_UPDATED" | "ALERT_UPDATED" | "CATALOG_UPDATED" | "SCENARIO_RESET" | "EVENT_ACK";
    WsInboundTelemetry: {
      "kind": "INGEST_EVENT" | "PING" | "REQUEST_SNAPSHOT";
      "scenario_id": components["schemas"]["ScenarioId"];
      "last_seq"?: number;
      "event"?: components["schemas"]["StoreEventPayload"] | null;
    };
  };
};

export type paths = {
  "/api/health": {
    get: operations["get_health"];
  };
  "/api/products": {
    get: operations["list_products"];
    post: operations["create_product"];
  };
  "/api/products/{sku_id}": {
    put: operations["update_product"];
    delete: operations["delete_product"];
  };
  "/api/catalog": {
    get: operations["get_store_catalog"];
  };
  "/api/products/{sku_id}/image": {
    put: operations["update_product_image"];
  };
  "/api/media/products": {
    post: operations["upload_product_image"];
  };
  "/api/media/products/{workspace_id}/{filename}": {
    get: operations["get_product_media_file"];
  };
  "/api/inventory": {
    get: operations["list_inventory"];
  };
  "/api/tasks": {
    get: operations["list_restock_tasks"];
  };
  "/api/alerts": {
    get: operations["list_reconciliation_alerts"];
  };
  "/api/metrics": {
    get: operations["get_ab_metrics"];
  };
  "/api/scene/anchors": {
    get: operations["get_scene_anchors"];
  };
  "/api/misplaced": {
    get: operations["list_misplaced_items"];
  };
  "/api/carts": {
    get: operations["list_active_carts"];
  };
  "/api/events": {
    post: operations["ingest_store_event"];
  };
  "/api/orders/checkout": {
    post: operations["checkout_order"];
  };
  "/api/orders/substitute": {
    post: operations["accept_order_substitute"];
  };
  "/api/alerts/{alert_id}/review": {
    post: operations["review_reconciliation_alert"];
  };
  "/api/tasks/{sku_id}/dispatch": {
    post: operations["dispatch_restock_task"];
  };
  "/api/tasks/{sku_id}/cancel-dispatch": {
    post: operations["cancel_restock_dispatch"];
  };
  "/api/scenarios/{scenario_id}/reset": {
    post: operations["reset_scenario"];
  };
  "/api/scenarios/{scenario_id}/simulate-rush": {
    post: operations["simulate_rush_scenario"];
  };
  "/api/metrics/history": {
    get: operations["list_metrics_history"];
  };
  "/api/settings": {
    get: operations["get_store_settings"];
    put: operations["update_store_settings"];
  };
  "/api/session": {
    get: operations["get_operator_session"];
    put: operations["update_operator_session"];
  };
  "/api/mcp/config": {
    get: operations["get_mcp_config"];
    put: operations["update_mcp_config"];
  };
  "/api/mcp/token": {
    post: operations["rotate_mcp_token"];
    delete: operations["revoke_mcp_token"];
  };
  "/api/workspaces": {
    post: operations["create_workspace_session"];
  };
};

export type operations = {
  get_health: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      200: {
        content: {
          "application/json": components["schemas"]["HealthResponse"];
        };
      };
    };
  };
  list_products: {
    parameters: {
      query?: {
        "scenario_id"?: components["schemas"]["ScenarioId"];
      };
      header?: {
        "X-GoodStock-Session"?: string | null;
      };
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      200: {
        content: {
          "application/json": components["schemas"]["ProductSpec"][];
        };
      };
      422: {
        content: {
          "application/json": components["schemas"]["HTTPValidationError"];
        };
      };
    };
  };
  create_product: {
    parameters: {
      query?: never;
      header?: {
        "X-GoodStock-Session"?: string | null;
      };
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["CreateProductRequest"];
      };
    };
    responses: {
      201: {
        content: {
          "application/json": components["schemas"]["ProductMutationResponse"];
        };
      };
      403: {
        content: {
          "application/json": components["schemas"]["ApiErrorResponse"];
        };
      };
      409: {
        content: {
          "application/json": components["schemas"]["ApiErrorResponse"];
        };
      };
      422: {
        content: {
          "application/json": components["schemas"]["ApiErrorResponse"];
        };
      };
    };
  };
  update_product: {
    parameters: {
      query?: never;
      header?: {
        "X-GoodStock-Session"?: string | null;
      };
      path: {
        "sku_id": string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["UpdateProductRequest"];
      };
    };
    responses: {
      200: {
        content: {
          "application/json": components["schemas"]["ProductMutationResponse"];
        };
      };
      403: {
        content: {
          "application/json": components["schemas"]["ApiErrorResponse"];
        };
      };
      404: {
        content: {
          "application/json": components["schemas"]["ApiErrorResponse"];
        };
      };
      422: {
        content: {
          "application/json": components["schemas"]["ApiErrorResponse"];
        };
      };
    };
  };
  delete_product: {
    parameters: {
      query?: {
        "scenario_id"?: components["schemas"]["ScenarioId"];
      };
      header?: {
        "X-GoodStock-Session"?: string | null;
      };
      path: {
        "sku_id": string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      200: {
        content: {
          "application/json": components["schemas"]["ProductDeleteResponse"];
        };
      };
      403: {
        content: {
          "application/json": components["schemas"]["ApiErrorResponse"];
        };
      };
      404: {
        content: {
          "application/json": components["schemas"]["ApiErrorResponse"];
        };
      };
      422: {
        content: {
          "application/json": components["schemas"]["HTTPValidationError"];
        };
      };
    };
  };
  get_store_catalog: {
    parameters: {
      query?: never;
      header?: {
        "X-GoodStock-Session"?: string | null;
      };
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      200: {
        content: {
          "application/json": components["schemas"]["CatalogContract"];
        };
      };
      422: {
        content: {
          "application/json": components["schemas"]["HTTPValidationError"];
        };
      };
    };
  };
  update_product_image: {
    parameters: {
      query?: {
        "scenario_id"?: components["schemas"]["ScenarioId"];
      };
      header?: {
        "X-GoodStock-Session"?: string | null;
      };
      path: {
        "sku_id": string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["UpdateProductImageRequest"];
      };
    };
    responses: {
      200: {
        content: {
          "application/json": components["schemas"]["ProductSpec"];
        };
      };
      403: {
        content: {
          "application/json": components["schemas"]["ApiErrorResponse"];
        };
      };
      404: {
        content: {
          "application/json": components["schemas"]["ApiErrorResponse"];
        };
      };
      422: {
        content: {
          "application/json": components["schemas"]["ApiErrorResponse"];
        };
      };
    };
  };
  upload_product_image: {
    parameters: {
      query?: never;
      header?: {
        "X-GoodStock-Session"?: string | null;
      };
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        "multipart/form-data": components["schemas"]["Body_upload_product_image"];
      };
    };
    responses: {
      200: {
        content: {
          "application/json": components["schemas"]["ProductImageUploadResponse"];
        };
      };
      403: {
        content: {
          "application/json": components["schemas"]["ApiErrorResponse"];
        };
      };
      413: {
        content: {
          "application/json": components["schemas"]["ApiErrorResponse"];
        };
      };
      422: {
        content: {
          "application/json": components["schemas"]["ApiErrorResponse"];
        };
      };
    };
  };
  get_product_media_file: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        "workspace_id": string;
        "filename": string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      200: {
        content: {
          "application/json": unknown;
        };
      };
      404: {
        content: {
          "application/json": components["schemas"]["ApiErrorResponse"];
        };
      };
      422: {
        content: {
          "application/json": components["schemas"]["HTTPValidationError"];
        };
      };
    };
  };
  list_inventory: {
    parameters: {
      query?: {
        "scenario_id"?: components["schemas"]["ScenarioId"];
      };
      header?: {
        "X-GoodStock-Session"?: string | null;
      };
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      200: {
        content: {
          "application/json": components["schemas"]["SkuInventoryState"][];
        };
      };
      404: {
        content: {
          "application/json": components["schemas"]["ApiErrorResponse"];
        };
      };
      422: {
        content: {
          "application/json": components["schemas"]["HTTPValidationError"];
        };
      };
    };
  };
  list_restock_tasks: {
    parameters: {
      query?: {
        "scenario_id"?: components["schemas"]["ScenarioId"];
      };
      header?: {
        "X-GoodStock-Session"?: string | null;
      };
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      200: {
        content: {
          "application/json": components["schemas"]["RestockTask"][];
        };
      };
      422: {
        content: {
          "application/json": components["schemas"]["HTTPValidationError"];
        };
      };
    };
  };
  list_reconciliation_alerts: {
    parameters: {
      query?: {
        "scenario_id"?: components["schemas"]["ScenarioId"];
      };
      header?: {
        "X-GoodStock-Session"?: string | null;
      };
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      200: {
        content: {
          "application/json": components["schemas"]["ReconciliationAlert"][];
        };
      };
      404: {
        content: {
          "application/json": components["schemas"]["ApiErrorResponse"];
        };
      };
      422: {
        content: {
          "application/json": components["schemas"]["HTTPValidationError"];
        };
      };
    };
  };
  get_ab_metrics: {
    parameters: {
      query?: {
        "scenario_id"?: components["schemas"]["ScenarioId"];
      };
      header?: {
        "X-GoodStock-Session"?: string | null;
      };
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      200: {
        content: {
          "application/json": components["schemas"]["ABMetrics"];
        };
      };
      404: {
        content: {
          "application/json": components["schemas"]["ApiErrorResponse"];
        };
      };
      422: {
        content: {
          "application/json": components["schemas"]["HTTPValidationError"];
        };
      };
    };
  };
  get_scene_anchors: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      200: {
        content: {
          "application/json": components["schemas"]["StoreAnchorsContract"];
        };
      };
    };
  };
  list_misplaced_items: {
    parameters: {
      query?: {
        "scenario_id"?: components["schemas"]["ScenarioId"];
      };
      header?: {
        "X-GoodStock-Session"?: string | null;
      };
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      200: {
        content: {
          "application/json": components["schemas"]["MisplacedItem"][];
        };
      };
      404: {
        content: {
          "application/json": components["schemas"]["ApiErrorResponse"];
        };
      };
      422: {
        content: {
          "application/json": components["schemas"]["HTTPValidationError"];
        };
      };
    };
  };
  list_active_carts: {
    parameters: {
      query?: {
        "scenario_id"?: components["schemas"]["ScenarioId"];
      };
      header?: {
        "X-GoodStock-Session"?: string | null;
      };
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      200: {
        content: {
          "application/json": components["schemas"]["ActiveShopperCart"][];
        };
      };
      404: {
        content: {
          "application/json": components["schemas"]["ApiErrorResponse"];
        };
      };
      422: {
        content: {
          "application/json": components["schemas"]["HTTPValidationError"];
        };
      };
    };
  };
  ingest_store_event: {
    parameters: {
      query?: never;
      header?: {
        "X-GoodStock-Session"?: string | null;
      };
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["StoreEventPayload"];
      };
    };
    responses: {
      200: {
        content: {
          "application/json": components["schemas"]["EventIngestResponse"];
        };
      };
      404: {
        content: {
          "application/json": components["schemas"]["ApiErrorResponse"];
        };
      };
      422: {
        content: {
          "application/json": components["schemas"]["ApiErrorResponse"];
        };
      };
    };
  };
  checkout_order: {
    parameters: {
      query?: never;
      header?: {
        "Idempotency-Key"?: string | null;
        "X-GoodStock-Session"?: string | null;
      };
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["CheckoutRequest"];
      };
    };
    responses: {
      200: {
        content: {
          "application/json": components["schemas"]["CheckoutResponse"];
        };
      };
      404: {
        content: {
          "application/json": components["schemas"]["ApiErrorResponse"];
        };
      };
      422: {
        content: {
          "application/json": components["schemas"]["ApiErrorResponse"];
        };
      };
    };
  };
  accept_order_substitute: {
    parameters: {
      query?: never;
      header?: {
        "X-GoodStock-Session"?: string | null;
      };
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["AcceptSubstituteRequest"];
      };
    };
    responses: {
      200: {
        content: {
          "application/json": components["schemas"]["AcceptSubstituteResponse"];
        };
      };
      404: {
        content: {
          "application/json": components["schemas"]["ApiErrorResponse"];
        };
      };
      422: {
        content: {
          "application/json": components["schemas"]["ApiErrorResponse"];
        };
      };
    };
  };
  review_reconciliation_alert: {
    parameters: {
      query?: never;
      header?: {
        "X-GoodStock-Session"?: string | null;
      };
      path: {
        "alert_id": string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["AlertReviewRequest"];
      };
    };
    responses: {
      200: {
        content: {
          "application/json": components["schemas"]["ReconciliationAlert"];
        };
      };
      403: {
        content: {
          "application/json": components["schemas"]["ApiErrorResponse"];
        };
      };
      404: {
        content: {
          "application/json": components["schemas"]["ApiErrorResponse"];
        };
      };
      409: {
        content: {
          "application/json": components["schemas"]["ApiErrorResponse"];
        };
      };
      422: {
        content: {
          "application/json": components["schemas"]["ApiErrorResponse"];
        };
      };
    };
  };
  dispatch_restock_task: {
    parameters: {
      query?: never;
      header?: {
        "X-GoodStock-Session"?: string | null;
      };
      path: {
        "sku_id": string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["RestockDispatchRequest"];
      };
    };
    responses: {
      200: {
        content: {
          "application/json": components["schemas"]["RestockDispatchResponse"];
        };
      };
      403: {
        content: {
          "application/json": components["schemas"]["ApiErrorResponse"];
        };
      };
      404: {
        content: {
          "application/json": components["schemas"]["ApiErrorResponse"];
        };
      };
      422: {
        content: {
          "application/json": components["schemas"]["HTTPValidationError"];
        };
      };
    };
  };
  cancel_restock_dispatch: {
    parameters: {
      query?: never;
      header?: {
        "X-GoodStock-Session"?: string | null;
      };
      path: {
        "sku_id": string;
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["RestockDispatchRequest"];
      };
    };
    responses: {
      200: {
        content: {
          "application/json": components["schemas"]["RestockDispatchResponse"];
        };
      };
      403: {
        content: {
          "application/json": components["schemas"]["ApiErrorResponse"];
        };
      };
      404: {
        content: {
          "application/json": components["schemas"]["ApiErrorResponse"];
        };
      };
      422: {
        content: {
          "application/json": components["schemas"]["HTTPValidationError"];
        };
      };
    };
  };
  reset_scenario: {
    parameters: {
      query?: never;
      header?: {
        "X-GoodStock-Session"?: string | null;
      };
      path: {
        "scenario_id": components["schemas"]["ScenarioId"];
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      200: {
        content: {
          "application/json": components["schemas"]["ScenarioResetResponse"];
        };
      };
      403: {
        content: {
          "application/json": components["schemas"]["ApiErrorResponse"];
        };
      };
      404: {
        content: {
          "application/json": components["schemas"]["ApiErrorResponse"];
        };
      };
      422: {
        content: {
          "application/json": components["schemas"]["HTTPValidationError"];
        };
      };
    };
  };
  simulate_rush_scenario: {
    parameters: {
      query?: never;
      header?: {
        "X-GoodStock-Session"?: string | null;
      };
      path: {
        "scenario_id": components["schemas"]["ScenarioId"];
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      200: {
        content: {
          "application/json": components["schemas"]["RushSimulationResponse"];
        };
      };
      403: {
        content: {
          "application/json": components["schemas"]["ApiErrorResponse"];
        };
      };
      404: {
        content: {
          "application/json": components["schemas"]["ApiErrorResponse"];
        };
      };
      422: {
        content: {
          "application/json": components["schemas"]["HTTPValidationError"];
        };
      };
    };
  };
  list_metrics_history: {
    parameters: {
      query?: {
        "scenario_id"?: components["schemas"]["ScenarioId"];
      };
      header?: {
        "X-GoodStock-Session"?: string | null;
      };
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      200: {
        content: {
          "application/json": components["schemas"]["MetricsHistoryPoint"][];
        };
      };
      404: {
        content: {
          "application/json": components["schemas"]["ApiErrorResponse"];
        };
      };
      422: {
        content: {
          "application/json": components["schemas"]["HTTPValidationError"];
        };
      };
    };
  };
  get_store_settings: {
    parameters: {
      query?: {
        "scenario_id"?: components["schemas"]["ScenarioId"];
      };
      header?: {
        "X-GoodStock-Session"?: string | null;
      };
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      200: {
        content: {
          "application/json": components["schemas"]["StoreSettings"];
        };
      };
      404: {
        content: {
          "application/json": components["schemas"]["ApiErrorResponse"];
        };
      };
      422: {
        content: {
          "application/json": components["schemas"]["HTTPValidationError"];
        };
      };
    };
  };
  update_store_settings: {
    parameters: {
      query?: never;
      header?: {
        "X-GoodStock-Session"?: string | null;
      };
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["UpdateStoreSettingsRequest"];
      };
    };
    responses: {
      200: {
        content: {
          "application/json": components["schemas"]["StoreSettings"];
        };
      };
      403: {
        content: {
          "application/json": components["schemas"]["ApiErrorResponse"];
        };
      };
      404: {
        content: {
          "application/json": components["schemas"]["ApiErrorResponse"];
        };
      };
      422: {
        content: {
          "application/json": components["schemas"]["HTTPValidationError"];
        };
      };
    };
  };
  get_operator_session: {
    parameters: {
      query?: never;
      header?: {
        "X-GoodStock-Session"?: string | null;
      };
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      200: {
        content: {
          "application/json": components["schemas"]["OperatorSession"];
        };
      };
      422: {
        content: {
          "application/json": components["schemas"]["HTTPValidationError"];
        };
      };
    };
  };
  update_operator_session: {
    parameters: {
      query?: never;
      header?: {
        "X-GoodStock-Session"?: string | null;
      };
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["UpdateSessionRequest"];
      };
    };
    responses: {
      200: {
        content: {
          "application/json": components["schemas"]["OperatorSession"];
        };
      };
      422: {
        content: {
          "application/json": components["schemas"]["HTTPValidationError"];
        };
      };
    };
  };
  get_mcp_config: {
    parameters: {
      query?: never;
      header?: {
        "X-GoodStock-Session"?: string | null;
      };
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      200: {
        content: {
          "application/json": components["schemas"]["McpConfigResponse"];
        };
      };
      422: {
        content: {
          "application/json": components["schemas"]["HTTPValidationError"];
        };
      };
    };
  };
  update_mcp_config: {
    parameters: {
      query?: never;
      header?: {
        "X-GoodStock-Session"?: string | null;
      };
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        "application/json": components["schemas"]["UpdateMcpConfigRequest"];
      };
    };
    responses: {
      200: {
        content: {
          "application/json": components["schemas"]["McpConfigResponse"];
        };
      };
      403: {
        content: {
          "application/json": components["schemas"]["ApiErrorResponse"];
        };
      };
      422: {
        content: {
          "application/json": components["schemas"]["HTTPValidationError"];
        };
      };
    };
  };
  rotate_mcp_token: {
    parameters: {
      query?: never;
      header?: {
        "X-GoodStock-Session"?: string | null;
      };
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      201: {
        content: {
          "application/json": components["schemas"]["McpTokenRotatedResponse"];
        };
      };
      403: {
        content: {
          "application/json": components["schemas"]["ApiErrorResponse"];
        };
      };
      422: {
        content: {
          "application/json": components["schemas"]["HTTPValidationError"];
        };
      };
    };
  };
  revoke_mcp_token: {
    parameters: {
      query?: never;
      header?: {
        "X-GoodStock-Session"?: string | null;
      };
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      200: {
        content: {
          "application/json": components["schemas"]["McpConfigResponse"];
        };
      };
      403: {
        content: {
          "application/json": components["schemas"]["ApiErrorResponse"];
        };
      };
      422: {
        content: {
          "application/json": components["schemas"]["HTTPValidationError"];
        };
      };
    };
  };
  create_workspace_session: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      200: {
        content: {
          "application/json": components["schemas"]["WorkspaceSessionResponse"];
        };
      };
    };
  };
};

/** Types mirroring custom_components/spatial_context/storage.py's schema. */

/** Stands in for a floor_id wherever something is placed on the Property
 * tab instead of a floor — matches storage.py's PROPERTY_LOCATION_ID. */
export const PROPERTY_LOCATION_ID = "__property__";

export interface Room {
  id: string;
  name: string;
  area_id: string | null;
  points: [number, number][];
  /** Per-room overlay styling (see floorplan-canvas.ts's .room-poly) —
   * each room's own look, not an app-wide preference. Undefined/null on
   * any field falls back to today's baked-in default (see
   * floorplan-canvas.ts's DEFAULT_ROOM_* constants). */
  fill_color?: string | null;
  fill_opacity?: number | null;
  border_opacity?: number | null;
  visible?: boolean;
  /** Where the room's name label sits, when dragged there by hand (#33).
   * Null/undefined = automatic (see geometry.ts's roomLabelPoint). */
  label_position?: [number, number] | null;
}

export interface Pin {
  id: string;
  /** The pin's whole identity — a device only physically exists in one
   * place, so this is what "already placed" checks and mesh-link
   * resolution key off. There is deliberately no entity_id here: a human
   * placing a device should never need to know or choose which of its HA
   * entities represents it — canvas/device-display.ts derives an icon and
   * a display name from this purely automatically (entities are AI-agent
   * plumbing, not something a person interacts with). Null only for a pin
   * whose original entity no longer resolves to any device (deleted
   * integration, orphaned registry entry) — never guessed at (see
   * registry_snapshot.py's async_migrate_pin_device_ids). */
  device_id: string | null;
  x: number;
  y: number;
  room_id: string | null;
  icon_override: string | null;
  label_override: string | null;
  /** Mounting height in metres above floor level, e.g. for judging a
   * mmWave sensor's detection cone. Null when not specified. */
  height_m: number | null;
  /** Bulk-placed by area (see bulk-place.ts): in the right room, not yet
   * at the device's real spot. Dragging or confirming the pin drops the
   * key; absent = placed deliberately. */
  approximate?: boolean;
}

export interface Wall {
  id: string;
  /** Material catalog id — see canvas/materials.ts. */
  material: string;
  /** Real wall thickness in centimetres — scales the material's per-cm RF
   * attenuation rate, and (once the floor is calibrated) the wall's drawn
   * line width. Optional only because a wall saved before this field
   * existed won't have one; use canvas/materials.ts's wallThicknessCm(wall)
   * rather than reading this raw, which falls back to the material's own
   * default thickness. */
  thickness_cm?: number;
  points: [number, number][];
}

/** A two-point calibration segment: `points` spans a known real-world
 * distance (`meters`), letting the whole floor's stored units be converted
 * to real-world metres. */
export interface Scale {
  points: [[number, number], [number, number]];
  meters: number;
}

export type UnitSystem = "metric" | "imperial";

/** App-wide preferences, shared across every viewer of the panel (see
 * ha-client.ts's getSettings/saveSettings and storage.py's `settings` key)
 * — not per-browser, the same shared-storage model as floors/property.
 * Storage everywhere else stays real metric SI regardless of this value;
 * it only governs what units a prompt/input displays and accepts. */
export interface Settings {
  unit_system: UnitSystem;
  /** Zigbee `raw` networkmap timeout, seconds (see zigbee_mesh.py) —
   * user-configurable since only the user knows their own mesh size. */
  zigbee_timeout_seconds: number;
  /** Zigbee2MQTT base topics to scan, one per instance (#82). */
  zigbee_base_topics?: string[];
  /** Floor tab display order (#30) — display only, `level` is untouched. */
  floor_order: FloorOrder;
  /** HA device to draw the Zigbee coordinator at, when the radio is its
   * own device separate from the Zigbee2MQTT Bridge (#27). Null = the
   * Bridge device. */
  zigbee_coordinator_device_id: string | null;
  /** HA device to draw the Thread border router at (#38). HA's Matter
   * topology gives border routers no device of their own, so without this
   * every link to one is dropped. Null = not set. */
  thread_border_router_device_id: string | null;
  /** Save layout edits automatically a few seconds after each change
   * (#32). The manual Save button works either way. */
  auto_save: boolean;
  /** Send panel events to the backend's debug log file (see debug.py). */
  debug_logging: boolean;
  /** Register the read-only `GetSpatialMap` LLM API, so Home Assistant's MCP
   * Server or a conversation agent can read the map (#53). Off by default. */
  llm_api_enabled: boolean;
  /** The user has allowed "Use a camera image" to list the camera entities.
   * Asked once, from the Background menu; Settings can take it back. */
  camera_background_enabled: boolean;
  /** Devices hidden from the Place device list (#43). Absent until the
   * backend reports it, so a panel newer than the running backend never
   * sends a field the backend's strict schema would reject. */
  hidden_device_ids?: string[];
  /** Where a floor or the Property tab starts (#48): the saved view, or
   * fitted to the screen. Absent until the backend reports it. */
  open_view?: "saved" | "fit";
  /** dB worse than the walls predict before a Zigbee link is flagged on the
   * Connectivity Map (#29); 0 turns the check off. Absent until the backend
   * reports it, like `open_view`. */
  weak_link_threshold_db?: number;
}

/** What the backend reports for the version handshake (see debug.py). */
export interface VersionInfo {
  /** The version HA loaded at startup — the backend actually running. */
  loaded_version: string | null;
  /** The version installed on disk now. */
  installed_version: string | null;
  /** Build id of the panel bundle installed on disk. */
  panel_build_id: string | null;
  /** Fingerprints of the backend code running and on disk. */
  loaded_code?: string | null;
  installed_code?: string | null;
  /** True only when the backend code changed, so a restart is needed. A
   *  panel-only release doesn't set it. Missing on older backends. */
  restart_required?: boolean;
}

export type FloorOrder = "top_down" | "ground_up";

export type OpeningType = "door" | "window";

/** A door or window along a wall. `x`/`y` is the opening's centre point;
 * `width` is measured along the wall's own local direction there. */
export interface Opening {
  id: string;
  wallId: string;
  type: OpeningType;
  x: number;
  y: number;
  width: number;
}

/** The canvas's visible region in its own stored coordinate space — what
 * `fitToScreen()`/pan/zoom actually manipulate. Persisted per floor (and
 * once for the Property tab) so a chosen viewing angle survives switching
 * away and back, captured at Save time from whatever the canvas is
 * currently showing (see panel.ts's `_save`/`_saveProperty`). */
export interface ViewBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface FloorLayout {
  background_image_id: string | null;
  background_opacity: number;
  /** Where/how big the background image is drawn within this floor's own
   * stored coordinate space — (0, 0, 1) is "full BASE_WIDTH from the
   * origin", the historical fixed behavior every floor still has unless
   * Align Floors (see panel.ts's _onAlignApply) has rescaled it to line up
   * with another floor. */
  background_offset_x: number;
  background_offset_y: number;
  background_scale: number;
  /** Degrees clockwise the background image is turned about its own
   * centre (a scan or PDF that came in sideways). Absent until the backend
   * reports it, so an older backend's strict schema never sees it. */
  background_rotation_deg?: number;
  /** The background is a camera snapshot, not a plan: the plan-only
   * options (white sheet, dark-mode invert) do not apply. */
  background_from_camera?: boolean;
  /** Which "building" this floor belongs to — null until Align Floors
   * links it to another floor. Two floors sharing a non-null building_id
   * share one coordinate system (e.g. Top Floor + Bottom Floor of the
   * same house); a genuinely separate structure (a detached Garage, say)
   * stays null. Used to decide whether switching floors should keep the
   * current pan/zoom (same building) or fit fresh (different building) —
   * see panel.ts's _selectFloor. */
  building_id: string | null;
  /** Saved pan/zoom — restored whenever this floor is opened, in
   * preference to the same-building/fit-fresh fallback above. Null on a
   * floor whose view was never explicitly saved. */
  view_box: ViewBox | null;
  rooms: Room[];
  pins: Pin[];
  walls: Wall[];
  openings: Opening[];
  scale: Scale | null;
}

/** A floor's traced footprint extent (rooms + walls only), in that floor's
 * own stored coordinate space. Two floors sharing a building_id already
 * share one coordinate system (Align Floors), so their bounds can be
 * unioned directly — see panel.ts's `_buildings`. */
export interface ContentBounds {
  min_x: number;
  min_y: number;
  max_x: number;
  max_y: number;
}

export interface FloorMeta {
  floor_id: string;
  name: string;
  level: number | null;
  icon: string | null;
  has_layout: boolean;
  /** Non-null when this floor has been linked to another via Align Floors
   * (see FloorLayout.building_id) — floors sharing a building_id collapse
   * to one placement on the Property tab. Null means this floor is its own
   * building (e.g. a detached Garage never aligned to anything). */
  building_id: string | null;
  content_bounds: ContentBounds | null;
  /** Metres per stored unit from this floor's Scale calibration, null when
   * uncalibrated. Absent from a backend older than v0.13 (until HA is
   * restarted onto it) — treat as null. */
  meters_per_unit?: number | null;
}

/** One building's labeled, rotatable footprint on the Property tab's
 * site photo. `floor_id` is the representative/anchor floor used for
 * navigation ("go to floor") and as the name/icon fallback; `building_id`
 * mirrors that floor's own FloorLayout.building_id (null for a standalone
 * floor acting as its own building). `x`/`y` is the rectangle's *center*,
 * `rotation_deg` is applied about that center. */
export interface PropertyPlacement {
  id: string;
  building_id: string | null;
  floor_id: string;
  label_override: string | null;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation_deg: number;
  /** width/height's locked ratio, captured from the building's traced
   * footprint at placement time — resize preserves this instead of
   * letting the rectangle be freely squashed/stretched. */
  aspect_ratio: number;
  /** The building's traced floor-plan footprint this rectangle was fitted
   * to — the box it maps onto (see canvas/property-mapping.ts). Captured at
   * placement time and kept, so drawing more rooms later doesn't stretch
   * the mapping. Null when nothing had been traced yet. */
  source_bounds: ContentBounds | null;
}

/** Live street map behind the Property canvas (#6) — see
 * map/map-camera.ts for how the anchor maps canvas units to the map. */
export interface MapBackground {
  lat: number;
  lon: number;
  zoom: number;
  opacity: number;
  /** Degrees clockwise the map is turned about the anchor; absent = 0. */
  rotation_deg?: number;
  /** Street map (HA's map_tiles proxy) or aerial imagery (Esri World
   * Imagery, loaded directly by the browser); absent = street. */
  style?: MapStyleKind;
}

export type MapStyleKind = "street" | "aerial";

export interface PropertyLayout {
  background_image_id: string | null;
  background_opacity: number;
  background_offset_x: number;
  background_offset_y: number;
  background_scale: number;
  /** Saved pan/zoom, restored whenever the Property tab is opened. */
  view_box: ViewBox | null;
  placements: PropertyPlacement[];
  /** Outdoor devices (garden lights, say), positioned on the site photo —
   * a device lives in one place only, across floors and here. `room_id`
   * and `height_m` are unused outdoors. */
  pins: Pin[];
  /** Null/absent = no map; absent on layouts saved before it existed. */
  map_background?: MapBackground | null;
}

export interface AreaMeta {
  area_id: string;
  name: string;
  floor_id: string | null;
  icon: string | null;
}

export interface PlaceableEntity {
  entity_id: string;
  name: string;
  domain: string;
  device_class: string | null;
  area_id: string | null;
  area_name: string | null;
  device_id: string | null;
  device_name: string | null;
  /** "diagnostic" | "config" | null — see entity-picker-sidebar's device grouping. */
  entity_category: string | null;
  /** Integration slug (e.g. "unifiprotect") that set up this entity — used
   * to fetch its brand icon from brands.home-assistant.io, the same public
   * CDN the HA frontend itself uses for every integration logo. */
  integration_domain: string | null;
  integration_name: string | null;
  /** Which floor (if any) this entity is *currently* placed on, house-wide
   * — an entity only physically exists in one place, so the picker uses
   * this to block placing an already-placed device onto a *different*
   * floor (see entity-picker-sidebar.ts). Null means not placed anywhere
   * yet; compare against the currently-open floor_id, since a device
   * already placed on *this* floor should stay placeable (re-armable) here,
   * just not on any other floor. */
  placed_floor_id: string | null;
  placed_floor_name: string | null;
}

export interface ExportSnapshot {
  exported_at: string;
  floors: {
    floor_id: string;
    name: string;
    /** Metres per stored coordinate unit, or null if this floor was never calibrated. */
    meters_per_unit: number | null;
    rooms: {
      id: string | null;
      name: string;
      devices: {
        device_id: string | null;
        /** Null when device_id has no resolvable placeable entity
         * (deleted/disabled since placement) — see export.py. */
        entity_id: string | null;
        name: string;
        domain: string | null;
        device_class: string | null;
        area_name: string | null;
        x: number;
        y: number;
        x_m: number | null;
        y_m: number | null;
        height_m: number | null;
        approximate?: boolean;
      }[];
    }[];
    walls: {
      material: string;
      material_label: string;
      attenuation_db: number | null;
      points: [number, number][];
      points_m: [number, number][] | null;
      openings: {
        type: OpeningType;
        x: number;
        y: number;
        width: number;
        x_m: number | null;
        y_m: number | null;
        width_m: number | null;
      }[];
    }[];
  }[];
}

export type CanvasMode =
  "select" | "pan" | "trace" | "wall" | "opening" | "scale" | "place" | "align";

/** How a new trace point (or a dragged vertex) snaps (#36): "all" onto
 * any nearby wall or room edge, "same" only onto shapes of the kind being
 * drawn (walls onto walls, rooms onto rooms), "off" not at all — the same
 * as holding Shift. A per-browser preference, see panel.ts. */
export type SnapMode = "all" | "same" | "off";

export type NetworkType = "zigbee" | "wifi" | "matter" | "bluetooth";

/** One BLE device's latest advertisement as HA core's
 * `bluetooth/subscribe_advertisements` reports it (#4) — trimmed to what
 * the Bluetooth layer uses. Addresses are MACs, uppercase. */
export interface BluetoothAdvertisement {
  address: string;
  /** The scanner (adapter or proxy) that heard it. */
  source: string;
  rssi: number | null;
  name: string | null;
}

/** `bluetooth/subscribe_advertisements` event payload. */
export interface BluetoothAdvertisementEvent {
  add?: BluetoothAdvertisement[];
  remove?: { address: string }[];
}

/** Live Zigbee2MQTT topology — never persisted, fetched fresh on each
 * "Refresh Mesh" click. Global/floor-agnostic like PlaceableEntity/AreaMeta;
 * the panel cross-references against the current floor's placed pins. */
export interface MeshNode {
  ieee: string;
  friendly_name: string;
  device_id: string | null;
  /** Z2M's node type — "Coordinator" | "Router" | "EndDevice". */
  type: string | null;
}

/** One per device pair — every neighbor-table pair, unreduced (see
 * zigbee_mesh.py's `_merge_links`); the panel picks what to draw. */
export interface MeshLink {
  source_ieee: string;
  target_ieee: string;
  /** The weaker of the two sides' readings after correcting each for its
   * reporter's scale (LQI isn't comparable across chipsets — see
   * zigbee_mesh.py's `_reporter_scales`). Drives both selection and color. */
  lqi: number;
  /** Each side's own raw measurement, strongest first — one entry when
   * only one side's table was read (e.g. a sleepy end device). */
  lqi_readings: number[];
  /** Parent/child (a real route), as opposed to a sibling merely in range. */
  parent_child: boolean;
  source_device_id: string | null;
  target_device_id: string | null;
}

export interface ZigbeeMesh {
  nodes: MeshNode[];
  links: MeshLink[];
  /** Epoch seconds this result was actually fetched at — may be well
   * before "now" when served from the backend's cache (see
   * zigbee_mesh.py), including a scan pre-warmed by the
   * refresh_zigbee_mesh service. Null only if the backend somehow omits
   * it (shouldn't happen — defensive only). */
  fetched_at: number | null;
}

/** Wi-Fi client→AP links, read from entity states (see wifi_mesh.py) —
 * best-effort, only populated for integrations that expose `ap_mac`.
 * `rssi_dbm` is null unless the same device also happens to expose a
 * standard `signal_strength` sensor. */
export interface WifiMesh {
  links: {
    source_device_id: string;
    target_device_id: string;
    rssi_dbm: number | null;
  }[];
}

/** Live Matter/Thread topology — this is HA core's own already-shipped
 * `matter/subscribe_network_topology` WS command (the same one powering
 * Settings → Matter → "Show map"), subscribed to directly; no backend
 * code of ours is involved. */
export interface MatterMeshNode {
  id: string;
  kind: "matter" | "border_router";
  network_type: string;
  node_id: number | null;
  role: string;
  available: boolean | null;
  ext_address: string;
  network_name: string;
  vendor_name: string | null;
  model_name: string | null;
  ha_device_id: string | null;
}

export interface MatterMeshConnection {
  source: string;
  target: string;
  network: string;
  strength: "strong" | "medium" | "weak";
  path_cost: number;
}

export interface MatterNetworkTopology {
  nodes: MatterMeshNode[];
  connections: MatterMeshConnection[];
}

/** What every network type's raw data gets normalized into before
 * rendering — see mesh-colors.ts's LinkQuality. `detail` is an optional
 * tooltip string ("LQI 119", "RSSI -74dBm"), absent for Wi-Fi. */
export interface ResolvedMeshLink {
  fromPin: Pin;
  toPin: Pin;
  quality: "strong" | "medium" | "weak" | "unknown";
  detail?: string;
  /** The reading the quality was graded from (LQI or dBm), when the network
   * reports one. */
  value?: number;
  /** Set when a Zigbee link reads much weaker than the walls between its two
   * devices predict (#29): what was expected, what was measured, and what the
   * walls cost, in dB and dBm. */
  weak?: {
    gapDb: number;
    predictedDbm: number;
    measuredDbm: number;
    wallDb: number;
  };
}

/** What the Connectivity Map legend shows for the picked layer: always the
 * weak-to-strong colour scale, plus a key for dashed lines and for grey
 * "unknown" links only when the current view actually draws them. */
export interface MeshLegendInfo {
  network: NetworkType;
  /** What a dashed line means in this view, or null when none is drawn. */
  dashed: "floor" | "property" | null;
  unknown: boolean;
  /** The weakest and strongest readings among the links drawn in this view,
   * for the ends of the colour scale. Null when the network reports none
   * (Matter), or the drawn links all read the same. */
  range: { min: number; max: number; unit: "lqi" | "dbm" } | null;
}

/** One end of a mesh link drawn on the Property tab, in site-photo
 * coordinates: an outdoor pin, or an indoor device mapped through its
 * building's placement (see canvas/property-mapping.ts). */
export interface PropertyMeshEnd {
  deviceId: string;
  x: number;
  y: number;
  label: string;
  /** Set for an indoor device — the floor it's on, for "go to floor". */
  floorId: string | null;
}

/** A mesh link on the Property tab — at least one end is outdoors. */
export interface PropertyMeshLink {
  key: string;
  from: PropertyMeshEnd;
  to: PropertyMeshEnd;
  quality: "strong" | "medium" | "weak" | "unknown";
  detail?: string;
  value?: number;
}

/** A mesh link where exactly one end is placed on the *currently viewed*
 * floor — the other end is real (placed on some other floor), just not
 * drawable as a normal ResolvedMeshLink since its pin isn't on screen.
 * `x`/`y` is where the stub marker renders in this floor's own coordinate
 * space: the other pin's real position when both floors share a
 * building_id (Align Floors — same coordinate system), or a projected
 * point at the edge of this floor's traced content, in the true bearing
 * toward the other building's Property-tab placement, when they don't
 * (see panel.ts's `_meshStubsForCurrentFloor`). */
export interface ResolvedMeshStub {
  fromPin: Pin;
  x: number;
  y: number;
  targetDeviceId: string;
  targetFloorId: string;
  targetFloorName: string;
  targetLabel: string;
  quality: "strong" | "medium" | "weak" | "unknown";
  detail?: string;
  value?: number;
}

/** The slice of `hass` this panel actually touches. */
export interface HomeAssistant {
  connection: {
    sendMessagePromise<T>(message: Record<string, unknown>): Promise<T>;
    subscribeMessage<T>(
      callback: (result: T) => void,
      message: Record<string, unknown>,
    ): Promise<() => void>;
  };
  fetchWithAuth(path: string, init?: RequestInit): Promise<Response>;
  config?: {
    latitude?: number;
    longitude?: number;
    components?: string[];
    version?: string;
  };
  themes?: { darkMode?: boolean };
  states: Record<string, { attributes: Record<string, unknown> } | undefined>;
  /** For i18n (see i18n.ts's setLanguage) — the real HA-supplied object
   * always carries at least one of these; both optional here since this
   * is a hand-narrowed local type, not runtime-enforced. */
  locale?: { language: string };
  language?: string;
}

/** A placed building's traced geometry (floor-plan units), for the Property
 * canvas's ghost outline — see property-canvas.ts's `_renderGhost`. */
export interface PlacementGhost {
  rooms: [number, number][][];
  walls: [number, number][][];
}

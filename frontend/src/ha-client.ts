import type {
  AreaMeta,
  ExportSnapshot,
  FloorLayout,
  FloorMeta,
  HomeAssistant,
  MatterNetworkTopology,
  Opening,
  OpeningType,
  Pin,
  PlaceableEntity,
  ContentBounds,
  PropertyLayout,
  PropertyPlacement,
  Room,
  Settings,
  Wall,
  WifiMesh,
  ZigbeeMesh,
  VersionInfo,
  BluetoothAdvertisementEvent,
} from "./types";
import { DEFAULT_WALL_MATERIAL, wallMaterial } from "./canvas/materials";
import { cameraProxyPath } from "./background-file";

/** Thin wrapper over the five spatial_context/* WebSocket commands + core's image upload API. */
export class HaClient {
  constructor(private hass: HomeAssistant) {}

  async listFloors(): Promise<FloorMeta[]> {
    const result = await this.hass.connection.sendMessagePromise<{
      floors: FloorMeta[];
    }>({
      type: "spatial_context/list_floors",
    });
    return result.floors;
  }

  async getLayout(floorId: string): Promise<FloorLayout> {
    return this.hass.connection.sendMessagePromise<FloorLayout>({
      type: "spatial_context/get_layout",
      floor_id: floorId,
    });
  }

  async saveLayout(
    floorId: string,
    layout: FloorLayout,
  ): Promise<{ success: boolean }> {
    return this.hass.connection.sendMessagePromise({
      type: "spatial_context/save_layout",
      floor_id: floorId,
      background_image_id: layout.background_image_id,
      background_opacity: layout.background_opacity,
      background_offset_x: layout.background_offset_x,
      background_offset_y: layout.background_offset_y,
      background_scale: layout.background_scale,
      ...(layout.background_rotation_deg !== undefined
        ? { background_rotation_deg: layout.background_rotation_deg }
        : {}),
      ...(layout.background_from_camera !== undefined
        ? { background_from_camera: layout.background_from_camera }
        : {}),
      building_id: layout.building_id,
      view_box: layout.view_box,
      rooms: layout.rooms,
      pins: layout.pins,
      walls: layout.walls,
      openings: layout.openings,
      scale: layout.scale,
    });
  }

  /** Tags a floor as sharing a building/coordinate-system with another
   * (see Align Floors, panel.ts's _onAlignApply) without a full layout
   * save — the floor being viewed may have other unsaved edits pending
   * that this must not also persist as a side effect. */
  async setBuildingId(
    floorId: string,
    buildingId: string | null,
  ): Promise<{ success: boolean }> {
    return this.hass.connection.sendMessagePromise({
      type: "spatial_context/set_building_id",
      floor_id: floorId,
      building_id: buildingId,
    });
  }

  async getPropertyLayout(): Promise<PropertyLayout> {
    return this.hass.connection.sendMessagePromise<PropertyLayout>({
      type: "spatial_context/get_property_layout",
    });
  }

  async savePropertyLayout(
    layout: PropertyLayout,
  ): Promise<{ success: boolean }> {
    return this.hass.connection.sendMessagePromise({
      type: "spatial_context/save_property_layout",
      background_image_id: layout.background_image_id,
      background_opacity: layout.background_opacity,
      background_offset_x: layout.background_offset_x,
      background_offset_y: layout.background_offset_y,
      background_scale: layout.background_scale,
      view_box: layout.view_box,
      placements: layout.placements,
      pins: layout.pins,
      // Only once the backend has reported the field (it's strict about
      // unknown keys, and an HA not yet restarted onto it would reject the
      // whole save).
      ...(layout.map_background !== undefined
        ? { map_background: layout.map_background }
        : {}),
    });
  }

  async getSettings(): Promise<Settings> {
    return this.hass.connection.sendMessagePromise<Settings>({
      type: "spatial_context/get_settings",
    });
  }

  async saveSettings(settings: Settings): Promise<{ success: boolean }> {
    return this.hass.connection.sendMessagePromise({
      type: "spatial_context/save_settings",
      unit_system: settings.unit_system,
      zigbee_timeout_seconds: settings.zigbee_timeout_seconds,
      ...(settings.zigbee_base_topics !== undefined
        ? { zigbee_base_topics: settings.zigbee_base_topics }
        : {}),
      floor_order: settings.floor_order,
      zigbee_coordinator_device_id: settings.zigbee_coordinator_device_id,
      thread_border_router_device_id: settings.thread_border_router_device_id,
      auto_save: settings.auto_save,
      debug_logging: settings.debug_logging,
      llm_api_enabled: settings.llm_api_enabled,
      camera_background_enabled: settings.camera_background_enabled,
      ...(settings.open_view !== undefined
        ? { open_view: settings.open_view }
        : {}),
      ...(settings.weak_link_threshold_db !== undefined
        ? { weak_link_threshold_db: settings.weak_link_threshold_db }
        : {}),
      ...(settings.hidden_device_ids !== undefined
        ? { hidden_device_ids: settings.hidden_device_ids }
        : {}),
    });
  }

  async getVersionInfo(): Promise<VersionInfo> {
    return this.hass.connection.sendMessagePromise<VersionInfo>({
      type: "spatial_context/version",
    });
  }

  async sendDebugLog(entries: Record<string, unknown>[]): Promise<void> {
    await this.hass.connection.sendMessagePromise({
      type: "spatial_context/debug_log",
      entries,
    });
  }

  async getDebugReport(): Promise<Record<string, unknown>> {
    return this.hass.connection.sendMessagePromise<Record<string, unknown>>({
      type: "spatial_context/debug_report",
    });
  }

  async listAreas(): Promise<AreaMeta[]> {
    const result = await this.hass.connection.sendMessagePromise<{
      areas: AreaMeta[];
    }>({
      type: "spatial_context/list_areas",
    });
    return result.areas;
  }

  async listPlaceableEntities(): Promise<PlaceableEntity[]> {
    const result = await this.hass.connection.sendMessagePromise<{
      entities: PlaceableEntity[];
    }>({ type: "spatial_context/list_placeable_entities" });
    return result.entities;
  }

  async exportSnapshot(): Promise<ExportSnapshot> {
    return this.hass.connection.sendMessagePromise<ExportSnapshot>({
      type: "spatial_context/export_snapshot",
    });
  }

  /** `forceRefresh: false` (the default) serves the backend's cache
   * instantly when one exists; only an explicit "Refresh Mesh" click (or
   * no cache existing yet) should pass `true`, since a real scan can take
   * 1-2+ minutes on a large mesh. */
  async getZigbeeMesh(forceRefresh = false): Promise<ZigbeeMesh> {
    return this.hass.connection.sendMessagePromise<ZigbeeMesh>({
      type: "spatial_context/get_zigbee_mesh",
      force_refresh: forceRefresh,
    });
  }

  /** The backend's cached scan, or null — never triggers a scan, so it's
   * safe to call the moment the Zigbee layer is picked. */
  async getCachedZigbeeMesh(): Promise<ZigbeeMesh | null> {
    return this.hass.connection.sendMessagePromise<ZigbeeMesh | null>({
      type: "spatial_context/get_zigbee_mesh",
      cache_only: true,
    });
  }

  /** Best-effort — empty link list if no integration exposes `ap_mac`. */
  async getWifiMesh(): Promise<WifiMesh> {
    return this.hass.connection.sendMessagePromise<WifiMesh>({
      type: "spatial_context/get_wifi_mesh",
    });
  }

  /** HA core's own command (powers Settings → Matter → "Show map"), not
   * anything of ours. Live push, not a one-shot fetch — returns the
   * unsubscribe function, which the caller must invoke on teardown. */
  async subscribeMatterTopology(
    callback: (topology: MatterNetworkTopology) => void,
  ): Promise<() => void> {
    return this.hass.connection.subscribeMessage<MatterNetworkTopology>(
      callback,
      {
        type: "matter/subscribe_network_topology",
      },
    );
  }

  /** HA core's own advertisement stream (what Settings → Bluetooth →
   * Visualization uses) — admin-only on HA's side (#4). */
  async subscribeBluetoothAdvertisements(
    callback: (event: BluetoothAdvertisementEvent) => void,
  ): Promise<() => void> {
    return this.hass.connection.subscribeMessage<BluetoothAdvertisementEvent>(
      callback,
      { type: "bluetooth/subscribe_advertisements" },
    );
  }

  /** Bluetooth address → device candidates (see bluetooth_mesh.py). */
  async getBluetoothDevices(): Promise<{ devices: Record<string, string[]> }> {
    return this.hass.connection.sendMessagePromise({
      type: "spatial_context/get_bluetooth_devices",
    });
  }

  /** A camera entity's current still image (HA core's camera proxy) — a
   * robot vacuum's map camera makes a ready-made floor background. */
  async fetchCameraSnapshot(entityId: string): Promise<Blob> {
    const response = await this.hass.fetchWithAuth(cameraProxyPath(entityId));
    if (!response.ok) {
      throw new Error(`${response.status} ${response.statusText}`);
    }
    return response.blob();
  }

  /** Uploads via HA core's built-in image_upload component, returns the new image id. */
  async uploadBackgroundImage(file: File): Promise<string> {
    const formData = new FormData();
    formData.append("file", file);
    const response = await this.hass.fetchWithAuth("/api/image/upload", {
      method: "POST",
      body: formData,
    });
    if (!response.ok) {
      throw new Error(
        `Image upload failed: ${response.status} ${response.statusText}`,
      );
    }
    const data = (await response.json()) as { id: string };
    return data.id;
  }
}

export function backgroundImageUrl(imageId: string | null): string | null {
  return imageId ? `/api/image/serve/${imageId}/original` : null;
}

/** A pin/room/wall/etc.'s unique id. `crypto.randomUUID()` is the obvious
 * choice, but the spec restricts it to secure contexts (HTTPS) — plenty of
 * HA installs are reached over plain HTTP on the LAN, where it's simply
 * not a function at all. Confirmed live: this broke wall/room/device
 * creation entirely for real users on plain HTTP (GitHub issues #8 and
 * #9) — every add silently threw inside newId() before the new
 * room/wall/pin ever reached state, so it looked like the drawing just
 * vanished. `crypto.getRandomValues()` has no such secure-context
 * restriction, so build a standard UUID v4 from that instead when native
 * randomUUID() isn't available; a non-crypto Math.random() fallback
 * covers the (effectively never happens) case where crypto itself is
 * entirely absent — these ids only need to be unique within one floor's
 * layout, never security-sensitive. */
export function newId(prefix: string): string {
  return `${prefix}-${uuidV4()}`;
}

function uuidV4(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6]! & 0x0f) | 0x40; // version 4
    bytes[8] = (bytes[8]! & 0x3f) | 0x80; // variant 10
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join(
      "",
    );
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}

export function emptyPin(
  deviceId: string | null,
  x: number,
  y: number,
  roomId: string | null,
): Pin {
  return {
    id: newId("pin"),
    device_id: deviceId,
    x,
    y,
    room_id: roomId,
    icon_override: null,
    label_override: null,
    height_m: null,
  };
}

export function newRoom(
  name: string,
  points: [number, number][],
  areaId: string | null,
): Room {
  return { id: newId("room"), name, area_id: areaId, points };
}

export function newWall(
  points: [number, number][],
  material = DEFAULT_WALL_MATERIAL,
): Wall {
  return {
    id: newId("wall"),
    material,
    thickness_cm: wallMaterial(material).defaultThicknessCm,
    points,
  };
}

export function newOpening(
  wallId: string,
  type: OpeningType,
  x: number,
  y: number,
  width: number,
): Opening {
  return { id: newId("opening"), wallId, type, x, y, width };
}

/** New placements are sized to this on their longer side, with the other
 * side derived from `aspectRatio` — the actual on-screen starting size is
 * cosmetic, since the user resizes it into place; what matters is starting
 * proportional to the real building rather than an arbitrary rectangle. */
const NEW_PLACEMENT_LONG_SIDE = 220;

export function newPlacement(
  floorId: string,
  buildingId: string | null,
  x: number,
  y: number,
  aspectRatio: number,
  sourceBounds: ContentBounds | null,
  longSide: number = NEW_PLACEMENT_LONG_SIDE,
): PropertyPlacement {
  const width = aspectRatio >= 1 ? longSide : longSide * aspectRatio;
  const height = aspectRatio >= 1 ? longSide / aspectRatio : longSide;
  return {
    id: newId("placement"),
    building_id: buildingId,
    floor_id: floorId,
    label_override: null,
    x,
    y,
    width,
    height,
    rotation_deg: 0,
    aspect_ratio: aspectRatio,
    source_bounds: sourceBounds,
  };
}

export function emptySettings(): Settings {
  return {
    unit_system: "metric",
    zigbee_timeout_seconds: 180,
    zigbee_base_topics: ["zigbee2mqtt"],
    floor_order: "top_down",
    zigbee_coordinator_device_id: null,
    thread_border_router_device_id: null,
    auto_save: true,
    debug_logging: false,
    llm_api_enabled: false,
    camera_background_enabled: false,
  };
}

export function emptyPropertyLayout(): PropertyLayout {
  return {
    background_image_id: null,
    background_opacity: 0.85,
    background_offset_x: 0,
    background_offset_y: 0,
    background_scale: 1,
    view_box: null,
    placements: [],
    pins: [],
  };
}

export function emptyFloorLayout(): FloorLayout {
  return {
    background_image_id: null,
    background_opacity: 0.5,
    background_offset_x: 0,
    background_offset_y: 0,
    background_scale: 1,
    building_id: null,
    view_box: null,
    rooms: [],
    pins: [],
    walls: [],
    openings: [],
    scale: null,
  };
}

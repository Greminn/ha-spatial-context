"""Export data helpers for Spatial Context."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from homeassistant.core import HomeAssistant

from . import registry_snapshot
from .room_names import room_display_name
from .storage import (
    async_get_all_layouts,
    async_get_floor_layout,
    async_get_property_layout,
    is_point,
    live_layouts,
    live_placements,
    meters_per_unit,
    property_meters_per_unit,
)

# Mirrors frontend/src/canvas/materials.ts — keep both in sync if this list
# changes. attenuation_db_per_cm is an approximate 2.4GHz RF signal loss
# *per centimetre* of that material — a wall's total attenuation is that
# rate times its actual thickness_cm (see _wall_attenuation_db), not a
# single flat number, since a thicker wall of the same material blocks
# more. default_thickness_cm is only the fallback for a wall saved before
# thickness_cm existed at all.
_WALL_MATERIALS = {
    "timber_frame": {
        "label": "Timber framed (drywall)",
        "attenuation_db_per_cm": 0.3,
        "default_thickness_cm": 10,
    },
    "brick_veneer": {
        "label": "Brick veneer",
        "attenuation_db_per_cm": 0.55,
        "default_thickness_cm": 11,
    },
    "solid_brick": {
        "label": "Solid fired brick (plastered)",
        "attenuation_db_per_cm": 0.55,
        "default_thickness_cm": 45,
    },
    "concrete_block": {
        "label": "Concrete / block",
        "attenuation_db_per_cm": 0.6,
        "default_thickness_cm": 20,
    },
    "aerated_concrete_block": {
        "label": "Aerated/foam concrete block (plastered)",
        "attenuation_db_per_cm": 0.37,
        "default_thickness_cm": 13,
    },
    "ceramic_poroton_block": {
        "label": "Ceramic / Poroton block",
        "attenuation_db_per_cm": 0.42,
        "default_thickness_cm": 25,
    },
    "glass": {
        "label": "Glass",
        "attenuation_db_per_cm": 2,
        "default_thickness_cm": 1,
    },
    "steel_frame": {
        "label": "Steel frame",
        "attenuation_db_per_cm": 1,
        "default_thickness_cm": 10,
    },
}
_DEFAULT_WALL_MATERIAL = "timber_frame"


def _wall_thickness_cm(wall: dict) -> float:
    """A wall's effective thickness — its own stored value, or its
    material's default when missing (a wall saved before thickness_cm
    existed)."""
    material = _WALL_MATERIALS.get(
        wall.get("material", _DEFAULT_WALL_MATERIAL),
        _WALL_MATERIALS[_DEFAULT_WALL_MATERIAL],
    )
    return wall.get("thickness_cm") or material["default_thickness_cm"]


def _wall_attenuation_db(wall: dict) -> float:
    material = _WALL_MATERIALS.get(
        wall.get("material", _DEFAULT_WALL_MATERIAL),
        _WALL_MATERIALS[_DEFAULT_WALL_MATERIAL],
    )
    return material["attenuation_db_per_cm"] * _wall_thickness_cm(wall)


def _wall_points(wall: dict) -> list:
    """A wall's stored points, skipping any malformed one (a layout saved
    before saves were validated) rather than failing the whole export."""
    return [p for p in wall.get("points") or [] if is_point(p)]


async def async_get_map_data(hass: HomeAssistant) -> dict[str, Any]:
    """Denormalized export: floors -> rooms -> devices, plus outdoor
    devices placed on the Property tab.

    Every device carries both its raw stored x/y and, when the floor has
    been calibrated (see `scale`/`meters_per_unit`), real-world x_m/y_m and
    height_m — enough for a consumer to compute actual distances between
    devices without needing to know anything about the editor's internal
    coordinate space.
    """
    floors_meta = await registry_snapshot.async_list_floors(hass)
    placeable_entities = await registry_snapshot.async_list_placeable_entities(hass)
    area_names = {
        area["area_id"]: area["name"]
        for area in registry_snapshot.async_list_areas(hass)
    }

    exported_floors = []
    for floor_meta in floors_meta:
        layout = await async_get_floor_layout(hass, floor_meta["floor_id"])
        floor_mpu = meters_per_unit(layout.get("scale"))

        rooms_by_id = {room["id"]: room for room in layout["rooms"]}
        room_devices: dict[str | None, list[dict]] = {
            room_id: [] for room_id in rooms_by_id
        }
        room_devices[None] = []

        for pin in layout.get("pins", []):
            device = _export_device(pin, placeable_entities, floor_mpu)
            # A room_id whose room has since been deleted counts as no room,
            # so the device still shows up (under "Unassigned").
            room_id = pin.get("room_id")
            room_devices[room_id if room_id in rooms_by_id else None].append(device)

        exported_rooms = [
            {
                "id": room["id"],
                "name": room_display_name(
                    room.get("name"), room.get("area_id"), area_names
                ),
                "devices": room_devices.get(room["id"], []),
            }
            for room in layout.get("rooms", [])
        ]
        unplaced = room_devices.get(None, [])
        if unplaced:
            exported_rooms.append({"id": None, "name": "Unassigned", "devices": unplaced})

        openings_by_wall: dict[str, list[dict]] = {}
        for opening in layout.get("openings", []):
            openings_by_wall.setdefault(opening["wallId"], []).append(
                {
                    "type": opening["type"],
                    "x": opening["x"],
                    "y": opening["y"],
                    "width": opening["width"],
                    "x_m": opening["x"] * floor_mpu if floor_mpu else None,
                    "y_m": opening["y"] * floor_mpu if floor_mpu else None,
                    "width_m": opening["width"] * floor_mpu if floor_mpu else None,
                }
            )

        exported_walls = [
            {
                "id": wall["id"],
                "material": wall.get("material", _DEFAULT_WALL_MATERIAL),
                "material_label": _WALL_MATERIALS.get(
                    wall.get("material", _DEFAULT_WALL_MATERIAL),
                    _WALL_MATERIALS[_DEFAULT_WALL_MATERIAL],
                )["label"],
                "thickness_cm": _wall_thickness_cm(wall),
                "attenuation_db": _wall_attenuation_db(wall),
                "points": _wall_points(wall),
                "points_m": (
                    [[px * floor_mpu, py * floor_mpu] for px, py in _wall_points(wall)]
                    if floor_mpu
                    else None
                ),
                "openings": openings_by_wall.get(wall["id"], []),
            }
            for wall in layout.get("walls", [])
        ]

        exported_floors.append(
            {
                "floor_id": floor_meta["floor_id"],
                "name": floor_meta["name"],
                "meters_per_unit": floor_mpu,
                "rooms": exported_rooms,
                "walls": exported_walls,
            }
        )

    # Placed on the Property tab's site photo rather than any floor (garden
    # lights, say). x/y are site-photo units; x_m/y_m come from the scale
    # of a placed, calibrated building (see property_meters_per_unit).
    property_layout = await async_get_property_layout(hass)
    floors = live_layouts(
        await async_get_all_layouts(hass), {f["floor_id"] for f in floors_meta}
    )
    property_mpu = property_meters_per_unit(
        floors, live_placements(floors, property_layout.get("placements", []))
    )
    outdoor_devices = [
        _export_device(pin, placeable_entities, property_mpu)
        for pin in property_layout.get("pins", [])
    ]

    return {
        "exported_at": datetime.now(timezone.utc).isoformat(),
        "floors": exported_floors,
        "property_meters_per_unit": property_mpu,
        "outdoor_devices": outdoor_devices,
    }


def _export_device(
    pin: dict[str, Any],
    placeable_entities: list[dict[str, Any]],
    meters_per_unit: float | None,
) -> dict[str, Any]:
    """One placed device for the export.

    The export is explicitly AI-agent-facing context (unlike the UI, which
    a human uses and which never surfaces entity_id at all — see types.ts's
    Pin doc comment) — so entity_id/domain are still worth including here,
    derived fresh from device_id via the same automatic ranking the UI's
    icon uses, rather than a stored choice.
    """
    device_id = pin.get("device_id")
    entity = registry_snapshot.pick_display_entity(device_id, placeable_entities)
    device = {
        "device_id": device_id,
        "entity_id": entity["entity_id"] if entity else None,
        "name": pin.get("label_override")
        or (entity["name"] if entity else "Unknown device"),
        "domain": entity["domain"] if entity else None,
        "device_class": entity["device_class"] if entity else None,
        "area_name": entity["area_name"] if entity else None,
        "x": pin["x"],
        "y": pin["y"],
        "x_m": pin["x"] * meters_per_unit if meters_per_unit else None,
        "y_m": pin["y"] * meters_per_unit if meters_per_unit else None,
        "height_m": pin.get("height_m"),
    }
    # Bulk-placed somewhere in its room and not confirmed yet: the room is
    # right, the exact point is not. Only present when true.
    if pin.get("approximate"):
        device["approximate"] = True
    return device


class MapFilterError(ValueError):
    """A floor or room name that matches nothing; the message lists what exists."""


def _names(items: list[str]) -> str:
    return ", ".join(f'"{item}"' for item in items) or "none"


def filter_map_data(
    data: dict[str, Any], floor: str | None = None, room: str | None = None
) -> dict[str, Any]:
    """Narrow a `get_map` result to one floor and/or one room.

    Names match without regard to case; a floor also matches its id. With no
    filter the map comes back unchanged. A filtered map drops the outdoor
    devices (they belong to no floor), keeps the floor's walls so the room has
    its surroundings, and says what it was filtered by.
    """
    floor = (floor or "").strip() or None
    room = (room or "").strip() or None
    if floor is None and room is None:
        return data

    floors = data["floors"]
    if floor is not None:
        wanted = floor.casefold()
        floors = [
            f
            for f in floors
            if f["name"].casefold() == wanted or str(f["floor_id"]).casefold() == wanted
        ]
        if not floors:
            raise MapFilterError(
                f'No floor named "{floor}". Floors: '
                + _names([f["name"] for f in data["floors"]])
            )

    if room is not None:
        wanted = room.casefold()
        narrowed = []
        for f in floors:
            rooms = [r for r in f["rooms"] if r["name"].casefold() == wanted]
            if rooms:
                narrowed.append({**f, "rooms": rooms})
        if not narrowed:
            raise MapFilterError(
                f'No room named "{room}". Rooms: '
                + _names([r["name"] for f in floors for r in f["rooms"]])
            )
        floors = narrowed

    return {
        "exported_at": data["exported_at"],
        "filtered_by": {"floor": floor, "room": room},
        "floors": floors,
        "property_meters_per_unit": data["property_meters_per_unit"],
    }

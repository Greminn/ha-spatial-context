---
title: Using the Panel
---

# Using the Panel

The panel has a header with the floor tabs, a controls row with the tools, and a canvas. It is for administrators only.

![The panel: header with the floor tabs, the controls row with the tools, and the canvas with its scale bar and zoom controls](/screenshots/screenshot-panel-v2.jpeg)

## Header

The floor tabs and the **Property** tab are in the middle. On the right are the Connectivity Map button, **Settings** and the **⋮** menu.

<div class="first-column-nowrap">

| ⋮ Menu Item | Action |
|---|---|
| **Create Rooms for This Floor's Areas** | Adds a placeholder room for each area on the floor that has none, named after the area and sized by its device count. Drag each onto its real outline. |
| **Generate Walls from Room Outlines** | Draws walls along the room edges: brick veneer on the outside and timber framed where two rooms meet. Edges that already have a wall are skipped. |
| **Getting Started Guide** | Opens [Your First Floor Plan](/guide/first-floor-plan) in a new tab. |
| **Export JSON** | Downloads the layout as [map data](/ai/map-data). |
| **Download Debug Report** | Downloads versions, settings, layout counts and the recent debug log. |
| **Reset Floor** | Asks what to clear on the open floor: rooms, walls, doors and windows, placed devices and the background image. |

</div>

## Controls Row

| Part | Contents |
|---|---|
| Left | The tools. |
| Middle | Hints and options for the active tool, such as the **Snap** menu. |
| Right | **Background**, undo, redo and save. |

## Tools

<div class="first-column-nowrap">

| Tool | Action |
|---|---|
| **Select** | Selects a room, wall, door, window or device. Handles reshape it. A device is dragged to move it. Dragging inside a selected room moves the room with its devices. |
| **Pan** | Moves the view only. A trackpad's two-finger scroll also pans in every mode. A mouse wheel zooms, and so does **Ctrl**+scroll. |
| **Trace Room** | Click inside walls that fully enclose a space to fill it as a room. Otherwise, or with **Shift** held or near a wall, click each corner, then click near the start to close the outline. Clicking inside a matching room selects it. |
| **Trace Wall** | Click along the wall. **Finish Wall** or **Enter** ends an open run. Clicking the start closes a loop. |
| **Add Door**, **Add Window** | Click a point on a traced wall. |
| **Set Scale** | Click two points a known distance apart and enter the distance. Can be repeated at any time. |
| **Place Device** | Opens the device picker. See [Placing Devices](/guide/placing-devices). |
| **Align Floors** | Overlays another floor to line the two up, then applies the transform. |

</div>

![Tracing a wall: the hint, the Snap menu, and the Finish wall and Cancel buttons in the controls row, and a guide line where the next point lines up](/screenshots/tracing-v3.jpeg)

New points snap to nearby walls and room edges and line up with the previous point. The **Snap** menu sets the target: all, walls only, rooms only, or off. **Shift** places one point without snapping.

::: warning
Applying an alignment rewrites every room, wall, opening and device position on the aligned floor, and cannot be undone. The panel asks before applying.
:::

## Backgrounds

The **Background** menu uploads a PNG, JPEG, GIF, SVG or PDF floor plan. Only the first page of a PDF is used.

| Item | Action |
|---|---|
| **Use a Camera Image** | Takes the current picture of a camera entity, such as a robot vacuum's map. It is copied once and does not update. The first use asks permission to list the cameras. |
| **Rotation** | Turns the image in quarter turns or with the slider. **Straighten** resets it. |
| **Plan Background** | **Auto**, **White** or **None**: what sits behind the image. Saved in this browser only. |

## Info Cards

Selecting an item on the plan opens an info card on the left.

| Selection | Settings |
|---|---|
| Room | Home Assistant area (including areas on no floor), name (a room linked to an area shows the area's name and follows it when the area is renamed; type a name to override it, then clear the box or choose **Use area name** to follow the area again), corners, label position, visibility, colour, **Fill Opacity** and **Border Opacity**. |
| Device | Label, icon (any Material Design icon), mounting height, and its network links while a layer is on. |
| Wall | Material, thickness and corners. |
| Door or Window | Width. |
| Connectivity Link | Both ends and the signal quality. A link to another floor can jump to that floor. |
| Devices on One Spot | Choose which device to select, move one out of the spot, or remove one from the spot. A device opened from this list has a **Back to Group** arrow. |

![A room's info card: its area and name, then its colour and opacity](/screenshots/room-card-v3.jpeg)

Where rooms overlap, a click selects the room drawn on top.

## Phones

The info card spans the width and folds down to a header with the chevron at its top right. The controls row scrolls sideways. The device picker opens as a sheet.

<img src="/screenshots/screenshot-mobile-v2.jpeg" alt="The panel on a phone, with the Zigbee layer on" width="320">

## Language

The panel follows the language of the Home Assistant user profile. English and German are included. The German translation is machine-drafted and has not been reviewed by a native speaker. Corrections are welcome as an issue or a pull request against `frontend/src/translations/de.json`. Untranslated strings fall back to English.

## Keyboard

| Key | Action |
|---|---|
| **Esc** | Cancels the current trace or armed placement. During a drag, puts the item back. |
| **Ctrl/Cmd+Z**, **Ctrl/Cmd+Shift+Z** (or **Ctrl+Y**) | Undo and redo for the open floor and the Property tab. A drag is one step. |
| **Backspace** or **Ctrl/Cmd+Z** while tracing | Removes the last point. |
| **Delete**, **Backspace** | Deletes the selection, after asking. |
| **Enter** | Finishes a wall trace. |
| **Shift** | Places or drags a point without snapping. |

Shortcuts do not fire while a field has focus.

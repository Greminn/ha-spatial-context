---
title: Placing Devices
---

# Placing Devices

**Place Device** puts a Home Assistant device on the plan at a position and mounting height.

![The device picker open beside the floor plan, with the placed filter and the buttons on a placed device](/screenshots/screenshot-mesh-picker-v3.jpeg)

1. Select **Place Device**. The picker opens beside the plan, or as a sheet on a phone.
2. Search, or filter by floor and area. The third filter shows all devices, only those not placed yet, only those already placed, those with approximate positions, or hidden devices. In a home with one floor, the list starts on **All Floors**.
3. Select a device to arm it, then click the plan.

A device is placed in one location only: one floor, or outdoors. A device placed elsewhere is greyed out in the picker with its location, and has to be removed there first.

A device already placed on the plan you are viewing is marked in the picker, with two buttons. **Show on plan** selects its pin, and **Remove from plan** removes it after asking.

| Action | How |
|---|---|
| Stack devices on one spot | Click an existing pin while placing. |
| Choose among stacked devices | Select the spot, then pick from its info card. |
| Set label, icon and mounting height | Select the device and use its info card. |
| Clear placed devices | **⋮** in the picker. Choose the selected area, this floor, this building or everywhere. |
| Hide a device from the list | The eye button on its row. The **Hidden Devices** filter brings it back. |
| Place one device after another | Turn on **Keep Placing**. The next unplaced device is picked after each pin. |

Mounting height is included in the [map data](/ai/map-data).

## Bulk Place by Area

The **⋮** menu in the picker can place every unplaced device of the chosen area, or of every area linked to a room on the floor, inside its room. A room has to be linked to the area first.

These pins are dashed and see-through, and marked `approximate` in the [map data](/ai/map-data). Drag each to where the device really is, or choose **Confirm Position** on its card.

Devices outside every building are placed on the [Property tab](/guide/property-tab#outdoor-devices).

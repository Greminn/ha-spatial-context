---
title: Settings
---

# Settings

**Spatial Context Settings** is a page opened with the cog in the header. Settings are shared by everyone who uses the panel and apply immediately.

![The top of the Settings page: Editing and Zigbee Mesh](/screenshots/settings-v4-top.jpeg)

![The middle of the Settings page: Matter and Thread, Backgrounds and AI Assistants](/screenshots/settings-v4-middle.jpeg)

![The bottom of the Settings page: Troubleshooting and About, with the Home Assistant version](/screenshots/settings-v4-about.jpeg)

| Section | Setting | Effect |
|---|---|---|
| Editing | **Auto-Save Changes** | On by default. Saves a few seconds after each change. Switching floors saves first, and leaving with unsaved changes asks. |
| Editing | **Units** | **Metric** or **Imperial**, for every real-world measurement. |
| Editing | **Floor Tab Order** | **Top First** (as on Home Assistant's Areas page) or **Ground First**. Display only. |
| Editing | **Opening a View** | **Saved View** (default) or **Fit to Screen**, for every floor and the Property tab. Saved views are not changed. |
| Zigbee Mesh | **Coordinator** | The device placed for the Zigbee radio, when it is not the default (the coordinator, or the Zigbee2MQTT Bridge). By default the coordinator's links attach to the Bridge device. Needed when the radio is its own device, such as an SLZB-06 adapter. |
| Zigbee Mesh | **Scan Timeout** | 30 to 600 seconds, default 180. Raise it if **Load Mesh** times out on a large mesh. |
| Zigbee Mesh | **Zigbee2MQTT Base Topics** | One base topic per Zigbee2MQTT instance, separated by commas, up to eight. The default is `zigbee2mqtt`. |
| Zigbee Mesh | **Flag Weak Links** | How many dB weaker than the walls predict a link can read before it gets a warning triangle. Default 25. 0 turns it off. |
| Matter and Thread | **Border Router** | The device placed for the Thread border router, so its links are drawn. Place it on the plan first, then choose it here. The OpenThread Border Router app and Home Assistant Yellow, Green, SkyConnect and ZBT-2 can be placed. One border router is supported, so with several the links are drawn to the one chosen. |
| Backgrounds | **Pick a Background from a Camera** | Off until allowed. Lets **Background → Use a Camera Image** list the camera entities. |
| AI Assistants | **Let AI Assistants Read the Map** | Off by default. Adds the read-only `GetSpatialMap` tool. See [Using the Map with AI](/ai/using-ai#the-getspatialmap-tool). |
| Troubleshooting | **Debug Logging** | Off by default. Writes `spatial_context_debug.log` to the configuration folder. See [Reporting a Problem](/advanced/reporting-a-problem). |
| About | Version, release notes, documentation, issue tracker, repository, licence, support | Links, the installed version and the Home Assistant version. **Support the Project** opens the Buy Me a Coffee page. |

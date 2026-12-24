# Playtest notebook

## Perigee Lane · 85dc8ee · previous build

ChatGPT ran Chromium with software rendering, controlled simulation steps and position shortcuts. These observations are from an earlier build. They do not measure phone performance or establish the current state of Meridian Towers.

### Bench beside Saturnino’s

During ten simulated minutes, the world recorded 65 parcel deliveries and six shuttle stops. Mrs. Vandersloop and Gerald each came within five game units of Ham ten times. The log recorded 13 ambient lines, including three repeats of “Gerald. Drop the moon rock.” Counts across town differ from what a seated player can see. The default camera faced a broad section of diner wall.

On retest, compare two visits. Record what is actually visible, when a line repeats, whether neighbors pause or change destinations, and whether a player can see the street without adjusting the camera.

### Arcade prompt

1. Enter Saturnino’s and approach the arcade near Nino.
2. Wait several frames after the arcade prompt appears, then interact.
3. Repeat without moving, then leave and return.

Previously, targeting switched to Nino. The cabinet’s interaction vector changed from world coordinates to projected screen coordinates. Returning a cloned vector in a temporary browser test kept the arcade selected and produced the Meteor Dentist result.

At 1fefe83, [promptAt](src/game.ts) still calls `s.at().project(this.rig.cam)` and [thing](src/gameplay/story.ts) can return a shared vector. Retest before changing anything. A candidate fix is to project a copy. Check another static prop and a moving NPC after any change.

## Next review template

Record the commit, device, controls, location, actual behavior, expected behavior, reproduction steps and anything skipped. Mark source-only findings separately from observations in play.

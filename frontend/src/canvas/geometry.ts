import polylabel from "polylabel";
import type { Pin, Room } from "../types";

export function distance(
  ax: number,
  ay: number,
  bx: number,
  by: number,
): number {
  return Math.hypot(bx - ax, by - ay);
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Where a ray from (px, py) in direction (dx, dy) exits an axis-aligned
 * box, or null if it's already heading away from every edge (dx/dy both
 * zero, or the box is degenerate). Assumes (px, py) starts inside the box
 * — used to project a cross-floor mesh stub from a pin out to the edge of
 * the floor's traced content in a real compass bearing (see panel.ts's
 * `_projectStubTowardBuilding`). */
export function rayBoxExit(
  px: number,
  py: number,
  dx: number,
  dy: number,
  box: { minX: number; minY: number; maxX: number; maxY: number },
): { x: number; y: number } | null {
  const tx =
    dx > 0 ? (box.maxX - px) / dx : dx < 0 ? (box.minX - px) / dx : Infinity;
  const ty =
    dy > 0 ? (box.maxY - py) / dy : dy < 0 ? (box.minY - py) / dy : Infinity;
  const t = Math.min(tx, ty);
  if (!isFinite(t) || t <= 0) return null;
  return { x: px + dx * t, y: py + dy * t };
}

/** Even-odd ray casting point-in-polygon test. */
export function pointInPolygon(
  x: number,
  y: number,
  points: [number, number][],
): boolean {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const pi = points[i]!;
    const pj = points[j]!;
    const [xi, yi] = pi;
    const [xj, yj] = pj;
    const intersects =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;
    if (intersects) inside = !inside;
  }
  return inside;
}

/** First room (in list order) whose polygon contains the point, else null. */
export function findRoomForPoint(
  x: number,
  y: number,
  rooms: Room[],
): string | null {
  for (const room of rooms) {
    if (room.points.length >= 3 && pointInPolygon(x, y, room.points)) {
      return room.id;
    }
  }
  return null;
}

/** The room drawn on top at the point: rooms are painted in list order, so
 * the last one that contains it is the one the user sees and clicks. */
export function findTopRoomAt(
  x: number,
  y: number,
  rooms: Room[],
): Room | null {
  for (let i = rooms.length - 1; i >= 0; i--) {
    const room = rooms[i]!;
    if (room.points.length >= 3 && pointInPolygon(x, y, room.points)) {
      return room;
    }
  }
  return null;
}

/** Recomputes every pin's `room_id` against the current room geometry.
 * `room_id` is purely derived from where a pin sits, never a user choice
 * (there is no manual room picker anywhere in the UI) — so it must be
 * re-evaluated any time room polygons change (drawn, edited, deleted),
 * not just when the pin itself moves. Returns a new array only if at
 * least one pin's room actually changed, preserving referential equality
 * of unaffected pins and of the whole array when nothing changed. */
export function reassignPinRooms(rooms: Room[], pins: Pin[]): Pin[] {
  let changed = false;
  const next = pins.map((pin) => {
    const roomId = findRoomForPoint(pin.x, pin.y, rooms);
    if (roomId === pin.room_id) return pin;
    changed = true;
    return { ...pin, room_id: roomId };
  });
  return changed ? next : pins;
}

/** Where a room's name label goes by default: the point inside the room
 * farthest from any wall (Mapbox polylabel's "pole of inaccessibility"),
 * not the corner average — that lands in or on the inner corner of an L-
 * or U-shaped room (#33). Cached per points array, since it's asked for
 * on every render. */
const labelPointCache = new WeakMap<[number, number][], [number, number]>();

export function roomLabelPoint(points: [number, number][]): [number, number] {
  const cached = labelPointCache.get(points);
  if (cached) return cached;
  const point: [number, number] =
    points.length >= 3
      ? (() => {
          const [x, y] = polylabel([points], 1);
          return [x, y];
        })()
      : centroid(points);
  labelPointCache.set(points, point);
  return point;
}

export function centroid(points: [number, number][]): [number, number] {
  if (points.length === 0) return [0, 0];
  let sx = 0;
  let sy = 0;
  for (const [x, y] of points) {
    sx += x;
    sy += y;
  }
  return [sx / points.length, sy / points.length];
}

/** Shortest distance from point (px,py) to segment (ax,ay)-(bx,by). */
export function pointToSegmentDistance(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
): number {
  const dx = bx - ax;
  const dy = by - ay;
  const lengthSquared = dx * dx + dy * dy;
  if (lengthSquared === 0) return distance(px, py, ax, ay);
  let t = ((px - ax) * dx + (py - ay) * dy) / lengthSquared;
  t = clamp(t, 0, 1);
  return distance(px, py, ax + t * dx, ay + t * dy);
}

/** Shortest distance from a point to any segment of an open polyline. */
export function pointToPolylineDistance(
  px: number,
  py: number,
  points: [number, number][],
): number {
  let min = Infinity;
  for (let i = 0; i < points.length - 1; i++) {
    const [ax, ay] = points[i]!;
    const [bx, by] = points[i + 1]!;
    min = Math.min(min, pointToSegmentDistance(px, py, ax, ay, bx, by));
  }
  return min;
}

/** Edge midpoints of a closed ring (room polygon) — wraps last back to first. */
export function edgeMidpoints(points: [number, number][]): [number, number][] {
  const mids: [number, number][] = [];
  for (let i = 0; i < points.length; i++) {
    const a = points[i]!;
    const b = points[(i + 1) % points.length]!;
    mids.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
  }
  return mids;
}

/** Segment midpoints of an open polyline (wall) — no wraparound. */
export function openSegmentMidpoints(
  points: [number, number][],
): [number, number][] {
  const mids: [number, number][] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i]!;
    const b = points[i + 1]!;
    mids.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
  }
  return mids;
}

/** Closest point on an open polyline to (x,y), plus which segment it fell on. */
export function nearestPointOnPolyline(
  points: [number, number][],
  x: number,
  y: number,
): { point: [number, number]; segmentIndex: number } {
  let best: { point: [number, number]; segmentIndex: number; dist: number } = {
    point: points[0]!,
    segmentIndex: 0,
    dist: Infinity,
  };
  for (let i = 0; i < points.length - 1; i++) {
    const [ax, ay] = points[i]!;
    const [bx, by] = points[i + 1]!;
    const dx = bx - ax;
    const dy = by - ay;
    const lengthSquared = dx * dx + dy * dy;
    let t =
      lengthSquared === 0 ? 0 : ((x - ax) * dx + (y - ay) * dy) / lengthSquared;
    t = clamp(t, 0, 1);
    const point: [number, number] = [ax + t * dx, ay + t * dy];
    const d = distance(x, y, point[0], point[1]);
    if (d < best.dist) best = { point, segmentIndex: i, dist: d };
  }
  return { point: best.point, segmentIndex: best.segmentIndex };
}

/** Closest point on a closed ring (room polygon) to (x,y), including the
 * closing edge back to the first vertex — nearestPointOnPolyline doesn't
 * wrap, so this feeds it the ring with the first point appended. */
export function nearestPointOnClosedPolygon(
  points: [number, number][],
  x: number,
  y: number,
): { point: [number, number]; segmentIndex: number } {
  if (points.length === 0) return { point: [x, y], segmentIndex: 0 };
  return nearestPointOnPolyline([...points, points[0]!], x, y);
}

/**
 * If `candidate` is within `threshold` of being perfectly horizontal or
 * vertical relative to `anchor`, snap it onto that axis. Prefers whichever
 * axis it's closer to when within threshold of both (i.e. near `anchor`
 * itself). Returns `candidate` unchanged otherwise.
 */
export function snapToAxis(
  anchor: [number, number],
  candidate: [number, number],
  threshold: number,
): [number, number] {
  const [ax, ay] = anchor;
  const [cx, cy] = candidate;
  const dx = Math.abs(cx - ax);
  const dy = Math.abs(cy - ay);
  if (dx > threshold && dy > threshold) return candidate;
  return dx <= dy ? [ax, cy] : [cx, ay];
}

/** Where a horizontal or vertical guide line crosses `points`, nearest to
 * (x,y) and no further from it than `maxDist`. `guide` holds the locked
 * coordinate(s): `x` for a vertical line, `y` for a horizontal one. A ring
 * has to be passed with its first point repeated at the end. Null when
 * neither line crosses the path that close. */
export function guideCrossing(
  points: [number, number][],
  guide: { x: number | null; y: number | null },
  x: number,
  y: number,
  maxDist: number,
): [number, number] | null {
  let best: [number, number] | null = null;
  let bestDist = maxDist;
  for (const axis of [0, 1] as const) {
    const locked = axis === 0 ? guide.x : guide.y;
    if (locked === null) continue;
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i]!;
      const b = points[i + 1]!;
      const span = b[axis] - a[axis];
      // A segment running along the guide never crosses it.
      if (Math.abs(span) < 1e-9) continue;
      const t = (locked - a[axis]) / span;
      if (t < 0 || t > 1) continue;
      const other = axis === 0 ? 1 : 0;
      const along = a[other] + t * (b[other] - a[other]);
      const point: [number, number] =
        axis === 0 ? [locked, along] : [along, locked];
      const dist = distance(x, y, point[0], point[1]);
      if (dist <= bestDist) {
        best = point;
        bestDist = dist;
      }
    }
  }
  return best;
}

/** Unit direction vector of one segment of a polyline. */
export function segmentDirection(
  points: [number, number][],
  segmentIndex: number,
): [number, number] {
  const [ax, ay] = points[segmentIndex]!;
  const [bx, by] = points[segmentIndex + 1] ?? points[segmentIndex]!;
  const len = distance(ax, ay, bx, by) || 1;
  return [(bx - ax) / len, (by - ay) / len];
}

/** A door/window's two rendered endpoints (its crossing-line's ends) along
 * its wall's own local direction at that point — shared by
 * floorplan-canvas.ts's _openingEndpoints (which feeds it live-drag/edit
 * preview coordinates) and pin-tool.ts's findOpeningAt (which needs the
 * opening's real on-screen extent, not just its center point, to hit-test
 * clicks across its whole length rather than only a small radius around
 * its middle). Null when the wall has fewer than two points. */
export function openingEndpoints(
  x: number,
  y: number,
  width: number,
  wallPoints: [number, number][],
): [[number, number], [number, number]] | null {
  if (wallPoints.length < 2) return null;
  const { segmentIndex } = nearestPointOnPolyline(wallPoints, x, y);
  const [dx, dy] = segmentDirection(wallPoints, segmentIndex);
  const half = width / 2;
  return [
    [x - dx * half, y - dy * half],
    [x + dx * half, y + dy * half],
  ];
}

/** Drops focus from a control of *this panel* that last had it (shadow
 * DOM aware) — a click on the canvas should leave keyboard shortcuts to
 * the canvas, but an SVG can't take focus itself, so nothing else would
 * release it. Scoped to `within`'s own tree: focus elsewhere on the page
 * (HA's sidebar link, just after opening the panel) is left alone, since
 * blurring HA's own UI made it redraw. */
export function blurActiveElement(within: Node): void {
  const scope = within.getRootNode();
  let el: Element | null = document.activeElement;
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
  if (!(el instanceof HTMLElement)) return;
  // Walk out through shadow roots until reaching the panel's own root.
  let root: Node | null = el.getRootNode();
  while (root && root !== scope) {
    root = root instanceof ShadowRoot ? root.host.getRootNode() : null;
  }
  if (root === scope) el.blur();
}

/** True for a notched mouse wheel rather than a trackpad: notches report
 * `wheelDeltaY` in multiples of 120 with no horizontal component, while
 * trackpads send small varying deltas. A mouse wheel zooms the canvas (as on
 * HA's own map page); a trackpad's two-finger scroll keeps panning it.
 * Heuristic — an unusual mouse can still pan, and Ctrl+wheel always zooms. */
export function isMouseWheel(e: WheelEvent): boolean {
  if (e.deltaMode !== 0) return true;
  const notch = (e as WheelEvent & { wheelDeltaY?: number }).wheelDeltaY;
  return (
    e.deltaX === 0 && !!notch && Math.abs(notch) >= 120 && notch % 120 === 0
  );
}

function ringArea(points: [number, number][]): number {
  let sum = 0;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    sum += (points[j]![0] + points[i]![0]) * (points[j]![1] - points[i]![1]);
  }
  return Math.abs(sum) / 2;
}

/** An existing room that a traced region would only duplicate (#46): the
 * click lies inside it and its area is close to the region's, so it was
 * drawn by hand around the same space. Topmost match wins. */
export function roomDuplicatedBy(
  rooms: Room[],
  region: [number, number][],
  x: number,
  y: number,
): Room | null {
  const regionArea = ringArea(region);
  if (regionArea <= 0) return null;
  for (let i = rooms.length - 1; i >= 0; i--) {
    const room = rooms[i]!;
    if (room.points.length < 3 || !pointInPolygon(x, y, room.points)) continue;
    const area = ringArea(room.points);
    if (area <= 0) continue;
    if (Math.min(area, regionArea) / Math.max(area, regionArea) >= 0.7) {
      return room;
    }
  }
  return null;
}

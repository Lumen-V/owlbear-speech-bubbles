import OBR, {
  BoundingBox,
  Command,
  Curve,
  isCurve,
  isLight,
  isPath,
  isShape,
  isWall,
  Item,
  Light,
  Path,
  Shape,
  Vector2,
  Wall,
} from "@owlbear-rodeo/sdk";

interface WallSegment {
  a: Vector2;
  b: Vector2;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

interface ParsedFogShape {
  zIndex: number;
  visible: boolean;
  bounds: BoundingBox;
  contains: (pt: Vector2) => boolean;
}

interface ParsedLight {
  origin: Vector2;
  radiusSq: number;
  radius: number;
  outerAngle: number;
  rotationRad: number;
}

export interface FogVisibilityState {
  fogFilled: boolean;
  shapes: ParsedFogShape[];
  walls: WallSegment[];
  lights: ParsedLight[];
  boundsById: Map<string, BoundingBox>;
}

function localToWorld(item: Item, lx: number, ly: number): Vector2 {
  const sx = lx * item.scale.x;
  const sy = ly * item.scale.y;
  const rad = (item.rotation * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return {
    x: item.position.x + sx * cos - sy * sin,
    y: item.position.y + sx * sin + sy * cos,
  };
}

function worldToLocal(item: Item, wx: number, wy: number): Vector2 {
  const dx = wx - item.position.x;
  const dy = wy - item.position.y;
  const rad = (-item.rotation * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const rx = dx * cos - dy * sin;
  const ry = dx * sin + dy * cos;
  return {
    x: item.scale.x !== 0 ? rx / item.scale.x : rx,
    y: item.scale.y !== 0 ? ry / item.scale.y : ry,
  };
}

function pointInBox(pt: Vector2, box: BoundingBox): boolean {
  return (
    pt.x >= box.min.x &&
    pt.x <= box.max.x &&
    pt.y >= box.min.y &&
    pt.y <= box.max.y
  );
}

function computePolygonBounds(points: Vector2[]): BoundingBox {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of points) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  if (!Number.isFinite(minX)) {
    return {
      min: { x: 0, y: 0 },
      max: { x: 0, y: 0 },
      center: { x: 0, y: 0 },
      width: 0,
      height: 0,
    };
  }
  return {
    min: { x: minX, y: minY },
    max: { x: maxX, y: maxY },
    center: { x: (minX + maxX) / 2, y: (minY + maxY) / 2 },
    width: maxX - minX,
    height: maxY - minY,
  };
}

function countRayCrossings(pt: Vector2, ring: Vector2[]): number {
  let crossings = 0;
  const n = ring.length;
  if (n < 3) return 0;

  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = ring[i].x;
    const yi = ring[i].y;
    const xj = ring[j].x;
    const yj = ring[j].y;

    const intersects =
      yi > pt.y !== yj > pt.y &&
      pt.x < ((xj - xi) * (pt.y - yi)) / (yj - yi) + xi;
    if (intersects) crossings++;
  }
  return crossings;
}

function pointInRing(pt: Vector2, ring: Vector2[]): boolean {
  return countRayCrossings(pt, ring) % 2 === 1;
}

function isLeft(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  px: number,
  py: number
): number {
  return (bx - ax) * (py - ay) - (px - ax) * (by - ay);
}

function computeWindingNumber(pt: Vector2, ring: Vector2[]): number {
  let winding = 0;
  const n = ring.length;
  if (n < 3) return 0;

  for (let i = 0; i < n; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % n];
    if (a.y <= pt.y) {
      if (b.y > pt.y && isLeft(a.x, a.y, b.x, b.y, pt.x, pt.y) > 0) {
        winding++;
      }
    } else if (b.y <= pt.y && isLeft(a.x, a.y, b.x, b.y, pt.x, pt.y) < 0) {
      winding--;
    }
  }
  return winding;
}

function cross(o: Vector2, a: Vector2, b: Vector2): number {
  return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
}

function segmentsBlockRay(a: Vector2, b: Vector2, seg: WallSegment): boolean {
  const rMinX = a.x < b.x ? a.x : b.x;
  const rMaxX = a.x > b.x ? a.x : b.x;
  const rMinY = a.y < b.y ? a.y : b.y;
  const rMaxY = a.y > b.y ? a.y : b.y;
  if (
    rMaxX < seg.minX ||
    rMinX > seg.maxX ||
    rMaxY < seg.minY ||
    rMinY > seg.maxY
  ) {
    return false;
  }

  const d1 = cross(a, b, seg.a);
  const d2 = cross(a, b, seg.b);
  const d3 = cross(seg.a, seg.b, a);
  const d4 = cross(seg.a, seg.b, b);

  const eps = 1e-6;
  return (
    ((d1 > eps && d2 < -eps) || (d1 < -eps && d2 > eps)) &&
    ((d3 > eps && d4 < -eps) || (d3 < -eps && d4 > eps))
  );
}

function parseWallSegments(wall: Wall): WallSegment[] {
  const pts = wall.points.map((p) => localToWorld(wall, p.x, p.y));
  const segs: WallSegment[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    segs.push({
      a,
      b,
      minX: Math.min(a.x, b.x),
      maxX: Math.max(a.x, b.x),
      minY: Math.min(a.y, b.y),
      maxY: Math.max(a.y, b.y),
    });
  }
  return segs;
}

function parseShapeFog(
  shape: Shape,
  bounds: BoundingBox
): ParsedFogShape | null {
  const w = Math.abs(shape.width);
  const h = Math.abs(shape.height);
  if (w === 0 || h === 0) return null;

  const originWorld = localToWorld(shape, 0, 0);
  const topLeftCenterWorld = localToWorld(shape, shape.width / 2, shape.height / 2);
  const distOrigin = Math.hypot(
    bounds.center.x - originWorld.x,
    bounds.center.y - originWorld.y
  );
  const distTopLeftCenter = Math.hypot(
    bounds.center.x - topLeftCenterWorld.x,
    bounds.center.y - topLeftCenterWorld.y
  );
  const isCentered = distOrigin < distTopLeftCenter;

  const minX = isCentered ? -shape.width / 2 : 0;
  const minY = isCentered ? -shape.height / 2 : 0;
  const maxX = isCentered ? shape.width / 2 : shape.width;
  const maxY = isCentered ? shape.height / 2 : shape.height;
  const loX = Math.min(minX, maxX);
  const hiX = Math.max(minX, maxX);
  const loY = Math.min(minY, maxY);
  const hiY = Math.max(minY, maxY);
  const cx = (loX + hiX) / 2;
  const cy = (loY + hiY) / 2;
  const rx = (hiX - loX) / 2;
  const ry = (hiY - loY) / 2;

  let contains: (pt: Vector2) => boolean;

  if (shape.shapeType === "CIRCLE") {
    contains = (pt) => {
      const lp = worldToLocal(shape, pt.x, pt.y);
      const nx = (lp.x - cx) / rx;
      const ny = (lp.y - cy) / ry;
      return nx * nx + ny * ny <= 1;
    };
  } else if (shape.shapeType === "TRIANGLE") {
    const tri: Vector2[] = [
      { x: cx, y: loY },
      { x: hiX, y: hiY },
      { x: loX, y: hiY },
    ];
    contains = (pt) => pointInRing(worldToLocal(shape, pt.x, pt.y), tri);
  } else if (shape.shapeType === "HEXAGON") {
    const hex: Vector2[] = [];
    for (let i = 0; i < 6; i++) {
      const ang = (Math.PI / 3) * i - Math.PI / 2;
      hex.push({ x: cx + Math.cos(ang) * rx, y: cy + Math.sin(ang) * ry });
    }
    contains = (pt) => pointInRing(worldToLocal(shape, pt.x, pt.y), hex);
  } else {
    contains = (pt) => {
      const lp = worldToLocal(shape, pt.x, pt.y);
      return lp.x >= loX && lp.x <= hiX && lp.y >= loY && lp.y <= hiY;
    };
  }

  return {
    zIndex: shape.zIndex,
    visible: shape.visible,
    bounds,
    contains,
  };
}

function parseCurveFog(curve: Curve): ParsedFogShape | null {
  if (curve.points.length < 3) return null;
  const worldPts = curve.points.map((p) => localToWorld(curve, p.x, p.y));
  const bounds = computePolygonBounds(worldPts);
  return {
    zIndex: curve.zIndex,
    visible: curve.visible,
    bounds,
    contains: (pt) => pointInRing(pt, worldPts),
  };
}

function sampleQuad(
  p0: Vector2,
  cp: Vector2,
  p1: Vector2,
  steps = 6
): Vector2[] {
  const out: Vector2[] = [];
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const mt = 1 - t;
    out.push({
      x: mt * mt * p0.x + 2 * mt * t * cp.x + t * t * p1.x,
      y: mt * mt * p0.y + 2 * mt * t * cp.y + t * t * p1.y,
    });
  }
  return out;
}

function sampleCubic(
  p0: Vector2,
  c1: Vector2,
  c2: Vector2,
  p1: Vector2,
  steps = 8
): Vector2[] {
  const out: Vector2[] = [];
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const mt = 1 - t;
    out.push({
      x:
        mt * mt * mt * p0.x +
        3 * mt * mt * t * c1.x +
        3 * mt * t * t * c2.x +
        t * t * t * p1.x,
      y:
        mt * mt * mt * p0.y +
        3 * mt * mt * t * c1.y +
        3 * mt * t * t * c2.y +
        t * t * t * p1.y,
    });
  }
  return out;
}

function sampleConic(
  p0: Vector2,
  cp: Vector2,
  p1: Vector2,
  weight: number,
  steps = 8
): Vector2[] {
  // Rational quadratic Bezier approximation for Skia/OBR CONIC commands
  if (!Number.isFinite(weight) || weight < 0 || weight === 1) {
    return sampleQuad(p0, cp, p1, steps);
  }
  const out: Vector2[] = [];
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const mt = 1 - t;
    const w0 = mt * mt;
    const w1 = 2 * mt * t * weight;
    const w2 = t * t;
    const denom = w0 + w1 + w2;
    out.push({
      x: (w0 * p0.x + w1 * cp.x + w2 * p1.x) / denom,
      y: (w0 * p0.y + w1 * cp.y + w2 * p1.y) / denom,
    });
  }
  return out;
}

function parsePathFog(path: Path): ParsedFogShape | null {
  const subpaths: Vector2[][] = [];
  let current: Vector2[] = [];
  let last: Vector2 = { x: 0, y: 0 };

  for (const cmd of path.commands) {
    const op = cmd[0];
    if (op === Command.MOVE) {
      if (current.length >= 3) subpaths.push(current);
      last = { x: cmd[1], y: cmd[2] };
      current = [last];
    } else if (op === Command.LINE) {
      last = { x: cmd[1], y: cmd[2] };
      current.push(last);
    } else if (op === Command.QUAD) {
      const end = { x: cmd[3], y: cmd[4] };
      current.push(...sampleQuad(last, { x: cmd[1], y: cmd[2] }, end));
      last = end;
    } else if (op === Command.CONIC) {
      const end = { x: cmd[3], y: cmd[4] };
      current.push(
        ...sampleConic(last, { x: cmd[1], y: cmd[2] }, end, cmd[5])
      );
      last = end;
    } else if (op === Command.CUBIC) {
      const end = { x: cmd[5], y: cmd[6] };
      current.push(
        ...sampleCubic(
          last,
          { x: cmd[1], y: cmd[2] },
          { x: cmd[3], y: cmd[4] },
          end
        )
      );
      last = end;
    } else if (op === Command.CLOSE) {
      if (current.length >= 3) subpaths.push(current);
      current = [];
    }
  }
  if (current.length >= 3) subpaths.push(current);
  if (subpaths.length === 0) return null;

  const worldRings = subpaths.map((ring) =>
    ring.map((p) => localToWorld(path, p.x, p.y))
  );
  const allPts = worldRings.flat();
  const bounds = computePolygonBounds(allPts);
  const useNonZero = path.fillRule?.toLowerCase() === "nonzero";

  return {
    zIndex: path.zIndex,
    visible: path.visible,
    bounds,
    contains: (pt) => {
      if (useNonZero) {
        let winding = 0;
        for (const ring of worldRings) {
          winding += computeWindingNumber(pt, ring);
        }
        return winding !== 0;
      }
      let totalCrossings = 0;
      for (const ring of worldRings) {
        totalCrossings += countRayCrossings(pt, ring);
      }
      return totalCrossings % 2 === 1;
    },
  };
}

function parseLight(light: Light): ParsedLight | null {
  if (!light.visible || light.attenuationRadius <= 0) return null;
  const scaleFactor = Math.max(Math.abs(light.scale.x), Math.abs(light.scale.y));
  const effectiveRadius =
    light.attenuationRadius * (scaleFactor > 0 ? scaleFactor : 1);
  return {
    origin: { x: light.position.x, y: light.position.y },
    radius: effectiveRadius,
    radiusSq: effectiveRadius * effectiveRadius,
    outerAngle: light.outerAngle,
    rotationRad: (light.rotation * Math.PI) / 180,
  };
}

function isPointLit(
  pt: Vector2,
  lights: ParsedLight[],
  walls: WallSegment[]
): boolean {
  for (const light of lights) {
    const dx = pt.x - light.origin.x;
    const dy = pt.y - light.origin.y;
    const distSq = dx * dx + dy * dy;
    if (distSq > light.radiusSq) continue;

    if (light.outerAngle > 0 && light.outerAngle < 359.9 && distSq > 1e-3) {
      const dist = Math.sqrt(distSq);
      const fx = -Math.sin(light.rotationRad);
      const fy = Math.cos(light.rotationRad);
      const dot = (dx * fx + dy * fy) / dist;
      const maxAngleRad = ((light.outerAngle / 2) * Math.PI) / 180;
      if (dot < Math.cos(maxAngleRad)) continue;
    }

    let blocked = false;
    for (const wall of walls) {
      if (segmentsBlockRay(light.origin, pt, wall)) {
        blocked = true;
        break;
      }
    }
    if (!blocked) return true;
  }
  return false;
}

export async function loadFogVisibilityState(
  sceneItems?: Item[],
  targetIds: string[] = []
): Promise<FogVisibilityState | null> {
  try {
    const [fogFilled, items] = await Promise.all([
      OBR.scene.fog.getFilled(),
      sceneItems ? Promise.resolve(sceneItems) : OBR.scene.items.getItems(),
    ]);

    const itemById = new Map<string, Item>();
    const shapeItems: Shape[] = [];
    const curveItems: Curve[] = [];
    const pathItems: Path[] = [];
    const walls: WallSegment[] = [];
    const rawLights: Light[] = [];

    for (const item of items) {
      itemById.set(item.id, item);
      if (item.layer !== "FOG") continue;
      if (isShape(item)) {
        shapeItems.push(item);
      } else if (isCurve(item)) {
        curveItems.push(item);
      } else if (isPath(item)) {
        pathItems.push(item);
      } else if (isWall(item) && item.visible && item.blocking) {
        walls.push(...parseWallSegments(item));
      } else if (isLight(item) && item.visible && item.attenuationRadius > 0) {
        rawLights.push(item);
      }
    }

    const hasActiveFog =
      fogFilled ||
      shapeItems.some((s) => s.visible) ||
      curveItems.some((c) => c.visible) ||
      pathItems.some((p) => p.visible);

    if (!hasActiveFog) {
      return {
        fogFilled: false,
        shapes: [],
        walls: [],
        lights: [],
        boundsById: new Map(),
      };
    }

    // Batch-fetch bounds for static FOG shapes and requested tokens
    const boundIds = Array.from(
      new Set([...shapeItems.map((s) => s.id), ...targetIds])
    );
    const boundsById = new Map<string, BoundingBox>();
    await Promise.all(
      boundIds.map(async (id) => {
        try {
          const b = await OBR.scene.items.getItemBounds([id]);
          boundsById.set(id, b);
        } catch {
          // ignore missing item
        }
      })
    );

    const shapes: ParsedFogShape[] = [];
    for (const s of shapeItems) {
      const b = boundsById.get(s.id);
      if (!b) continue;
      const parsed = parseShapeFog(s, b);
      if (parsed) shapes.push(parsed);
    }
    for (const c of curveItems) {
      const parsed = parseCurveFog(c);
      if (parsed) shapes.push(parsed);
    }
    for (const p of pathItems) {
      const parsed = parsePathFog(p);
      if (parsed) shapes.push(parsed);
    }
    shapes.sort((a, b) => a.zIndex - b.zIndex);

    // Filter out lights attached to hidden items
    const visibleLights = rawLights.filter((l) => {
      if (!l.attachedTo) return true;
      const parent = itemById.get(l.attachedTo);
      return !parent || parent.visible;
    });

    // Prefer PRIMARY vision lights when present: SECONDARY/AUXILIARY lights do not
    // grant Dynamic Fog reveal on their own when primary vision sources exist.
    const primaryLights = visibleLights.filter((l) => l.lightType === "PRIMARY");
    const chosenLights = primaryLights.length > 0 ? primaryLights : visibleLights;
    const lights: ParsedLight[] = [];
    for (const l of chosenLights) {
      const parsed = parseLight(l);
      if (parsed) lights.push(parsed);
    }

    return { fogFilled, shapes, walls, lights, boundsById };
  } catch {
    return null;
  }
}

export function isPointUnderFog(
  pt: Vector2,
  state: FogVisibilityState
): boolean {
  let underFog = state.fogFilled;

  for (const shape of state.shapes) {
    if (!pointInBox(pt, shape.bounds)) continue;
    if (shape.contains(pt)) {
      underFog = shape.visible;
    }
  }

  if (underFog && state.lights.length > 0) {
    if (isPointLit(pt, state.lights, state.walls)) {
      underFog = false;
    }
  }

  return underFog;
}

export function isTokenUnderFog(
  token: Item,
  state: FogVisibilityState | null
): boolean {
  // Fail closed when fog state could not be loaded (e.g. IPC error)
  if (!state) return true;
  // Fast exit when there is no fog fill and no visible fog shapes
  if (
    !state.fogFilled &&
    !state.shapes.some((s) => s.visible)
  ) {
    return false;
  }

  const bounds = state.boundsById.get(token.id);
  if (!bounds) {
    return isPointUnderFog(token.position, state);
  }

  const cx = bounds.center.x;
  const cy = bounds.center.y;
  const ox = Math.min(bounds.width * 0.25, 60);
  const oy = Math.min(bounds.height * 0.25, 60);

  const samples: Vector2[] = [
    { x: cx, y: cy },
    { x: cx - ox, y: cy },
    { x: cx + ox, y: cy },
    { x: cx, y: cy - oy },
    { x: cx, y: cy + oy },
  ];

  // Token is visible if at least one sample point is NOT under fog
  for (const pt of samples) {
    if (!isPointUnderFog(pt, state)) {
      return false;
    }
  }
  return true;
}

export async function isTokenIdUnderFog(tokenId: string): Promise<boolean> {
  try {
    const items = await OBR.scene.items.getItems();
    const token = items.find((i) => i.id === tokenId);
    // Fail closed if the token cannot be found
    if (!token) return true;
    const state = await loadFogVisibilityState(items, [tokenId]);
    return isTokenUnderFog(token, state);
  } catch {
    return true;
  }
}

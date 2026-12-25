/**
 * Worker-safe rasteriser for the SVG subset emitted by `buildPlanSvg`.
 *
 * Chromium cannot decode `image/svg+xml` through `createImageBitmap` (neither in
 * a Worker nor on the main thread), and `<img>` decoding needs the DOM and costs
 * a >100 ms main-thread task on dense sheets. The drawing is our own generated
 * markup, so the export Worker interprets it directly onto an OffscreenCanvas.
 *
 * Supported: svg/g/rect/line/circle/ellipse/polygon/polyline/path/text/tspan/image,
 * defs with pattern (userSpaceOnUse, patternTransform), marker (auto /
 * auto-start-reverse, markerUnits strokeWidth|userSpaceOnUse) and clipPath,
 * transform lists, inherited presentation attributes, opacity, dash arrays and
 * paint-order. Unknown elements are skipped rather than guessed.
 */

export interface SvgNode {
  name: string;
  attributes: Record<string, string>;
  children: SvgNode[];
  text: string;
}

const ENTITY: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

export function decodeEntities(value: string): string {
  return value.replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+);/g, (match, entity: string) => {
    if (entity.startsWith('#x')) return String.fromCodePoint(Number.parseInt(entity.slice(2), 16));
    if (entity.startsWith('#')) return String.fromCodePoint(Number.parseInt(entity.slice(1), 10));
    return ENTITY[entity] ?? match;
  });
}

const ATTRIBUTE = /([^\s=/>]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;

/** Minimal well-formed XML parser (no DTD); sufficient for generated SVG. */
export function parseSvg(source: string): SvgNode {
  const root: SvgNode = { name: '#document', attributes: {}, children: [], text: '' };
  const stack: SvgNode[] = [root];
  let index = 0;
  while (index < source.length) {
    const open = source.indexOf('<', index);
    const textEnd = open === -1 ? source.length : open;
    if (textEnd > index) {
      const text = source.slice(index, textEnd);
      const parent = stack[stack.length - 1]!;
      if (text.trim() || parent.name === 'text' || parent.name === 'tspan') {
        parent.children.push({ name: '#text', attributes: {}, children: [], text: decodeEntities(text) });
      }
    }
    if (open === -1) break;
    if (source.startsWith('<!--', open)) {
      const end = source.indexOf('-->', open + 4);
      index = end === -1 ? source.length : end + 3;
      continue;
    }
    if (source.startsWith('<![CDATA[', open)) {
      const end = source.indexOf(']]>', open + 9);
      const text = source.slice(open + 9, end === -1 ? source.length : end);
      stack[stack.length - 1]!.children.push({ name: '#text', attributes: {}, children: [], text });
      index = end === -1 ? source.length : end + 3;
      continue;
    }
    if (source[open + 1] === '?' || source[open + 1] === '!') {
      const end = source.indexOf('>', open);
      index = end === -1 ? source.length : end + 1;
      continue;
    }
    const close = findTagEnd(source, open);
    const tag = source.slice(open + 1, close);
    index = close + 1;
    if (tag.startsWith('/')) {
      const name = tag.slice(1).trim();
      for (let depth = stack.length - 1; depth > 0; depth -= 1) {
        if (stack[depth]!.name === name) {
          stack.length = depth;
          break;
        }
      }
      continue;
    }
    const selfClosing = tag.endsWith('/');
    const body = selfClosing ? tag.slice(0, -1) : tag;
    const nameMatch = body.match(/^[^\s/>]+/);
    if (!nameMatch) continue;
    const node: SvgNode = { name: nameMatch[0], attributes: {}, children: [], text: '' };
    ATTRIBUTE.lastIndex = nameMatch[0].length;
    for (let match; (match = ATTRIBUTE.exec(body));) node.attributes[match[1]!] = decodeEntities(match[2] ?? match[3] ?? '');
    stack[stack.length - 1]!.children.push(node);
    if (!selfClosing) stack.push(node);
  }
  const svg = root.children.find((child) => child.name === 'svg');
  if (!svg) throw new Error('SVG root element was not found');
  return svg;
}

function findTagEnd(source: string, start: number): number {
  let quote: string | null = null;
  for (let index = start + 1; index < source.length; index += 1) {
    const character = source[index];
    if (quote) {
      if (character === quote) quote = null;
    } else if (character === '"' || character === "'") quote = character;
    else if (character === '>') return index;
  }
  return source.length - 1;
}

export type Matrix = [number, number, number, number, number, number];

const IDENTITY: Matrix = [1, 0, 0, 1, 0, 0];

export function multiply(a: Matrix, b: Matrix): Matrix {
  return [
    a[0] * b[0] + a[2] * b[1],
    a[1] * b[0] + a[3] * b[1],
    a[0] * b[2] + a[2] * b[3],
    a[1] * b[2] + a[3] * b[3],
    a[0] * b[4] + a[2] * b[5] + a[4],
    a[1] * b[4] + a[3] * b[5] + a[5],
  ];
}

function numbers(value: string): number[] {
  return (value.match(/[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g) ?? []).map(Number);
}

export function parseTransform(value: string | undefined): Matrix {
  if (!value) return IDENTITY;
  let matrix = IDENTITY;
  for (const match of value.matchAll(/(matrix|translate|scale|rotate|skewX|skewY)\s*\(([^)]*)\)/g)) {
    const args = numbers(match[2]!);
    let next: Matrix = IDENTITY;
    switch (match[1]) {
      case 'matrix':
        if (args.length === 6) next = args as Matrix;
        break;
      case 'translate':
        next = [1, 0, 0, 1, args[0] ?? 0, args[1] ?? 0];
        break;
      case 'scale':
        next = [args[0] ?? 1, 0, 0, args[1] ?? args[0] ?? 1, 0, 0];
        break;
      case 'rotate': {
        const radians = ((args[0] ?? 0) * Math.PI) / 180;
        const cos = Math.cos(radians);
        const sin = Math.sin(radians);
        const rotation: Matrix = [cos, sin, -sin, cos, 0, 0];
        if (args.length >= 3) {
          const [cx, cy] = [args[1]!, args[2]!];
          next = multiply(multiply([1, 0, 0, 1, cx, cy], rotation), [1, 0, 0, 1, -cx, -cy]);
        } else next = rotation;
        break;
      }
      case 'skewX':
        next = [1, 0, Math.tan(((args[0] ?? 0) * Math.PI) / 180), 1, 0, 0];
        break;
      case 'skewY':
        next = [1, Math.tan(((args[0] ?? 0) * Math.PI) / 180), 0, 1, 0, 0];
        break;
    }
    matrix = multiply(matrix, next);
  }
  return matrix;
}

interface PaintStyle {
  fill: string;
  fillOpacity: number;
  fillRule: CanvasFillRule;
  stroke: string;
  strokeOpacity: number;
  strokeWidth: number;
  strokeDasharray: number[];
  strokeDashoffset: number;
  strokeLinecap: CanvasLineCap;
  strokeLinejoin: CanvasLineJoin;
  strokeMiterlimit: number;
  fontFamily: string;
  fontSize: number;
  fontWeight: string;
  fontStyle: string;
  textAnchor: string;
  dominantBaseline: string;
  paintOrder: string;
  markerStart: string;
  markerMid: string;
  markerEnd: string;
  visibility: string;
}

const DEFAULT_STYLE: PaintStyle = {
  fill: '#000000',
  fillOpacity: 1,
  fillRule: 'nonzero',
  stroke: 'none',
  strokeOpacity: 1,
  strokeWidth: 1,
  strokeDasharray: [],
  strokeDashoffset: 0,
  strokeLinecap: 'butt',
  strokeLinejoin: 'miter',
  strokeMiterlimit: 4,
  fontFamily: 'sans-serif',
  fontSize: 16,
  fontWeight: 'normal',
  fontStyle: 'normal',
  textAnchor: 'start',
  dominantBaseline: 'auto',
  paintOrder: 'normal',
  markerStart: 'none',
  markerMid: 'none',
  markerEnd: 'none',
  visibility: 'visible',
};

function presentationAttributes(node: SvgNode): Record<string, string> {
  const attributes = { ...node.attributes };
  const style = node.attributes.style;
  if (style) {
    for (const declaration of style.split(';')) {
      const colon = declaration.indexOf(':');
      if (colon > 0) attributes[declaration.slice(0, colon).trim()] = declaration.slice(colon + 1).trim();
    }
  }
  return attributes;
}

function clampUnit(value: string, fallback: number): number {
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? Math.min(1, Math.max(0, parsed)) : fallback;
}

function length(value: string | undefined, fallback = 0): number {
  if (value === undefined) return fallback;
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function inheritStyle(parent: PaintStyle, node: SvgNode): PaintStyle {
  const attributes = presentationAttributes(node);
  const style = { ...parent };
  for (const [key, value] of Object.entries(attributes)) {
    if (value === 'inherit') continue;
    switch (key) {
      case 'fill': style.fill = value; break;
      case 'fill-opacity': style.fillOpacity = clampUnit(value, style.fillOpacity); break;
      case 'fill-rule': style.fillRule = value === 'evenodd' ? 'evenodd' : 'nonzero'; break;
      case 'stroke': style.stroke = value; break;
      case 'stroke-opacity': style.strokeOpacity = clampUnit(value, style.strokeOpacity); break;
      case 'stroke-width': style.strokeWidth = Math.max(0, length(value, style.strokeWidth)); break;
      case 'stroke-dasharray': style.strokeDasharray = value === 'none' ? [] : numbers(value).filter((part) => part >= 0); break;
      case 'stroke-dashoffset': style.strokeDashoffset = length(value, 0); break;
      case 'stroke-linecap': style.strokeLinecap = value as CanvasLineCap; break;
      case 'stroke-linejoin': style.strokeLinejoin = (value === 'arcs' || value === 'miter-clip' ? 'miter' : value) as CanvasLineJoin; break;
      case 'stroke-miterlimit': style.strokeMiterlimit = length(value, style.strokeMiterlimit); break;
      case 'font-family': style.fontFamily = value; break;
      case 'font-size': style.fontSize = length(value, style.fontSize); break;
      case 'font-weight': style.fontWeight = value; break;
      case 'font-style': style.fontStyle = value; break;
      case 'text-anchor': style.textAnchor = value; break;
      case 'dominant-baseline': style.dominantBaseline = value; break;
      case 'paint-order': style.paintOrder = value; break;
      case 'marker-start': style.markerStart = value; break;
      case 'marker-mid': style.markerMid = value; break;
      case 'marker-end': style.markerEnd = value; break;
      case 'visibility': style.visibility = value; break;
    }
  }
  return style;
}

function urlReference(value: string): string | null {
  return value.match(/^url\(\s*['"]?#([^'")]+)['"]?\s*\)/)?.[1] ?? null;
}

interface Geometry {
  path: Path2D;
  /** Vertex list for marker placement; null for closed primitives without markers. */
  vertices: [number, number][] | null;
  closed: boolean;
}

type PathFactory = (d?: string) => Path2D;

function pointList(value: string | undefined): [number, number][] {
  const values = numbers(value ?? '');
  const points: [number, number][] = [];
  for (let index = 0; index + 1 < values.length; index += 2) points.push([values[index]!, values[index + 1]!]);
  return points;
}

/** Start/end vertices of path data, used only for dimension-line markers. */
function pathEndpoints(d: string): [number, number][] {
  const vertices: [number, number][] = [];
  let x = 0;
  let y = 0;
  let startX = 0;
  let startY = 0;
  for (const match of d.matchAll(/([MmLlHhVvZzCcSsQqTtAa])([^MmLlHhVvZzCcSsQqTtAa]*)/g)) {
    const command = match[1]!;
    const args = numbers(match[2]!);
    const relative = command === command.toLowerCase();
    const upper = command.toUpperCase();
    const stride = { M: 2, L: 2, H: 1, V: 1, Z: 0, C: 6, S: 4, Q: 4, T: 2, A: 7 }[upper] ?? 0;
    if (stride === 0) {
      x = startX;
      y = startY;
      vertices.push([x, y]);
      continue;
    }
    for (let index = 0; index + stride <= args.length; index += stride) {
      const chunk = args.slice(index, index + stride);
      if (upper === 'H') x = relative ? x + chunk[0]! : chunk[0]!;
      else if (upper === 'V') y = relative ? y + chunk[0]! : chunk[0]!;
      else {
        const nx = chunk[stride - 2]!;
        const ny = chunk[stride - 1]!;
        x = relative ? x + nx : nx;
        y = relative ? y + ny : ny;
      }
      if (upper === 'M' && index === 0) {
        startX = x;
        startY = y;
      }
      vertices.push([x, y]);
    }
  }
  return vertices;
}

function geometry(node: SvgNode, createPath: PathFactory): Geometry | null {
  const a = node.attributes;
  switch (node.name) {
    case 'rect': {
      const x = length(a.x);
      const y = length(a.y);
      const width = length(a.width);
      const height = length(a.height);
      if (width <= 0 || height <= 0) return null;
      let rx = a.rx !== undefined ? length(a.rx) : a.ry !== undefined ? length(a.ry) : 0;
      let ry = a.ry !== undefined ? length(a.ry) : rx;
      rx = Math.min(Math.max(0, rx), width / 2);
      ry = Math.min(Math.max(0, ry), height / 2);
      const path = createPath();
      if (rx > 0 && ry > 0) {
        path.moveTo(x + rx, y);
        path.lineTo(x + width - rx, y);
        path.ellipse(x + width - rx, y + ry, rx, ry, 0, -Math.PI / 2, 0);
        path.lineTo(x + width, y + height - ry);
        path.ellipse(x + width - rx, y + height - ry, rx, ry, 0, 0, Math.PI / 2);
        path.lineTo(x + rx, y + height);
        path.ellipse(x + rx, y + height - ry, rx, ry, 0, Math.PI / 2, Math.PI);
        path.lineTo(x, y + ry);
        path.ellipse(x + rx, y + ry, rx, ry, 0, Math.PI, Math.PI * 1.5);
        path.closePath();
      } else path.rect(x, y, width, height);
      return { path, vertices: null, closed: true };
    }
    case 'circle': {
      const r = length(a.r);
      if (r <= 0) return null;
      const path = createPath();
      path.arc(length(a.cx), length(a.cy), r, 0, Math.PI * 2);
      return { path, vertices: null, closed: true };
    }
    case 'ellipse': {
      const rx = length(a.rx);
      const ry = length(a.ry);
      if (rx <= 0 || ry <= 0) return null;
      const path = createPath();
      path.ellipse(length(a.cx), length(a.cy), rx, ry, 0, 0, Math.PI * 2);
      return { path, vertices: null, closed: true };
    }
    case 'line': {
      const vertices: [number, number][] = [[length(a.x1), length(a.y1)], [length(a.x2), length(a.y2)]];
      const path = createPath();
      path.moveTo(...vertices[0]!);
      path.lineTo(...vertices[1]!);
      return { path, vertices, closed: false };
    }
    case 'polyline':
    case 'polygon': {
      const vertices = pointList(a.points);
      if (vertices.length < 2) return null;
      const path = createPath();
      path.moveTo(...vertices[0]!);
      vertices.slice(1).forEach((point) => path.lineTo(...point));
      const closed = node.name === 'polygon';
      if (closed) {
        path.closePath();
        vertices.push(vertices[0]!);
      }
      return { path, vertices, closed };
    }
    case 'path': {
      if (!a.d) return null;
      return { path: createPath(a.d), vertices: pathEndpoints(a.d), closed: /[zZ]\s*$/.test(a.d) };
    }
    default:
      return null;
  }
}

export interface SvgRasterOptions {
  width: number;
  height: number;
  background?: string;
  /** Opt-in high-resolution text shaping only. Logical SVG geometry and
   * physical text size stay unchanged; default keeps the original renderer. */
  textRasterWorkingScale?: number;
  /** Pre-decoded raster images keyed by `href` (data URLs). Missing images are skipped. */
  images?: ReadonlyMap<string, CanvasImageSource>;
  createPath?: PathFactory;
  createCanvas?: (width: number, height: number) => { getContext(type: '2d'): unknown };
}

type Context2D = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

interface RenderState {
  ctx: Context2D;
  defs: Map<string, SvgNode>;
  options: SvgRasterOptions;
  createPath: PathFactory;
  patternCache: Map<string, CanvasPattern | null>;
  deviceScale: number;
}

function collectIds(node: SvgNode, defs: Map<string, SvgNode>): void {
  if (node.attributes.id) defs.set(node.attributes.id, node);
  node.children.forEach((child) => collectIds(child, defs));
}

/** All `<image href>` values so callers can decode them before a synchronous render. */
export function collectImageHrefs(root: SvgNode): string[] {
  const hrefs = new Set<string>();
  const visit = (node: SvgNode) => {
    const href = node.name === 'image' ? node.attributes.href ?? node.attributes['xlink:href'] : undefined;
    if (href) hrefs.add(href);
    node.children.forEach(visit);
  };
  visit(root);
  return [...hrefs];
}

function matrixInit(matrix: Matrix): DOMMatrix2DInit {
  return { a: matrix[0], b: matrix[1], c: matrix[2], d: matrix[3], e: matrix[4], f: matrix[5] };
}

function setTransform(ctx: Context2D, matrix: Matrix): void {
  ctx.setTransform(matrix[0], matrix[1], matrix[2], matrix[3], matrix[4], matrix[5]);
}

function patternFor(state: RenderState, id: string, matrix: Matrix): CanvasPattern | null {
  const node = state.defs.get(id);
  if (!node || node.name !== 'pattern' || !state.options.createCanvas) return null;
  const width = length(node.attributes.width);
  const height = length(node.attributes.height);
  if (width <= 0 || height <= 0) return null;
  // Tile at device resolution so hatching stays crisp; the pattern transform
  // maps device tile pixels back into the current user space.
  const scale = Math.max(1, Math.ceil(state.deviceScale * 2) / 2);
  const cacheKey = `${id}@${scale}`;
  let pattern = state.patternCache.get(cacheKey);
  if (pattern === undefined) {
    const tile = state.options.createCanvas(Math.ceil(width * scale), Math.ceil(height * scale));
    const tileContext = tile.getContext('2d') as Context2D | null;
    pattern = null;
    if (tileContext) {
      const tileState: RenderState = { ...state, ctx: tileContext, deviceScale: scale };
      const style = inheritStyle(DEFAULT_STYLE, node);
      node.children.forEach((child) => renderNode(tileState, child, style, [scale, 0, 0, scale, 0, 0], 1));
      pattern = state.ctx.createPattern(tile as CanvasImageSource, 'repeat');
    }
    state.patternCache.set(cacheKey, pattern);
  }
  if (pattern && typeof pattern.setTransform === 'function') {
    const patternMatrix = multiply(multiply(matrix, parseTransform(node.attributes.patternTransform)), [1 / scale, 0, 0, 1 / scale, 0, 0]);
    pattern.setTransform(matrixInit(patternMatrix));
  }
  return pattern;
}

function resolvePaint(state: RenderState, paint: string, matrix: Matrix): string | CanvasPattern | null {
  if (!paint || paint === 'none' || paint === 'transparent') return null;
  const reference = urlReference(paint);
  if (reference) return patternFor(state, reference, matrix);
  return paint === 'currentColor' ? '#000000' : paint;
}

function applyStroke(ctx: Context2D, style: PaintStyle): void {
  ctx.lineWidth = style.strokeWidth;
  ctx.lineCap = style.strokeLinecap;
  ctx.lineJoin = style.strokeLinejoin;
  ctx.miterLimit = style.strokeMiterlimit;
  const dashes = style.strokeDasharray.length % 2 === 1 ? [...style.strokeDasharray, ...style.strokeDasharray] : style.strokeDasharray;
  ctx.setLineDash(dashes.some((part) => part > 0) ? dashes : []);
  ctx.lineDashOffset = style.strokeDashoffset;
}

function paintOrderStrokeFirst(style: PaintStyle): boolean {
  const order = style.paintOrder.trim().split(/\s+/);
  if (order[0] === 'normal') return false;
  const strokeIndex = order.indexOf('stroke');
  const fillIndex = order.indexOf('fill');
  return strokeIndex !== -1 && (fillIndex === -1 || strokeIndex < fillIndex);
}

function drawMarker(state: RenderState, reference: string, style: PaintStyle, matrix: Matrix, point: [number, number], angle: number, opacity: number): void {
  const marker = state.defs.get(reference);
  if (!marker || marker.name !== 'marker') return;
  const a = marker.attributes;
  const unitsScale = a.markerUnits === 'userSpaceOnUse' ? 1 : style.strokeWidth;
  const viewBox = numbers(a.viewBox ?? '');
  const markerWidth = length(a.markerWidth, 3);
  const markerHeight = length(a.markerHeight, 3);
  const viewScaleX = viewBox.length === 4 && viewBox[2]! > 0 ? markerWidth / viewBox[2]! : 1;
  const viewScaleY = viewBox.length === 4 && viewBox[3]! > 0 ? markerHeight / viewBox[3]! : 1;
  let markerMatrix = multiply(matrix, [1, 0, 0, 1, point[0], point[1]]);
  markerMatrix = multiply(markerMatrix, [Math.cos(angle), Math.sin(angle), -Math.sin(angle), Math.cos(angle), 0, 0]);
  markerMatrix = multiply(markerMatrix, [unitsScale * viewScaleX, 0, 0, unitsScale * viewScaleY, 0, 0]);
  // refX/refY are expressed in marker content (viewBox) coordinates.
  markerMatrix = multiply(markerMatrix, [1, 0, 0, 1, -length(a.refX), -length(a.refY)]);
  const markerStyle = inheritStyle(DEFAULT_STYLE, marker);
  marker.children.forEach((child) => renderNode(state, child, markerStyle, markerMatrix, opacity));
}

function markerAngle(from: [number, number], to: [number, number]): number {
  return Math.atan2(to[1] - from[1], to[0] - from[0]);
}

function drawMarkers(state: RenderState, geometryValue: Geometry, style: PaintStyle, matrix: Matrix, opacity: number): void {
  const vertices = geometryValue.vertices;
  if (!vertices || vertices.length < 2) return;
  const orientFor = (reference: string) => state.defs.get(reference)?.attributes.orient ?? '0';
  const start = urlReference(style.markerStart);
  if (start) {
    const orient = orientFor(start);
    const direction = markerAngle(vertices[0]!, vertices[1]!);
    const angle = orient === 'auto-start-reverse' ? direction + Math.PI : orient === 'auto' ? direction : (Number.parseFloat(orient) || 0) * Math.PI / 180;
    drawMarker(state, start, style, matrix, vertices[0]!, angle, opacity);
  }
  const end = urlReference(style.markerEnd);
  if (end) {
    const orient = orientFor(end);
    const last = vertices.length - 1;
    const direction = markerAngle(vertices[last - 1]!, vertices[last]!);
    const angle = orient === 'auto' || orient === 'auto-start-reverse' ? direction : (Number.parseFloat(orient) || 0) * Math.PI / 180;
    drawMarker(state, end, style, matrix, vertices[last]!, angle, opacity);
  }
}

function drawShape(state: RenderState, node: SvgNode, style: PaintStyle, matrix: Matrix, opacity: number): void {
  const shape = geometry(node, state.createPath);
  if (!shape || style.visibility === 'hidden' || style.visibility === 'collapse') return;
  const { ctx } = state;
  setTransform(ctx, matrix);
  const fill = shape.closed || node.name === 'path' || node.name === 'polyline' ? resolvePaint(state, style.fill, matrix) : null;
  const stroke = resolvePaint(state, style.stroke, matrix);
  const paintFill = () => {
    if (!fill || style.fillOpacity <= 0) return;
    ctx.globalAlpha = opacity * style.fillOpacity;
    ctx.fillStyle = fill;
    ctx.fill(shape.path, style.fillRule);
  };
  const paintStroke = () => {
    if (!stroke || style.strokeOpacity <= 0 || style.strokeWidth <= 0) return;
    ctx.globalAlpha = opacity * style.strokeOpacity;
    ctx.strokeStyle = stroke;
    applyStroke(ctx, style);
    ctx.stroke(shape.path);
  };
  if (paintOrderStrokeFirst(style)) {
    paintStroke();
    paintFill();
  } else {
    paintFill();
    paintStroke();
  }
  drawMarkers(state, shape, style, matrix, opacity);
}

function fontString(style: PaintStyle): string {
  const weight = style.fontWeight === 'bold' || style.fontWeight === 'bolder' ? 'bold' : style.fontWeight;
  return `${style.fontStyle === 'italic' ? 'italic ' : ''}${weight === 'normal' ? '' : `${weight} `}${style.fontSize}px ${style.fontFamily}`;
}

function textBaseline(value: string): CanvasTextBaseline {
  switch (value) {
    case 'middle':
    case 'central':
      return 'middle';
    case 'hanging':
    case 'text-before-edge':
    case 'text-top':
      return 'top';
    case 'text-after-edge':
    case 'text-bottom':
    case 'ideographic':
      return 'bottom';
    default:
      return 'alphabetic';
  }
}

interface TextRun {
  text: string;
  style: PaintStyle;
  x: number | null;
  y: number | null;
  dx: number;
  dy: number;
}

function collectTextRuns(node: SvgNode, style: PaintStyle, runs: TextRun[]): void {
  node.children.forEach((child) => {
    if (child.name === '#text') {
      runs.push({ text: child.text.replace(/\s+/g, ' '), style, x: null, y: null, dx: 0, dy: 0 });
      return;
    }
    if (child.name !== 'tspan') return;
    const childStyle = inheritStyle(style, child);
    const firstRunIndex = runs.length;
    collectTextRuns(child, childStyle, runs);
    const first = runs[firstRunIndex];
    if (first) {
      if (child.attributes.x !== undefined) first.x = length(child.attributes.x);
      if (child.attributes.y !== undefined) first.y = length(child.attributes.y);
      first.dx += length(child.attributes.dx);
      first.dy += length(child.attributes.dy);
    }
  });
}

/** Chunks restart at each absolutely positioned run, matching SVG text chunk anchoring. */
function drawText(state: RenderState, node: SvgNode, style: PaintStyle, matrix: Matrix, opacity: number): void {
  if (style.visibility === 'hidden' || style.visibility === 'collapse') return;
  const runs: TextRun[] = [];
  collectTextRuns(node, style, runs);
  if (runs.length === 0) return;
  // XML whitespace handling (xml:space default): trim chunk edges, collapse inner spaces.
  runs[0]!.text = runs[0]!.text.replace(/^\s+/, '');
  runs[runs.length - 1]!.text = runs[runs.length - 1]!.text.replace(/\s+$/, '');
  const { ctx } = state;
  const requestedTextScale=state.options.textRasterWorkingScale;
  const textScale=typeof requestedTextScale==='number'&&Number.isFinite(requestedTextScale)&&requestedTextScale>=1&&requestedTextScale<=64?requestedTextScale:1;
  // Shape at the actual raster pixel font size, not at 3–6px logical
  // millimetres. Inverse linear transform keeps the same physical baseline,
  // size and rotation; translation is already in device pixels.
  const textMatrix:Matrix=textScale===1?matrix:[matrix[0]/textScale,matrix[1]/textScale,matrix[2]/textScale,matrix[3]/textScale,matrix[4],matrix[5]];
  const scaledFont=(s:PaintStyle)=>fontString(textScale===1?s:{...s,fontSize:s.fontSize*textScale});
  setTransform(ctx, textMatrix);
  let penX = length(node.attributes.x) + length(node.attributes.dx);
  let penY = length(node.attributes.y) + length(node.attributes.dy);
  const chunks: { runs: { run: TextRun; x: number; y: number; width: number }[]; anchor: string }[] = [];
  runs.forEach((run, index) => {
    if (!run.text) return;
    const startsChunk = index === 0 || run.x !== null || run.y !== null;
    if (run.x !== null) penX = run.x;
    if (run.y !== null) penY = run.y;
    penX += run.dx;
    penY += run.dy;
    ctx.font = scaledFont(run.style);
    const width = ctx.measureText(run.text).width / textScale;
    if (startsChunk || chunks.length === 0) chunks.push({ runs: [], anchor: run.style.textAnchor });
    chunks[chunks.length - 1]!.runs.push({ run, x: penX, y: penY, width });
    penX += width;
  });
  for (const chunk of chunks) {
    const total = chunk.runs.reduce((sum, entry) => sum + entry.width, 0);
    const shift = chunk.anchor === 'middle' ? -total / 2 : chunk.anchor === 'end' ? -total : 0;
    for (const { run, x, y } of chunk.runs) {
      const runStyle = run.style;
      ctx.font = scaledFont(runStyle);
      ctx.textAlign = 'left';
      ctx.textBaseline = textBaseline(runStyle.dominantBaseline);
      const fill = resolvePaint(state, runStyle.fill, matrix);
      const stroke = resolvePaint(state, runStyle.stroke, matrix);
      const paintFill = () => {
        if (!fill || runStyle.fillOpacity <= 0) return;
        ctx.globalAlpha = opacity * runStyle.fillOpacity;
        ctx.fillStyle = fill;
        ctx.fillText(run.text, (x + shift)*textScale, y*textScale);
      };
      const paintStroke = () => {
        if (!stroke || runStyle.strokeOpacity <= 0 || runStyle.strokeWidth <= 0) return;
        ctx.globalAlpha = opacity * runStyle.strokeOpacity;
        ctx.strokeStyle = stroke;
        applyStroke(ctx,textScale===1?runStyle:{...runStyle,strokeWidth:runStyle.strokeWidth*textScale,strokeDasharray:runStyle.strokeDasharray.map(v=>v*textScale),strokeDashoffset:runStyle.strokeDashoffset*textScale});
        ctx.strokeText(run.text, (x + shift)*textScale, y*textScale);
      };
      if (paintOrderStrokeFirst(runStyle)) {
        paintStroke();
        paintFill();
      } else {
        paintFill();
        paintStroke();
      }
    }
  }
}

function drawImage(state: RenderState, node: SvgNode, matrix: Matrix, opacity: number): void {
  const a = node.attributes;
  const href = a.href ?? a['xlink:href'];
  const image = href ? state.options.images?.get(href) : undefined;
  const width = length(a.width);
  const height = length(a.height);
  if (!image || width <= 0 || height <= 0) return;
  const source = image as { width?: number; height?: number };
  const naturalWidth = Number(source.width) || width;
  const naturalHeight = Number(source.height) || height;
  const preserve = a.preserveAspectRatio ?? 'xMidYMid meet';
  let drawWidth = width;
  let drawHeight = height;
  let offsetX = 0;
  let offsetY = 0;
  if (!preserve.startsWith('none')) {
    const scale = preserve.includes('slice')
      ? Math.max(width / naturalWidth, height / naturalHeight)
      : Math.min(width / naturalWidth, height / naturalHeight);
    drawWidth = naturalWidth * scale;
    drawHeight = naturalHeight * scale;
    const align = preserve.split(/\s+/)[0] ?? 'xMidYMid';
    offsetX = align.includes('xMid') ? (width - drawWidth) / 2 : align.includes('xMax') ? width - drawWidth : 0;
    offsetY = align.includes('YMid') ? (height - drawHeight) / 2 : align.includes('YMax') ? height - drawHeight : 0;
  }
  const { ctx } = state;
  setTransform(ctx, matrix);
  ctx.globalAlpha = opacity;
  ctx.save();
  const clip = state.createPath();
  clip.rect(length(a.x), length(a.y), width, height);
  ctx.clip(clip);
  ctx.drawImage(image, length(a.x) + offsetX, length(a.y) + offsetY, drawWidth, drawHeight);
  ctx.restore();
}

function applyClip(state: RenderState, reference: string, matrix: Matrix): boolean {
  const clipNode = state.defs.get(reference);
  if (!clipNode || clipNode.name !== 'clipPath') return false;
  const clipMatrix = multiply(matrix, parseTransform(clipNode.attributes.transform));
  const combined = state.createPath();
  let rule: CanvasFillRule = 'nonzero';
  for (const child of clipNode.children) {
    const shape = geometry(child, state.createPath);
    if (!shape) continue;
    const childMatrix = parseTransform(child.attributes.transform);
    combined.addPath(shape.path, matrixInit(childMatrix));
    if ((child.attributes['clip-rule'] ?? clipNode.attributes['clip-rule']) === 'evenodd') rule = 'evenodd';
  }
  setTransform(state.ctx, clipMatrix);
  state.ctx.clip(combined, rule);
  return true;
}

const SKIPPED = new Set(['defs', 'title', 'desc', 'metadata', 'pattern', 'marker', 'clipPath', 'style', 'script', 'symbol', 'mask', 'linearGradient', 'radialGradient', 'filter', 'foreignObject']);

function renderNode(state: RenderState, node: SvgNode, parentStyle: PaintStyle, parentMatrix: Matrix, parentOpacity: number): void {
  if (node.name === '#text' || SKIPPED.has(node.name)) return;
  const attributes = presentationAttributes(node);
  if (attributes.display === 'none') return;
  const style = inheritStyle(parentStyle, node);
  const matrix = multiply(parentMatrix, parseTransform(node.attributes.transform));
  const opacity = parentOpacity * (attributes.opacity !== undefined ? clampUnit(attributes.opacity, 1) : 1);
  if (opacity <= 0) return;
  const clipReference = attributes['clip-path'] ? urlReference(attributes['clip-path']) : null;
  const clipped = clipReference !== null;
  if (clipped) {
    state.ctx.save();
    applyClip(state, clipReference, matrix);
  }
  switch (node.name) {
    case 'svg':
    case 'g':
    case 'a':
    case 'switch':
      node.children.forEach((child) => renderNode(state, child, style, matrix, opacity));
      break;
    case 'text':
      drawText(state, node, style, matrix, opacity);
      break;
    case 'image':
      drawImage(state, node, matrix, opacity);
      break;
    default:
      drawShape(state, node, style, matrix, opacity);
  }
  if (clipped) state.ctx.restore();
}

/** Renders a parsed SVG root into a 2D context sized `options.width × options.height`. */
export function renderSvgToContext(ctx: Context2D, root: SvgNode, options: SvgRasterOptions): void {
  const defs = new Map<string, SvgNode>();
  collectIds(root, defs);
  const viewBox = numbers(root.attributes.viewBox ?? '');
  const viewWidth = viewBox.length === 4 ? viewBox[2]! : length(root.attributes.width, options.width);
  const viewHeight = viewBox.length === 4 ? viewBox[3]! : length(root.attributes.height, options.height);
  const scaleX = options.width / viewWidth;
  const scaleY = options.height / viewHeight;
  const rootMatrix: Matrix = [scaleX, 0, 0, scaleY, -(viewBox[0] ?? 0) * scaleX, -(viewBox[1] ?? 0) * scaleY];
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (options.background) {
    ctx.globalAlpha = 1;
    ctx.fillStyle = options.background;
    ctx.fillRect(0, 0, options.width, options.height);
  }
  const state: RenderState = {
    ctx,
    defs,
    options,
    createPath: options.createPath ?? ((d?: string) => new Path2D(d)),
    patternCache: new Map(),
    deviceScale: Math.max(scaleX, scaleY),
  };
  // The root <svg> contributes presentation attributes (font-family) but no transform.
  const rootStyle = inheritStyle(DEFAULT_STYLE, root);
  root.children.forEach((child) => renderNode(state, child, rootStyle, rootMatrix, 1));
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
}

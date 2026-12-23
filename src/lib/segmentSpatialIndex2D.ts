const DEFAULT_MIN_CELL_SIZE_MM = 1_024;
const DEFAULT_MAX_CELL_SIZE_MM = 8_192;
const DEFAULT_MAX_CELLS_PER_SEGMENT = 64;
const BOUNDS_TREE_LEAF_SIZE = 8;

export interface SegmentSpatialIndexPoint2D {
  xMm: number;
  yMm: number;
}

/** Integer-millimetre line segment. Returned pair indexes refer to this input array. */
export interface SegmentSpatialIndexSegment2D {
  levelId: string;
  start: SegmentSpatialIndexPoint2D;
  end: SegmentSpatialIndexPoint2D;
}

export interface SegmentSpatialIndexOptions2D {
  minCellSizeMm?: number;
  maxCellSizeMm?: number;
  maxCellsPerSegment?: number;
  /** Maximum unique candidate pairs retained. The first extra pair returns a limit issue. */
  candidatePairLimit?: number;
}

export interface SegmentCandidatePair2D {
  /** Numeric de-duplication key: firstIndex * inputLength + secondIndex. */
  key: number;
  firstIndex: number;
  secondIndex: number;
}

export interface SegmentSpatialIndexLimitIssue2D {
  code: 'candidate-pair-limit';
  levelId: string;
  limit: number;
  /** A lower bound because enumeration stops as soon as the limit is exceeded. */
  observedAtLeast: number;
}

export interface SegmentSpatialIndexLevelStats2D {
  levelId: string;
  segmentCount: number;
  cellSizeMm: number;
  gridCellCount: number;
  gridEntryCount: number;
  localSegmentCount: number;
  macroSegmentCount: number;
}

export interface SegmentSpatialIndexResult2D {
  pairs: SegmentCandidatePair2D[];
  issue?: SegmentSpatialIndexLimitIssue2D;
  levels: SegmentSpatialIndexLevelStats2D[];
}

interface SegmentBounds2D {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

interface IndexedSegment2D {
  index: number;
  segment: SegmentSpatialIndexSegment2D;
  bounds: SegmentBounds2D;
}

interface GridCell2D {
  x: number;
  y: number;
}

interface TracedGridCells2D {
  cells: GridCell2D[];
  overflow: boolean;
}

interface BoundsTreeNode2D {
  bounds: SegmentBounds2D;
  entries?: IndexedSegment2D[];
  left?: BoundsTreeNode2D;
  right?: BoundsTreeNode2D;
}

/**
 * Builds a deterministic broadphase for exact segment intersection/overlap work.
 *
 * Short segments use a level-local adaptive uniform grid and supercover traversal. Segments that
 * cross more than `maxCellsPerSegment` cells are queried through a static bounds tree, avoiding
 * unbounded grid duplication while retaining macro-to-local and macro-to-macro candidates.
 * Pairs are AABB-filtered broadphase candidates; the caller still performs its exact predicate.
 */
export function buildSegmentSpatialIndex2D(
  segments: readonly SegmentSpatialIndexSegment2D[],
  options: SegmentSpatialIndexOptions2D = {},
): SegmentSpatialIndexResult2D {
  const minCellSizeMm = positiveInteger(options.minCellSizeMm, DEFAULT_MIN_CELL_SIZE_MM);
  const maxCellSizeMm = Math.max(minCellSizeMm, positiveInteger(options.maxCellSizeMm, DEFAULT_MAX_CELL_SIZE_MM));
  const maxCellsPerSegment = positiveInteger(options.maxCellsPerSegment, DEFAULT_MAX_CELLS_PER_SEGMENT);
  const candidatePairLimit = nonNegativeInteger(options.candidatePairLimit, Number.MAX_SAFE_INTEGER);
  const byLevel = new Map<string, IndexedSegment2D[]>();

  segments.forEach((segment, index) => {
    assertSegment(segment, index);
    const indexed = { index, segment, bounds: segmentBounds(segment) };
    const level = byLevel.get(segment.levelId) ?? [];
    level.push(indexed);
    byLevel.set(segment.levelId, level);
  });

  const pairKeys = new Set<number>();
  const pairs: SegmentCandidatePair2D[] = [];
  const levels: SegmentSpatialIndexLevelStats2D[] = [];
  let issue: SegmentSpatialIndexLimitIssue2D | undefined;

  const addPair = (first: IndexedSegment2D, second: IndexedSegment2D, levelId: string): boolean => {
    if (first.index === second.index || !boundsOverlap(first.bounds, second.bounds)) return true;
    const firstIndex = Math.min(first.index, second.index);
    const secondIndex = Math.max(first.index, second.index);
    const key = numericPairKey(firstIndex, secondIndex, segments.length);
    if (pairKeys.has(key)) return true;
    if (pairs.length >= candidatePairLimit) {
      issue = {
        code: 'candidate-pair-limit',
        levelId,
        limit: candidatePairLimit,
        observedAtLeast: candidatePairLimit + 1,
      };
      return false;
    }
    pairKeys.add(key);
    pairs.push({ key, firstIndex, secondIndex });
    return true;
  };

  const orderedLevels = [...byLevel.entries()].sort(([first], [second]) => first.localeCompare(second));
  for (const [levelId, entries] of orderedLevels) {
    const cellSizeMm = adaptiveCellSizeMm(entries, minCellSizeMm, maxCellSizeMm);
    const grid = new Map<string, IndexedSegment2D[]>();
    const macroEntries: IndexedSegment2D[] = [];
    let gridEntryCount = 0;

    entries.forEach((entry) => {
      const traced = traceSegmentGridCells(entry.segment, cellSizeMm, maxCellsPerSegment);
      if (traced.overflow) {
        macroEntries.push(entry);
        return;
      }
      traced.cells.forEach((cell) => {
        const key = gridCellKey(cell);
        const bucket = grid.get(key) ?? [];
        bucket.push(entry);
        grid.set(key, bucket);
        gridEntryCount += 1;
      });
    });

    for (const bucket of grid.values()) {
      for (let firstIndex = 0; firstIndex < bucket.length && !issue; firstIndex += 1) {
        for (let secondIndex = firstIndex + 1; secondIndex < bucket.length; secondIndex += 1) {
          if (!addPair(bucket[firstIndex], bucket[secondIndex], levelId)) break;
        }
      }
      if (issue) break;
    }

    if (!issue && macroEntries.length > 0) {
      const boundsTree = buildBoundsTree(entries);
      for (const macro of macroEntries) {
        queryBoundsTree(boundsTree, macro.bounds, (candidate) => {
          if (!issue) addPair(macro, candidate, levelId);
        });
        if (issue) break;
      }
    }

    levels.push({
      levelId,
      segmentCount: entries.length,
      cellSizeMm,
      gridCellCount: grid.size,
      gridEntryCount,
      localSegmentCount: entries.length - macroEntries.length,
      macroSegmentCount: macroEntries.length,
    });
    if (issue) break;
  }

  pairs.sort((first, second) => first.firstIndex - second.firstIndex || first.secondIndex - second.secondIndex);
  return { pairs, issue, levels };
}

function assertSegment(segment: SegmentSpatialIndexSegment2D, index: number): void {
  const coordinates = [segment.start.xMm, segment.start.yMm, segment.end.xMm, segment.end.yMm];
  if (!segment.levelId || !coordinates.every(Number.isSafeInteger)) {
    throw new TypeError(`Segment ${index} must have a levelId and safe integer millimetre coordinates`);
  }
}

function adaptiveCellSizeMm(
  entries: readonly IndexedSegment2D[],
  minCellSizeMm: number,
  maxCellSizeMm: number,
): number {
  if (entries.length === 0) return minCellSizeMm;
  const lengths = entries
    .map(({ segment }) => Math.hypot(segment.end.xMm - segment.start.xMm, segment.end.yMm - segment.start.yMm))
    .filter((length) => length > 0)
    .sort((first, second) => first - second);
  if (lengths.length === 0) return minCellSizeMm;
  const lowerMedian = lengths[Math.floor((lengths.length - 1) / 2)];
  const powerOfTwo = 2 ** Math.ceil(Math.log2(Math.max(1, lowerMedian)));
  return Math.min(maxCellSizeMm, Math.max(minCellSizeMm, powerOfTwo));
}

function traceSegmentGridCells(
  segment: SegmentSpatialIndexSegment2D,
  cellSizeMm: number,
  limit: number,
): TracedGridCells2D {
  let cellX = floorDivision(segment.start.xMm, cellSizeMm);
  let cellY = floorDivision(segment.start.yMm, cellSizeMm);
  const endCellX = floorDivision(segment.end.xMm, cellSizeMm);
  const endCellY = floorDivision(segment.end.yMm, cellSizeMm);
  const dx = segment.end.xMm - segment.start.xMm;
  const dy = segment.end.yMm - segment.start.yMm;
  const stepX = Math.sign(dx);
  const stepY = Math.sign(dy);
  const deltaX = stepX === 0 ? Number.POSITIVE_INFINITY : cellSizeMm / Math.abs(dx);
  const deltaY = stepY === 0 ? Number.POSITIVE_INFINITY : cellSizeMm / Math.abs(dy);
  const nextBoundaryX = stepX > 0 ? (cellX + 1) * cellSizeMm : cellX * cellSizeMm;
  const nextBoundaryY = stepY > 0 ? (cellY + 1) * cellSizeMm : cellY * cellSizeMm;
  let maximumX = stepX === 0 ? Number.POSITIVE_INFINITY : (nextBoundaryX - segment.start.xMm) / dx;
  let maximumY = stepY === 0 ? Number.POSITIVE_INFINITY : (nextBoundaryY - segment.start.yMm) / dy;
  const cells: GridCell2D[] = [];
  const seen = new Set<string>();

  const addCell = (x: number, y: number): boolean => {
    const key = `${x},${y}`;
    if (seen.has(key)) return true;
    if (cells.length >= limit) return false;
    seen.add(key);
    cells.push({ x, y });
    return true;
  };

  if (!addCell(cellX, cellY)) return { cells, overflow: true };
  while (cellX !== endCellX || cellY !== endCellY) {
    const equalityTolerance = Number.EPSILON * Math.max(1, Math.abs(maximumX), Math.abs(maximumY)) * 8;
    if (maximumX + equalityTolerance < maximumY) {
      cellX += stepX;
      maximumX += deltaX;
      if (!addCell(cellX, cellY)) return { cells, overflow: true };
      continue;
    }
    if (maximumY + equalityTolerance < maximumX) {
      cellY += stepY;
      maximumY += deltaY;
      if (!addCell(cellX, cellY)) return { cells, overflow: true };
      continue;
    }

    // A corner crossing touches both orthogonal neighbours as well as the diagonal cell.
    const nextCellX = cellX + stepX;
    const nextCellY = cellY + stepY;
    if (!addCell(nextCellX, cellY) || !addCell(cellX, nextCellY)) return { cells, overflow: true };
    cellX = nextCellX;
    cellY = nextCellY;
    maximumX += deltaX;
    maximumY += deltaY;
    if (!addCell(cellX, cellY)) return { cells, overflow: true };
  }
  return { cells, overflow: false };
}

function buildBoundsTree(entries: readonly IndexedSegment2D[]): BoundsTreeNode2D {
  const bounds = combinedBounds(entries);
  if (entries.length <= BOUNDS_TREE_LEAF_SIZE) return { bounds, entries: [...entries] };
  const splitOnX = bounds.maxX - bounds.minX >= bounds.maxY - bounds.minY;
  const ordered = [...entries].sort((first, second) => {
    const firstCenter = splitOnX
      ? first.bounds.minX + first.bounds.maxX
      : first.bounds.minY + first.bounds.maxY;
    const secondCenter = splitOnX
      ? second.bounds.minX + second.bounds.maxX
      : second.bounds.minY + second.bounds.maxY;
    return firstCenter - secondCenter || first.index - second.index;
  });
  const middle = Math.floor(ordered.length / 2);
  return {
    bounds,
    left: buildBoundsTree(ordered.slice(0, middle)),
    right: buildBoundsTree(ordered.slice(middle)),
  };
}

function queryBoundsTree(
  node: BoundsTreeNode2D,
  query: SegmentBounds2D,
  visit: (entry: IndexedSegment2D) => void,
): void {
  if (!boundsOverlap(node.bounds, query)) return;
  if (node.entries) {
    node.entries.forEach((entry) => {
      if (boundsOverlap(entry.bounds, query)) visit(entry);
    });
    return;
  }
  if (node.left) queryBoundsTree(node.left, query, visit);
  if (node.right) queryBoundsTree(node.right, query, visit);
}

function combinedBounds(entries: readonly IndexedSegment2D[]): SegmentBounds2D {
  return entries.reduce<SegmentBounds2D>((combined, entry) => ({
    minX: Math.min(combined.minX, entry.bounds.minX),
    minY: Math.min(combined.minY, entry.bounds.minY),
    maxX: Math.max(combined.maxX, entry.bounds.maxX),
    maxY: Math.max(combined.maxY, entry.bounds.maxY),
  }), {
    minX: Number.POSITIVE_INFINITY,
    minY: Number.POSITIVE_INFINITY,
    maxX: Number.NEGATIVE_INFINITY,
    maxY: Number.NEGATIVE_INFINITY,
  });
}

function segmentBounds(segment: SegmentSpatialIndexSegment2D): SegmentBounds2D {
  return {
    minX: Math.min(segment.start.xMm, segment.end.xMm),
    minY: Math.min(segment.start.yMm, segment.end.yMm),
    maxX: Math.max(segment.start.xMm, segment.end.xMm),
    maxY: Math.max(segment.start.yMm, segment.end.yMm),
  };
}

function boundsOverlap(first: SegmentBounds2D, second: SegmentBounds2D): boolean {
  return first.minX <= second.maxX && second.minX <= first.maxX
    && first.minY <= second.maxY && second.minY <= first.maxY;
}

function numericPairKey(firstIndex: number, secondIndex: number, segmentCount: number): number {
  const key = firstIndex * segmentCount + secondIndex;
  if (!Number.isSafeInteger(key)) throw new RangeError('Segment count is too large for numeric pair keys');
  return key;
}

function gridCellKey(cell: GridCell2D): string {
  return `${cell.x},${cell.y}`;
}

function floorDivision(value: number, divisor: number): number {
  return Math.floor(value / divisor);
}

function positiveInteger(value: number | undefined, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 1
    ? Math.floor(value)
    : fallback;
}

function nonNegativeInteger(value: number | undefined, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
    ? Math.floor(value)
    : fallback;
}

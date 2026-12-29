export type ArtifactKind = 'glb' | 'png';

export interface ArtifactAuditIssue {
  code: string;
  path: string;
  message: string;
}

export interface ArtifactAuditBase {
  schemaVersion: 'floorplan-artifact-audit/v1';
  kind: ArtifactKind;
  ok: boolean;
  byteLength: number;
  sha256: string | null;
  issues: ArtifactAuditIssue[];
}

export interface GlbAuditDetails {
  version: number | null;
  declaredLength: number | null;
  generator: string | null;
  sceneCount: number;
  nodeCount: number;
  reachableNodeCount: number;
  meshCount: number;
  reachableMeshCount: number;
  primitiveCount: number;
  accessorCount: number;
  bufferViewCount: number;
  binaryByteLength: number;
  nodeNames: string[];
  visualizationOnlyMarkers: number;
  semanticNodeCount: number;
  semanticIdentifierCount: number;
  integerMillimetreValueCount: number;
  /** Only present when a recognized source-reference decimal field was inspected. */
  sourceReferenceDecimalMillimetreValueCount?: number;
  semanticSha256: string | null;
}

export interface GlbAuditResult extends ArtifactAuditBase {
  kind: 'glb';
  details: GlbAuditDetails;
}

export interface PngChunkAudit {
  type: string;
  length: number;
  crcOk: boolean;
}

export interface PngAuditDetails {
  width: number | null;
  height: number | null;
  bitDepth: number | null;
  colorType: number | null;
  interlace: number | null;
  chunkCount: number;
  idatByteLength: number;
  inflatedByteLength: number | null;
  expectedInflatedByteLength: number | null;
  chunks: PngChunkAudit[];
}

export interface PngAuditResult extends ArtifactAuditBase {
  kind: 'png';
  details: PngAuditDetails;
}

export interface CommonArtifactAuditOptions {
  expectedSha256?: string;
}

export interface GlbAuditOptions extends CommonArtifactAuditOptions {
  forbiddenNames?: readonly string[];
  requireReachableMesh?: boolean;
  requireSemanticNodes?: boolean;
  expectedSemanticSha256?: string;
}

export interface PngAuditOptions extends CommonArtifactAuditOptions {
  expectedWidth?: number;
  expectedHeight?: number;
  maxDimension?: number;
  maxPixelCount?: number;
}

type JsonRecord = Record<string, unknown>;

const GLB_MAGIC = 0x46546c67;
const GLB_JSON_CHUNK = 0x4e4f534a;
const GLB_BIN_CHUNK = 0x004e4942;
const PNG_SIGNATURE = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const PNG_CRITICAL_CHUNKS = new Set(['IHDR', 'PLTE', 'IDAT', 'IEND']);
const COMPONENT_BYTES: Record<number, number> = {
  5120: 1,
  5121: 1,
  5122: 2,
  5123: 2,
  5125: 4,
  5126: 4,
};
const ACCESSOR_SHAPES: Record<string, readonly [columns: number, rows: number]> = {
  SCALAR: [1, 1],
  VEC2: [1, 2],
  VEC3: [1, 3],
  VEC4: [1, 4],
  MAT2: [2, 2],
  MAT3: [3, 3],
  MAT4: [4, 4],
};

interface AccessorLayout {
  valid: boolean;
  componentType: number;
  componentCount: number;
  componentOffsets: number[];
  count: number;
  type: string;
  absoluteOffset: number;
  stride: number;
  elementByteLength: number;
  hasSparse: boolean;
}

function bytesOf(input: ArrayBuffer | Uint8Array): Uint8Array {
  return input instanceof Uint8Array
    ? new Uint8Array(input.buffer, input.byteOffset, input.byteLength)
    : new Uint8Array(input);
}

function recordOf(value: unknown): JsonRecord | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value) ? value as JsonRecord : null;
}

function arrayOf(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function integer(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value);
}

function normalizedHash(value: string): string {
  return value.trim().toLowerCase();
}

const GLB_SEMANTIC_EXACT_KEYS = new Set([
  'sourceGeometryUnit',
  'facadeStoreyRole',
  'facadeAssemblyElementKind',
  'facadeAssemblyElementRole',
  'facadeAssemblyLayer',
  'facadeMaterialLayer',
  'verticalKind',
  'verticalDirection',
  'floorPenetration',
  'passThrough',
  'isStop',
  'rotationMilliDegrees',
  'targetGlazingPermille',
]);

function isGlbSemanticKey(key: string): boolean {
  return GLB_SEMANTIC_EXACT_KEYS.has(key)
    || /(?:Id|Ids|Mm|Ppm)$/.test(key)
    || key.includes('RectMm');
}

function hasFloorplanSemanticIdentity(extras: JsonRecord): boolean {
  return Object.keys(extras).some((key) => (
    /(?:Id|Ids)$/.test(key)
    && /^(?:facade|vertical|fixture|zone|level|wall|opening|footprint|sourceConnection|sourceLevel|selectable|asset)/i.test(key)
  ));
}

function canonicalSemanticValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalSemanticValue);
  const record = recordOf(value);
  if (!record) return value;
  return Object.fromEntries(
    Object.keys(record).sort().map((key) => [key, canonicalSemanticValue(record[key])]),
  );
}

function semanticProjection(extras: JsonRecord): JsonRecord {
  return Object.fromEntries(
    Object.keys(extras)
      .filter(isGlbSemanticKey)
      .sort()
      .map((key) => [key, canonicalSemanticValue(extras[key])]),
  );
}

function semanticNodeGeometryProjection(node: JsonRecord): JsonRecord {
  const transform = Object.fromEntries(
    ['matrix', 'translation', 'rotation', 'scale']
      .filter((key) => node[key] !== undefined)
      .map((key) => [key, canonicalSemanticValue(node[key])]),
  );
  return {
    mesh: integer(node.mesh) ? node.mesh : null,
    transform,
  };
}

function collectSemanticIdentifiers(value: unknown, key: string, result: Set<string>): void {
  if (/(?:Id|Ids)$/.test(key)) {
    if (typeof value === 'string' && value.length > 0) result.add(value);
    else if (Array.isArray(value)) value.forEach((item) => {
      if (typeof item === 'string' && item.length > 0) result.add(item);
    });
  }
  const record = recordOf(value);
  if (record) Object.entries(record).forEach(([childKey, child]) => collectSemanticIdentifiers(child, childKey, result));
}

/** Narrow authored reference schema, not a general relaxation of mm authority.
 * The producer profile is recognized from serialized metadata, not authenticated
 * asset provenance by this audit. Numeric semantic hashing is unchanged. */
const TRE_REFERENCE_SOURCE_PINS:Readonly<Record<string,Readonly<Record<string,string>>>>={
  'tanico-tre-wt90nb':{near:'0d9cbbe8d6eb5808fa6a6011b1784a1308bd42db821af8e51de2070745b3397f',far:'c4e4b7fd2b1309b94892d9aad59f74d39bace16f2c4f3d9fa52648e496d5ad97'},
  'tanico-tre-wt150nb':{near:'3e21cdca239a063934374af34548a76255cd2b9b78f5d02d0e74c90b1d24a8cd',far:'02ff33d56489c28d9b6b3dae6bac6fc8e1a75d0ded76925273cce58364be8ab1'},
};
type SourceReferenceDecimalShape='positive-scalar'|number;
function sourceReferenceDecimalShape(extras:JsonRecord,key:string):SourceReferenceDecimalShape|null {
  const preset=extras.importedAssetVerifiedPresetId,lod=extras.importedAssetVerifiedLod;
  if (typeof preset==='string'&&Object.hasOwn(TRE_REFERENCE_SOURCE_PINS,preset)&&typeof lod==='string'&&Object.hasOwn(TRE_REFERENCE_SOURCE_PINS[preset],lod)
      &&extras.importedAssetVerifiedSha256===TRE_REFERENCE_SOURCE_PINS[preset][lod]
      &&extras.importedAssetTransformAuditVersion==='imported-fixture-transform-v1'
      &&extras.importedAssetDimensionScope==='static-no-backguard-removable-solid-panel-reference'
      &&extras.importedAssetTargetUnit==='mm'&&extras.importedAssetBackguardState==='absent') {
    if(key==='importedAssetReferenceWorktopSheetThicknessMm')return 'positive-scalar';
    if(key==='importedAssetReferenceSlatPanelGapMm'&&extras.importedAssetReferenceSlatPanelGapStatus==='independent-estimate')return 'positive-scalar';
    if(key==='importedAssetReferenceSlatPanelVisualWidthsMm'&&extras.importedAssetReferenceSlatPanelVisualWidthStatus==='independent-estimate')return preset==='tanico-tre-wt90nb'?2:4;
  }
  const nativePreset=extras.assetId;
  if(key==='worktopSheetThicknessMm'&&typeof nativePreset==='string'&&Object.hasOwn(TRE_REFERENCE_SOURCE_PINS,nativePreset)
      &&extras.revision==='0.1.0'&&typeof extras.lod==='string'&&Object.hasOwn(TRE_REFERENCE_SOURCE_PINS[nativePreset],extras.lod)
      &&extras.placementMode==='floor'&&extras.manufacturerEndorsement===false&&extras.backguardIncluded===false)return 'positive-scalar';
  return null;
}
function positiveDeciMillimetre(value:unknown):boolean {
  if(typeof value!=='number'||!Number.isFinite(value)||value<=0)return false;
  const ticks=value*10;
  return Number.isSafeInteger(ticks)&&ticks/10===value;
}
function inspectSourceReferenceDecimal(
 value:unknown,shape:SourceReferenceDecimalShape,key:string,path:string,
 issue:(code:string,path:string,message:string)=>void,
):number {
 const invalid=(where:string,item:unknown)=>issue('GLB_SEMANTIC_SOURCE_DECIMAL_INVALID',where,`${key} reference requires a finite positive exact 0.1 mm value with safe deci-mm ticks; received ${String(item)}.`);
 if(shape==='positive-scalar'){if(!positiveDeciMillimetre(value))invalid(path,value);return 1;}
 if(!Array.isArray(value)||value.length!==shape){
   issue('GLB_SEMANTIC_SOURCE_DECIMAL_SHAPE_INVALID',path,`${key} reference requires exactly ${shape} numeric values.`);return 1;
 }
 value.forEach((item,index)=>{if(!positiveDeciMillimetre(item))invalid(`${path}[${index}]`,item);});
 return value.length;
}

function inspectIntegerSemanticValues(
  value: unknown,
  key: string,
  path: string,
  issue: (code: string, path: string, message: string) => void,
): number {
  let count = 0;
  const integerSemantic = /(?:Mm|Ppm)$/.test(key);
  const record = recordOf(value);
  if (integerSemantic && Array.isArray(value)) {
    value.forEach((item, index) => {
      const itemRecord = recordOf(item);
      if (itemRecord) {
        Object.entries(itemRecord).forEach(([childKey, child]) => {
          count += inspectIntegerSemanticValues(child, childKey, `${path}[${index}].${childKey}`, issue);
        });
        return;
      }
      count += 1;
      if (typeof item !== 'number' || !Number.isSafeInteger(item)) {
        issue('GLB_SEMANTIC_INTEGER_INVALID', `${path}[${index}]`, `${key} values must be finite safe integers; received ${String(item)}.`);
      }
    });
  } else if (integerSemantic && !record) {
    count += 1;
    if (typeof value !== 'number' || !Number.isSafeInteger(value)) {
      issue('GLB_SEMANTIC_INTEGER_INVALID', path, `${key} must be a finite safe integer; received ${String(value)}.`);
    }
  }
  if (record) {
    Object.entries(record).forEach(([childKey, child]) => {
      count += inspectIntegerSemanticValues(child, childKey, `${path}.${childKey}`, issue);
    });
  }
  return count;
}

export async function sha256Hex(input: ArrayBuffer | Uint8Array): Promise<string> {
  const bytes = bytesOf(input);
  if (!globalThis.crypto?.subtle) throw new Error('Web Crypto SHA-256 is unavailable.');
  const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes.slice().buffer);
  return [...new Uint8Array(digest)].map((value) => value.toString(16).padStart(2, '0')).join('');
}

function addExpectedHashIssue(
  issues: ArtifactAuditIssue[],
  expectedSha256: string | undefined,
  actualSha256: string | null,
) {
  if (!expectedSha256 || !actualSha256) return;
  if (normalizedHash(expectedSha256) !== actualSha256) {
    issues.push({
      code: 'ARTIFACT_SHA256_MISMATCH',
      path: '$.sha256',
      message: `Expected SHA-256 ${normalizedHash(expectedSha256)}, received ${actualSha256}.`,
    });
  }
}

async function artifactHash(bytes: Uint8Array, issues: ArtifactAuditIssue[]): Promise<string | null> {
  try {
    return await sha256Hex(bytes);
  } catch (error) {
    issues.push({
      code: 'ARTIFACT_SHA256_UNAVAILABLE',
      path: '$.sha256',
      message: error instanceof Error ? error.message : String(error),
    });
    return null;
  }
}

export async function auditGlbArtifact(
  input: ArrayBuffer | Uint8Array,
  options: GlbAuditOptions = {},
): Promise<GlbAuditResult> {
  const bytes = bytesOf(input);
  const issues: ArtifactAuditIssue[] = [];
  const details: GlbAuditDetails = {
    version: null,
    declaredLength: null,
    generator: null,
    sceneCount: 0,
    nodeCount: 0,
    reachableNodeCount: 0,
    meshCount: 0,
    reachableMeshCount: 0,
    primitiveCount: 0,
    accessorCount: 0,
    bufferViewCount: 0,
    binaryByteLength: 0,
    nodeNames: [],
    visualizationOnlyMarkers: 0,
    semanticNodeCount: 0,
    semanticIdentifierCount: 0,
    integerMillimetreValueCount: 0,
    semanticSha256: null,
  };
  const sha256 = await artifactHash(bytes, issues);
  addExpectedHashIssue(issues, options.expectedSha256, sha256);
  const issue = (code: string, path: string, message: string) => issues.push({ code, path, message });

  if (bytes.byteLength < 12) {
    issue('GLB_HEADER_TRUNCATED', '$', `GLB header requires 12 bytes; received ${bytes.byteLength}.`);
    return { schemaVersion: 'floorplan-artifact-audit/v1', kind: 'glb', ok: false, byteLength: bytes.byteLength, sha256, issues, details };
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const magic = view.getUint32(0, true);
  details.version = view.getUint32(4, true);
  details.declaredLength = view.getUint32(8, true);
  if (magic !== GLB_MAGIC) issue('GLB_SIGNATURE_INVALID', '$.header.magic', `Expected glTF magic 0x${GLB_MAGIC.toString(16)}, received 0x${magic.toString(16)}.`);
  if (details.version !== 2) issue('GLB_VERSION_UNSUPPORTED', '$.header.version', `Only GLB version 2 is accepted; received ${details.version}.`);
  if (details.declaredLength !== bytes.byteLength) issue('GLB_LENGTH_MISMATCH', '$.header.length', `Header declares ${details.declaredLength} bytes; file contains ${bytes.byteLength}.`);

  const chunks: Array<{ type: number; data: Uint8Array; offset: number }> = [];
  let offset = 12;
  while (offset < bytes.byteLength) {
    if (offset + 8 > bytes.byteLength) {
      issue('GLB_CHUNK_HEADER_TRUNCATED', `$.chunks[${chunks.length}]`, `Chunk header at byte ${offset} is truncated.`);
      break;
    }
    const length = view.getUint32(offset, true);
    const type = view.getUint32(offset + 4, true);
    if (length % 4 !== 0) issue('GLB_CHUNK_ALIGNMENT_INVALID', `$.chunks[${chunks.length}].length`, `Chunk length ${length} is not 4-byte aligned.`);
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    if (dataEnd > bytes.byteLength || dataEnd < dataStart) {
      issue('GLB_CHUNK_RANGE_INVALID', `$.chunks[${chunks.length}]`, `Chunk range ${dataStart}..${dataEnd} exceeds ${bytes.byteLength} bytes.`);
      break;
    }
    chunks.push({ type, data: bytes.subarray(dataStart, dataEnd), offset });
    offset = dataEnd;
  }
  if (offset !== bytes.byteLength) issue('GLB_TRAILING_OR_MISSING_BYTES', '$.chunks', `Chunk walk stopped at ${offset} of ${bytes.byteLength} bytes.`);
  if (chunks.length === 0 || chunks[0].type !== GLB_JSON_CHUNK) issue('GLB_JSON_CHUNK_MISSING', '$.chunks[0]', 'The first GLB chunk must be JSON.');
  const jsonChunks = chunks.filter((chunk) => chunk.type === GLB_JSON_CHUNK);
  const binChunks = chunks.filter((chunk) => chunk.type === GLB_BIN_CHUNK);
  if (jsonChunks.length !== 1) issue('GLB_JSON_CHUNK_COUNT_INVALID', '$.chunks', `Expected exactly one JSON chunk; received ${jsonChunks.length}.`);
  if (binChunks.length > 1) issue('GLB_BIN_CHUNK_COUNT_INVALID', '$.chunks', `Expected at most one BIN chunk; received ${binChunks.length}.`);
  chunks.forEach((chunk, index) => {
    if (chunk.type !== GLB_JSON_CHUNK && chunk.type !== GLB_BIN_CHUNK) {
      issue('GLB_CHUNK_TYPE_UNKNOWN', `$.chunks[${index}].type`, `Unsupported chunk type 0x${chunk.type.toString(16)} at byte ${chunk.offset}.`);
    }
  });
  const bin = binChunks[0]?.data ?? new Uint8Array();
  details.binaryByteLength = bin.byteLength;
  const jsonChunk = jsonChunks[0];
  if (!jsonChunk) {
    return { schemaVersion: 'floorplan-artifact-audit/v1', kind: 'glb', ok: false, byteLength: bytes.byteLength, sha256, issues, details };
  }

  let document: JsonRecord | null = null;
  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(jsonChunk.data).trimEnd();
    document = recordOf(JSON.parse(text));
    if (!document) issue('GLB_JSON_ROOT_INVALID', '$.json', 'glTF JSON root must be an object.');
  } catch (error) {
    issue('GLB_JSON_INVALID', '$.json', error instanceof Error ? error.message : String(error));
  }
  if (!document) {
    return { schemaVersion: 'floorplan-artifact-audit/v1', kind: 'glb', ok: false, byteLength: bytes.byteLength, sha256, issues, details };
  }

  const asset = recordOf(document.asset);
  if (!asset || asset.version !== '2.0') issue('GLB_ASSET_VERSION_INVALID', '$.asset.version', 'glTF asset.version must be exactly "2.0".');
  details.generator = typeof asset?.generator === 'string' ? asset.generator : null;
  const scenes = arrayOf(document.scenes);
  const nodes = arrayOf(document.nodes);
  const meshes = arrayOf(document.meshes);
  const accessors = arrayOf(document.accessors);
  const bufferViews = arrayOf(document.bufferViews);
  const buffers = arrayOf(document.buffers);
  details.sceneCount = scenes.length;
  details.nodeCount = nodes.length;
  details.meshCount = meshes.length;
  details.accessorCount = accessors.length;
  details.bufferViewCount = bufferViews.length;
  details.nodeNames = nodes.flatMap((node) => {
    const name = recordOf(node)?.name;
    return typeof name === 'string' ? [name] : [];
  });
  if (scenes.length === 0) issue('GLB_SCENE_MISSING', '$.scenes', 'At least one scene is required.');
  const defaultScene = document.scene === undefined ? 0 : document.scene;
  if (!integer(defaultScene) || defaultScene < 0 || defaultScene >= scenes.length) issue('GLB_DEFAULT_SCENE_INVALID', '$.scene', `Default scene index ${String(defaultScene)} is out of range.`);

  if (buffers.length !== 1) issue('GLB_BUFFER_COUNT_INVALID', '$.buffers', `Self-contained floorplan GLB requires exactly one buffer; received ${buffers.length}.`);
  const buffer = recordOf(buffers[0]);
  let declaredBufferByteLength = bin.byteLength;
  if (!buffer) {
    issue('GLB_BUFFER_INVALID', '$.buffers[0]', 'Buffer definition is missing or invalid.');
  } else {
    if (buffer.uri !== undefined) issue('GLB_EXTERNAL_BUFFER_FORBIDDEN', '$.buffers[0].uri', 'External/data URI buffers are forbidden in a self-contained GLB.');
    if (!integer(buffer.byteLength) || buffer.byteLength < 0) {
      issue('GLB_BUFFER_LENGTH_INVALID', '$.buffers[0].byteLength', 'Buffer byteLength must be a non-negative safe integer.');
    } else if (buffer.byteLength > bin.byteLength || bin.byteLength - buffer.byteLength > 3) {
      issue('GLB_BUFFER_RANGE_INVALID', '$.buffers[0].byteLength', `Buffer declares ${buffer.byteLength} bytes but BIN chunk contains ${bin.byteLength}.`);
    } else {
      declaredBufferByteLength = buffer.byteLength;
      if (bin.subarray(buffer.byteLength).some((value) => value !== 0)) issue('GLB_BIN_PADDING_INVALID', '$.chunks.BIN', 'BIN padding bytes must be zero.');
    }
  }

  const validBufferViews = bufferViews.map((candidate, index) => {
    const item = recordOf(candidate);
    if (!item) {
      issue('GLB_BUFFER_VIEW_INVALID', `$.bufferViews[${index}]`, 'BufferView must be an object.');
      return null;
    }
    const bufferIndex = item.buffer;
    const byteOffset = item.byteOffset ?? 0;
    const byteLength = item.byteLength;
    const byteStride = item.byteStride;
    const rangeEnd = integer(byteOffset) && integer(byteLength) ? byteOffset + byteLength : Number.NaN;
    let valid = true;
    if (bufferIndex !== 0) {
      issue('GLB_BUFFER_VIEW_BUFFER_INVALID', `$.bufferViews[${index}].buffer`, 'BufferView must reference the embedded buffer 0.');
      valid = false;
    }
    if (!integer(byteOffset) || byteOffset < 0 || !integer(byteLength) || byteLength < 0 || !Number.isSafeInteger(rangeEnd) || rangeEnd > declaredBufferByteLength) {
      issue('GLB_BUFFER_VIEW_RANGE_INVALID', `$.bufferViews[${index}]`, `BufferView range ${String(byteOffset)} + ${String(byteLength)} exceeds declared buffer length ${declaredBufferByteLength}.`);
      valid = false;
    }
    if (byteStride !== undefined && (!integer(byteStride) || byteStride < 4 || byteStride > 252 || byteStride % 4 !== 0)) {
      issue('GLB_BUFFER_VIEW_STRIDE_INVALID', `$.bufferViews[${index}].byteStride`, `byteStride ${String(byteStride)} must be a 4-byte multiple from 4 through 252.`);
      valid = false;
    }
    if (item.target !== undefined && ![34962, 34963].includes(item.target as number)) {
      issue('GLB_BUFFER_VIEW_TARGET_INVALID', `$.bufferViews[${index}].target`, `BufferView target ${String(item.target)} is invalid.`);
      valid = false;
    }
    return valid ? { byteOffset: byteOffset as number, byteLength: byteLength as number, byteStride: byteStride as number | undefined } : null;
  });

  const accessorLayouts: AccessorLayout[] = accessors.map((candidate, index) => {
    const path = `$.accessors[${index}]`;
    const item = recordOf(candidate);
    const invalid: AccessorLayout = { valid: false, componentType: 0, componentCount: 0, componentOffsets: [], count: 0, type: '', absoluteOffset: 0, stride: 0, elementByteLength: 0, hasSparse: false };
    if (!item) {
      issue('GLB_ACCESSOR_INVALID', path, 'Accessor must be an object.');
      return invalid;
    }
    const componentTypeValue = item.componentType;
    const componentBytes = integer(componentTypeValue) ? COMPONENT_BYTES[componentTypeValue] : undefined;
    const shape = typeof item.type === 'string' ? ACCESSOR_SHAPES[item.type] : undefined;
    const count = item.count;
    if (!componentBytes) issue('GLB_ACCESSOR_COMPONENT_TYPE_INVALID', `${path}.componentType`, `Unsupported componentType ${String(componentTypeValue)}.`);
    if (!shape) issue('GLB_ACCESSOR_TYPE_INVALID', `${path}.type`, `Unsupported accessor type ${String(item.type)}.`);
    if (!integer(count) || count < 0) issue('GLB_ACCESSOR_COUNT_INVALID', `${path}.count`, `Accessor count ${String(count)} is invalid.`);
    if (!componentBytes || !shape || !integer(count) || count < 0) return invalid;
    const componentType = componentTypeValue as number;
    const [columns, rows] = shape;
    const columnBytes = rows * componentBytes;
    const alignedColumnBytes = columns > 1 ? Math.ceil(columnBytes / 4) * 4 : columnBytes;
    const elementByteLength = columns * alignedColumnBytes;
    const componentOffsets = Array.from({ length: columns * rows }, (_, componentIndex) => {
      const column = Math.floor(componentIndex / rows);
      const row = componentIndex % rows;
      return column * alignedColumnBytes + row * componentBytes;
    });
    const bufferViewIndex = item.bufferView;
    const accessorOffset = item.byteOffset ?? 0;
    const numericAccessorOffset = integer(accessorOffset) && accessorOffset >= 0 ? accessorOffset : 0;
    const hasSparse = item.sparse !== undefined;
    let absoluteOffset = 0;
    let stride = elementByteLength;
    let valid = true;
    if (!integer(accessorOffset) || accessorOffset < 0 || accessorOffset % componentBytes !== 0) {
      issue('GLB_ACCESSOR_OFFSET_INVALID', `${path}.byteOffset`, `Accessor byteOffset ${String(accessorOffset)} is negative, non-integer, or misaligned.`);
      valid = false;
    }
    if (item.normalized !== undefined && typeof item.normalized !== 'boolean') {
      issue('GLB_ACCESSOR_NORMALIZED_INVALID', `${path}.normalized`, 'normalized must be boolean when present.');
      valid = false;
    }
    if (hasSparse) {
      issue('GLB_SPARSE_ACCESSOR_UNSUPPORTED', `${path}.sparse`, 'Sparse accessors are rejected because exact reconstructed values cannot be independently proven by this audit profile.');
      valid = false;
    }
    if (bufferViewIndex === undefined) {
      if (!hasSparse) {
        issue('GLB_ACCESSOR_STORAGE_MISSING', path, 'Accessor requires a bufferView or sparse storage.');
        valid = false;
      }
    } else if (!integer(bufferViewIndex) || bufferViewIndex < 0 || bufferViewIndex >= validBufferViews.length || !validBufferViews[bufferViewIndex]) {
      issue('GLB_ACCESSOR_BUFFER_VIEW_INVALID', `${path}.bufferView`, `Accessor references invalid bufferView ${String(bufferViewIndex)}.`);
      valid = false;
    } else {
      const source = validBufferViews[bufferViewIndex];
      stride = source?.byteStride ?? elementByteLength;
      if (stride < elementByteLength) {
        issue('GLB_ACCESSOR_STRIDE_TOO_SMALL', path, `Stride ${stride} is smaller than element size ${elementByteLength}.`);
        valid = false;
      }
      if (stride % componentBytes !== 0) {
        issue('GLB_ACCESSOR_STRIDE_MISALIGNED', path, `Stride ${stride} is not aligned to ${componentBytes}-byte components.`);
        valid = false;
      }
      const relativeEnd = count === 0 ? numericAccessorOffset : numericAccessorOffset + (count - 1) * stride + elementByteLength;
      if (!Number.isSafeInteger(relativeEnd) || relativeEnd > (source?.byteLength ?? 0)) {
        issue('GLB_ACCESSOR_RANGE_INVALID', path, `Accessor ends at ${relativeEnd} within a ${source?.byteLength ?? 0}-byte bufferView.`);
        valid = false;
      }
      absoluteOffset = (source?.byteOffset ?? 0) + numericAccessorOffset;
      if (absoluteOffset % componentBytes !== 0) {
        issue('GLB_ACCESSOR_ABSOLUTE_OFFSET_MISALIGNED', path, `Absolute byte offset ${absoluteOffset} is not aligned to ${componentBytes}-byte components.`);
        valid = false;
      }
    }
    for (const boundKey of ['min', 'max'] as const) {
      if (item[boundKey] === undefined) continue;
      const bound = arrayOf(item[boundKey]);
      if (bound.length !== columns * rows || bound.some((value) => typeof value !== 'number' || !Number.isFinite(value))) {
        issue('GLB_ACCESSOR_BOUND_INVALID', `${path}.${boundKey}`, `${boundKey} must contain ${columns * rows} finite numbers.`);
      }
    }
    const min = arrayOf(item.min);
    const max = arrayOf(item.max);
    if (min.length === max.length && min.some((value, componentIndex) => typeof value === 'number' && typeof max[componentIndex] === 'number' && value > max[componentIndex])) {
      issue('GLB_ACCESSOR_BOUND_ORDER_INVALID', path, 'Accessor min exceeds max.');
    }
    return { valid, componentType, componentCount: columns * rows, componentOffsets, count, type: item.type as string, absoluteOffset, stride, elementByteLength, hasSparse };
  });

  const binView = new DataView(bin.buffer, bin.byteOffset, bin.byteLength);
  accessorLayouts.forEach((layout, accessorIndex) => {
    if (!layout.valid || layout.componentType !== 5126) return;
    const actualMin = Array.from({ length: layout.componentCount }, () => Number.POSITIVE_INFINITY);
    const actualMax = Array.from({ length: layout.componentCount }, () => Number.NEGATIVE_INFINITY);
    let finite = true;
    for (let element = 0; element < layout.count; element += 1) {
      for (let componentIndex = 0; componentIndex < layout.componentOffsets.length; componentIndex += 1) {
        const componentOffset = layout.componentOffsets[componentIndex];
        const value = binView.getFloat32(layout.absoluteOffset + element * layout.stride + componentOffset, true);
        if (!Number.isFinite(value)) {
          issue('GLB_ACCESSOR_NONFINITE', `$.accessors[${accessorIndex}]`, `Accessor contains ${String(value)} at element ${element}.`);
          finite = false;
          break;
        }
        actualMin[componentIndex] = Math.min(actualMin[componentIndex], value);
        actualMax[componentIndex] = Math.max(actualMax[componentIndex], value);
      }
      if (!finite) break;
    }
    if (!finite || layout.count === 0) return;
    const accessor = recordOf(accessors[accessorIndex]);
    for (const [boundKey, actual] of [['min', actualMin], ['max', actualMax]] as const) {
      const declared = arrayOf(accessor?.[boundKey]);
      if (declared.length !== layout.componentCount || declared.some((value) => typeof value !== 'number' || !Number.isFinite(value))) continue;
      const mismatch = declared.some((value, componentIndex) => {
        const expected = actual[componentIndex];
        const tolerance = Math.max(1e-6, Math.abs(expected) * 1e-6);
        return Math.abs((value as number) - expected) > tolerance;
      });
      if (mismatch) issue('GLB_ACCESSOR_BOUND_MISMATCH', `$.accessors[${accessorIndex}].${boundKey}`, `Declared ${boundKey} does not match decoded FLOAT data.`);
    }
  });

  const readUnsigned = (layout: AccessorLayout, element: number): number | null => {
    const offsetAt = layout.absoluteOffset + element * layout.stride;
    if (layout.componentType === 5121) return binView.getUint8(offsetAt);
    if (layout.componentType === 5123) return binView.getUint16(offsetAt, true);
    if (layout.componentType === 5125) return binView.getUint32(offsetAt, true);
    return null;
  };

  const reachableNodes = new Set<number>();
  const reachableMeshes = new Set<number>();
  const visiting = new Set<number>();
  const cameras = arrayOf(document.cameras);
  const skins = arrayOf(document.skins);
  const semanticRecords: string[] = [];
  const semanticIdentifiers = new Set<string>();
  nodes.forEach((candidate, nodeIndex) => {
    const node = recordOf(candidate);
    const path = `$.nodes[${nodeIndex}]`;
    if (!node) {
      issue('GLB_NODE_INVALID', path, 'Node must be an object.');
      return;
    }
    if (node.mesh !== undefined && (!integer(node.mesh) || node.mesh < 0 || node.mesh >= meshes.length)) issue('GLB_NODE_MESH_INVALID', `${path}.mesh`, `Mesh index ${String(node.mesh)} is out of range.`);
    if (node.camera !== undefined && (!integer(node.camera) || node.camera < 0 || node.camera >= cameras.length)) issue('GLB_NODE_CAMERA_INVALID', `${path}.camera`, `Camera index ${String(node.camera)} is out of range.`);
    if (node.skin !== undefined && (!integer(node.skin) || node.skin < 0 || node.skin >= skins.length)) issue('GLB_NODE_SKIN_INVALID', `${path}.skin`, `Skin index ${String(node.skin)} is out of range.`);
    const children = arrayOf(node.children);
    const childIndices = new Set<number>();
    children.forEach((child, childIndex) => {
      if (!integer(child) || child < 0 || child >= nodes.length) issue('GLB_NODE_REFERENCE_INVALID', `${path}.children[${childIndex}]`, `Node index ${String(child)} is out of range.`);
      else if (childIndices.has(child)) issue('GLB_NODE_CHILD_DUPLICATE', `${path}.children[${childIndex}]`, `Node ${child} is listed more than once.`);
      else childIndices.add(child);
    });
    const vectors: Array<[key: string, length: number]> = [['translation', 3], ['rotation', 4], ['scale', 3], ['matrix', 16]];
    vectors.forEach(([key, length]) => {
      if (node[key] === undefined) return;
      const values = arrayOf(node[key]);
      if (values.length !== length || values.some((value) => typeof value !== 'number' || !Number.isFinite(value))) issue('GLB_NODE_TRANSFORM_INVALID', `${path}.${key}`, `${key} must contain ${length} finite numbers.`);
    });
    if (node.matrix !== undefined && (node.translation !== undefined || node.rotation !== undefined || node.scale !== undefined)) issue('GLB_NODE_TRANSFORM_CONFLICT', path, 'matrix cannot be combined with translation, rotation, or scale.');
    if (node.weights !== undefined && arrayOf(node.weights).some((value) => typeof value !== 'number' || !Number.isFinite(value))) issue('GLB_NODE_WEIGHT_NONFINITE', `${path}.weights`, 'Node weights must be finite numbers.');
    const extras = recordOf(node.extras);
    if (extras && hasFloorplanSemanticIdentity(extras)) {
      const semantics = semanticProjection(extras);
      if (Object.keys(semantics).length > 0) {
        details.semanticNodeCount += 1;
        let nodeIntegerValueCount = 0;
        let nodeSourceDecimalValueCount = 0;
        Object.entries(semantics).forEach(([key, value]) => {
          collectSemanticIdentifiers(value, key, semanticIdentifiers);
          // Only direct node extras with exact producer profile classify as decimal;
          // other and nested Mm/Ppm fields retain the existing integer authority.
          const decimalShape=sourceReferenceDecimalShape(extras,key);
          if(decimalShape!==null)nodeSourceDecimalValueCount+=inspectSourceReferenceDecimal(value,decimalShape,key,`${path}.extras.${key}`,issue);
          else nodeIntegerValueCount += inspectIntegerSemanticValues(value, key, `${path}.extras.${key}`, issue);
        });
        details.integerMillimetreValueCount += nodeIntegerValueCount;
        if(nodeSourceDecimalValueCount>0)details.sourceReferenceDecimalMillimetreValueCount=(details.sourceReferenceDecimalMillimetreValueCount??0)+nodeSourceDecimalValueCount;
        if (nodeIntegerValueCount + nodeSourceDecimalValueCount > 0 && semantics.sourceGeometryUnit !== undefined && semantics.sourceGeometryUnit !== 'mm') {
          issue('GLB_SEMANTIC_UNIT_INVALID', `${path}.extras.sourceGeometryUnit`, `sourceGeometryUnit must be "mm"; received ${String(semantics.sourceGeometryUnit)}.`);
        }
        semanticRecords.push(JSON.stringify({
          name: typeof node.name === 'string' ? node.name : '',
          geometry: semanticNodeGeometryProjection(node),
          semantics,
        }));
      }
    }
  });
  semanticRecords.sort();
  details.semanticIdentifierCount = semanticIdentifiers.size;
  if (semanticRecords.length > 0) {
    try {
      details.semanticSha256 = await sha256Hex(new TextEncoder().encode(JSON.stringify(semanticRecords)));
    } catch (error) {
      issue('GLB_SEMANTIC_SHA256_UNAVAILABLE', '$.nodes[*].extras', error instanceof Error ? error.message : String(error));
    }
  }
  if (options.requireSemanticNodes && details.semanticNodeCount === 0) {
    issue('GLB_SEMANTIC_NODE_MISSING', '$.nodes[*].extras', 'At least one floorplan semantic node is required.');
  }
  if (options.expectedSemanticSha256 && details.semanticSha256 !== normalizedHash(options.expectedSemanticSha256)) {
    issue('GLB_SEMANTIC_SHA256_MISMATCH', '$.nodes[*]', `Expected semantic geometry SHA-256 ${normalizedHash(options.expectedSemanticSha256)}, received ${String(details.semanticSha256)}.`);
  }
  const hierarchyState = new Uint8Array(nodes.length);
  const validateHierarchy = (nodeIndex: number, path: string) => {
    if (hierarchyState[nodeIndex] === 1) {
      issue('GLB_NODE_CYCLE', path, `Node ${nodeIndex} introduces a hierarchy cycle.`);
      return;
    }
    if (hierarchyState[nodeIndex] === 2) return;
    hierarchyState[nodeIndex] = 1;
    const node = recordOf(nodes[nodeIndex]);
    arrayOf(node?.children).forEach((child, childIndex) => {
      if (integer(child) && child >= 0 && child < nodes.length) validateHierarchy(child, `$.nodes[${nodeIndex}].children[${childIndex}]`);
    });
    hierarchyState[nodeIndex] = 2;
  };
  nodes.forEach((_, nodeIndex) => validateHierarchy(nodeIndex, `$.nodes[${nodeIndex}]`));
  const visitNode = (nodeIndex: number, path: string) => {
    if (!integer(nodeIndex) || nodeIndex < 0 || nodeIndex >= nodes.length) {
      issue('GLB_NODE_REFERENCE_INVALID', path, `Node index ${String(nodeIndex)} is out of range.`);
      return;
    }
    if (visiting.has(nodeIndex)) {
      issue('GLB_NODE_CYCLE', path, `Node ${nodeIndex} introduces a hierarchy cycle.`);
      return;
    }
    if (reachableNodes.has(nodeIndex)) return;
    reachableNodes.add(nodeIndex);
    visiting.add(nodeIndex);
    const node = recordOf(nodes[nodeIndex]);
    if (!node) {
      issue('GLB_NODE_INVALID', `$.nodes[${nodeIndex}]`, 'Node must be an object.');
      visiting.delete(nodeIndex);
      return;
    }
    if (node.mesh !== undefined) {
      if (!integer(node.mesh) || node.mesh < 0 || node.mesh >= meshes.length) issue('GLB_NODE_MESH_INVALID', `$.nodes[${nodeIndex}].mesh`, `Mesh index ${String(node.mesh)} is out of range.`);
      else reachableMeshes.add(node.mesh);
    }
    arrayOf(node.children).forEach((child, childIndex) => visitNode(child as number, `$.nodes[${nodeIndex}].children[${childIndex}]`));
    visiting.delete(nodeIndex);
  };
  scenes.forEach((candidate, sceneIndex) => {
    const scene = recordOf(candidate);
    if (!scene) {
      issue('GLB_SCENE_INVALID', `$.scenes[${sceneIndex}]`, 'Scene must be an object.');
      return;
    }
    arrayOf(scene.nodes).forEach((node, rootIndex) => visitNode(node as number, `$.scenes[${sceneIndex}].nodes[${rootIndex}]`));
  });
  details.reachableNodeCount = reachableNodes.size;
  details.reachableMeshCount = reachableMeshes.size;
  if ((options.requireReachableMesh ?? true) && reachableMeshes.size === 0) issue('GLB_REACHABLE_MESH_MISSING', '$.scenes', 'No mesh is reachable from any scene root.');

  const materials = arrayOf(document.materials);
  meshes.forEach((candidate, meshIndex) => {
    const mesh = recordOf(candidate);
    const path = `$.meshes[${meshIndex}]`;
    if (!mesh) {
      issue('GLB_MESH_INVALID', path, 'Mesh must be an object.');
      return;
    }
    const primitives = arrayOf(mesh.primitives);
    if (primitives.length === 0) issue('GLB_MESH_PRIMITIVE_MISSING', `${path}.primitives`, 'Mesh must contain at least one primitive.');
    details.primitiveCount += primitives.length;
    primitives.forEach((primitiveCandidate, primitiveIndex) => {
      const primitive = recordOf(primitiveCandidate);
      const primitivePath = `${path}.primitives[${primitiveIndex}]`;
      if (!primitive) {
        issue('GLB_PRIMITIVE_INVALID', primitivePath, 'Primitive must be an object.');
        return;
      }
      const mode = primitive.mode ?? 4;
      if (!integer(mode) || mode < 0 || mode > 6) issue('GLB_PRIMITIVE_MODE_INVALID', `${primitivePath}.mode`, `Primitive mode ${String(mode)} is invalid.`);
      if (primitive.material !== undefined && (!integer(primitive.material) || primitive.material < 0 || primitive.material >= materials.length)) issue('GLB_PRIMITIVE_MATERIAL_INVALID', `${primitivePath}.material`, `Material index ${String(primitive.material)} is out of range.`);
      const attributes = recordOf(primitive.attributes);
      if (!attributes) {
        issue('GLB_PRIMITIVE_ATTRIBUTES_INVALID', `${primitivePath}.attributes`, 'Primitive attributes must be an object.');
        return;
      }
      const positionIndex = attributes.POSITION;
      if (!integer(positionIndex) || positionIndex < 0 || positionIndex >= accessorLayouts.length) {
        issue('GLB_POSITION_ACCESSOR_MISSING', `${primitivePath}.attributes.POSITION`, 'A valid POSITION accessor is required.');
        return;
      }
      const position = accessorLayouts[positionIndex];
      if (!position.valid || position.type !== 'VEC3' || position.componentType !== 5126 || position.count <= 0) {
        issue('GLB_POSITION_ACCESSOR_INVALID', `${primitivePath}.attributes.POSITION`, 'POSITION must be a non-empty FLOAT VEC3 accessor with valid storage.');
      }
      Object.entries(attributes).forEach(([semantic, accessor]) => {
        if (!integer(accessor) || accessor < 0 || accessor >= accessorLayouts.length) {
          issue('GLB_ATTRIBUTE_ACCESSOR_INVALID', `${primitivePath}.attributes.${semantic}`, `Accessor ${String(accessor)} is out of range.`);
        } else if (accessorLayouts[accessor].count !== position.count) {
          issue('GLB_ATTRIBUTE_COUNT_MISMATCH', `${primitivePath}.attributes.${semantic}`, `Attribute count ${accessorLayouts[accessor].count} differs from POSITION count ${position.count}.`);
        }
      });
      arrayOf(primitive.targets).forEach((targetCandidate, targetIndex) => {
        const target = recordOf(targetCandidate);
        if (!target) {
          issue('GLB_MORPH_TARGET_INVALID', `${primitivePath}.targets[${targetIndex}]`, 'Morph target must be an attribute object.');
          return;
        }
        Object.entries(target).forEach(([semantic, accessor]) => {
          if (!integer(accessor) || accessor < 0 || accessor >= accessorLayouts.length || accessorLayouts[accessor].count !== position.count) {
            issue('GLB_MORPH_TARGET_ACCESSOR_INVALID', `${primitivePath}.targets[${targetIndex}].${semantic}`, 'Morph target accessor must be valid and match POSITION count.');
          }
        });
      });
      if (primitive.indices !== undefined) {
        const indexAccessor = primitive.indices;
        if (!integer(indexAccessor) || indexAccessor < 0 || indexAccessor >= accessorLayouts.length) {
          issue('GLB_INDEX_ACCESSOR_INVALID', `${primitivePath}.indices`, `Index accessor ${String(indexAccessor)} is out of range.`);
        } else {
          const indices = accessorLayouts[indexAccessor];
          if (!indices.valid || indices.type !== 'SCALAR' || ![5121, 5123, 5125].includes(indices.componentType) || indices.count <= 0) {
            issue('GLB_INDEX_ACCESSOR_INVALID', `${primitivePath}.indices`, 'Indices must be a non-empty unsigned SCALAR accessor with valid storage.');
          } else if (indices.hasSparse) {
            issue('GLB_SPARSE_INDEX_AUDIT_UNSUPPORTED', `${primitivePath}.indices`, 'Sparse index accessors are rejected because exact reconstructed bounds cannot be independently proven.');
          } else {
            for (let indexElement = 0; indexElement < indices.count; indexElement += 1) {
              const value = readUnsigned(indices, indexElement);
              if (value === null || value >= position.count) {
                issue('GLB_INDEX_OUT_OF_RANGE', `${primitivePath}.indices`, `Index ${String(value)} at ${indexElement} exceeds POSITION count ${position.count}.`);
                break;
              }
            }
          }
        }
      }
    });
    if (mesh.weights !== undefined && arrayOf(mesh.weights).some((value) => typeof value !== 'number' || !Number.isFinite(value))) issue('GLB_MESH_WEIGHT_NONFINITE', `${path}.weights`, 'Mesh weights must be finite numbers.');
  });

  const images = arrayOf(document.images);
  images.forEach((candidate, imageIndex) => {
    const image = recordOf(candidate);
    const path = `$.images[${imageIndex}]`;
    if (!image) {
      issue('GLB_IMAGE_INVALID', path, 'Image must be an object.');
      return;
    }
    if (image.uri !== undefined) issue('GLB_EXTERNAL_IMAGE_FORBIDDEN', `${path}.uri`, 'Image URI is forbidden; GLB images must use embedded bufferViews.');
    if (!integer(image.bufferView) || image.bufferView < 0 || image.bufferView >= validBufferViews.length || !validBufferViews[image.bufferView]) issue('GLB_IMAGE_BUFFER_VIEW_INVALID', `${path}.bufferView`, `Image bufferView ${String(image.bufferView)} is invalid.`);
    if (!['image/png', 'image/jpeg', 'image/webp', 'image/ktx2'].includes(String(image.mimeType))) issue('GLB_IMAGE_MIME_INVALID', `${path}.mimeType`, `Embedded image MIME ${String(image.mimeType)} is unsupported.`);
  });

  const forbiddenNames = new Set(options.forbiddenNames ?? []);
  details.nodeNames.forEach((name, index) => {
    if (forbiddenNames.has(name)) issue('GLB_FORBIDDEN_NODE_SERIALIZED', '$.nodes', `Excluded node "${name}" was serialized (name list index ${index}).`);
  });
  const markerKeys = new Set(['visualizationOnly', 'exportExcluded']);
  const walkMarkers = (value: unknown, path: string, ancestors: Set<object>) => {
    if (!value || typeof value !== 'object') return;
    if (ancestors.has(value)) return;
    ancestors.add(value);
    if (Array.isArray(value)) value.forEach((item, index) => walkMarkers(item, `${path}[${index}]`, ancestors));
    else Object.entries(value as JsonRecord).forEach(([key, item]) => {
      if (markerKeys.has(key) && item === true) {
        details.visualizationOnlyMarkers += 1;
        issue('GLB_VISUALIZATION_ONLY_SERIALIZED', `${path}.${key}`, `Export-only marker ${key}=true was serialized.`);
      }
      walkMarkers(item, `${path}.${key}`, ancestors);
    });
    ancestors.delete(value);
  };
  walkMarkers(document, '$', new Set());

  return {
    schemaVersion: 'floorplan-artifact-audit/v1',
    kind: 'glb',
    ok: issues.length === 0,
    byteLength: bytes.byteLength,
    sha256,
    issues,
    details,
  };
}

export function pngCrc32(input: ArrayBuffer | Uint8Array): number {
  const bytes = bytesOf(input);
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function concatenate(chunks: readonly Uint8Array[]): Uint8Array {
  const total = chunks.reduce((sum, chunk) => sum + chunk.byteLength, 0);
  const result = new Uint8Array(total);
  let offset = 0;
  chunks.forEach((chunk) => {
    result.set(chunk, offset);
    offset += chunk.byteLength;
  });
  return result;
}

function pngChannels(colorType: number): number | null {
  if (colorType === 0) return 1;
  if (colorType === 2) return 3;
  if (colorType === 3) return 1;
  if (colorType === 4) return 2;
  if (colorType === 6) return 4;
  return null;
}

function pngBitDepthAllowed(colorType: number, bitDepth: number): boolean {
  if (colorType === 0) return [1, 2, 4, 8, 16].includes(bitDepth);
  if (colorType === 2 || colorType === 4 || colorType === 6) return [8, 16].includes(bitDepth);
  if (colorType === 3) return [1, 2, 4, 8].includes(bitDepth);
  return false;
}

function passDimension(full: number, start: number, step: number): number {
  return full <= start ? 0 : Math.ceil((full - start) / step);
}

function pngPasses(width: number, height: number, bitsPerPixel: number, interlace: number) {
  const definitions = interlace === 0
    ? [[0, 0, 1, 1]]
    : [[0, 0, 8, 8], [4, 0, 8, 8], [0, 4, 4, 8], [2, 0, 4, 4], [0, 2, 2, 4], [1, 0, 2, 2], [0, 1, 1, 2]];
  return definitions.map(([startX, startY, stepX, stepY]) => {
    const passWidth = passDimension(width, startX, stepX);
    const passHeight = passDimension(height, startY, stepY);
    return { width: passWidth, height: passHeight, rowBytes: Math.ceil(passWidth * bitsPerPixel / 8) };
  }).filter((pass) => pass.width > 0 && pass.height > 0);
}

async function inflateZlibLimited(compressed: Uint8Array, maximum: number): Promise<Uint8Array> {
  if (typeof DecompressionStream === 'undefined') throw new Error('Deflate decompression is unavailable.');
  const stream = new Blob([compressed.slice().buffer]).stream().pipeThrough(new DecompressionStream('deflate'));
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const result = await reader.read();
    if (result.done) break;
    const chunk = result.value;
    total += chunk.byteLength;
    if (total > maximum) {
      await reader.cancel('PNG expands beyond the expected scanline size.');
      throw new Error(`Inflated PNG exceeds the ${maximum}-byte expected bound.`);
    }
    chunks.push(chunk);
  }
  return concatenate(chunks);
}

export async function auditPngArtifact(
  input: ArrayBuffer | Uint8Array,
  options: PngAuditOptions = {},
): Promise<PngAuditResult> {
  const bytes = bytesOf(input);
  const issues: ArtifactAuditIssue[] = [];
  const details: PngAuditDetails = {
    width: null,
    height: null,
    bitDepth: null,
    colorType: null,
    interlace: null,
    chunkCount: 0,
    idatByteLength: 0,
    inflatedByteLength: null,
    expectedInflatedByteLength: null,
    chunks: [],
  };
  const sha256 = await artifactHash(bytes, issues);
  addExpectedHashIssue(issues, options.expectedSha256, sha256);
  const issue = (code: string, path: string, message: string) => issues.push({ code, path, message });
  if (bytes.byteLength < PNG_SIGNATURE.byteLength || PNG_SIGNATURE.some((value, index) => bytes[index] !== value)) {
    issue('PNG_SIGNATURE_INVALID', '$.signature', 'PNG signature is missing. Extension-only claims are rejected.');
    return { schemaVersion: 'floorplan-artifact-audit/v1', kind: 'png', ok: false, byteLength: bytes.byteLength, sha256, issues, details };
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const idatChunks: Uint8Array[] = [];
  let offset = 8;
  let sawIhdr = false;
  let sawPlte = false;
  let sawIdat = false;
  let idatEnded = false;
  let sawIend = false;
  while (offset < bytes.byteLength) {
    const chunkIndex = details.chunks.length;
    if (offset + 12 > bytes.byteLength) {
      issue('PNG_CHUNK_HEADER_TRUNCATED', `$.chunks[${chunkIndex}]`, `Chunk header at byte ${offset} is truncated.`);
      break;
    }
    const length = view.getUint32(offset, false);
    const typeBytes = bytes.subarray(offset + 4, offset + 8);
    const type = String.fromCharCode(...typeBytes);
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    const crcOffset = dataEnd;
    if (dataEnd < dataStart || crcOffset + 4 > bytes.byteLength) {
      issue('PNG_CHUNK_RANGE_INVALID', `$.chunks[${chunkIndex}]`, `Chunk ${type} range exceeds ${bytes.byteLength} bytes.`);
      break;
    }
    const data = bytes.subarray(dataStart, dataEnd);
    const expectedCrc = view.getUint32(crcOffset, false);
    const actualCrc = pngCrc32(bytes.subarray(offset + 4, dataEnd));
    const crcOk = expectedCrc === actualCrc;
    details.chunks.push({ type, length, crcOk });
    if (!/^[A-Za-z]{4}$/.test(type)) issue('PNG_CHUNK_TYPE_INVALID', `$.chunks[${chunkIndex}].type`, `Chunk type ${JSON.stringify(type)} contains invalid bytes.`);
    if (type.length === 4 && type[2] !== type[2].toUpperCase()) issue('PNG_RESERVED_BIT_INVALID', `$.chunks[${chunkIndex}].type`, `Chunk ${type} has a lowercase reserved bit.`);
    if (type.length === 4 && type[0] === type[0].toUpperCase() && !PNG_CRITICAL_CHUNKS.has(type)) issue('PNG_CRITICAL_CHUNK_UNKNOWN', `$.chunks[${chunkIndex}].type`, `Unknown critical chunk ${type} is rejected.`);
    if (!crcOk) issue('PNG_CHUNK_CRC_INVALID', `$.chunks[${chunkIndex}].crc`, `Chunk ${type} CRC is 0x${expectedCrc.toString(16)}; calculated 0x${actualCrc.toString(16)}.`);
    if (sawIend) issue('PNG_DATA_AFTER_IEND', `$.chunks[${chunkIndex}]`, `Chunk ${type} appears after IEND.`);
    if (chunkIndex === 0 && type !== 'IHDR') issue('PNG_IHDR_NOT_FIRST', '$.chunks[0]', 'IHDR must be the first PNG chunk.');
    if (type === 'IHDR') {
      if (sawIhdr) issue('PNG_IHDR_DUPLICATE', `$.chunks[${chunkIndex}]`, 'IHDR may appear only once.');
      sawIhdr = true;
      if (length !== 13) issue('PNG_IHDR_LENGTH_INVALID', `$.chunks[${chunkIndex}]`, `IHDR length must be 13; received ${length}.`);
      if (length >= 13) {
        const ihdr = new DataView(data.buffer, data.byteOffset, data.byteLength);
        details.width = ihdr.getUint32(0, false);
        details.height = ihdr.getUint32(4, false);
        details.bitDepth = ihdr.getUint8(8);
        details.colorType = ihdr.getUint8(9);
        const compression = ihdr.getUint8(10);
        const filter = ihdr.getUint8(11);
        details.interlace = ihdr.getUint8(12);
        if (details.width === 0 || details.height === 0) issue('PNG_DIMENSION_ZERO', '$.IHDR', 'PNG width and height must be non-zero.');
        const maxDimension = options.maxDimension ?? 32768;
        const maxPixels = options.maxPixelCount ?? 40_000_000;
        if (details.width > maxDimension || details.height > maxDimension || details.width * details.height > maxPixels) issue('PNG_DIMENSION_LIMIT_EXCEEDED', '$.IHDR', `PNG ${details.width}x${details.height} exceeds the audit safety limit.`);
        if (options.expectedWidth !== undefined && details.width !== options.expectedWidth) issue('PNG_WIDTH_MISMATCH', '$.IHDR.width', `Expected width ${options.expectedWidth}; received ${details.width}.`);
        if (options.expectedHeight !== undefined && details.height !== options.expectedHeight) issue('PNG_HEIGHT_MISMATCH', '$.IHDR.height', `Expected height ${options.expectedHeight}; received ${details.height}.`);
        if (!pngBitDepthAllowed(details.colorType, details.bitDepth)) issue('PNG_COLOR_FORMAT_INVALID', '$.IHDR', `Color type ${details.colorType} does not permit bit depth ${details.bitDepth}.`);
        if (compression !== 0) issue('PNG_COMPRESSION_UNSUPPORTED', '$.IHDR.compression', `Compression method ${compression} is unsupported.`);
        if (filter !== 0) issue('PNG_FILTER_METHOD_UNSUPPORTED', '$.IHDR.filter', `Filter method ${filter} is unsupported.`);
        if (![0, 1].includes(details.interlace)) issue('PNG_INTERLACE_INVALID', '$.IHDR.interlace', `Interlace method ${details.interlace} is invalid.`);
      }
    } else if (type === 'PLTE') {
      if (sawIdat) issue('PNG_PLTE_AFTER_IDAT', `$.chunks[${chunkIndex}]`, 'PLTE must precede IDAT.');
      sawPlte = true;
      if (length === 0 || length % 3 !== 0 || length > 768) issue('PNG_PLTE_LENGTH_INVALID', `$.chunks[${chunkIndex}]`, `PLTE length ${length} is invalid.`);
    } else if (type === 'IDAT') {
      if (idatEnded) issue('PNG_IDAT_NONCONSECUTIVE', `$.chunks[${chunkIndex}]`, 'IDAT chunks must be consecutive.');
      sawIdat = true;
      idatChunks.push(data);
    } else if (sawIdat && type !== 'IEND') {
      idatEnded = true;
    } else if (type === 'IEND') {
      if (sawIend) issue('PNG_IEND_DUPLICATE', `$.chunks[${chunkIndex}]`, 'IEND may appear only once.');
      if (length !== 0) issue('PNG_IEND_LENGTH_INVALID', `$.chunks[${chunkIndex}]`, `IEND length must be zero; received ${length}.`);
      sawIend = true;
    }
    offset = crcOffset + 4;
  }
  details.chunkCount = details.chunks.length;
  details.idatByteLength = idatChunks.reduce((sum, chunk) => sum + chunk.byteLength, 0);
  if (!sawIhdr) issue('PNG_IHDR_MISSING', '$.chunks', 'IHDR is missing.');
  if (!sawIdat || details.idatByteLength === 0) issue('PNG_IDAT_MISSING', '$.chunks', 'At least one non-empty IDAT chunk is required.');
  if (!sawIend) issue('PNG_IEND_MISSING', '$.chunks', 'IEND is missing.');
  if (offset !== bytes.byteLength) issue('PNG_LENGTH_MISMATCH', '$.chunks', `Chunk walk stopped at ${offset} of ${bytes.byteLength} bytes.`);
  if (details.colorType === 3 && !sawPlte) issue('PNG_PALETTE_MISSING', '$.chunks', 'Indexed-color PNG requires PLTE.');

  const channels = details.colorType === null ? null : pngChannels(details.colorType);
  if (channels && details.width && details.height && details.bitDepth && details.interlace !== null && [0, 1].includes(details.interlace) && idatChunks.length > 0) {
    const bitsPerPixel = channels * details.bitDepth;
    const passes = pngPasses(details.width, details.height, bitsPerPixel, details.interlace);
    const expectedLength = passes.reduce((sum, pass) => sum + pass.height * (1 + pass.rowBytes), 0);
    details.expectedInflatedByteLength = expectedLength;
    try {
      const inflated = await inflateZlibLimited(concatenate(idatChunks), expectedLength);
      details.inflatedByteLength = inflated.byteLength;
      if (inflated.byteLength !== expectedLength) issue('PNG_INFLATED_LENGTH_MISMATCH', '$.IDAT', `Expected ${expectedLength} scanline bytes; inflated ${inflated.byteLength}.`);
      let scanlineOffset = 0;
      passes.forEach((pass, passIndex) => {
        for (let row = 0; row < pass.height && scanlineOffset < inflated.byteLength; row += 1) {
          const filter = inflated[scanlineOffset];
          if (filter > 4) issue('PNG_SCANLINE_FILTER_INVALID', `$.IDAT.pass[${passIndex}].row[${row}]`, `Filter byte ${filter} is outside 0..4.`);
          scanlineOffset += 1 + pass.rowBytes;
        }
      });
    } catch (error) {
      issue('PNG_IDAT_DECOMPRESSION_FAILED', '$.IDAT', error instanceof Error ? error.message : String(error));
    }
  }

  return {
    schemaVersion: 'floorplan-artifact-audit/v1',
    kind: 'png',
    ok: issues.length === 0,
    byteLength: bytes.byteLength,
    sha256,
    issues,
    details,
  };
}

export function assertArtifactAudit(result: GlbAuditResult | PngAuditResult): void {
  if (result.ok) return;
  const reasons = result.issues.map((item) => `${item.code} ${item.path}: ${item.message}`).join('\n');
  throw new Error(`${result.kind.toUpperCase()} artifact audit failed with ${result.issues.length} issue(s):\n${reasons}`);
}

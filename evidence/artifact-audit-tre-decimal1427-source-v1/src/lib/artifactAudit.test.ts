import { deflateSync } from 'node:zlib';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import {
  createGlbExportStaging,
  createLevelPresentationState,
  exportGlbFromStaging,
} from '../components/ThreePreview';
import {
  assertArtifactAudit,
  auditGlbArtifact,
  auditPngArtifact,
  pngCrc32,
} from './artifactAudit';

class TestFileReader {
  result: ArrayBuffer | string | null = null;
  onloadend: (() => void) | null = null;

  readAsArrayBuffer(blob: Blob) {
    void blob.arrayBuffer().then((buffer) => {
      this.result = buffer;
      this.onloadend?.();
    });
  }
}

async function productionGlb(
  includeLeakedVisualization = false,
  semanticCenterXMm: unknown = 1_250,
  semanticOffsetsMm?: unknown[],
): Promise<Uint8Array> {
  vi.stubGlobal('FileReader', TestFileReader);
  const root = new THREE.Group();
  root.name = 'Round10_DeterministicRoot';
  const authoredGeometry = new THREE.BoxGeometry(1.25, 0.8, 2.5);
  const authoredMaterial = new THREE.MeshStandardMaterial({ color: '#397d70', roughness: 0.42, metalness: 0.08 });
  const authored = new THREE.Mesh(authoredGeometry, authoredMaterial);
  authored.name = 'Authored_Fixture';
  authored.userData = {
    fixtureId: 'fixture-round10-authored',
    levelId: 'level-ground',
    sourceGeometryUnit: 'mm',
    centerXMm: semanticCenterXMm,
    footprintRectMm: { xMm: 625, yMm: 800, widthMm: 1_250, depthMm: 2_500 },
    ...(semanticOffsetsMm ? { semanticOffsetsMm } : {}),
  };
  const visualizationGeometry = new THREE.SphereGeometry(0.2, 8, 6);
  const visualizationMaterial = new THREE.MeshBasicMaterial({ color: '#ffdd66' });
  const visualization = new THREE.Mesh(visualizationGeometry, visualizationMaterial);
  visualization.name = includeLeakedVisualization ? 'VisualizationOnly_Leak' : 'VisualizationOnly_Excluded';
  visualization.userData = {
    visualizationOnly: true,
    ...(includeLeakedVisualization ? {} : { exportExcluded: true }),
  };
  root.add(authored, visualization);
  const staging = createGlbExportStaging(root, createLevelPresentationState(), {
    generator: 'floorplan round10 deterministic fixture',
    units: 'meters',
    exportQuality: 'detailed',
  });
  try {
    const blob = await exportGlbFromStaging(staging, new GLTFExporter());
    return new Uint8Array(await blob.arrayBuffer());
  } finally {
    authoredGeometry.dispose();
    authoredMaterial.dispose();
    visualizationGeometry.dispose();
    visualizationMaterial.dispose();
  }
}

function uint32be(value: number): Uint8Array {
  const bytes = new Uint8Array(4);
  new DataView(bytes.buffer).setUint32(0, value, false);
  return bytes;
}

function rewriteGlbJson(input: Uint8Array, mutate: (document: Record<string, unknown>) => void): Uint8Array {
  const inputView = new DataView(input.buffer, input.byteOffset, input.byteLength);
  const jsonLength = inputView.getUint32(12, true);
  const document = JSON.parse(new TextDecoder().decode(input.subarray(20, 20 + jsonLength)).trimEnd()) as Record<string, unknown>;
  mutate(document);
  const encoded = new TextEncoder().encode(JSON.stringify(document));
  const paddedJsonLength = Math.ceil(encoded.byteLength / 4) * 4;
  const oldRemainderOffset = 20 + jsonLength;
  const oldRemainder = input.subarray(oldRemainderOffset);
  const output = new Uint8Array(12 + 8 + paddedJsonLength + oldRemainder.byteLength);
  const outputView = new DataView(output.buffer);
  outputView.setUint32(0, 0x46546c67, true);
  outputView.setUint32(4, 2, true);
  outputView.setUint32(8, output.byteLength, true);
  outputView.setUint32(12, paddedJsonLength, true);
  outputView.setUint32(16, 0x4e4f534a, true);
  output.set(encoded, 20);
  output.fill(0x20, 20 + encoded.byteLength, 20 + paddedJsonLength);
  output.set(oldRemainder, 20 + paddedJsonLength);
  return output;
}

function pngChunk(type: string, data: Uint8Array): Uint8Array {
  const typeBytes = new TextEncoder().encode(type);
  const crcInput = new Uint8Array(typeBytes.byteLength + data.byteLength);
  crcInput.set(typeBytes);
  crcInput.set(data, typeBytes.byteLength);
  const result = new Uint8Array(12 + data.byteLength);
  result.set(uint32be(data.byteLength), 0);
  result.set(typeBytes, 4);
  result.set(data, 8);
  result.set(uint32be(pngCrc32(crcInput)), 8 + data.byteLength);
  return result;
}

function deterministicPng(width = 3, height = 2): Uint8Array {
  const signature = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = new Uint8Array(13);
  const ihdrView = new DataView(ihdr.buffer);
  ihdrView.setUint32(0, width, false);
  ihdrView.setUint32(4, height, false);
  ihdr.set([8, 6, 0, 0, 0], 8);
  const raw = new Uint8Array(height * (1 + width * 4));
  for (let row = 0; row < height; row += 1) {
    const rowStart = row * (1 + width * 4);
    raw[rowStart] = 0;
    for (let column = 0; column < width; column += 1) {
      const pixel = rowStart + 1 + column * 4;
      raw.set([40 + column * 30, 90 + row * 40, 120, 255], pixel);
    }
  }
  const chunks = [pngChunk('IHDR', ihdr), pngChunk('IDAT', new Uint8Array(deflateSync(raw))), pngChunk('IEND', new Uint8Array())];
  const result = new Uint8Array(signature.byteLength + chunks.reduce((sum, chunk) => sum + chunk.byteLength, 0));
  result.set(signature);
  let offset = signature.byteLength;
  chunks.forEach((chunk) => {
    result.set(chunk, offset);
    offset += chunk.byteLength;
  });
  return result;
}

afterEach(() => vi.unstubAllGlobals());

describe('independent GLB artifact audit', () => {
  it('audits the real production GLTFExporter path and proves deterministic exclusion', async () => {
    const first = await productionGlb();
    const second = await productionGlb();
    const firstAudit = await auditGlbArtifact(first, {
      forbiddenNames: ['VisualizationOnly_Excluded'],
      requireReachableMesh: true,
      requireSemanticNodes: true,
    });
    const secondAudit = await auditGlbArtifact(second, {
      forbiddenNames: ['VisualizationOnly_Excluded'],
      requireReachableMesh: true,
    });

    expect(firstAudit.ok, firstAudit.issues.map((item) => `${item.code}: ${item.message}`).join('\n')).toBe(true);
    expect(firstAudit.details.generator).toMatch(/^THREE\.GLTFExporter/);
    expect(firstAudit.details.reachableMeshCount).toBe(1);
    expect(firstAudit.details.visualizationOnlyMarkers).toBe(0);
    expect(firstAudit.details.nodeNames).toContain('Authored_Fixture');
    expect(firstAudit.details.nodeNames).not.toContain('VisualizationOnly_Excluded');
    expect(firstAudit.details.semanticNodeCount).toBe(1);
    expect(firstAudit.details.semanticIdentifierCount).toBe(2);
    expect(firstAudit.details.integerMillimetreValueCount).toBe(5);
    expect(firstAudit.details.semanticSha256).toMatch(/^[0-9a-f]{64}$/);
    expect(firstAudit.details.semanticSha256).toBe(secondAudit.details.semanticSha256);
    expect(firstAudit.sha256).toBe(secondAudit.sha256);
    expect(first).toEqual(second);
    expect(() => assertArtifactAudit(firstAudit)).not.toThrow();
  });

  it('rejects a visualization-only node leaked by the production exporter', async () => {
    const leaked = await productionGlb(true);
    const audit = await auditGlbArtifact(leaked, { forbiddenNames: ['VisualizationOnly_Leak'] });

    expect(audit.ok).toBe(false);
    expect(audit.issues.map((item) => item.code)).toEqual(expect.arrayContaining([
      'GLB_FORBIDDEN_NODE_SERIALIZED',
      'GLB_VISUALIZATION_ONLY_SERIALIZED',
    ]));
    expect(() => assertArtifactAudit(audit)).toThrow(/GLB artifact audit failed/);
  });

  it('rejects non-integer millimetre semantics and semantic digest mismatch in real GLB extras', async () => {
    const invalid = await productionGlb(false, 1_250.5);
    const audit = await auditGlbArtifact(invalid, {
      requireSemanticNodes: true,
      expectedSemanticSha256: '00'.repeat(32),
    });

    expect(audit.ok).toBe(false);
    expect(audit.issues.map((item) => item.code)).toEqual(expect.arrayContaining([
      'GLB_SEMANTIC_INTEGER_INVALID',
      'GLB_SEMANTIC_SHA256_MISMATCH',
    ]));
  });

  it('rejects non-numeric scalar and array millimetre semantics instead of silently omitting them', async () => {
    const invalid = await productionGlb(false, '1_250', [0, '125', null, 250.5]);
    const audit = await auditGlbArtifact(invalid, { requireSemanticNodes: true });
    const integerIssues = audit.issues.filter((item) => item.code === 'GLB_SEMANTIC_INTEGER_INVALID');

    expect(audit.ok).toBe(false);
    expect(integerIssues).toHaveLength(4);
    expect(integerIssues.map((item) => item.path)).toEqual(expect.arrayContaining([
      expect.stringContaining('.extras.centerXMm'),
      expect.stringContaining('.extras.semanticOffsetsMm[1]'),
      expect.stringContaining('.extras.semanticOffsetsMm[2]'),
      expect.stringContaining('.extras.semanticOffsetsMm[3]'),
    ]));
    expect(audit.details.integerMillimetreValueCount).toBe(9);
  });

  it('accepts arrays of millimetre records while recursively rejecting malformed record leaves', async () => {
    const valid = await productionGlb(false, 1_250, [{ xMm: 0, yMm: 125 }, { xMm: 250, yMm: 375 }]);
    const validAudit = await auditGlbArtifact(valid, { requireSemanticNodes: true });
    const invalid = await productionGlb(false, 1_250, [{ xMm: '0', yMm: 125 }, 250, null]);
    const invalidAudit = await auditGlbArtifact(invalid, { requireSemanticNodes: true });
    const invalidIntegerIssues = invalidAudit.issues.filter((item) => item.code === 'GLB_SEMANTIC_INTEGER_INVALID');

    expect(validAudit.ok, validAudit.issues.map((item) => item.message).join('\n')).toBe(true);
    expect(validAudit.details.integerMillimetreValueCount).toBe(9);
    expect(invalidAudit.ok).toBe(false);
    expect(invalidIntegerIssues).toHaveLength(2);
    expect(invalidIntegerIssues.map((item) => item.path)).toEqual(expect.arrayContaining([
      expect.stringContaining('.extras.semanticOffsetsMm[0].xMm'),
      expect.stringContaining('.extras.semanticOffsetsMm[2]'),
    ]));
  });

  // Synthetic production-export fixture for the reference schema. The separate
  // exact actual TRE90 GLB re-audit retains the previously observed HOLD.
  const treReference={
    importedAssetVerifiedPresetId:'tanico-tre-wt90nb',
    importedAssetVerifiedLod:'near',
    importedAssetVerifiedSha256:'0d9cbbe8d6eb5808fa6a6011b1784a1308bd42db821af8e51de2070745b3397f',
    importedAssetTransformAuditVersion:'imported-fixture-transform-v1',
    importedAssetDimensionScope:'static-no-backguard-removable-solid-panel-reference',
    importedAssetTargetUnit:'mm',
    importedAssetBackguardState:'absent',
    importedAssetReferenceWorktopSheetThicknessMm:1.2,
    importedAssetReferenceSlatPanelVisualWidthStatus:'independent-estimate',
    importedAssetReferenceSlatPanelVisualWidthsMm:[348.8,348.8],
    importedAssetReferenceSlatPanelGapStatus:'independent-estimate',
    importedAssetReferenceSlatPanelGapMm:1.2,
  };
  const treNativeReference={assetId:'tanico-tre-wt90nb',revision:'0.1.0',lod:'near',placementMode:'floor',manufacturerEndorsement:false,backguardIncluded:false,worktopSheetThicknessMm:1.2};
  async function withReference(extras:Record<string,unknown>):Promise<Uint8Array>{
    return rewriteGlbJson(await productionGlb(),document=>{
      const node=(document.nodes as Array<{name?:string;extras?:Record<string,unknown>}>).find(n=>n.name==='Authored_Fixture')!;
      Object.assign(node.extras!,extras);
    });
  }
  it('accepts only the direct scoped TRE imported reference decimal fields and retains legacy count',async()=>{
    const a=await auditGlbArtifact(await withReference(treReference),{requireSemanticNodes:true});
    expect(a.ok,a.issues.map(x=>x.message).join('\n')).toBe(true);
    expect(a.details.integerMillimetreValueCount).toBe(5);
    expect(a.details.sourceReferenceDecimalMillimetreValueCount).toBe(4);
    const native=await auditGlbArtifact(await withReference(treNativeReference),{requireSemanticNodes:true});
    expect(native.ok).toBe(true);expect(native.details.sourceReferenceDecimalMillimetreValueCount).toBe(1);
    const original=await auditGlbArtifact(await productionGlb());expect(original.details.sourceReferenceDecimalMillimetreValueCount).toBeUndefined();
  });
  it('retains fractional exact numeric semantics in the digest without rounding',async()=>{
    const first=await auditGlbArtifact(await withReference(treReference));
    const second=await auditGlbArtifact(await withReference({...treReference,importedAssetReferenceSlatPanelGapMm:1.3}),{expectedSemanticSha256:first.details.semanticSha256!});
    expect(second.issues.map(x=>x.code)).toEqual(['GLB_SEMANTIC_SHA256_MISMATCH']);
    expect(second.details.semanticSha256).not.toBe(first.details.semanticSha256);
  });
  it('rejects off-grid, unsafe, nonfinite serialized null, zero/negative and nonnumeric reference values',async()=>{
    for(const bad of [1.25,1.2000000000000002,Number.MAX_SAFE_INTEGER,Infinity,NaN,0,-1.2,'1.2']){
      const x=await auditGlbArtifact(await withReference({...treReference,importedAssetReferenceSlatPanelGapMm:bad}));
      expect(x.issues.map(i=>i.code)).toContain('GLB_SEMANTIC_SOURCE_DECIMAL_INVALID');
    }
  });
  it('rejects malformed reference vector shape and invalid leaves, never recursively relaxes records',async()=>{
    for(const bad of [[],[348.8],[348.8,348.8,348.8],{widthMm:348.8},348.8]){
      const x=await auditGlbArtifact(await withReference({...treReference,importedAssetReferenceSlatPanelVisualWidthsMm:bad}));
      expect(x.issues.map(i=>i.code)).toContain('GLB_SEMANTIC_SOURCE_DECIMAL_SHAPE_INVALID');
    }
    const x=await auditGlbArtifact(await withReference({...treReference,importedAssetReferenceSlatPanelVisualWidthsMm:[{widthMm:348.8},348.81]}));
    expect(x.issues.filter(i=>i.code==='GLB_SEMANTIC_SOURCE_DECIMAL_INVALID')).toHaveLength(2);
  });
  it('keeps unrelated, nested, unrecognized provenance and Ppm integer validation strict',async()=>{
    const a=await auditGlbArtifact(await withReference({...treReference,centerXMm:1250.1,unrelatedMm:1.2,accuracyPpm:1.2,footprintRectMm:{worktopSheetThicknessMm:1.2}}));
    expect(a.issues.filter(i=>i.code==='GLB_SEMANTIC_INTEGER_INVALID')).toHaveLength(4);
    const b=await auditGlbArtifact(await withReference({...treReference,importedAssetVerifiedSha256:'0'.repeat(64)}));
    expect(b.issues.filter(i=>i.code==='GLB_SEMANTIC_INTEGER_INVALID')).toHaveLength(4);
    const c=await auditGlbArtifact(await withReference({...treNativeReference,assetId:'unrelated-asset'}));
    expect(c.issues.map(i=>i.code)).toContain('GLB_SEMANTIC_INTEGER_INVALID');
    const d=await auditGlbArtifact(await withReference({...treReference,importedAssetReferenceSlatPanelGapStatus:'unknown'}));
    expect(d.issues.map(i=>i.code)).toEqual(['GLB_SEMANTIC_INTEGER_INVALID']);
  });
  it('binds semantic extras to the serialized node transform in the semantic digest', async () => {
    const valid = await productionGlb();
    const baseline = await auditGlbArtifact(valid, { requireSemanticNodes: true });
    const moved = rewriteGlbJson(valid, (document) => {
      const nodes = document.nodes as Array<{ name?: string; translation?: number[] }>;
      const authored = nodes.find((node) => node.name === 'Authored_Fixture');
      if (!authored) throw new Error('Authored fixture node is missing from the GLB fixture.');
      authored.translation = [7.5, 0, 0];
    });
    const movedAudit = await auditGlbArtifact(moved, {
      requireSemanticNodes: true,
      expectedSemanticSha256: baseline.details.semanticSha256 ?? undefined,
    });

    expect(baseline.ok).toBe(true);
    expect(movedAudit.ok).toBe(false);
    expect(movedAudit.details.semanticSha256).not.toBe(baseline.details.semanticSha256);
    expect(movedAudit.issues.map((item) => item.code)).toContain('GLB_SEMANTIC_SHA256_MISMATCH');
  });

  it('rejects declared-length corruption and non-finite accessor data', async () => {
    const valid = await productionGlb();
    const wrongLength = valid.slice();
    new DataView(wrongLength.buffer).setUint32(8, wrongLength.byteLength - 4, true);
    const lengthAudit = await auditGlbArtifact(wrongLength);
    expect(lengthAudit.issues.map((item) => item.code)).toContain('GLB_LENGTH_MISMATCH');

    const nonfinite = valid.slice();
    const header = new DataView(nonfinite.buffer);
    const jsonLength = header.getUint32(12, true);
    const json = JSON.parse(new TextDecoder().decode(nonfinite.subarray(20, 20 + jsonLength)).trimEnd()) as {
      meshes: Array<{ primitives: Array<{ attributes: { POSITION: number } }> }>;
      accessors: Array<{ bufferView: number; byteOffset?: number }>;
      bufferViews: Array<{ byteOffset?: number }>;
    };
    const positionAccessor = json.accessors[json.meshes[0].primitives[0].attributes.POSITION];
    const positionView = json.bufferViews[positionAccessor.bufferView];
    const binHeader = 20 + jsonLength;
    const binData = binHeader + 8;
    header.setFloat32(binData + (positionView.byteOffset ?? 0) + (positionAccessor.byteOffset ?? 0), Number.NaN, true);
    const finiteAudit = await auditGlbArtifact(nonfinite);
    expect(finiteAudit.issues.map((item) => item.code)).toContain('GLB_ACCESSOR_NONFINITE');
  });
});

describe('independent PNG artifact audit', () => {
  it('verifies signature, dimensions, every CRC, IDAT inflation, scanlines, and SHA-256', async () => {
    const png = deterministicPng();
    const audit = await auditPngArtifact(png, { expectedWidth: 3, expectedHeight: 2 });

    expect(audit.ok, audit.issues.map((item) => `${item.code}: ${item.message}`).join('\n')).toBe(true);
    expect(audit.sha256).toMatch(/^[0-9a-f]{64}$/);
    expect(audit.details).toMatchObject({
      width: 3,
      height: 2,
      bitDepth: 8,
      colorType: 6,
      interlace: 0,
      chunkCount: 3,
      inflatedByteLength: 26,
      expectedInflatedByteLength: 26,
    });
    expect(audit.details.chunks.every((chunk) => chunk.crcOk)).toBe(true);
  });

  it('hard-fails a JPEG carrying a .png name and CRC/dimension/hash corruption', async () => {
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]);
    const signatureAudit = await auditPngArtifact(jpeg);
    expect(signatureAudit.issues.map((item) => item.code)).toContain('PNG_SIGNATURE_INVALID');

    const corrupted = deterministicPng();
    // Signature (8) + IHDR chunk (25) + IDAT length/type (8) => first IDAT data byte.
    corrupted[41] ^= 0x80;
    const corruptionAudit = await auditPngArtifact(corrupted, {
      expectedWidth: 4,
      expectedHeight: 2,
      expectedSha256: '00'.repeat(32),
    });
    expect(corruptionAudit.ok).toBe(false);
    expect(corruptionAudit.issues.map((item) => item.code)).toEqual(expect.arrayContaining([
      'PNG_CHUNK_CRC_INVALID',
      'PNG_WIDTH_MISMATCH',
      'ARTIFACT_SHA256_MISMATCH',
    ]));
  });
});

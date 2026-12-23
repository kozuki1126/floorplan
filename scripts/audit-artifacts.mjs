import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const workspace = path.resolve(scriptDirectory, '..');

function parseArguments(values) {
  const result = {};
  for (let index = 0; index < values.length; index += 1) {
    const token = values[index];
    if (!token.startsWith('--')) throw new Error(`Unexpected argument: ${token}`);
    const key = token.slice(2);
    const value = values[index + 1];
    if (!value || value.startsWith('--')) throw new Error(`Missing value for --${key}`);
    result[key] = value;
    index += 1;
  }
  return result;
}

function workspacePath(value, fallback) {
  const selected = value ?? fallback;
  return path.isAbsolute(selected) ? selected : path.resolve(workspace, selected);
}

function relativePath(file) {
  return path.relative(workspace, file).split(path.sep).join('/');
}

function disposeThreeRoot(root) {
  const geometries = new Set();
  const materials = new Set();
  const textures = new Set();
  root.traverse((object) => {
    if (object.geometry) geometries.add(object.geometry);
    const entries = Array.isArray(object.material) ? object.material : object.material ? [object.material] : [];
    entries.forEach((material) => materials.add(material));
  });
  materials.forEach((material) => Object.values(material).forEach((value) => {
    if (value instanceof THREE.Texture) textures.add(value);
  }));
  textures.forEach((texture) => texture.dispose());
  materials.forEach((material) => material.dispose());
  geometries.forEach((geometry) => geometry.dispose());
  root.clear();
}

class NodeFileReader {
  result = null;
  onloadend = null;

  readAsArrayBuffer(blob) {
    void blob.arrayBuffer().then((buffer) => {
      this.result = buffer;
      this.onloadend?.();
    });
  }
}

async function exportGlbWithWarningGate(exportTask) {
  const exporterWarnings = [];
  const originalWarn = console.warn;
  console.warn = (...values) => {
    const message = values.map((value) => String(value)).join(' ');
    if (message.startsWith('GLTFExporter:')) {
      exporterWarnings.push(message);
      return;
    }
    originalWarn(...values);
  };
  try {
    const result = await exportTask();
    if (exporterWarnings.length > 0) {
      throw new Error(`Production GLB emitted ${exporterWarnings.length} exporter warning(s): ${[...new Set(exporterWarnings)].join(' | ')}`);
    }
    return result;
  } finally {
    console.warn = originalWarn;
  }
}

async function generateProductionGlb(threePreview) {
  globalThis.FileReader = NodeFileReader;
  const root = new THREE.Group();
  root.name = 'Round10_DeterministicRoot';
  const floorGeometry = new THREE.BoxGeometry(8, 0.12, 12);
  const floorMaterial = new THREE.MeshStandardMaterial({ color: '#b9afa0', roughness: 0.72, metalness: 0 });
  const floor = new THREE.Mesh(floorGeometry, floorMaterial);
  floor.name = 'Authored_Floor';
  floor.position.y = -0.06;
  floor.userData = {
    levelId: 'level-ground',
    sourceGeometryUnit: 'mm',
    widthMm: 8000,
    depthMm: 12000,
    thicknessMm: 120,
  };
  const fixtureGeometry = new THREE.BoxGeometry(1.25, 0.8, 2.5);
  const fixtureMaterial = new THREE.MeshStandardMaterial({ color: '#397d70', roughness: 0.42, metalness: 0.08 });
  const fixture = new THREE.Mesh(fixtureGeometry, fixtureMaterial);
  fixture.name = 'Authored_Fixture';
  fixture.position.set(0.75, 0.4, -1.25);
  fixture.userData = {
    fixtureId: 'fixture-round10-authored',
    levelId: 'level-ground',
    sourceGeometryUnit: 'mm',
    centerXMm: 750,
    centerYMm: 1250,
    widthMm: 1250,
    depthMm: 2500,
    heightMm: 800,
  };
  const stagingGeometry = new THREE.SphereGeometry(0.2, 8, 6);
  const stagingMaterial = new THREE.MeshBasicMaterial({ color: '#ffdd66' });
  const stagingOnly = new THREE.Mesh(stagingGeometry, stagingMaterial);
  stagingOnly.name = 'VisualizationOnly_Excluded';
  stagingOnly.userData = { visualizationOnly: true, exportExcluded: true };
  root.add(floor, fixture, stagingOnly);
  const staging = threePreview.createGlbExportStaging(root, threePreview.createLevelPresentationState(), {
    generator: 'floorplan v3.0 round10 evidence',
    units: 'meters',
    exportQuality: 'detailed',
    deterministicFixture: true,
  });
  try {
    const blob = await exportGlbWithWarningGate(
      () => threePreview.exportGlbFromStaging(staging, new GLTFExporter()),
    );
    return new Uint8Array(await blob.arrayBuffer());
  } finally {
    floorGeometry.dispose();
    floorMaterial.dispose();
    fixtureGeometry.dispose();
    fixtureMaterial.dispose();
    stagingGeometry.dispose();
    stagingMaterial.dispose();
  }
}

async function generateAuthoredApplicationGlb(threePreview, renderingPolicy, document) {
  globalThis.FileReader = NodeFileReader;
  const root = new THREE.Group();
  root.name = 'Floorplan_Round10_AuthoredSampleScene';
  const helpers = new THREE.Group();
  const policy = renderingPolicy.deriveRenderingPolicy({
    intent: 'editing',
    viewSettings: document.viewSettings,
    fixtureCount: document.fixtures.length,
    requestedLod: 'fast',
    devicePixelRatio: 1,
    deviceMemoryGb: 8,
  });
  const texturelessFloorFactory = () => new THREE.MeshStandardMaterial({
    color: '#b9afa0', roughness: 0.72, metalness: 0, side: THREE.DoubleSide,
  });
  threePreview.buildStackedStoreModel(
    root,
    helpers,
    document.project,
    document.levels,
    document.levels[0]?.id ?? 'level_ground',
    document.zones,
    document.fixtures,
    document.obstacles,
    document.walls,
    document.openings,
    document.ceilings,
    document.materials,
    document.viewSettings,
    'fast',
    1,
    texturelessFloorFactory,
    policy,
  );
  const staging = threePreview.createGlbExportStaging(root, threePreview.createLevelPresentationState(), {
    generator: 'floorplan v3.0 round10 authored application scene',
    units: 'meters',
    exportQuality: 'fast-source-truth',
    authoredSampleScene: true,
  });
  try {
    const blob = await exportGlbWithWarningGate(
      () => threePreview.exportGlbFromStaging(staging, new GLTFExporter()),
    );
    return new Uint8Array(await blob.arrayBuffer());
  } finally {
    disposeThreeRoot(root);
    disposeThreeRoot(helpers);
  }
}

async function main() {
  const args = parseArguments(process.argv.slice(2));
  const manifestPath = workspacePath(args.manifest, 'evidence/round10/artifact-manifest.json');
  const glbPath = workspacePath(args.glb, 'evidence/round10/deterministic-authored-export.glb');
  const authoredSceneGlbPath = workspacePath(args['scene-glb'], 'evidence/round10/floorplan-authored-scene-r10.glb');
  const pngPath = workspacePath(args.png, 'evidence/round10/floorplan-3d-capture-r10.png');
  const buildPath = workspacePath(args.build, 'dist/index.html');
  const dimensions = (args['png-size'] ?? '1600x900').match(/^(\d+)x(\d+)$/);
  if (!dimensions) throw new Error(`Invalid --png-size: ${args['png-size']}`);
  const expectedWidth = Number(dimensions[1]);
  const expectedHeight = Number(dimensions[2]);
  const capturedAt = args['captured-at'] ?? process.env.FLOORPLAN_EVIDENCE_CAPTURED_AT;
  if (!capturedAt || Number.isNaN(Date.parse(capturedAt))) {
    throw new Error('A stable ISO timestamp is required via --captured-at or FLOORPLAN_EVIDENCE_CAPTURED_AT.');
  }
  await mkdir(path.dirname(manifestPath), { recursive: true });
  await mkdir(path.dirname(glbPath), { recursive: true });
  await mkdir(path.dirname(authoredSceneGlbPath), { recursive: true });

  const vite = await createServer({
    root: workspace,
    configFile: false,
    appType: 'custom',
    server: { middlewareMode: true },
    logLevel: 'error',
  });
  try {
    const auditModule = await vite.ssrLoadModule('/src/lib/artifactAudit.ts');
    const threePreview = await vite.ssrLoadModule('/src/components/ThreePreview.tsx');
    const renderingPolicy = await vite.ssrLoadModule('/src/lib/renderingPolicy.ts');
    const storage = await vite.ssrLoadModule('/src/lib/storage.ts');
    const fixtures = await vite.ssrLoadModule('/src/data/fixtures.ts');
    const geometry = await vite.ssrLoadModule('/src/lib/geometry.ts');
    const document = storage.createInitialDocument();
    document.fixtures = fixtures.autoGenerateFixtures(
      document.zones,
      document.obstacles,
      geometry.shellPolygon(document.project),
      { walls: document.walls, openings: document.openings },
    );
    const firstGlb = await generateProductionGlb(threePreview);
    const secondGlb = await generateProductionGlb(threePreview);
    const firstGlbAudit = await auditModule.auditGlbArtifact(firstGlb, {
      forbiddenNames: ['VisualizationOnly_Excluded'],
      requireReachableMesh: true,
      requireSemanticNodes: true,
    });
    const secondGlbAudit = await auditModule.auditGlbArtifact(secondGlb, {
      forbiddenNames: ['VisualizationOnly_Excluded'],
      requireReachableMesh: true,
      expectedSha256: firstGlbAudit.sha256 ?? undefined,
      requireSemanticNodes: true,
      expectedSemanticSha256: firstGlbAudit.details.semanticSha256 ?? undefined,
    });
    auditModule.assertArtifactAudit(firstGlbAudit);
    auditModule.assertArtifactAudit(secondGlbAudit);
    if (firstGlb.byteLength !== secondGlb.byteLength || firstGlb.some((byte, index) => byte !== secondGlb[index])) {
      throw new Error('Production GLB exporter is not byte-deterministic across two identical exports.');
    }

    const firstAuthoredSceneGlb = await generateAuthoredApplicationGlb(threePreview, renderingPolicy, document);
    const secondAuthoredSceneGlb = await generateAuthoredApplicationGlb(threePreview, renderingPolicy, document);
    const firstAuthoredSceneAudit = await auditModule.auditGlbArtifact(firstAuthoredSceneGlb, {
      requireReachableMesh: true,
      requireSemanticNodes: true,
    });
    const secondAuthoredSceneAudit = await auditModule.auditGlbArtifact(secondAuthoredSceneGlb, {
      requireReachableMesh: true,
      expectedSha256: firstAuthoredSceneAudit.sha256 ?? undefined,
      requireSemanticNodes: true,
      expectedSemanticSha256: firstAuthoredSceneAudit.details.semanticSha256 ?? undefined,
    });
    auditModule.assertArtifactAudit(firstAuthoredSceneAudit);
    auditModule.assertArtifactAudit(secondAuthoredSceneAudit);
    if (firstAuthoredSceneGlb.byteLength !== secondAuthoredSceneGlb.byteLength
      || firstAuthoredSceneGlb.some((byte, index) => byte !== secondAuthoredSceneGlb[index])) {
      throw new Error('Authored application-scene GLB is not byte-deterministic across two identical builds.');
    }

    let pngBytes;
    try {
      pngBytes = new Uint8Array(await readFile(pngPath));
    } catch (error) {
      throw new Error(`Required current-build PNG is missing at ${relativePath(pngPath)}. Capture the current 3D workspace at the audited dimensions first. Cause: ${error instanceof Error ? error.message : String(error)}`);
    }
    const pngAudit = await auditModule.auditPngArtifact(pngBytes, { expectedWidth, expectedHeight });
    auditModule.assertArtifactAudit(pngAudit);

    const buildBytes = new Uint8Array(await readFile(buildPath));
    const buildSha256 = await auditModule.sha256Hex(buildBytes);
    await writeFile(glbPath, firstGlb);
    await writeFile(authoredSceneGlbPath, firstAuthoredSceneGlb);

    const round9Directory = path.resolve(workspace, 'evidence/round9');
    const round9Findings = [];
    for (const entry of (await readdir(round9Directory, { withFileTypes: true })).filter((item) => item.isFile() && item.name.toLowerCase().endsWith('.png')).sort((a, b) => a.name.localeCompare(b.name))) {
      const file = path.join(round9Directory, entry.name);
      const audit = await auditModule.auditPngArtifact(new Uint8Array(await readFile(file)));
      if (!audit.ok && audit.issues.some((item) => item.code === 'PNG_SIGNATURE_INVALID')) {
        round9Findings.push({
          path: relativePath(file),
          declaredExtension: '.png',
          detectedSignature: 'JPEG/JFIF',
          sha256: audit.sha256,
          issue: 'PNG_SIGNATURE_INVALID',
        });
      }
    }

    const manifest = {
      schemaVersion: 'floorplan-round10-evidence/v1',
      status: 'pass',
      capturedAt,
      generationCommand: `node scripts/audit-artifacts.mjs --captured-at ${capturedAt} --png ${relativePath(pngPath)} --png-size ${expectedWidth}x${expectedHeight}`,
      environment: {
        node: process.version,
        platform: process.platform,
        architecture: process.arch,
      },
      build: {
        path: relativePath(buildPath),
        byteLength: buildBytes.byteLength,
        sha256: buildSha256,
      },
      reproducibility: {
        glbProductionPath: 'createGlbExportStaging -> exportGlbFromStaging -> THREE.GLTFExporter(binary)',
        identicalExports: 2,
        byteIdentical: true,
        sha256Identical: firstGlbAudit.sha256 === secondGlbAudit.sha256,
        visualizationOnlyExcluded: !firstGlbAudit.details.nodeNames.includes('VisualizationOnly_Excluded')
          && firstGlbAudit.details.visualizationOnlyMarkers === 0,
        authoredSceneIdenticalExports: 2,
        authoredSceneByteIdentical: true,
        authoredSceneSha256Identical: firstAuthoredSceneAudit.sha256 === secondAuthoredSceneAudit.sha256,
        semanticExtrasRequired: true,
        semanticGeometryScope: 'floorplan node extras + mesh reference + node matrix/TRS; mesh buffer payload is covered by the full GLB SHA-256',
        semanticSha256Identical: firstGlbAudit.details.semanticSha256 === secondGlbAudit.details.semanticSha256,
        authoredSceneSemanticSha256Identical: firstAuthoredSceneAudit.details.semanticSha256 === secondAuthoredSceneAudit.details.semanticSha256,
        gltfExporterWarningCount: 0,
      },
      artifacts: [
        { path: relativePath(glbPath), mediaType: 'model/gltf-binary', role: 'deterministic production exporter fixture', audit: firstGlbAudit },
        { path: relativePath(authoredSceneGlbPath), mediaType: 'model/gltf-binary', role: 'full default authored application scene (floor, spaces, walls, openings, fixtures)', audit: firstAuthoredSceneAudit },
        { path: relativePath(pngPath), mediaType: 'image/png', role: 'current-build app-native authored-scene 3D capture', audit: pngAudit },
      ],
      findings: {
        round9ExtensionMismatches: round9Findings,
        policy: 'Extension/signature mismatches are hard failures and are never promoted as PNG evidence.',
      },
    };
    await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
    process.stdout.write(`Round10 artifact audit PASS\nManifest: ${relativePath(manifestPath)}\nFixture GLB SHA-256: ${firstGlbAudit.sha256}\nFixture semantic SHA-256: ${firstGlbAudit.details.semanticSha256}\nAuthored scene GLB SHA-256: ${firstAuthoredSceneAudit.sha256}\nAuthored scene semantic SHA-256: ${firstAuthoredSceneAudit.details.semanticSha256}\nAuthored scene reachable meshes: ${firstAuthoredSceneAudit.details.reachableMeshCount}\nPNG SHA-256: ${pngAudit.sha256}\nRound9 mislabeled PNG findings: ${round9Findings.length}\n`);
  } finally {
    await vite.close();
  }
}

main().catch((error) => {
  process.stderr.write(`Round10 artifact audit FAIL\n${error instanceof Error ? error.stack ?? error.message : String(error)}\n`);
  process.exitCode = 1;
});

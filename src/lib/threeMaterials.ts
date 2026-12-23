import * as THREE from 'three';
import type { FloorFinish } from '../types';

type TextureCanvasSet = {
  color: HTMLCanvasElement;
  height: HTMLCanvasElement;
  normal: HTMLCanvasElement;
  roughness: HTMLCanvasElement;
  worldSize: number;
  bumpScale: number;
  normalScale: number;
};

const TEXTURE_SIZE = 512;
let contactShadowTexture: THREE.CanvasTexture | null = null;
const floorCanvasCache = new Map<FloorFinish, TextureCanvasSet>();

/**
 * Screen-scale contact response for detailed fixture feet. One shader still owns both lobes, so
 * sharpening the grounding cue does not add draw calls or textures to the progressive scene.
 */
export const FIXTURE_CONTACT_SHADOW_VISUAL_PROFILE = Object.freeze({
  patchScale: 1.28,
  coreDiameterScale: 0.44,
  minimumCoreDiameterMeters: 0.062,
  maximumCoreDiameterMeters: 0.12,
  penumbraExtraScale: 0.55,
  minimumPenumbraExtraMeters: 0.065,
  maximumPenumbraDiameterScale: 1.15,
  opacityScale: 0.9,
  minimumCoreOpacity: 0.23,
  maximumCoreOpacity: 0.255,
  coreWeight: 0.82,
  penumbraWeight: 0.18,
  circleSegments: 24,
});

export type ArchitecturalMacroResponseProfile =
  | 'wall-eggshell'
  | 'floor-mineral'
  | 'timber'
  | 'fabric'
  | 'powder-coat'
  | 'brushed-metal'
  | 'ceramic';

type MacroResponseDefinition = Readonly<{
  primaryCyclesPerMeter: readonly [number, number, number];
  secondaryCyclesPerMeter: readonly [number, number, number];
  phase: number;
  albedoAmplitude: number;
  roughnessAmplitude: number;
}>;

/**
 * Object-space low-frequency response survives texture mipmapping at the reference hero distance.
 * Values remain subtle in linear light; metal receives the strongest directional roughness band.
 */
export const ARCHITECTURAL_MACRO_RESPONSE_PROFILES = Object.freeze({
  'wall-eggshell': Object.freeze({
    primaryCyclesPerMeter: [0.58, 0.43, 0.19] as const,
    secondaryCyclesPerMeter: [0.23, 0.81, 0.11] as const,
    phase: 0.35,
    albedoAmplitude: 0.045,
    roughnessAmplitude: 0.07,
  }),
  'floor-mineral': Object.freeze({
    primaryCyclesPerMeter: [0.46, 0.08, 0.62] as const,
    secondaryCyclesPerMeter: [0.79, 0.03, -0.31] as const,
    phase: 1.17,
    albedoAmplitude: 0.052,
    roughnessAmplitude: 0.085,
  }),
  timber: Object.freeze({
    primaryCyclesPerMeter: [0.45, 2.4, 0.25] as const,
    secondaryCyclesPerMeter: [2.8, 0.14, 0.38] as const,
    phase: 0.72,
    albedoAmplitude: 0.07,
    roughnessAmplitude: 0.1,
  }),
  fabric: Object.freeze({
    primaryCyclesPerMeter: [1.2, 1.6, 0.9] as const,
    secondaryCyclesPerMeter: [0.7, -1.1, 1.45] as const,
    phase: 1.61,
    albedoAmplitude: 0.035,
    roughnessAmplitude: 0.035,
  }),
  'powder-coat': Object.freeze({
    primaryCyclesPerMeter: [0.95, 0.72, 0.58] as const,
    secondaryCyclesPerMeter: [1.4, -0.35, 0.81] as const,
    phase: 2.1,
    albedoAmplitude: 0.025,
    roughnessAmplitude: 0.045,
  }),
  'brushed-metal': Object.freeze({
    primaryCyclesPerMeter: [2.2, 0.18, 0.32] as const,
    secondaryCyclesPerMeter: [4.7, 0.11, 0.16] as const,
    phase: 0.44,
    albedoAmplitude: 0.055,
    roughnessAmplitude: 0.16,
  }),
  ceramic: Object.freeze({
    primaryCyclesPerMeter: [0.45, 0.38, 0.52] as const,
    secondaryCyclesPerMeter: [0.81, -0.22, 0.31] as const,
    phase: 1.04,
    albedoAmplitude: 0.015,
    roughnessAmplitude: 0.025,
  }),
} satisfies Readonly<Record<ArchitecturalMacroResponseProfile, MacroResponseDefinition>>);

export function applyArchitecturalMacroResponse<T extends THREE.MeshStandardMaterial>(
  material: T,
  profile: ArchitecturalMacroResponseProfile,
): T {
  if (material.userData.architecturalMacroResponseProfile === profile) return material;
  const definition = ARCHITECTURAL_MACRO_RESPONSE_PROFILES[profile];
  const previousOnBeforeCompile = material.onBeforeCompile;
  const previousProgramKey = material.customProgramCacheKey.bind(material);
  const macroFragment = `
    float architecturalMacroPrimary = sin(dot(vArchitecturalMacroPosition, uArchitecturalMacroPrimaryCycles) * 6.28318530718 + uArchitecturalMacroResponse.x);
    float architecturalMacroSecondary = cos(dot(vArchitecturalMacroPosition, uArchitecturalMacroSecondaryCycles) * 6.28318530718 - uArchitecturalMacroResponse.x);
    float architecturalMacroResponse = architecturalMacroPrimary * 0.68 + architecturalMacroSecondary * 0.32;
  `;
  material.onBeforeCompile = (shader, renderer) => {
    previousOnBeforeCompile.call(material, shader, renderer);
    shader.uniforms.uArchitecturalMacroPrimaryCycles = {
      value: new THREE.Vector3(...definition.primaryCyclesPerMeter),
    };
    shader.uniforms.uArchitecturalMacroSecondaryCycles = {
      value: new THREE.Vector3(...definition.secondaryCyclesPerMeter),
    };
    shader.uniforms.uArchitecturalMacroResponse = {
      value: new THREE.Vector3(definition.phase, definition.albedoAmplitude, definition.roughnessAmplitude),
    };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vArchitecturalMacroPosition;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvArchitecturalMacroPosition = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vArchitecturalMacroPosition;\nuniform vec3 uArchitecturalMacroPrimaryCycles;\nuniform vec3 uArchitecturalMacroSecondaryCycles;\nuniform vec3 uArchitecturalMacroResponse;')
      .replace('#include <map_fragment>', `#include <map_fragment>\n${macroFragment}\ndiffuseColor.rgb *= clamp(1.0 + architecturalMacroResponse * uArchitecturalMacroResponse.y, 0.82, 1.18);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + architecturalMacroResponse * uArchitecturalMacroResponse.z, 0.04, 1.0);');
  };
  // Profile values are per-material uniforms, so all macro profiles can share the same compiled
  // shader variant for an otherwise equivalent material. This removes first-use shader-link
  // storms without flattening the authored spatial response.
  material.customProgramCacheKey = () => `${previousProgramKey()}:architectural-macro-v2`;
  material.userData = {
    ...material.userData,
    architecturalMacroResponseProfile: profile,
    architecturalMacroResponse: definition,
    architecturalMacroResponseTextureCost: 0,
  };
  material.needsUpdate = true;
  return material;
}

/**
 * Creates a physically shaded floor material without requiring network assets.
 * Patterns are deterministic so saved projects and screenshots remain stable.
 */
export function createProceduralFloorMaterial(
  finish: FloorFinish | undefined,
  width: number,
  depth: number,
  maxAnisotropy = 1,
): THREE.MeshStandardMaterial {
  const resolvedFinish = finish ?? 'concrete';
  const canvases = createFloorCanvases(resolvedFinish);
  const map = canvasTexture(canvases.color, true, maxAnisotropy);
  const bumpMap = canvasTexture(canvases.height, false, maxAnisotropy);
  const normalMap = canvasTexture(canvases.normal, false, maxAnisotropy);
  const roughnessMap = canvasTexture(canvases.roughness, false, maxAnisotropy);
  const repeatX = Math.max(0.5, width / canvases.worldSize);
  const repeatY = Math.max(0.5, depth / canvases.worldSize);
  [map, bumpMap, normalMap, roughnessMap].forEach((texture) => texture.repeat.set(repeatX, repeatY));

  const base = {
    concrete: { color: '#ffffff', roughness: 1, metalness: 0.015 },
    oak: { color: '#ffffff', roughness: 1, metalness: 0 },
    terrazzo: { color: '#ffffff', roughness: 1, metalness: 0.015 },
    'dark-tile': { color: '#ffffff', roughness: 1, metalness: 0.045 },
  }[resolvedFinish];

  const material = new THREE.MeshStandardMaterial({
    ...base,
    map,
    bumpMap,
    bumpScale: canvases.bumpScale,
    normalMap,
    normalScale: new THREE.Vector2(canvases.normalScale, canvases.normalScale),
    roughnessMap,
    envMapIntensity: 0.72,
    side: THREE.DoubleSide,
  });
  return material;
}

/** Soft local occlusion decal used beneath detailed procedural fixtures. */
export function createFixtureContactShadow(width: number, depth: number): THREE.Mesh {
  const texture = getContactShadowTexture();
  const material = new THREE.MeshBasicMaterial({
    map: texture,
    color: '#18221f',
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    toneMapped: false,
    side: THREE.DoubleSide,
  });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), material);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.006;
  shadow.renderOrder = 1;
  shadow.frustumCulled = true;
  shadow.name = 'Fixture_ContactShadow';
  shadow.userData = { exportExcluded: true, ignoreRaycast: true };
  return shadow;
}

function createFloorCanvases(finish: FloorFinish): TextureCanvasSet {
  const cached = floorCanvasCache.get(finish);
  if (cached) return cached;
  const color = makeCanvas();
  const height = makeCanvas();
  const roughness = makeCanvas();
  const colorContext = getContext(color);
  const heightContext = getContext(height);
  const roughnessContext = getContext(roughness);
  const random = seededRandom(hashString(`floorplan:${finish}`));

  let worldSize: number;
  let bumpScale: number;
  let normalScale: number;
  if (finish === 'oak') {
    paintOak(colorContext, heightContext, roughnessContext, random);
    worldSize = 1.8;
    bumpScale = 0.004;
    normalScale = 0.38;
  } else if (finish === 'terrazzo') {
    paintTerrazzo(colorContext, heightContext, roughnessContext, random);
    worldSize = 1.5;
    bumpScale = 0.006;
    normalScale = 0.24;
  } else if (finish === 'dark-tile') {
    paintTile(colorContext, heightContext, roughnessContext, random);
    worldSize = 1.2;
    bumpScale = 0.004;
    normalScale = 0.3;
  } else {
    paintConcrete(colorContext, heightContext, roughnessContext, random);
    worldSize = 2.4;
    bumpScale = 0.008;
    normalScale = 0.2;
  }
  // RepeatWrapping補間で境界が露出しないよう、全source mapの対辺を周期化する。
  [color, height, roughness].forEach((canvas) => makeCanvasSeamless(canvas));
  const normal = heightToNormalCanvas(height, finish === 'oak' ? 3.4 : finish === 'dark-tile' ? 3 : 2.2);
  makeCanvasSeamless(normal);
  const result = { color, height, normal, roughness, worldSize, bumpScale, normalScale };
  floorCanvasCache.set(finish, result);
  return result;
}

function paintConcrete(
  color: CanvasRenderingContext2D,
  height: CanvasRenderingContext2D,
  roughness: CanvasRenderingContext2D,
  random: () => number,
): void {
  const colorImage = color.createImageData(TEXTURE_SIZE, TEXTURE_SIZE);
  const heightImage = height.createImageData(TEXTURE_SIZE, TEXTURE_SIZE);
  const roughnessImage = roughness.createImageData(TEXTURE_SIZE, TEXTURE_SIZE);
  for (let index = 0; index < colorImage.data.length; index += 4) {
    const broad = (random() - 0.5) * 15;
    const speckle = random() > 0.985 ? (random() - 0.5) * 52 : 0;
    setPixel(colorImage.data, index, 174 + broad + speckle, 177 + broad + speckle, 173 + broad + speckle);
    const heightValue = 128 + broad * 1.5 + speckle * 0.28;
    setPixel(heightImage.data, index, heightValue, heightValue, heightValue);
    const roughnessValue = 224 + broad * 0.9 + Math.abs(speckle) * 0.22;
    setPixel(roughnessImage.data, index, roughnessValue, roughnessValue, roughnessValue);
  }
  color.putImageData(colorImage, 0, 0);
  height.putImageData(heightImage, 0, 0);
  roughness.putImageData(roughnessImage, 0, 0);
  for (let i = 0; i < 46; i += 1) {
    const x = random() * TEXTURE_SIZE;
    const y = random() * TEXTURE_SIZE;
    const radius = 4 + random() * 28;
    const gradient = color.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, `rgba(116,122,119,${0.015 + random() * 0.025})`);
    gradient.addColorStop(1, 'rgba(116,122,119,0)');
    color.fillStyle = gradient;
    color.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
}

function paintOak(
  color: CanvasRenderingContext2D,
  height: CanvasRenderingContext2D,
  roughness: CanvasRenderingContext2D,
  random: () => number,
): void {
  color.fillStyle = '#b99a74';
  color.fillRect(0, 0, TEXTURE_SIZE, TEXTURE_SIZE);
  height.fillStyle = '#808080';
  height.fillRect(0, 0, TEXTURE_SIZE, TEXTURE_SIZE);
  roughness.fillStyle = '#a3a3a3';
  roughness.fillRect(0, 0, TEXTURE_SIZE, TEXTURE_SIZE);
  const plankCount = 12;
  const plankHeight = TEXTURE_SIZE / plankCount;
  for (let row = 0; row < plankCount; row += 1) {
    const y = row * plankHeight;
    const warmth = Math.round((random() - 0.5) * 14);
    color.fillStyle = `rgb(${183 + warmth},${151 + warmth * 0.68},${112 + warmth * 0.42})`;
    color.fillRect(0, y + 1, TEXTURE_SIZE, plankHeight - 2);
    roughness.fillStyle = `rgb(${158 + Math.round(random() * 12)},${158 + Math.round(random() * 12)},${158 + Math.round(random() * 12)})`;
    roughness.fillRect(0, y + 1, TEXTURE_SIZE, plankHeight - 2);
    color.strokeStyle = 'rgba(69,45,29,0.2)';
    color.lineWidth = 1.25;
    color.beginPath();
    color.moveTo(0, y + 0.7);
    color.lineTo(TEXTURE_SIZE, y + 0.7);
    color.stroke();
    height.strokeStyle = '#6e6e6e';
    height.lineWidth = 2;
    height.beginPath();
    height.moveTo(0, y + 1);
    height.lineTo(TEXTURE_SIZE, y + 1);
    height.stroke();
    roughness.strokeStyle = '#bababa';
    roughness.lineWidth = 2;
    roughness.beginPath();
    roughness.moveTo(0, y + 1);
    roughness.lineTo(TEXTURE_SIZE, y + 1);
    roughness.stroke();
    const offset = row % 3 === 0 ? TEXTURE_SIZE * 0.36 : row % 3 === 1 ? TEXTURE_SIZE * 0.68 : TEXTURE_SIZE * 0.84;
    [offset, offset - TEXTURE_SIZE].forEach((joint) => {
      if (joint <= 0 || joint >= TEXTURE_SIZE) return;
      color.fillStyle = 'rgba(66,43,28,0.2)';
      color.fillRect(joint, y, 1.25, plankHeight);
      height.fillStyle = '#747474';
      height.fillRect(joint, y, 1.5, plankHeight);
      roughness.fillStyle = '#b6b6b6';
      roughness.fillRect(joint, y, 1.5, plankHeight);
    });
    for (let grain = 0; grain < 20; grain += 1) {
      const grainY = y + 3 + random() * (plankHeight - 6);
      const amplitude = 0.7 + random() * 2.1;
      const frequency = 0.018 + random() * 0.017;
      const phase = random() * Math.PI * 2;
      const value = 119 + Math.round(random() * 17);
      color.strokeStyle = `rgba(76,49,29,${0.055 + random() * 0.095})`;
      color.lineWidth = 0.45 + random() * 0.7;
      color.beginPath();
      color.moveTo(0, grainY);
      height.strokeStyle = `rgb(${value},${value},${value})`;
      height.lineWidth = 0.7 + random() * 0.6;
      height.beginPath();
      height.moveTo(0, grainY);
      roughness.strokeStyle = grain % 2 === 0 ? '#979797' : '#adadad';
      roughness.lineWidth = 0.8;
      roughness.beginPath();
      roughness.moveTo(0, grainY);
      for (let x = 0; x <= TEXTURE_SIZE; x += 12) {
        const grainOffset = Math.sin(x * frequency + phase) * amplitude + Math.sin(x * frequency * 0.37 + phase * 1.7) * amplitude * 0.42;
        color.lineTo(x, grainY + grainOffset);
        height.lineTo(x, grainY + grainOffset);
        roughness.lineTo(x, grainY + grainOffset);
      }
      color.stroke();
      height.stroke();
      roughness.stroke();
    }
    if (random() > 0.42) {
      const knotX = 46 + random() * (TEXTURE_SIZE - 92);
      const knotY = y + plankHeight * (0.25 + random() * 0.5);
      const knotRadius = 3 + random() * 5;
      [1, 1.65, 2.25].forEach((scale, knotIndex) => {
        color.strokeStyle = `rgba(72,44,25,${0.22 - knotIndex * 0.05})`;
        color.lineWidth = 0.8;
        color.beginPath();
        color.ellipse(knotX, knotY, knotRadius * scale, knotRadius * 0.48 * scale, 0, 0, Math.PI * 2);
        color.stroke();
      });
      height.fillStyle = '#797979';
      height.beginPath();
      height.ellipse(knotX, knotY, knotRadius, knotRadius * 0.45, 0, 0, Math.PI * 2);
      height.fill();
    }
  }
}

function paintTerrazzo(
  color: CanvasRenderingContext2D,
  height: CanvasRenderingContext2D,
  roughness: CanvasRenderingContext2D,
  random: () => number,
): void {
  color.fillStyle = '#d4d2c8';
  color.fillRect(0, 0, TEXTURE_SIZE, TEXTURE_SIZE);
  height.fillStyle = '#858585';
  height.fillRect(0, 0, TEXTURE_SIZE, TEXTURE_SIZE);
  roughness.fillStyle = '#bdbdbd';
  roughness.fillRect(0, 0, TEXTURE_SIZE, TEXTURE_SIZE);
  const chipColors = ['#9b8b78', '#726f68', '#eee8da', '#b96854', '#879691', '#c9b995'];
  for (let i = 0; i < 640; i += 1) {
    const x = random() * TEXTURE_SIZE;
    const y = random() * TEXTURE_SIZE;
    const radiusX = 0.8 + random() * 4.2;
    const radiusY = 0.6 + random() * 3.1;
    color.fillStyle = chipColors[Math.floor(random() * chipColors.length)];
    color.beginPath();
    color.ellipse(x, y, radiusX, radiusY, random() * Math.PI, 0, Math.PI * 2);
    color.fill();
    const value = 118 + Math.round(random() * 30);
    height.fillStyle = `rgb(${value},${value},${value})`;
    height.beginPath();
    height.ellipse(x, y, radiusX, radiusY, 0, 0, Math.PI * 2);
    height.fill();
  }
}

function paintTile(
  color: CanvasRenderingContext2D,
  height: CanvasRenderingContext2D,
  roughness: CanvasRenderingContext2D,
  random: () => number,
): void {
  color.fillStyle = '#3f4848';
  color.fillRect(0, 0, TEXTURE_SIZE, TEXTURE_SIZE);
  height.fillStyle = '#888888';
  height.fillRect(0, 0, TEXTURE_SIZE, TEXTURE_SIZE);
  roughness.fillStyle = '#a5a5a5';
  roughness.fillRect(0, 0, TEXTURE_SIZE, TEXTURE_SIZE);
  const tileSize = TEXTURE_SIZE / 4;
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 4; col += 1) {
      const value = 64 + Math.round(random() * 12);
      color.fillStyle = `rgb(${value},${value + 6},${value + 6})`;
      color.fillRect(col * tileSize + 3, row * tileSize + 3, tileSize - 6, tileSize - 6);
    }
  }
  color.strokeStyle = '#858c88';
  color.lineWidth = 4;
  height.strokeStyle = '#565656';
  height.lineWidth = 5;
  for (let step = 0; step <= 4; step += 1) {
    const coordinate = step * tileSize;
    [color, height].forEach((context) => {
      context.beginPath();
      context.moveTo(coordinate, 0);
      context.lineTo(coordinate, TEXTURE_SIZE);
      context.stroke();
      context.beginPath();
      context.moveTo(0, coordinate);
      context.lineTo(TEXTURE_SIZE, coordinate);
      context.stroke();
    });
  }
}

function heightToNormalCanvas(heightCanvas: HTMLCanvasElement, strength: number): HTMLCanvasElement {
  const source = getContext(heightCanvas).getImageData(0, 0, heightCanvas.width, heightCanvas.height);
  const normalCanvas = makeCanvas(heightCanvas.width);
  const normalContext = getContext(normalCanvas);
  const normalImage = normalContext.createImageData(heightCanvas.width, heightCanvas.height);
  const width = heightCanvas.width;
  const height = heightCanvas.height;
  const sample = (x: number, y: number) => {
    const wrappedX = (x + width) % width;
    const wrappedY = (y + height) % height;
    return source.data[(wrappedY * width + wrappedX) * 4] / 255;
  };
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const slopeX = (sample(x + 1, y) - sample(x - 1, y)) * strength;
      const slopeY = (sample(x, y + 1) - sample(x, y - 1)) * strength;
      const length = Math.hypot(slopeX, slopeY, 1);
      const index = (y * width + x) * 4;
      normalImage.data[index] = clampByte((-slopeX / length * 0.5 + 0.5) * 255);
      normalImage.data[index + 1] = clampByte((-slopeY / length * 0.5 + 0.5) * 255);
      normalImage.data[index + 2] = clampByte((1 / length * 0.5 + 0.5) * 255);
      normalImage.data[index + 3] = 255;
    }
  }
  normalContext.putImageData(normalImage, 0, 0);
  return normalCanvas;
}

function getContactShadowTexture(): THREE.CanvasTexture {
  if (contactShadowTexture) return contactShadowTexture;
  const canvas = makeCanvas(128);
  const context = getContext(canvas);
  const gradient = context.createRadialGradient(64, 64, 8, 64, 64, 62);
  gradient.addColorStop(0, 'rgba(255,255,255,0.62)');
  gradient.addColorStop(0.24, 'rgba(255,255,255,0.48)');
  gradient.addColorStop(0.66, 'rgba(255,255,255,0.14)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);
  contactShadowTexture = new THREE.CanvasTexture(canvas);
  contactShadowTexture.colorSpace = THREE.NoColorSpace;
  contactShadowTexture.name = 'Procedural_ContactShadow';
  contactShadowTexture.userData = { sharedResource: true };
  return contactShadowTexture;
}

function canvasTexture(canvas: HTMLCanvasElement, srgb: boolean, maxAnisotropy: number): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  texture.anisotropy = Math.max(1, Math.min(8, maxAnisotropy));
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = true;
  return texture;
}

function makeCanvas(size = TEXTURE_SIZE): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  return canvas;
}

function getContext(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  // Procedural height/normal and seam passes repeatedly read pixels back. Declaring that access
  // pattern when the context is first created keeps Chromium on the CPU-backed path and avoids a
  // late GPU→CPU migration warning during a genuinely cold Presentation build.
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('2D canvas is unavailable for procedural floor materials.');
  return context;
}

function makeCanvasSeamless(canvas: HTMLCanvasElement): void {
  const context = getContext(canvas);
  const image = context.getImageData(0, 0, canvas.width, canvas.height);
  blendTileEdges(image.data, canvas.width, canvas.height, Math.max(4, Math.round(Math.min(canvas.width, canvas.height) * 0.0625)));
  context.putImageData(image, 0, 0);
}

/**
 * Feather opposite borders toward the same samples. The first/last rows and columns
 * become byte-identical while the blend band prevents a single-pixel seam ridge.
 */
export function blendTileEdges(data: Uint8ClampedArray, width: number, height: number, band: number): void {
  if (width < 2 || height < 2 || data.length < width * height * 4) return;
  const feather = Math.max(1, Math.min(Math.floor(Math.min(width, height) / 2), Math.floor(band)));
  const blendPair = (first: number, second: number, amount: number, source: Uint8ClampedArray) => {
    for (let channel = 0; channel < 4; channel += 1) {
      const average = (source[first + channel] + source[second + channel]) / 2;
      data[first + channel] = clampByte(source[first + channel] + (average - source[first + channel]) * amount);
      data[second + channel] = clampByte(source[second + channel] + (average - source[second + channel]) * amount);
    }
  };
  const horizontalSource = new Uint8ClampedArray(data);
  for (let y = 0; y < height; y += 1) {
    for (let inset = 0; inset < feather; inset += 1) {
      const amount = 1 - inset / feather;
      blendPair((y * width + inset) * 4, (y * width + width - 1 - inset) * 4, amount, horizontalSource);
    }
  }
  const verticalSource = new Uint8ClampedArray(data);
  for (let x = 0; x < width; x += 1) {
    for (let inset = 0; inset < feather; inset += 1) {
      const amount = 1 - inset / feather;
      blendPair((inset * width + x) * 4, ((height - 1 - inset) * width + x) * 4, amount, verticalSource);
    }
  }
}

function setPixel(data: Uint8ClampedArray, index: number, red: number, green: number, blue: number): void {
  data[index] = clampByte(red);
  data[index + 1] = clampByte(green);
  data[index + 2] = clampByte(blue);
  data[index + 3] = 255;
}

function clampByte(value: number): number {
  return Math.max(0, Math.min(255, Math.round(value)));
}

function hashString(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function seededRandom(seed: number): () => number {
  let state = seed || 1;
  return () => {
    state = Math.imul(state ^ (state >>> 15), 1 | state);
    state ^= state + Math.imul(state ^ (state >>> 7), 61 | state);
    return ((state ^ (state >>> 14)) >>> 0) / 4294967296;
  };
}

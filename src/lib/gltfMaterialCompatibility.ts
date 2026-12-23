import * as THREE from 'three';

type MaterialWithBasicChannels = THREE.Material & Partial<Pick<
  THREE.MeshBasicMaterial,
  'alphaMap' | 'aoMap' | 'aoMapIntensity' | 'color' | 'fog' | 'lightMap' | 'lightMapIntensity' | 'map' | 'specularMap' | 'vertexColors' | 'wireframe'
>>;

/**
 * GLTFExporter serializes MeshStandard/Physical and MeshBasic without lossy warnings.
 * Architectural line/point helpers that are intentionally part of an authored model
 * therefore receive an equivalent unlit PBR base material in export staging only.
 */
export function createGltfCompatibleMaterial(base: THREE.Material): THREE.Material {
  if (base instanceof THREE.MeshStandardMaterial || base instanceof THREE.MeshBasicMaterial) return base.clone();

  const source = base as MaterialWithBasicChannels;
  const material = new THREE.MeshBasicMaterial({
    color: source.color instanceof THREE.Color ? source.color.clone() : new THREE.Color('#ffffff'),
    map: source.map ?? null,
    alphaMap: source.alphaMap ?? null,
    aoMap: source.aoMap ?? null,
    aoMapIntensity: source.aoMapIntensity ?? 1,
    lightMap: source.lightMap ?? null,
    lightMapIntensity: source.lightMapIntensity ?? 1,
    specularMap: source.specularMap ?? null,
    vertexColors: source.vertexColors ?? false,
    wireframe: source.wireframe ?? false,
    transparent: base.transparent,
    opacity: base.opacity,
    alphaTest: base.alphaTest,
    side: base.side,
    depthTest: base.depthTest,
    depthWrite: base.depthWrite,
    colorWrite: base.colorWrite,
    toneMapped: base.toneMapped,
    fog: source.fog ?? true,
  });
  material.name = base.name;
  material.blending = base.blending;
  material.blendSrc = base.blendSrc;
  material.blendDst = base.blendDst;
  material.blendEquation = base.blendEquation;
  material.blendSrcAlpha = base.blendSrcAlpha;
  material.blendDstAlpha = base.blendDstAlpha;
  material.blendEquationAlpha = base.blendEquationAlpha;
  material.premultipliedAlpha = base.premultipliedAlpha;
  material.dithering = base.dithering;
  material.polygonOffset = base.polygonOffset;
  material.polygonOffsetFactor = base.polygonOffsetFactor;
  material.polygonOffsetUnits = base.polygonOffsetUnits;
  material.stencilWrite = base.stencilWrite;
  material.stencilWriteMask = base.stencilWriteMask;
  material.stencilFunc = base.stencilFunc;
  material.stencilRef = base.stencilRef;
  material.stencilFuncMask = base.stencilFuncMask;
  material.stencilFail = base.stencilFail;
  material.stencilZFail = base.stencilZFail;
  material.stencilZPass = base.stencilZPass;
  material.userData = {
    ...base.userData,
    gltfCompatibilitySourceMaterialType: base.type,
    gltfCompatibilityApproximation: 'unlit-basic',
  };
  material.needsUpdate = true;
  return material;
}

/** Three r185's separate metal/roughness and normal-map channel compositor uses drawImage, which
 * does not accept DataTexture.image's { data, width, height } object.
 * Convert only export-staging copies to actual canvases, keeping raw linear
 * RGBA channel bytes, UV transform, and the authored source texture intact.
 */
export function exportDrawableDataTexture(
  texture: THREE.Texture,
  createCanvas: () => HTMLCanvasElement | OffscreenCanvas,
): THREE.Texture {
  if (!(texture instanceof THREE.DataTexture)) return texture;
  const { data, width, height } = texture.image as { data: Uint8Array; width: number; height: number };
  if (texture.format !== THREE.RGBAFormat || texture.type !== THREE.UnsignedByteType
      || !(data instanceof Uint8Array) || !Number.isInteger(width) || !Number.isInteger(height)
      || width <= 0 || height <= 0 || data.length !== width * height * 4) {
    throw new Error('GLB書き出し: 未対応の金属度/粗さ/法線データテクスチャ形式です');
  }
  const canvas = createCanvas();
  canvas.width = width; canvas.height = height;
  const context = canvas.getContext('2d') as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
  if (!context) throw new Error('GLB書き出し: テクスチャ変換用Canvasを利用できません');
  const pixels = context.createImageData(width, height);
  pixels.data.set(data);
  context.putImageData(pixels, 0, 0);
  const copy = new THREE.Texture().copy(texture);
  // Texture.copy shares source; replace the source object, not its image property.
  copy.source = new THREE.Source(canvas);
  return copy;
}

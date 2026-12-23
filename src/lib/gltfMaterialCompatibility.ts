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

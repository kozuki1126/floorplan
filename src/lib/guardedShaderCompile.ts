import type { Camera, Material, Object3D, Scene, WebGLRenderer } from 'three';

type CompileRenderer = Pick<WebGLRenderer, 'compile' | 'properties' | 'extensions' | 'getContext'>;
type ProgramState = { currentProgram?: { isReady?: () => boolean } };
export type ShaderCompileStopReason = 'stale' | 'context-lost' | 'material-unregistered' | 'program-unavailable';

export class GuardedShaderCompileError extends Error {
  constructor(readonly reason: ShaderCompileStopReason, readonly materialUuid?: string) {
    super('Shader compilation did not complete: ' + reason + (materialUuid === undefined ? '' : ' (material ' + materialUuid + ')'));
    this.name = 'GuardedShaderCompileError';
  }
}

/**
 * Scratch-only comparison candidate for three@0.185.1 WebGLRenderer.compileAsync.
 * Uses the same compile subject/target, exact returned material set, KHR immediate
 * poll or first 10ms timeout, and 10ms follow-up polling. A missing program,
 * stale consumer, context loss or thrown poll is rejection, never success.
 * Does not certify pixels or replace the caller's existing render/program/GL gates.
 */
export function guardedShaderCompile(
  renderer: CompileRenderer,
  root: Object3D,
  camera: Camera,
  targetScene: Scene | null = null,
  isCurrent: () => boolean = () => true,
): Promise<Object3D> {
  return new Promise((resolve, reject) => {
    let materials: Set<Material>;
    const checkCurrent = () => {
      if (!isCurrent()) throw new GuardedShaderCompileError('stale');
      if (renderer.getContext().isContextLost()) throw new GuardedShaderCompileError('context-lost');
    };
    const poll = () => {
      try {
        checkCurrent();
        materials.forEach(material => {
          // WebGLProperties.get() recreates an empty map after disposal. Test
          // has() first rather than creating an entry in a dead generation.
          if (!renderer.properties.has(material)) throw new GuardedShaderCompileError('material-unregistered', material.uuid);
          const program = (renderer.properties.get(material) as ProgramState | undefined)?.currentProgram;
          if (typeof program?.isReady !== 'function') throw new GuardedShaderCompileError('program-unavailable', material.uuid);
          if (program.isReady()) materials.delete(material);
        });
        if (materials.size === 0) resolve(root);
        else setTimeout(poll, 10);
      } catch (error) {
        reject(error);
      }
    };
    try {
      checkCurrent();
      materials = renderer.compile(root, camera, targetScene);
      if (renderer.extensions.get('KHR_parallel_shader_compile') !== null) poll();
      else setTimeout(poll, 10);
    } catch (error) {
      reject(error);
    }
  });
}

import type * as THREE from 'three';
import type {GLTF} from 'three/addons/loaders/GLTFLoader.js';
import type {BaggingId} from './reference-v2.mjs';
export function verifyDecoded(id:BaggingId,lod:'near'|'mid'|'far',gltf:GLTF):boolean;
export function disposeReferenceScene(scene:THREE.Group):void;

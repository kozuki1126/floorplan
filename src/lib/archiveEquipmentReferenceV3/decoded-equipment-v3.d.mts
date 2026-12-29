import type {EquipmentId,EquipmentLod} from './reference-equipment-v3.mjs';
import type {GLTF} from 'three/addons/loaders/GLTFLoader.js';
import type {Group} from 'three';
export function verifyDecoded(id:EquipmentId,lod:EquipmentLod,gltf:GLTF):boolean;
export function disposeReferenceScene(scene:Group):void;

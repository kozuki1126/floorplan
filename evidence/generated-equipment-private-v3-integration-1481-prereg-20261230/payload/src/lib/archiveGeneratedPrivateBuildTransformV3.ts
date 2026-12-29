/** Dormant modifier: both previous archive flags required, third group only. */
import {ARCHIVE_GENERATED_PRIVATE_FLAG_V1}from './archiveGeneratedPrivateBuildTransformV1';
import {ARCHIVE_GENERATED_PRIVATE_FLAG_V2,ARCHIVE_GENERATED_PRIVATE_CONFLICTS_V2,transformArchiveGeneratedPrivateAppV2}from './archiveGeneratedPrivateBuildTransformV2';
export const ARCHIVE_GENERATED_PRIVATE_FLAG_V3='VITE_ARCHIVE_GENERATED_REFERENCE_PANEL_V3';
export const ARCHIVE_GENERATED_PRIVATE_CONFLICTS_V3=[...ARCHIVE_GENERATED_PRIVATE_CONFLICTS_V2,'VITE_BUILTIN_EXTERNAL_DELIVERY_V1','VITE_FLOOR_POINT_KEYBOARD_ANCHOR_V1','VITE_FLOOR_POINT_IME_BOUNDARY_V1','VITE_FLOOR_POINT_COMPACT_TOUCH_V1','VITE_HIBIKI_NATIVE_CONTINUATION_PDF_V1','VITE_HIBIKI_FULL_NATIVE_PDF_V2','VITE_YORU_HIERARCHY_REFERENCE_V1_PRIVATE']as const;
export const EQUIPMENT_PRIVATE_TRANSPORTS_V3=Object.freeze([
 Object.freeze({id:'archive-bl065-opticon-m10-usb-wht-v001',source:'evidence/opticon-m10-usb-wht-ledger-candidate-20261230/opticon-m10-usb-wht-reference.zip',bytes:84070,sha256:'bafdc344ef6223b2e9fc768ba58e453f30c2deb687df80ac2c36e338e25212ed'}),
 Object.freeze({id:'archive-bl066-maruzen-mbk-4m-04184-v002',source:'evidence/maruzen-mbk-4m-04184-ledger-candidate-20261230/maruzen-mbk-4m-04184-reference.zip',bytes:255904,sha256:'7d2dde04cf3eda06b55a10d9b0dd377a59ba7673cea39a9e58c72e3127a3159e'})
]);
export const equipmentPrivateTransportFileV3=(id:string)=>{if(!EQUIPMENT_PRIVATE_TRANSPORTS_V3.some(p=>p.id===id))throw Error('private equipment source ID');return 'private-archive/'+id+'.zip';};
export function resolveArchiveGeneratedPrivateBuildV3(env:Readonly<Record<string,string|undefined>>){
 if(env[ARCHIVE_GENERATED_PRIVATE_FLAG_V3]!=='1')return false;
 if(env[ARCHIVE_GENERATED_PRIVATE_FLAG_V1]!=='1'||env[ARCHIVE_GENERATED_PRIVATE_FLAG_V2]!=='1')throw Error('Private archive V3 requires V1+V2 flags.');
 if(ARCHIVE_GENERATED_PRIVATE_CONFLICTS_V3.some(k=>env[k]==='1'))throw Error('Private archive V3 cannot combine with another private pilot.');
 return true;
}
export function transformArchiveGeneratedPrivateAppV3(source:string,sha:string){
 const base=transformArchiveGeneratedPrivateAppV2(source,sha);
 const a="import {ArchiveGeneratedReferencePanelV2} from './components/ArchiveGeneratedReferencePanelV2';",b="import {ArchiveGeneratedReferencePanelV3} from './components/ArchiveGeneratedReferencePanelV3';";
 const c='<ArchiveGeneratedReferencePanelV2 scope={archivePrivateReferenceScope} readScope={readArchivePrivateReferenceScope}/>',d='<ArchiveGeneratedReferencePanelV3 scope={archivePrivateReferenceScope} readScope={readArchivePrivateReferenceScope}/>';
 if(base.split(a).length!==2||base.split(c).length!==2||base.includes(b)||base.includes(d))throw Error('Private archive V3 anchor mismatch.');const out=base.replace(a,b).replace(c,d);if(out.replace(b,a).replace(d,c)!==base)throw Error('Private archive V3 inverse mismatch.');return out;
}

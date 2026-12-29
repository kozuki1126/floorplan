/** V2 is a modifier of the already-qualified isolated archive panel. */
import {ARCHIVE_GENERATED_PRIVATE_FLAG_V1,ARCHIVE_GENERATED_PRIVATE_OTHER_FLAGS_V1,transformArchiveGeneratedPrivateAppV1} from './archiveGeneratedPrivateBuildTransformV1';
export const ARCHIVE_GENERATED_PRIVATE_FLAG_V2='VITE_ARCHIVE_GENERATED_REFERENCE_PANEL_V2';
export const ARCHIVE_GENERATED_PRIVATE_CONFLICTS_V2=[...ARCHIVE_GENERATED_PRIVATE_OTHER_FLAGS_V1,'VITE_HIBIKI_LINKED_PRIMARY_REFERENCE_PACKAGE_V4_PRIVATE','VITE_FLOOR_POINT_EXTENDED_PRESETS_V2'] as const;
export const BAGGING_PRIVATE_TRANSPORTS_V2=Object.freeze([
 Object.freeze({id:'archive-rcs512n-cart-in-v001',bytes:191005,sha256:'e2adb804bf20dcb2adff63977ec8409d7b9a8d47b450d799d17cdb5fdc1a981e'}),
 Object.freeze({id:'archive-sc-rgin705m-empty-v001',bytes:313405,sha256:'fc18b8b7c028ed8c33cc7caefefee84c67958952c91698c8b890f78e54950496'})
]);
export const baggingPrivateTransportFileV2=(id:string)=>{if(!BAGGING_PRIVATE_TRANSPORTS_V2.some(p=>p.id===id))throw Error('private bagging source ID');return 'private-archive/'+id+'.zip';};
export function resolveArchiveGeneratedPrivateBuildV2(env:Readonly<Record<string,string|undefined>>){
 const on=env[ARCHIVE_GENERATED_PRIVATE_FLAG_V2]==='1';if(!on)return false;
 if(env[ARCHIVE_GENERATED_PRIVATE_FLAG_V1]!=='1')throw Error('Private archive V2 requires V1 flag.');
 if(ARCHIVE_GENERATED_PRIVATE_CONFLICTS_V2.some(k=>env[k]==='1'))throw Error('Private archive V2 cannot combine with another pilot.');return true;
}
export function transformArchiveGeneratedPrivateAppV2(source:string,sha:string){
 const base=transformArchiveGeneratedPrivateAppV1(source,sha);
 const a="import {ArchiveGeneratedReferencePanelV1} from './components/ArchiveGeneratedReferencePanelV1';",b="import {ArchiveGeneratedReferencePanelV2} from './components/ArchiveGeneratedReferencePanelV2';";
 const c='<ArchiveGeneratedReferencePanelV1 scope={archivePrivateReferenceScope} readScope={readArchivePrivateReferenceScope}/>',d='<ArchiveGeneratedReferencePanelV2 scope={archivePrivateReferenceScope} readScope={readArchivePrivateReferenceScope}/>';
 if(base.split(a).length!==2||base.split(c).length!==2||base.includes(b)||base.includes(d))throw Error('Private archive V2 anchor mismatch.');const out=base.replace(a,b).replace(c,d);if(out.replace(b,a).replace(d,c)!==base)throw Error('Private archive V2 inverse mismatch.');return out;
}

import type { AssetModel, Fixture, FixtureTypeDefinition, Zone, ZoneKind } from '../types';
import { fixturePolygon, polygonInsidePolygon, zonePolygon } from './geometry';
import { verifiedNativeManifestForPreset } from './verifiedImportRegistry';

type Reference = Readonly<{
 presetId:string;kind:Fixture['kind'];shapeKey:NonNullable<Fixture['shapeKey']>;
 manufacturer:string;model:string;sourceUrl:string;dimensions:readonly [number,number,number];
 zoneKind:ZoneKind;revision:string;sha256:string;byteLength:number;
}>;

// Conceptual fixture presence only. This allowlist is intentionally not a generic
// type override and does not assert operational capacity/load/installation/safety.
const REFERENCES:readonly Reference[]=Object.freeze([
 {presetId:'okamura-63y6am-za75',kind:'shelf',shapeKey:'shelf-open',
 manufacturer:'オカムラ',model:'63Y6AM ZA75',sourceUrl:'https://product.okamura.co.jp/ext/DispProductDetail.do?PID=63Y6AMZA75&volumeName=00001',
 dimensions:[1.2,.45,2.1],zoneKind:'storage',revision:'0.1.2',sha256:'563d2489ec9e37d051de3ab65288babe6159f7a7eea083fe862d4a17b2ba35e8',byteLength:224940},
 {presetId:'storeexpress-61-818-91-2-black-min1160',kind:'custom',shapeKey:'garment-rack-h-base-min1160',
 manufacturer:'ストア・エキスプレス',model:'61-818-91-2',sourceUrl:'https://www.store-express.com/shop/g/g61-818-91-2/',
 dimensions:[1.25,.47,1.16],zoneKind:'sales',revision:'0.1.2',sha256:'848a3eb24633b44eed3e432ae0b89621d77e141fb57de3e04c6b7d1fcd42fde6',byteLength:138252},
 {presetId:'storeexpress-lateral-showcase-90-180',kind:'shelf',shapeKey:'lateral-glass-showcase-closed',
 manufacturer:'ストア・エキスプレス',model:'61-830-39-2',sourceUrl:'https://www.store-express.com/shop/g/g61-830-39-2/',
 dimensions:[.954,.419,1.8],zoneKind:'display',revision:'0.1.2',sha256:'4b867f20384e4611899b4cbc6d66217d600c5bc9ece6114648d677019e8590c2',byteLength:299048},
]);
export type FixturePresenceDiagnostic=Readonly<{
 fixtureId:string;zoneId:string;presetId:string;zoneKind:ZoneKind;nearRegistrySha256:string;
 state:'document-reference-presence';byteAuthentication:false;operationalCertification:false;
}>;
export type FixturePresenceState=Readonly<{
 fixtures:readonly Fixture[];zones:readonly Zone[];
 fixtureTypes?:readonly FixtureTypeDefinition[];assets?:readonly AssetModel[];
}>;

function unique<T extends {id:string}>(records:readonly T[],id:string|undefined):T|undefined{
 if(!id)return undefined;
 const matches=records.filter(row=>row.id===id);
 return matches.length===1?matches[0]:undefined;
}
function dimensionsMatch(row:{width:number;depth:number;height?:number},dims:Reference['dimensions']):boolean{
 return row.width===dims[0]&&row.depth===dims[1]&&row.height===dims[2];
}

/** The supplied state should be the entire document, not a filtered scene.
 * Missing metadata, duplicate IDs, adjustments and nonmatching references yield null.
 * The registry SHA is compared against the explicit review allowlist; asset
 * ID/storageKey/size are metadata checks only. No GLB data is fetched here.
 * Never use this result as native GLB admission or automatic compliance. */
export function diagnoseExactFixturePresence(state:FixturePresenceState,fixtureId:string,zoneId:string):FixturePresenceDiagnostic|null{
 const f=unique(state.fixtures,fixtureId),z=unique(state.zones,zoneId);
 if(!f||!z||!state.fixtureTypes||!state.assets||!f.levelId||z.levelId!==f.levelId)return null;
 const r=REFERENCES.find(row=>row.presetId===f.assetPresetId&&row.zoneKind===z.kind);
 if(!r||f.kind!==r.kind||f.shapeKey!==r.shapeKey||f.manufacturer!==r.manufacturer||f.model!==r.model
 ||f.sourceUrl!==r.sourceUrl||f.placementMode!=='floor'||f.phase==='demolish'||f.adjustment!==undefined
 ||f.supportFixtureId!==undefined||f.hostWallId!==undefined||f.hostWallSide!==undefined||f.wallMountBaseElevation!==undefined
 ||!dimensionsMatch(f,r.dimensions)||![f.x,f.y,f.rotation,z.x,z.y,z.width,z.depth].every(Number.isFinite)
 ||z.width<=0||z.depth<=0)return null;
 const zp=zonePolygon(z),fp=fixturePolygon(f);
 if(zp.length<3||zp.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y))||!polygonInsidePolygon(fp,zp,0.015))return null;
 const t=unique(state.fixtureTypes,f.fixtureTypeId);
 if(!t||t.manufacturer!==r.manufacturer||t.model!==r.model||!dimensionsMatch(t,r.dimensions))return null;
 const a=unique(state.assets,t.assetModelId);
 const m=verifiedNativeManifestForPreset(r.presetId,'near',r.revision);
 if(!a||!m||m.sha256!==r.sha256||m.byteLength!==r.byteLength||m.placementMode!=='floor'
 ||m.dimensionsMm.width!==r.dimensions[0]*1000||m.dimensionsMm.depth!==r.dimensions[1]*1000||m.dimensionsMm.height!==r.dimensions[2]*1000
 ||m.fidelity.dimensions!=='manufacturer-listing-verified'||m.coordinateSystem.anchor!=='support-plane-centered')return null;
 const token=r.presetId+'-'+r.revision+'-near-'+r.sha256.slice(0,12);
 if(a.id!=='builtin-'+token||a.storageKey!=='builtin:'+token||a.byteLength!==r.byteLength||a.mimeType!=='model/gltf-binary'
 ||state.assets.filter(row=>row.storageKey===a.storageKey).length!==1)return null;
 return Object.freeze({fixtureId:f.id,zoneId:z.id,presetId:r.presetId,zoneKind:r.zoneKind,nearRegistrySha256:r.sha256,
 state:'document-reference-presence',byteAuthentication:false,operationalCertification:false});
}

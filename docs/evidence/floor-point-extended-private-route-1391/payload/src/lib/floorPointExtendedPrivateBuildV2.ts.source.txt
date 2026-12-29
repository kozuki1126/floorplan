/** Explicitly extends only the existing isolated floor-point pilot, never the
 * ordinary catalog or existing V1 flag output. Each source SKU/revision/sha pinned. */
export const FLOOR_POINT_EXTENDED_FLAG_V2='VITE_FLOOR_POINT_EXTENDED_PRESETS_V2';
export const FLOOR_POINT_EXISTING_FLAG_V1='VITE_FLOOR_POINT_PLACEMENT_PILOT';
export const FLOOR_POINT_EXTENDED_OTHER_FLAGS_V2=['VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE','VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE','VITE_OPENING_LOCATION_PAIRED_DRAWING_V2_PRIVATE','VITE_GENERIC_OPENING_DETAIL_REFERENCE_V1_PRIVATE','VITE_ATELIER_DRAWING_REFERENCE_CHAIN_V1_PRIVATE','VITE_CONTINUATION_SCHEDULE_REFERENCE_PACKAGE_V1_PRIVATE','VITE_CONTINUATION_SCHEDULE_REFERENCE_PACKAGE_V2_PRIVATE','VITE_HIBIKI_LINKED_PRIMARY_REFERENCE_PACKAGE_V3_PRIVATE','VITE_FOS_DOUBLE_PRIVATE_REFERENCE_V1','VITE_ARCHIVE_GENERATED_REFERENCE_PANEL_V1'] as const;
export function resolveFloorPointExtendedPrivateBuildV2(env:Readonly<Record<string,string|undefined>>){
 const enabled=env[FLOOR_POINT_EXTENDED_FLAG_V2]==='1';
 if(enabled&&env[FLOOR_POINT_EXISTING_FLAG_V1]!=='1')throw Error('Extended private floor-point presets require V1 floor-point flag.');
 if(enabled&&FLOOR_POINT_EXTENDED_OTHER_FLAGS_V2.some(k=>env[k]==='1'))throw Error('Extended private floor-point presets cannot be combined with another private pilot.');
 return enabled;
}
export const FLOOR_POINT_INTENT_SOURCE_SHA_V2='7aef8e639fd51b45c71f61ae25bc3e4bbcde8bca115e07cb8ef47256ddc2b6fa';
export const FLOOR_POINT_INSPECTOR_SOURCE_SHA_V2='258a7a24ca98fefe42208aa0724a7a75decd7eb825f88a93580128c58c0061a2';
export const FLOOR_POINT_EXTENDED_PINS_V2=[
 {
  "presetId": "tanico-tre-wt150nb",
  "mm": [
   1500,
   600,
   850
  ],
  "revision": "0.1.0",
  "sha256": "3e21cdca239a063934374af34548a76255cd2b9b78f5d02d0e74c90b1d24a8cd",
  "bytes": 70140,
  "file": "tanico-tre-wt150nb-v0.1.0-near.glb"
 },
 {
  "presetId": "hoshizaki-hr120bt-handle683",
  "mm": [
   1200,
   683,
   1910
  ],
  "revision": "0.1.0",
  "sha256": "53735430e5395689eca6fd531e28046a993c663cec7e5b0b499cde383439bd64",
  "bytes": 118700,
  "file": "hoshizaki-hr120bt-handle683-v0.1.0-near.glb"
 },
 {
  "presetId": "storeexpress-61-535-29-1-black-board-double",
  "mm": [
   1226,
   876,
   1200
  ],
  "revision": "0.1.0",
  "sha256": "e59d895709fce2bbef029a8c71dac5020213f3e09471970ec02dcade94575adf",
  "bytes": 61876,
  "file": "storeexpress-61-535-29-1-black-board-double-v0.1.0-near.glb"
 },
 {
  "presetId": "tanico-tre-wt90nb",
  "mm": [
   900,
   600,
   850
  ],
  "revision": "0.1.0",
  "sha256": "0d9cbbe8d6eb5808fa6a6011b1784a1308bd42db821af8e51de2070745b3397f",
  "bytes": 63680,
  "file": "tanico-tre-wt90nb-v0.1.0-near.glb"
 },
 {
  "presetId": "storeexpress-61-26-5-1-white-board-single",
  "mm": [
   926,
   478,
   1200
  ],
  "revision": "0.1.0",
  "sha256": "02516fa40faa511c3b7a34c4f07821cfdd8d693f40fd35afd1d846b10ea8019b",
  "bytes": 42424,
  "file": "storeexpress-61-26-5-1-white-board-single-v0.1.0-near.glb"
 },
 {
  "presetId": "maruzen-bs1096-bg950",
  "mm": [
   900,
   600,
   950
  ],
  "revision": "0.1.0",
  "sha256": "2f08ae2f5835c4c207cf57327473736c274afc35c5966a76b5f155f28923402f",
  "bytes": 55072,
  "file": "maruzen-bs1096-bg950-v0.1.0-near.glb"
 },
 {
  "presetId": "storeexpress-61-830-18-1-white-smalltop-open-h1100",
  "mm": [
   1200,
   600,
   1100
  ],
  "revision": "0.1.0",
  "sha256": "aa53d4ee19006db63b0d1ab9a1fcb8885e37ad247847f936833ec7d4a878e7f2",
  "bytes": 85952,
  "file": "storeexpress-61-830-18-1-white-smalltop-open-h1100-v0.1.0-near.glb"
 },
 {
  "presetId": "rakudana-fos-900-470-1500-single-2shelf",
  "mm": [
   900,
   470,
   1500
  ],
  "revision": "0.1.2",
  "sha256": "4172d5fa776c45c8a5ffb2a078ed4a98f75737f3e3e2b56d7e84494be8957efb",
  "bytes": 35560,
  "file": "rakudana-fos-900-470-1500-single-2shelf-v0.1.2-near.glb"
 },
 {
  "presetId": "aichi-display-nkb120-back-open-box-shelf-reference",
  "mm": [
   1200,
   600,
   1500
  ],
  "revision": "0.1.1",
  "sha256": "a5844ca1e882d5d2708710f1dfa8aeb12e9d6836f7288e1a03933b9cd8ef622a",
  "bytes": 63396,
  "file": "aichi-display-nkb120-back-open-box-shelf-reference-v0.1.1-near.glb"
 }
] as const;
export const FLOOR_POINT_INTENT_EDITS_V2=[
 {
  "before": "export const FLOOR_POINT_PILOT_PRESETS=Object.freeze({\n 'tanico-tre-wt150nb':Object.freeze({mm:Object.freeze([1500,600,850] as const),sha:'3e21cdca239a063934374af34548a76255cd2b9b78f5d02d0e74c90b1d24a8cd'}),\n 'hoshizaki-hr120bt-handle683':Object.freeze({mm:Object.freeze([1200,683,1910] as const),sha:'53735430e5395689eca6fd531e28046a993c663cec7e5b0b499cde383439bd64'}),\n 'storeexpress-61-535-29-1-black-board-double':Object.freeze({mm:Object.freeze([1226,876,1200] as const),sha:'e59d895709fce2bbef029a8c71dac5020213f3e09471970ec02dcade94575adf'}),\n});\n",
  "after": "export const FLOOR_POINT_PILOT_PRESETS=Object.freeze({\n 'tanico-tre-wt150nb':Object.freeze({mm:Object.freeze([1500,600,850] as const),sha:'3e21cdca239a063934374af34548a76255cd2b9b78f5d02d0e74c90b1d24a8cd',revision:'0.1.0',bytes:70140}),\n 'hoshizaki-hr120bt-handle683':Object.freeze({mm:Object.freeze([1200,683,1910] as const),sha:'53735430e5395689eca6fd531e28046a993c663cec7e5b0b499cde383439bd64',revision:'0.1.0',bytes:118700}),\n 'storeexpress-61-535-29-1-black-board-double':Object.freeze({mm:Object.freeze([1226,876,1200] as const),sha:'e59d895709fce2bbef029a8c71dac5020213f3e09471970ec02dcade94575adf',revision:'0.1.0',bytes:61876}),\n 'tanico-tre-wt90nb':Object.freeze({mm:Object.freeze([900,600,850] as const),sha:'0d9cbbe8d6eb5808fa6a6011b1784a1308bd42db821af8e51de2070745b3397f',revision:'0.1.0',bytes:63680}),\n 'storeexpress-61-26-5-1-white-board-single':Object.freeze({mm:Object.freeze([926,478,1200] as const),sha:'02516fa40faa511c3b7a34c4f07821cfdd8d693f40fd35afd1d846b10ea8019b',revision:'0.1.0',bytes:42424}),\n 'maruzen-bs1096-bg950':Object.freeze({mm:Object.freeze([900,600,950] as const),sha:'2f08ae2f5835c4c207cf57327473736c274afc35c5966a76b5f155f28923402f',revision:'0.1.0',bytes:55072}),\n 'storeexpress-61-830-18-1-white-smalltop-open-h1100':Object.freeze({mm:Object.freeze([1200,600,1100] as const),sha:'aa53d4ee19006db63b0d1ab9a1fcb8885e37ad247847f936833ec7d4a878e7f2',revision:'0.1.0',bytes:85952}),\n 'rakudana-fos-900-470-1500-single-2shelf':Object.freeze({mm:Object.freeze([900,470,1500] as const),sha:'4172d5fa776c45c8a5ffb2a078ed4a98f75737f3e3e2b56d7e84494be8957efb',revision:'0.1.2',bytes:35560}),\n 'aichi-display-nkb120-back-open-box-shelf-reference':Object.freeze({mm:Object.freeze([1200,600,1500] as const),sha:'a5844ca1e882d5d2708710f1dfa8aeb12e9d6836f7288e1a03933b9cd8ef622a',revision:'0.1.1',bytes:63396}),\n});\n"
 },
 {
  "before": "n.revision!=='0.1.0'",
  "after": "n.revision!==pin.revision"
 },
 {
  "before": "n.byteLength!==asset.byteLength",
  "after": "n.byteLength!==pin.bytes||n.byteLength!==asset.byteLength"
 }
] as const;
export const FLOOR_POINT_INSPECTOR_EDITS_V2=[
 {
  "before": ">{floorPointMode?'図面指定 · 3モデル':'図面で配置（試行）'}</button>",
  "after": " aria-label={floorPointMode?'図面指定モード。自動配置へ切替':'自動配置モード。図面指定へ切替'}>{floorPointMode?('図面指定・床置き '+Object.keys(FLOOR_POINT_PILOT_PRESETS).length+'モデル'):'自動配置中 · 図面指定へ'}</button>"
 },
 {
  "before": "<CatalogSupportPlacementDisclosure\n              options={catalogSupports.map(support=>({id:support.id,label:supportOptionLabel(support,catalogSupports)}))}\n              explicitId={explicitCatalogSupport?.id??''}\n              automaticName={selectedCatalogSupport?.name??'支持台未選択'}\n              automaticSummary={selectedCatalogSupport?supportOptionLabel(selectedCatalogSupport,catalogSupports):'支持台未選択'}\n              readOnly={readOnly} onChange={setCatalogSupportId}/>",
  "after": "{!floorPointMode&&<CatalogSupportPlacementDisclosure\n              options={catalogSupports.map(support=>({id:support.id,label:supportOptionLabel(support,catalogSupports)}))}\n              explicitId={explicitCatalogSupport?.id??''}\n              automaticName={selectedCatalogSupport?.name??'支持台未選択'}\n              automaticSummary={selectedCatalogSupport?supportOptionLabel(selectedCatalogSupport,catalogSupports):'支持台未選択'}\n              readOnly={readOnly} onChange={setCatalogSupportId}/>}"
 }
] as const;
function transform(source:string,sha:string,pin:string,edits:ReadonlyArray<Readonly<{before:string;after:string}>>){
 if(sha!==pin)throw Error('Extended private floor-point source differs; requalification required.');
 let s=source;
 for(const e of edits){const i=s.indexOf(e.before);if(i<0||i!==s.lastIndexOf(e.before)||s.includes(e.after))throw Error('Extended private floor-point anchor mismatch.');s=s.replace(e.before,()=>e.after);}
 let inverse=s;
 for(const e of [...edits].reverse()){const i=inverse.indexOf(e.after);if(i<0||i!==inverse.lastIndexOf(e.after))throw Error('Extended private floor-point inverse mismatch.');inverse=inverse.replace(e.after,()=>e.before);}
 if(inverse!==source)throw Error('Extended private floor-point inverse mismatch.');
 return s;
}
export const transformFloorPointExtendedIntentV2=(s:string,h:string)=>transform(s,h,FLOOR_POINT_INTENT_SOURCE_SHA_V2,FLOOR_POINT_INTENT_EDITS_V2);
export const transformFloorPointExtendedInspectorV2=(s:string,h:string)=>transform(s,h,FLOOR_POINT_INSPECTOR_SOURCE_SHA_V2,FLOOR_POINT_INSPECTOR_EDITS_V2);

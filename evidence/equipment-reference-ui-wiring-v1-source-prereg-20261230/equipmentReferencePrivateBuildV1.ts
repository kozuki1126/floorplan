import {createHash} from 'node:crypto';
export const EQUIPMENT_REFERENCE_FLAG_V1='VITE_EQUIPMENT_REFERENCE_READONLY_V1_PRIVATE';
export const EQUIPMENT_REFERENCE_OTHER_FLAGS_V1=["VITE_ARCHIVE_GENERATED_REFERENCE_PANEL_V1","VITE_ARCHIVE_GENERATED_REFERENCE_PANEL_V2","VITE_ARCHIVE_GENERATED_REFERENCE_PANEL_V3","VITE_ATELIER_DRAWING_REFERENCE_CHAIN_V1_PRIVATE","VITE_BUILTIN_EXTERNAL_DELIVERY_V1","VITE_CONTINUATION_SCHEDULE_REFERENCE_PACKAGE_V1_PRIVATE","VITE_CONTINUATION_SCHEDULE_REFERENCE_PACKAGE_V2_PRIVATE","VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE","VITE_FLOOR_POINT_COMPACT_TOUCH_V1","VITE_FLOOR_POINT_EXTENDED_PRESETS_V2","VITE_FLOOR_POINT_IME_BOUNDARY_V1","VITE_FLOOR_POINT_KEYBOARD_ANCHOR_V1","VITE_FLOOR_POINT_PLACEMENT_PILOT","VITE_FOS_DOUBLE_PRIVATE_REFERENCE_V1","VITE_GENERIC_OPENING_DETAIL_REFERENCE_V1_PRIVATE","VITE_HIBIKI_FULL_NATIVE_PDF_V2","VITE_HIBIKI_HIERARCHY_REFERENCE_V1_PRIVATE","VITE_HIBIKI_LINKED_PRIMARY_REFERENCE_PACKAGE_V3_PRIVATE","VITE_HIBIKI_LINKED_PRIMARY_REFERENCE_PACKAGE_V4_PRIVATE","VITE_HIBIKI_NATIVE_CONTINUATION_PDF_V1","VITE_OPENING_LOCATION_PAIRED_DRAWING_V2_PRIVATE","VITE_TENANT_HANDOFF_COVERAGE_V1_PRIVATE","VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE","VITE_YORU_HIERARCHY_REFERENCE_V1_PRIVATE"] as const;
export function resolveEquipmentReferencePrivateBuildV1(env:Readonly<Record<string,string|undefined>>){
 const on=env[EQUIPMENT_REFERENCE_FLAG_V1]==='1';
 if(on&&EQUIPMENT_REFERENCE_OTHER_FLAGS_V1.some(k=>env[k]==='1'))throw Error('Equipment reference V1 cannot combine with another existing private pilot.');
 return on;
}
export const EQUIPMENT_REFERENCE_PATHS_V1=['src/App.tsx','src/components/Inspector.tsx','src/components/Editor2D.tsx'] as const;
export const EQUIPMENT_REFERENCE_PINS_V1={
 "src/App.tsx": [
  "cd8da255c69ba9b52154ab36572d6972724e5e61ba2eac42a0bface2bcc37601",
  "8f77f94ef812904da77f34d544e4a41382aec00983e9cb1e644d91b77fd1d07c"
 ],
 "src/components/Inspector.tsx": [
  "4bdd884e91f7935c1c74782f51422900ab78bf8967e32ca83b6645b1b50d6e8c",
  "9791e42f6fbcaacd2d4a8fd437d54c0ccdf1d3b1df46614feb27f88a767a7655"
 ],
 "src/components/Editor2D.tsx": [
  "8342a5bf6f32863bfa32af5b1c429ed4260f0077eb8cca8fe44af2c0accab58d",
  "714b8b4318c46953e22a6966d1b00ca2e80c797200d63d29d23d774a7517f9f4"
 ],
 "vite.config.ts": [
  "1d63d63c7ff1964cd4b970d33388aa794bbd594bd073d95dd1f118ca6530cc07",
  "e78ebbc634184ee694f3e8a8020195ebf9e3cc9596c5d9fb63ae6a45d2f4d9fb"
 ]
} as const;
const EDITS={
 "src/App.tsx": [
  [
   "import { DimensionReferenceAppDialog, type DimensionReferenceAppSession } from './components/DimensionReferenceAppDialog';",
   "import { DimensionReferenceAppDialog, type DimensionReferenceAppSession } from './components/DimensionReferenceAppDialog';\nimport {useReadOnlyEquipmentReferenceV1} from './components/ReadOnlyEquipmentReferenceV1';"
  ],
  [
   "  const gestureBaseRef = useRef<HistoryState | null>(null);",
   "  const gestureBaseRef = useRef<HistoryState | null>(null);\n  const [,refreshEquipmentReferenceGesture]=useState(0);"
  ],
  [
   "    gestureBaseRef.current = presentRef.current;",
   "    gestureBaseRef.current = presentRef.current;\n    refreshEquipmentReferenceGesture(v=>v+1);"
  ],
  [
   "    const base = gestureBaseRef.current;\n    gestureBaseRef.current = null;",
   "    const base = gestureBaseRef.current;\n    gestureBaseRef.current = null;\n    refreshEquipmentReferenceGesture(v=>v+1);"
  ],
  [
   "  const walkthroughSidecar=useWalkthroughSidecarAppSession(documentValue,walkthroughReplacementEpoch,walkthroughReplacementRef,{",
   "  const equipmentReferenceEligible=viewMode==='plan'&&rightTab==='edit'&&rightPanelOpen&&!focusMode&&activeDrawer!=='left'&&viewSettings.layers.fixtures&&!topologyPending&&pendingThreeExports===0&&!appDialog.open&&!dimensionReferenceSession&&!tenantConceptActive&&!tenantConceptIntent&&!tenantVisible&&!tenantContext&&!gestureBaseRef.current&&walkthroughReplacementEpoch===walkthroughReplacementRef.current;\n  const equipmentReference=useReadOnlyEquipmentReferenceV1({document:documentValue,selection,selections,levelId:resolvedActiveLevelId,replacementEpoch:walkthroughReplacementEpoch,levelGeneration:levelSelectionGenerationRef.current,modeGeneration:interactionModeTransitionGenerationRef.current,modeToken:interactionMode+':'+activeLevelLocked+':'+Boolean(selectedFixture?.locked),eligible:equipmentReferenceEligible,markerEligible:equipmentReferenceEligible&&activeDrawer===null&&viewSettings.layers.annotations});\n  const walkthroughSidecar=useWalkthroughSidecarAppSession(documentValue,walkthroughReplacementEpoch,walkthroughReplacementRef,{"
  ],
  [
   "              tenantContextDisplay={tenantDisplay}",
   "              tenantContextDisplay={tenantDisplay}\n              equipmentReferencePlan={equipmentReference.plan}"
  ],
  [
   "                selectedCount={selections.length}\n                selectedWallReferenceAction=",
   "                selectedCount={selections.length}\n                equipmentReferenceInspector={equipmentReference.inspector}\n                selectedWallReferenceAction="
  ]
 ],
 "src/components/Inspector.tsx": [
  [
   "  selectedCheckoutReferenceAction?: ReactNode;",
   "  equipmentReferenceInspector?: ReactNode;\n  selectedCheckoutReferenceAction?: ReactNode;"
  ],
  [
   "  selectedCheckoutReferenceAction,\n",
   "  equipmentReferenceInspector,\n  selectedCheckoutReferenceAction,\n"
  ],
  [
   "      {fixture && (\n        <fieldset ref={selectedPanelRef}",
   "      {fixture&&selectedCount===1&&equipmentReferenceInspector}\n      {fixture && (\n        <fieldset ref={selectedPanelRef}"
  ]
 ],
 "src/components/Editor2D.tsx": [
  [
   "  tenantContextDisplay?: TenantContextDisplay;",
   "  tenantContextDisplay?: TenantContextDisplay;\n  equipmentReferencePlan?: (scale:number)=>import('react').ReactNode;"
  ],
  [
   "  tenantContextDisplay,\n",
   "  tenantContextDisplay,\n  equipmentReferencePlan,\n"
  ],
  [
   "          {tenantContextDisplay && <TenantContextOverlay display={tenantContextDisplay} activeLevelId={activeLevelId} scale={scale}/>}",
   "          {tenantContextDisplay && <TenantContextOverlay display={tenantContextDisplay} activeLevelId={activeLevelId} scale={scale}/>}\n          {viewSettings.layers.fixtures&&viewSettings.layers.annotations&&!tenantContextDisplay&&!dragRef.current&&!shellEditMode&&selection?.type==='fixture'&&selections.length===1&&selections[0]?.type==='fixture'&&selections[0].id===selection.id&&fixtures.some(f=>f.id===selection.id&&f.levelId===activeLevelId)&&equipmentReferencePlan?.(scale)}"
  ]
 ],
 "vite.config.ts": [
  [
   "import {transformInspectorCompactWallGapV1} from './src/lib/inspectorCompactWallGapBuildV1';",
   "import {transformInspectorCompactWallGapV1} from './src/lib/inspectorCompactWallGapBuildV1';\nimport {resolveEquipmentReferencePrivateBuildV1,transformEquipmentReferencePrivateSourceV1,EQUIPMENT_REFERENCE_PATHS_V1} from './src/lib/equipmentReferencePrivateBuildV1';\nconst equipmentReferencePrivate=resolveEquipmentReferencePrivateBuildV1(process.env);\nconst equipmentReferencePrivatePlugin:Plugin={name:'floorplan-private-equipment-reference-v1',enforce:'pre',transform(code,id){\n const path=id.replace(/\\\\/g,'/');\n for(const p of EQUIPMENT_REFERENCE_PATHS_V1)if(path===fileURLToPath(new URL('./'+p,import.meta.url)).replace(/\\\\/g,'/'))return {code:transformEquipmentReferencePrivateSourceV1(p,code,createHash('sha256').update(code,'utf8').digest('hex')),map:null};\n return null;\n}};"
  ],
  [
   "  plugins: [...(tenantHandoffCoveragePrivate?",
   "  plugins: [...(equipmentReferencePrivate?[equipmentReferencePrivatePlugin]:[]),...(tenantHandoffCoveragePrivate?"
  ]
 ]
} as const;
const hash=(s:string)=>createHash('sha256').update(s,'utf8').digest('hex');
export function transformEquipmentReferencePrivateSourceV1(path:keyof typeof EDITS,source:string,sha:string){
 const pin=EQUIPMENT_REFERENCE_PINS_V1[path];
 if(!pin||sha!==pin[0]||hash(source)!==pin[0])throw Error('Equipment reference source pin mismatch.');
 const nl=source.includes('\r\n')?'\r\n':'\n';
 const pairs=EDITS[path].map(([a,b])=>[a.replace(/\n/g,nl),b.replace(/\n/g,nl)] as const);
 const replace=(s:string,a:string,b:string)=>{
   if(s.indexOf(a)<0||s.indexOf(a)!==s.lastIndexOf(a))throw Error('Equipment reference anchor mismatch.');
   return s.replace(a,()=>b);
 };
 let next=source;
 for(const [a,b] of pairs)next=replace(next,a,b);
 let inv=next;
 for(const [a,b] of [...pairs].reverse())inv=replace(inv,b,a);
 if(inv!==source||hash(next)!==pin[1])throw Error('Equipment reference inverse/pin mismatch.');
 return next;
}

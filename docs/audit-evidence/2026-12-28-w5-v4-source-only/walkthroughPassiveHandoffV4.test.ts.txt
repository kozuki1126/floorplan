import {describe,it,expect,vi} from 'vitest';
import JSZip from 'jszip';
import {createDefaultProject} from '../data/templates';
import {makeDocument} from './storage';
import {deriveWalkthroughSourceLinkV1,inspectWalkthroughPlanV1,type WalkthroughPlanV1} from './walkthroughPlanV1';
import {prepareWalkthroughPassiveHandoffV4,type PassiveHandoffLeaseV4,type PassiveHandoffRequestV4} from './walkthroughPassiveHandoffV4';

async function fixture(withTarget=true){
 const document=makeDocument({...createDefaultProject('cafe'),id:'pkg-a'},[],[],[],{ceilings:withTarget?[{id:'c',name:'reference',levelId:'level_ground',x:0,y:0,width:1,depth:1,elevation:2.74,thickness:.06,materialId:'mat_ceiling_white',locked:false}]:[],materials:[{id:'mat_ceiling_white',name:'white',category:'ceiling',baseColor:'#f5f3ed',roughness:.92,metalness:0,opacity:1,textureScale:1}]});
 const source=await deriveWalkthroughSourceLinkV1(document);if(!source)throw Error('fixture source');
 const p:WalkthroughPlanV1={app:'floorplan-walkthrough-plan',version:1,id:'pkg-plan',title:'参考',coordinateUnit:'mm',timeUnit:'seconds',axis:'plan-x-right-y-down-local-fl',source,aspect:{width:16,height:9},frameRate:4,shots:[{
  id:'s',title:'視点',levelId:'level_ground',domain:'interior',durationSeconds:1,transition:{kind:'start'},eyeHeightMm:1620,lens:{focalLengthMm:24,sensorWidthMm:36,nearClipMm:50},position:{interpolation:'linear',keys:[{timeSeconds:0,xMm:2000,yMm:2000},{timeSeconds:1,xMm:2100,yMm:2000}]},aim:{kind:'target',track:{interpolation:'linear',keys:[{timeSeconds:0,xMm:3000,yMm:3000,flMm:1400},{timeSeconds:1,xMm:3100,yMm:3000,flMm:1400}]}}
 }]};
 const record=await inspectWalkthroughPlanV1(p,document);if(!record.ok||record.sourceState!=='current')throw Error('fixture record');
 const lease:PassiveHandoffLeaseV4={document,owner:{projectId:'pkg-a',replacementEpoch:1},record,generation:1,eligible:true};return lease;
}
function fakeGlb(l:PassiveHandoffLeaseV4,uri?:string):Blob{
 const ids=l.document.ceilings.map(x=>x.id);
 // Minimal test-only metadata/resource artifact. NOT a real mesh/renderer result.
 const json={asset:{version:'2.0'},scenes:[{nodes:[0]}],nodes:[{name:'Floorplan_DetailedExportModel',extras:{units:'meters',viewportIndependent:true,exportQuality:'detailed',projectName:l.document.project.name,storeType:l.document.project.storeType,importedFixtureCount:0,cgExport:{version:1,ceilingPolicy:'include-registered',registeredCeilingIds:ids,includedCeilingIds:ids,removedPlanningRows:[],passiveCeiling:{policy:'passive-registered-white',changedCeilingIds:ids,untouchedCeilingIds:[]}}}}],buffers:[{byteLength:8,...(uri?{uri}:{})}],bufferViews:[{buffer:0,byteLength:8}],images:[{bufferView:0,mimeType:'image/png'}],textures:[{source:0}],materials:[{pbrMetallicRoughness:{baseColorTexture:{index:0}}}]};
 const text=new TextEncoder().encode(JSON.stringify(json)),n=(text.length+3)&~3,b=new ArrayBuffer(28+n+8),v=new DataView(b),u=new Uint8Array(b);
 for(const [i,x] of [[0,0x46546c67],[4,2],[8,b.byteLength],[12,n],[16,0x4e4f534a],[20+n,8],[24+n,0x004e4942]])v.setUint32(i,x,true);
 u.fill(32,20,20+n);u.set(text,20);u.set([137,80,78,71,13,10,26,10],28+n);return new Blob([b],{type:'model/gltf-binary'});
}
describe('W5 V4 source-only synthetic input package boundary',()=>{
 it('same fresh callback and canonical/sidecar/embedded GLB inputs only; no actual renderer admission',async()=>{
  const l=await fixture(),b=fakeGlb(l),source=JSON.stringify(l.document);
  const request=vi.fn(async(r:PassiveHandoffRequestV4)=>({request:r,blob:b}));
  const out=await prepareWalkthroughPassiveHandoffV4({issued:l,getCurrent:()=>l,getEpoch:()=>1,requestFresh:request});
  expect(out).toMatchObject({ok:true,rendererAdmission:false,videoAdmission:false});if(!out.ok)throw Error(out.issue);
  expect(request).toHaveBeenCalledTimes(1);expect(request.mock.calls[0][0].options).toEqual({ceilingPolicy:'include-registered',ceilingSurfacePolicy:'passive-registered-white'});
  const z=await JSZip.loadAsync(await out.blob.arrayBuffer(),{checkCRC32:true});expect(Object.keys(z.files)).toEqual(['manifest.json','scene.cg.glb','source.canonical.floorplan.json','walkthrough.floorplan-walkthrough.json','README.txt']);
  const m=JSON.parse(await z.file('manifest.json')!.async('string'));expect(m).toMatchObject({version:4,scope:'live-passive-editorial-input-only',rendererAdmission:false,videoAdmission:false,qualityAdmission:false,resources:{logicalImages:1,logicalTextures:1,uniqueEmbeddedImageViews:1,externalUris:0}});
  expect(await z.file('scene.cg.glb')!.async('uint8array')).toEqual(new Uint8Array(await b.arrayBuffer()));expect(JSON.stringify(l.document)).toBe(source);
 });
 it('targetless, stale generation/epoch, incorrect receipt identity or embedded external data URI fail closed',async()=>{
  const l=await fixture(),request=vi.fn(async(r:PassiveHandoffRequestV4)=>({request:r,blob:fakeGlb(l)}));
  expect(await prepareWalkthroughPassiveHandoffV4({issued:l,getCurrent:()=>({...l}),getEpoch:()=>1,requestFresh:request})).toEqual({ok:false,issue:'stale'});expect(request).not.toHaveBeenCalled();
  const n=await fixture(false);expect(await prepareWalkthroughPassiveHandoffV4({issued:n,getCurrent:()=>n,getEpoch:()=>1,requestFresh:request})).toEqual({ok:false,issue:'passive-targetless'});expect(request).not.toHaveBeenCalled();
  expect(await prepareWalkthroughPassiveHandoffV4({issued:l,getCurrent:()=>l,getEpoch:()=>1,requestFresh:async r=>({request:{...r},blob:fakeGlb(l)})})).toEqual({ok:false,issue:'fresh-cg'});
  expect(await prepareWalkthroughPassiveHandoffV4({issued:l,getCurrent:()=>l,getEpoch:()=>1,requestFresh:async r=>({request:r,blob:fakeGlb(l,'data:application/octet-stream;base64,AA')})})).toEqual({ok:false,issue:'cg-structure'});
 });
 it('lease revoked during only actual callback cannot create/save input ZIP',async()=>{
  const l=await fixture();let current:PassiveHandoffLeaseV4|null=l;
  const b=fakeGlb(l);const out=await prepareWalkthroughPassiveHandoffV4({issued:l,getCurrent:()=>current,getEpoch:()=>1,requestFresh:async r=>{current=null;return {request:r,blob:b};}});
  expect(out).toEqual({ok:false,issue:'stale'});
 });
});

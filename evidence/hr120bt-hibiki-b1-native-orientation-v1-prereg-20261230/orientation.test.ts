import {expect,it} from 'vitest';
import {readFileSync,writeFileSync,readdirSync,existsSync} from 'node:fs';
import {join,relative} from 'node:path';
import {createHash} from 'node:crypto';
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {planExactFloorFixtureHeading} from '/tmp/floorplan-combined1504-initial-actual/candidate/src/lib/fixtureAutoPlacement';
import {historyReducer,historyStateFromDocument} from '/tmp/floorplan-combined1504-initial-actual/candidate/src/App';
import {parseDocument} from '/tmp/floorplan-combined1504-initial-actual/candidate/src/lib/storage';
import {jsonBlob,fixturesCsvBlob,dxfBlob} from '/tmp/floorplan-combined1504-initial-actual/candidate/src/lib/exporters';
import {buildPlanSvg} from '/tmp/floorplan-combined1504-initial-actual/candidate/src/lib/planSvg';
import {getBuiltinAssetBlob} from '/tmp/floorplan-combined1504-initial-actual/candidate/src/lib/builtinAssets';
import {authenticateVerifiedNativeAsset} from '/tmp/floorplan-combined1504-initial-actual/candidate/src/lib/verifiedImportRegistry';
import {createImportedFixtureRoot,parseImportedGltfBuffer,createGlbExportStaging,createLevelPresentationState,exportGlbFromStaging} from '/tmp/floorplan-combined1504-initial-actual/candidate/src/components/ThreePreview';
import {prepareHibikiHierarchyReferenceV1} from '/tmp/floorplan-combined1504-initial-actual/candidate/src/lib/hibikiHierarchyReferenceV1';
import {hr120btPlanMarks,hr120btDrawingReference} from '/tmp/floorplan-combined1504-initial-actual/candidate/src/lib/hr120btDrawingReference';
import {canonicalDocumentJson} from '/tmp/floorplan-combined1504-initial-actual/candidate/src/lib/a3RecoveryCanonicalSource';
import type {FloorplanDocument,Fixture} from '/tmp/floorplan-combined1504-initial-actual/candidate/src/types';
const SRC='/tmp/floorplan-combined1504-initial-actual/candidate',OUT=process.env.HR120_HIBIKI_NATIVE_OUT!,SOURCE='f9dc0c8fd2b8bb1bd60ae8139a97b80af7035585caffbb6a77c7e61f0d3c7511';
const H=(s:Uint8Array|string)=>createHash('sha256').update(s).digest('hex');
const inputs=[['hibiki','/tmp/mrs060-oriented-sample-candidate-v1/hibiki-mrs060-orientation-v1.floorplan.json','e74d351c967085b28ee04e85a617aaa0640c93e35276dad8a643eb388703bf2f','fixture-fictional-mini-super-hibiki-20261227-fridge-back',28]] as const;
const NEAR='53735430e5395689eca6fd531e28046a993c663cec7e5b0b499cde383439bd64';const PRESET='hoshizaki-hr120bt-handle683';const door='Clear coated stainless four closed doors';
function inv(){const rows:Array<[string,number,string]>=[];function walk(p:string){for(const e of readdirSync(p,{withFileTypes:true})){const q=join(p,e.name);if(e.isDirectory())walk(q);else if(e.isFile()){const b=readFileSync(q);rows.push([relative(SRC,q),b.length,H(b)])}else throw Error('nonregular src')}}walk(SRC+'/src');rows.sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0);return [rows.length,H(rows.map(([p,n,h])=>p+'\0'+n+'\0'+h+'\n').join(''))]}
class BlobFileReader {result:ArrayBuffer|null=null;onloadend:(()=>void)|null=null;readAsArrayBuffer(blob:Blob){expect(blob).toBeInstanceOf(Blob);void blob.arrayBuffer().then(b=>{this.result=b;this.onloadend?.()});}}
function sceneProof(root:THREE.Object3D,rot:number){
 root.updateMatrixWorld(true);const bbox=new THREE.Box3().setFromObject(root,true),center=bbox.getCenter(new THREE.Vector3()),size=bbox.getSize(new THREE.Vector3());const roles:Record<string,number>={};let p:THREE.Mesh|undefined;
 root.traverse(o=>{if(!(o instanceof THREE.Mesh))return;const m=o.material;expect(Array.isArray(m)).toBe(false);expect(Object.values(m).some(v=>v instanceof THREE.Texture)).toBe(false);const n=(m as THREE.Material).name;roles[n]=(roles[n]??0)+(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3;if(n===door)p=o;});
 expect(roles).toEqual({[door]:112,'Graphite closed handles and resin feet':1564,'Matte zinc reference rear and bottom':24,'Satin stainless body and single head panel':112,'Single inactive status window':12});expect(p).toBeDefined();
 const dc=new THREE.Box3().setFromObject(p!,true).getCenter(new THREE.Vector3()),delta=dc.z-center.z;expect(delta*(rot===0?-1:1)).toBeGreaterThan(.2);
 expect(size.x).toBeCloseTo(1.2,5);expect(size.y).toBeCloseTo(1.91,5);expect(size.z).toBeCloseTo(.683,5);
 return {bounds:[bbox.min.toArray(),bbox.max.toArray()],center:center.toArray(),size:size.toArray(),doorCenter:dc.toArray(),doorFrontDeltaZ:delta,roles,triangles:1824};
}
function closeArray(a:number[],b:number[]){expect(a.length).toBe(b.length);a.forEach((v,i)=>expect(v).toBeCloseTo(b[i]!,6));}
function readGlb(raw:Buffer,id:string){expect(raw.readUInt32LE(0)).toBe(0x46546c67);expect(raw.readUInt32LE(4)).toBe(2);expect(raw.readUInt32LE(8)).toBe(raw.length);const l=raw.readUInt32LE(12),j=JSON.parse(raw.subarray(20,20+l).toString());expect(raw.readUInt32LE(16)).toBe(0x4e4f534a);expect(raw.readUInt32LE(24+l)).toBe(0x004e4942);expect(28+l+raw.readUInt32LE(20+l)).toBe(raw.length);expect(j.images??[]).toEqual([]);expect(j.textures??[]).toEqual([]);const owners=j.nodes.filter((n:any)=>n.extras?.selectableId===id&&n.extras?.importedAssetVerifiedSha256===NEAR);expect(owners).toHaveLength(1);return {j,bin:raw.subarray(28+l),owner:owners[0]}}
for(const [name,path,want,id,count] of inputs)it(name+' actual heading/history, SVG, isolated real Near GLB',async()=>{
 const r:any={status:'HOLD',name,source:[1504,SOURCE],sourceNativeSha256:want,fixtureId:id,actualBrowser:false,actualFullSceneGlb:false,actualRoute:false,physical:false,files:{}};const receipt=join(OUT,name+'-receipt.json');const save=()=>writeFileSync(receipt,JSON.stringify(r,null,2)+'\n');save();const keep=(n:string,b:Buffer)=>{const f=name+'-'+n;writeFileSync(join(OUT,f),b,{flag:'wx'});r.files[f]={bytes:b.length,sha256:H(b)};save();};
 const roots:THREE.Object3D[]=[];const prior=Object.getOwnPropertyDescriptor(globalThis,'FileReader');
 try{
 expect(inv()).toEqual([1504,SOURCE]);expect(Object.keys(process.env).filter(k=>k.startsWith('VITE_'))).toEqual([]);const original=readFileSync(path);expect(H(original)).toBe(want);const doc=JSON.parse(original.toString()) as FloorplanDocument;expect(doc.fixtures).toHaveLength(count);const hits=doc.fixtures.filter(f=>f.id===id);expect(hits).toHaveLength(1);const f=hits[0]!;expect(f).toMatchObject({rotation:0,assetPresetId:PRESET,model:'HR-120BT',width:1.2,depth:.683,height:1.91,placementMode:'floor',locked:false});
 const base=historyStateFromDocument(doc);const H0={past:[],present:base,future:[],lastKey:null,lastTime:0};const ctx={project:base.project,levelId:f.levelId,levels:base.levels,fixtures:base.fixtures,walls:base.walls,obstacles:base.obstacles,verticalConnections:base.verticalConnections,authoredWallThickness:true};const result=planExactFloorFixtureHeading(f,180,ctx);expect(result).toEqual({ok:true,fixture:{...f,rotation:180}});if(!result.ok)throw Error('heading gate:'+result.reason);
 expect(planExactFloorFixtureHeading({...f,locked:true},180,ctx).ok).toBe(false);expect(planExactFloorFixtureHeading(f,180,{...ctx,fixtures:[...ctx.fixtures,{...f,id:'new-test-collider'}]}).ok).toBe(false);
 const next={...base,fixtures:base.fixtures.map(v=>v.id===id?result.fixture:v)};const H1=historyReducer(H0,{type:'commit',next});expect(H1.past).toEqual([base]);expect(H1.present).toEqual(next);const undo=historyReducer(H1,{type:'undo'});expect(undo.present).toEqual(base);const redo=historyReducer(undo,{type:'redo'});expect(redo.present).toEqual(next);expect(redo.past).toEqual([base]);expect(H0.present).toEqual(base);const toDoc=(s:typeof base)=>({...doc,...s});const A0=toDoc(base),B=toDoc(H1.present),A1=toDoc(undo.present);expect(A0).toEqual(doc);expect(B).toEqual({...doc,fixtures:doc.fixtures.map(v=>v.id===id?{...v,rotation:180}:v)});expect(A1).toEqual(doc);expect(toDoc(redo.present)).toEqual(B);expect(H(readFileSync(path))).toBe(want);
 const jsons=await Promise.all([A0,B,A1].map(async d=>Buffer.from(await jsonBlob(d).arrayBuffer())));expect(jsons[0]).toEqual(jsons[2]);expect(jsons[0]).not.toEqual(jsons[1]);const re=parseDocument(jsons[1]!.toString());if(!re)throw Error('reopen HOLD');expect(re.fixtures.find(v=>v.id===id)?.rotation).toBe(180);expect(re.fixtures).toEqual(B.fixtures);expect(Buffer.from(await jsonBlob(re).arrayBuffer())).toEqual(jsons[1]);r.native={sourceByteUnchanged:true,oneHistory:true,undoRedoActual:true,exactOnlyRotationDiff:true,reopenedByteExact:true};save();
 const variants=[A0,B,A1],rots=[0,180,0],tags=['A0','B','A1'];
 // Single existing MRS B1 native input, historical original read-only control.
 const historicalPath='/tmp/hibiki-h1-private-export-v1-1490-actual/ordinary-native.json',historicalSHA='4f75a0c03c8c32809a973ccb5f258bdc26f847709778c1661032c82e2081839c';
 const historicalRaw=readFileSync(historicalPath);expect(H(historicalRaw)).toBe(historicalSHA);const historical=JSON.parse(historicalRaw.toString()) as FloorplanDocument;
 const mrs='fixture-fictional-mini-super-hibiki-20261227-freezer-shop';
 const expected=(hr:boolean)=>({...historical,fixtures:historical.fixtures.map(x=>x.id===mrs?{...x,rotation:270}:hr&&x.id===id?{...x,rotation:180}:x)});
 expect(historical.fixtures.filter(q=>q.id===mrs&&q.rotation===90)).toHaveLength(1);expect(historical.fixtures.filter(q=>q.id===id&&q.rotation===0)).toHaveLength(1);
 expect(A0).toEqual(expected(false));expect(A1).toEqual(expected(false));expect(B).toEqual(expected(true));r.aggregateNative={historicalSHA,priorMrsB1SHA:want,oneAdditionalHrRotation:true,exactTwoRotationsVsHistorical:true};save();
 // Source-backed projections only. Keep manufacturer opening and author hints separate; full uncut conservative walls.
 type Box=[number,number,number,number];const overlap=(a:Box,b:Box)=>Math.max(0,Math.min(a[0]+a[2],b[0]+b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[1]+a[3],b[1]+b[3])-Math.max(a[1],b[1]));
 const floor:Box=[0,0,12800,16400];const mm=(v:number)=>Math.round(v*1e6)/1000;
 expect([doc.project.frontage,doc.project.depth].map(mm)).toEqual([12800,16400]);expect(doc.obstacles).toEqual([]);expect(doc.verticalConnections).toEqual([]);expect(doc.walls).toHaveLength(5);
 const area=(b:Box)=>b[2]*b[3];const sameClosed=(q:Fixture):Box=>{
  expect([0,90,180,270]).toContain(q.rotation);const [x,y,w,h]=[q.x,q.y,q.width,q.depth].map(mm) as Box;
  return q.rotation===90||q.rotation===270?[x+w/2-h/2,y+h/2-w/2,h,w]:[x,y,w,h];
 };
 const staticArms=[historical,...variants].map(d=>{
  const h=d.fixtures.find(q=>q.id===id)!,m=d.fixtures.find(q=>q.id===mrs)!;
  expect([h.x,h.y,h.width,h.depth].map(mm)).toEqual([6650,350,1200,683]);expect(sameClosed(m)).toEqual([11650,6300,743.5,602]);
  const hrOpen:Box=[6592,h.rotation===180?350:-158,1316,1191],hrFront:Box=[6650,h.rotation===180?1033:-550,1200,900];
  const mrsOpen:Box=[m.rotation===270?11131.5:11650,6073,1262,1056],mrsFront:Box=[m.rotation===270?10750:12393.5,6300,900,602];
  const hrSides:Box[]=[[6550,350,100,683],[7850,350,100,683]],mrsSides:Box[]=[[11650,6200,743.5,100],[11650,6902,743.5,100]];
  const hBoxes=[sameClosed(h),hrOpen,hrFront,...hrSides],mBoxes=[sameClosed(m),mrsOpen,mrsFront,...mrsSides];
  const others=d.fixtures.filter(v=>v.levelId===h.levelId&&v.id!==id&&v.id!==mrs&&(v.placementMode===undefined||v.placementMode==='floor')&&v.phase!=='demolish');expect(others).toHaveLength(26);
  const ob=others.map(sameClosed),ws=d.walls.map(w=>{expect(w.start.x===w.end.x||w.start.y===w.end.y).toBe(true);const t=mm(w.thickness),x0=Math.min(mm(w.start.x),mm(w.end.x)),x1=Math.max(mm(w.start.x),mm(w.end.x)),y0=Math.min(mm(w.start.y),mm(w.end.y)),y1=Math.max(mm(w.start.y),mm(w.end.y));return [x0-t/2,y0-t/2,x1-x0+t,y1-y0+t] as Box});
  const scope=[...hBoxes,...mBoxes],outside=scope.map(b=>area(b)-overlap(b,floor)),othersArea=scope.map(b=>ob.reduce((s,v)=>s+overlap(b,v),0)),wall=scope.map(b=>ws.reduce((s,v)=>s+overlap(b,v),0));
  const cross=hBoxes.flatMap(x=>mBoxes.map(y=>overlap(x,y)));
  expect(othersArea).toEqual(Array(10).fill(0));expect(cross).toEqual(Array(25).fill(0));
  return {headings:[h.rotation,m.rotation],regionOrder:['hrClosed','hrOpen','hrAuthorFront','hrSide1','hrSide2','mrsClosed','mrsOpen','mrsAuthorFront','mrsSide1','mrsSide2'],scope,outside,othersArea,wall,cross,otherFloorCount:26,wallCount:5};
 });
 expect(staticArms[0]!.outside).toEqual([0,207928,660000,0,0,0,118272,297087,0,0]);expect(staticArms[0]!.wall).toEqual([0,210560,192000,0,0,0,168960,96320,0,0]);
 expect(staticArms[1]!.outside).toEqual([0,207928,660000,0,0,0,0,0,0,0]);expect(staticArms[1]!.wall).toEqual([0,210560,192000,0,0,0,0,0,0,0]);
 expect(staticArms[2]!.outside).toEqual(Array(10).fill(0));expect(staticArms[2]!.wall).toEqual(Array(10).fill(0));expect(staticArms[1]).toEqual(staticArms[3]);
 r.staticProjection={scope:'manufacturer exterior opening and separate author hints; no swept path, route, ventilation or installation; HR rear270mm only reference',arms:staticArms};save();
 expect(JSON.parse(jsons[0]!.toString())).toEqual(doc);expect(jsons[0]!.toString()).toBe(canonicalDocumentJson(doc));r.native.originalRawSha256=want;r.native.originalCanonicalSha256=H(jsons[0]!);for(let i=0;i<3;i++){const parsed=parseDocument(jsons[i]!.toString());expect(parsed).not.toBeNull();expect(Buffer.from(await jsonBlob(parsed!).arrayBuffer())).toEqual(jsons[i]);keep(tags[i]+'-native.json',jsons[i]!);}
 const csvs=await Promise.all(variants.map(async d=>Buffer.from(await fixturesCsvBlob(d).arrayBuffer()))),dxfs=await Promise.all(variants.map(async d=>Buffer.from(await dxfBlob(d,{levelId:f.levelId}).arrayBuffer())));
 expect(csvs[0]).toEqual(csvs[2]);expect(dxfs[0]).toEqual(dxfs[2]);
 const csvLines=csvs.map(c=>c.toString().split('\r\n')),targetRows=csvLines.map(lines=>lines.filter(l=>l.includes(','+id+',')));expect(targetRows.map(x=>x.length)).toEqual([1,1,1]);expect(csvLines[0]!.filter(l=>!l.includes(','+id+','))).toEqual(csvLines[1]!.filter(l=>!l.includes(','+id+',')));expect(targetRows[0]).not.toEqual(targetRows[1]);expect(targetRows[0]![0]!.replace(',1910,0,',',1910,180,')).toBe(targetRows[1]![0]);
 // Four existing DXF LINEs make up each closed fixture outline; identify first via exact XDATA UTF8HEX, not spatial guess.
 const dxfControl=(raw:Buffer)=>{
  const lines=raw.toString().split('\r\n');expect(lines.length%2).toBe(0);const entities:string[][]=[];let cur:string[]=[];
  for(let i=0;i<lines.length;i+=2){if(lines[i]==='0'&&cur.length){entities.push(cur);cur=[]}cur.push(lines[i]!,lines[i+1]!)}if(cur.length)entities.push(cur);
  const hex=Buffer.from(id).toString('hex').toUpperCase(),parts=hex.match(/.{1,96}/g)!;
  const expected=parts.map((p,i)=>'FIXTURE_ID UTF8HEX '+(i+1)+'/'+parts.length+' '+p);
  const matches=entities.map((e,i)=>expected.every(v=>e.includes(v))?i:-1).filter(i=>i>=0);expect(matches).toHaveLength(1);
  const n=matches[0]!,target=entities.slice(n,n+4);expect(target).toHaveLength(4);target.forEach(e=>{expect(e.slice(0,4)).toEqual(['0','LINE','8','FIXTURE'])});
  return {target:target.flat().join('\r\n'),nonTarget:[...entities.slice(0,n),...entities.slice(n+4)].flat().join('\r\n')};
 };
 const dxfParts=dxfs.map(dxfControl);expect(dxfParts[0]!.nonTarget).toBe(dxfParts[1]!.nonTarget);expect(dxfParts[0]!.target).not.toBe(dxfParts[1]!.target);
 for(let i=0;i<3;i++){keep(tags[i]+'-fixture.csv',csvs[i]!);keep(tags[i]+'-plan.dxf',dxfs[i]!);}
 r.ordinaryRaw={csvA0A1Exact:true,csvNonTargetRowsExact:true,changedTargetRow:true,dxfA0A1Exact:true,dxfA0BSha256:[H(dxfs[0]!),H(dxfs[1]!)],dxfBEquality:dxfs[0]!.equals(dxfs[1]!),dxfNonTargetRawExactOutsideFourTargetLines:true,changedFourLineTarget:true};
 // Ordinary JIS and fit mode both have an independently witnessed original HIBIKI table-capacity HOLD.
 // Require exact same error all arms. No substitute drawing and no synthetic symbol evidence as full SVG.
 const expectedHold='製図表の収容不可：ゾーン表の続き図面が必要です（出力保留）';
 for(const mode of ['jis','fit'] as const){
  const errors=variants.map(d=>{try{buildPlanSvg(d,{levelId:f.levelId,drawingScaleMode:mode,respectLayerVisibility:false});return ''}catch(error){return error instanceof Error?error.message:String(error)}});
  r[mode+'Svg']={status:'HOLD',errors,ordinaryOrFitSvgProduced:false};save();expect(errors).toEqual([expectedHold,expectedHold,expectedHold]);
 }
 // Historical H1 private archive has exact canonical source lease: historical source reproduces known archive;
 // both B1 controls and B2 must reject reuse. No fresh H1 export or table fix inferred.
 const h1base=readFileSync('/tmp/hibiki-h1-private-export-v1-1490-actual/fresh-v4-reference.zip');expect(H(h1base)).toBe('2010d485702431db18f1bedbd1bd6eff8dc7d4a1ed61e73a676cab279efe30f3');
 const oldH1=readFileSync('/tmp/hibiki-h1-private-export-v1-1490-actual/private-h1-reference.zip');expect(H(oldH1)).toBe('a51addebcabdf2d35fc3029cf4c19efaea8938954bba655a6efcf737887b67c5');
 const historicalControl=await prepareHibikiHierarchyReferenceV1(new Uint8Array(h1base),canonicalDocumentJson(historical),true);
 expect(historicalControl.ok).toBe(true);if(!historicalControl.ok)throw Error('historical H1 HOLD');expect(Buffer.from(historicalControl.archive)).toEqual(oldH1);expect(historicalControl.ordinaryPrimaryHold).toBe(expectedHold);
 for(const d of variants){const q=await prepareHibikiHierarchyReferenceV1(new Uint8Array(h1base),canonicalDocumentJson(d),true);expect(q).toMatchObject({ok:false,issue:'source-authority-hold'});}r.privateH1={historicalControlExact:true,allB1B2A1Rejected:true,newReferenceProduced:false,publicExport:false};save();
 // Exact drawing helper reference separately: existing HR closed handle strip only; not actual full SVG.
 const marks=variants.map(d=>{const q=d.fixtures.find(x=>x.id===id)!;const ref=hr120btDrawingReference(q,d.fixtureTypes,d.levels.map(x=>x.id),d.assets);expect(ref?.valid).toBe(true);const cx=q.x+q.width/2,cy=q.y+q.depth/2,p=hr120btPlanMarks(cx,cy,q.width,q.depth),a=q.rotation*Math.PI/180,dx=p.frontStrip.x+p.frontStrip.width/2-cx,dy=p.frontStrip.y+p.frontStrip.height/2-cy;return {heading:q.rotation,frontDelta:[dx*Math.cos(a)-dy*Math.sin(a),dx*Math.sin(a)+dy*Math.cos(a)]}});
 expect(marks[0]!.frontDelta[1]!).toBeLessThan(-.3);expect(marks[1]!.frontDelta[1]!).toBeGreaterThan(.3);closeArray(marks[0]!.frontDelta.map(x=>-x),marks[1]!.frontDelta);expect(marks[0]).toEqual(marks[2]);r.helperMarks={actualPureHelper:true,completeSvg:false,marks};save();
 const t=doc.fixtureTypes.find(t=>t.id===f.fixtureTypeId)!;const asset=doc.assets.find(a=>a.id===t.assetModelId)!;expect(asset.byteLength).toBe(118700);const blob=await getBuiltinAssetBlob(asset.storageKey);expect(blob?.size).toBe(118700);const bytes=await blob!.arrayBuffer();expect(H(new Uint8Array(bytes))).toBe(NEAR);expect((await authenticateVerifiedNativeAsset(bytes))?.sha256).toBe(NEAR);Object.defineProperty(globalThis,'FileReader',{value:BlobFileReader,writable:true,configurable:true});
 const results:any[]=[];const glbs:Buffer[]=[];for(let i=0;i<3;i++){const v=variants[i]!,q=v.fixtures.find(s=>s.id===id)!;const source=await parseImportedGltfBuffer(bytes);roots.push(source);const root=createImportedFixtureRoot(source,q,t,asset,v.project,v.levels,v.fixtures,v.ceilings,1,v.walls,v.openings);roots.push(root);const wrapper=root.getObjectByName('VerifiedNativeFrontAlignment');expect(wrapper?.rotation.y).toBeCloseTo(Math.PI,8);const native=sceneProof(root,rots[i]!);const group=new THREE.Group();group.name='HR120BT_HIBIKI_Only_Fixture_Proof';group.add(root);const stage=createGlbExportStaging(group,createLevelPresentationState(),{generator:'floorplan v3.0',units:'meters',exportQuality:'detailed',proofScope:'isolated-fixture-only'});const encoded=await exportGlbFromStaging(stage);expect(encoded.type).toBe('model/gltf-binary');const raw=Buffer.from(await encoded.arrayBuffer());const parsed=readGlb(raw,id);expect(parsed.owner.extras.importedAssetRotationMilliDegrees).toBe(rots[i]!*1000);const again=await new GLTFLoader().parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength) as ArrayBuffer,'');roots.push(again.scene);const reopened=sceneProof(again.scene,rots[i]!);native.bounds.forEach((x,j)=>closeArray(x,reopened.bounds[j]!));closeArray(native.doorCenter,reopened.doorCenter);results.push({native,reopened,rawSha256:H(raw)});glbs.push(raw);keep(['A0','B','A1'][i]+'-isolated.glb',raw);}
 expect(glbs[0]).toEqual(glbs[2]);expect(glbs[1]).not.toEqual(glbs[0]);const a=readGlb(glbs[0]!,id),b=readGlb(glbs[1]!,id);expect(a.bin).toEqual(b.bin);const {owner:oa,j:ja}=a,{owner:ob,j:jb}=b;expect(oa.translation).toEqual(ob.translation);expect(oa.scale).toEqual(ob.scale);const clean=(j:any)=>{const c=structuredClone(j);const o=c.nodes.find((n:any)=>n.extras?.selectableId===id&&n.extras?.importedAssetVerifiedSha256===NEAR);delete o.rotation;delete o.matrix;delete o.extras.importedAssetRotationMilliDegrees;return c};expect(clean(ja)).toEqual(clean(jb));results[0].native.bounds.forEach((x:number[],i:number)=>closeArray(x,results[1].native.bounds[i]));closeArray(results[0].native.center,results[1].native.center);r.glb={sourceSHA:NEAR,sourceBytes:118700,originalAuthenticated:true,isolatedRealExport:true,actualReparse:true,A0A1Exact:true,unchangedBinaryGeometry:true,targetRotationOnly:true,results};expect(inv()).toEqual([1504,SOURCE]);expect(H(readFileSync(path))).toBe(want);expect(H(readFileSync(historicalPath))).toBe(historicalSHA);r.status='PASS_HEADLESS_ORIENTATION_NATIVE_HISTORY_ISOLATED_GLB_JIS_FIT_H1_HOLD_PRESERVED';save();
 }catch(e){r.failure=String(e);save();throw e}finally{if(prior)Object.defineProperty(globalThis,'FileReader',prior);else delete (globalThis as any).FileReader;const g=new Set<THREE.BufferGeometry>(),m=new Set<THREE.Material>();roots.forEach(q=>q.traverse(o=>{if(o instanceof THREE.Mesh){g.add(o.geometry);for(const x of Array.isArray(o.material)?o.material:[o.material])m.add(x)}}));g.forEach(x=>x.dispose());m.forEach(x=>x.dispose());}
});

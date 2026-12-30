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
import {parseSvg} from '/tmp/floorplan-combined1504-initial-actual/candidate/src/lib/svgCanvasRenderer';
import {getBuiltinAssetBlob} from '/tmp/floorplan-combined1504-initial-actual/candidate/src/lib/builtinAssets';
import {authenticateVerifiedNativeAsset} from '/tmp/floorplan-combined1504-initial-actual/candidate/src/lib/verifiedImportRegistry';
import {createImportedFixtureRoot,parseImportedGltfBuffer,createGlbExportStaging,createLevelPresentationState,exportGlbFromStaging} from '/tmp/floorplan-combined1504-initial-actual/candidate/src/components/ThreePreview';
import {canonicalDocumentJson} from '/tmp/floorplan-combined1504-initial-actual/candidate/src/lib/a3RecoveryCanonicalSource';
import type {FloorplanDocument,Fixture} from '/tmp/floorplan-combined1504-initial-actual/candidate/src/types';
const SRC='/tmp/floorplan-combined1504-initial-actual/candidate',OUT=process.env.JWE400_NATIVE_OUT!,SOURCE='f9dc0c8fd2b8bb1bd60ae8139a97b80af7035585caffbb6a77c7e61f0d3c7511';
const H=(s:Uint8Array|string)=>createHash('sha256').update(s).digest('hex');
const inputs=[['east34','/tmp/rt120-east34-native-worker-actual-v1/output/east34-B-native.json','337639f9bb03423173e04f0e304136856af0965ac4fc975c4affad610b005009','fixture-fictional-cafe-morning-light-dish',34]] as const;
const NEAR='0a858b39a2e29f69df2eb4868697a1fd8f1f13d2fd0075dcf180779221399cb6';const PRESET='hoshizaki-jwe400tuc';const door='Door stainless panel proxy';
function inv(){const rows:Array<[string,number,string]>=[];function walk(p:string){for(const e of readdirSync(p,{withFileTypes:true})){const q=join(p,e.name);if(e.isDirectory())walk(q);else if(e.isFile()){const b=readFileSync(q);rows.push([relative(SRC,q),b.length,H(b)])}else throw Error('nonregular src')}}walk(SRC+'/src');rows.sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0);return [rows.length,H(rows.map(([p,n,h])=>p+'\0'+n+'\0'+h+'\n').join(''))]}
class BlobFileReader {result:ArrayBuffer|null=null;onloadend:(()=>void)|null=null;readAsArrayBuffer(blob:Blob){expect(blob).toBeInstanceOf(Blob);void blob.arrayBuffer().then(b=>{this.result=b;this.onloadend?.()});}}
// Scope the native SVG symbol by its owning preceding polygon, never assume all dishwasher symbols are JWE400.
function mark(svg:string,id:string,rot:number){
 const root=parseSvg(svg),walk=(n:ReturnType<typeof parseSvg>,p:(x:ReturnType<typeof parseSvg>)=>boolean):ReturnType<typeof parseSvg>[]=>[...(p(n)?[n]:[]),...n.children.flatMap(c=>walk(c,p))];
 const fixtureGroup=walk(root,n=>n.attributes.id==='fixtures');expect(fixtureGroup).toHaveLength(1);const kids=fixtureGroup[0]!.children;
 const target=kids.findIndex(c=>c.attributes['data-fixture-id']===id);expect(target).toBeGreaterThanOrEqual(0);
 const end=kids.findIndex((c,i)=>i>target&&c.attributes['data-fixture-id']!==undefined);const targetKids=kids.slice(target,end<0?kids.length:end);
 const group=targetKids.filter(c=>c.name==='g'&&c.children.some(x=>x.attributes['data-role']==='fixture-dishwasher-closed'));expect(group).toHaveLength(1);const g=group[0]!;
 const t=g.attributes.transform!.match(/^rotate\(([^ ]+) ([^ ]+) ([^ ]+)\)$/)!;expect(Number(t[1])).toBe(rot);
 const cx=Number(t[2]),cy=Number(t[3]),a=rot*Math.PI/180;
 const deck=g.children.find(c=>c.attributes['data-role']==='fixture-dishwasher-closed')!;const depth=Number(deck.attributes.height)/.9;
 const handles=g.children.filter(c=>c.name==='line'&&Math.abs(Number(c.attributes.y1)-Number(c.attributes.y2))<1e-8);expect(handles).toHaveLength(2);
 const front=handles.map(h=>{const x=(Number(h.attributes.x1)+Number(h.attributes.x2))/2-cx,y=Number(h.attributes.y1)-cy;return [x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)]});
 front.forEach(v=>expect(v[1]!*(rot===0?-1:1)).toBeGreaterThan(depth*.30));
 const notch=targetKids[1]!;expect(notch.name).toBe('line');expect(notch.attributes.stroke).toBe('#ffffff');const notchDelta=(Number(notch.attributes.y1)+Number(notch.attributes.y2))/2-cy;expect(notchDelta*(rot===0?-1:1)).toBeGreaterThan(depth*.35);
 const nonTarget=[...kids.slice(0,target),...kids.slice(end<0?kids.length:end)].map(c=>JSON.stringify(c));
 return {rotation:rot,centerSvg:[cx,cy],frontPanelLineDeltasSvg:front,notchDeltaSvg:notchDelta,nonTarget};
}
function sceneProof(root:THREE.Object3D,rot:number){
 root.updateMatrixWorld(true);const bbox=new THREE.Box3().setFromObject(root,true),center=bbox.getCenter(new THREE.Vector3()),size=bbox.getSize(new THREE.Vector3());const roles:Record<string,number>={};let p:THREE.Mesh|undefined;
 root.traverse(o=>{if(!(o instanceof THREE.Mesh))return;const m=o.material;expect(Array.isArray(m)).toBe(false);expect(Object.values(m).some(v=>v instanceof THREE.Texture)).toBe(false);const n=(m as THREE.Material).name;roles[n]=(roles[n]??0)+(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3;if(n===door)p=o;});
 expect(roles).toEqual({[door]:540,'Inactive opaque control glass proxy':12,'Neutral dark grips and rubber foot proxy':376,'Satin stainless exterior proxy':888});expect(p).toBeDefined();
 const dc=new THREE.Box3().setFromObject(p!,true).getCenter(new THREE.Vector3()),delta=dc.z-center.z;expect(delta*(rot===0?-1:1)).toBeGreaterThan(.2);
 expect(size.x).toBeCloseTo(.6,5);expect(size.y).toBeCloseTo(.8,5);expect(size.z).toBeCloseTo(.6,5);
 return {bounds:[bbox.min.toArray(),bbox.max.toArray()],center:center.toArray(),size:size.toArray(),doorCenter:dc.toArray(),doorFrontDeltaZ:delta,roles,triangles:1816};
}
function closeArray(a:number[],b:number[]){expect(a.length).toBe(b.length);a.forEach((v,i)=>expect(v).toBeCloseTo(b[i]!,6));}
function readGlb(raw:Buffer,id:string){expect(raw.readUInt32LE(0)).toBe(0x46546c67);expect(raw.readUInt32LE(4)).toBe(2);expect(raw.readUInt32LE(8)).toBe(raw.length);const l=raw.readUInt32LE(12),j=JSON.parse(raw.subarray(20,20+l).toString());expect(raw.readUInt32LE(16)).toBe(0x4e4f534a);expect(raw.readUInt32LE(24+l)).toBe(0x004e4942);expect(28+l+raw.readUInt32LE(20+l)).toBe(raw.length);expect(j.images??[]).toEqual([]);expect(j.textures??[]).toEqual([]);const owners=j.nodes.filter((n:any)=>n.extras?.selectableId===id&&n.extras?.importedAssetVerifiedSha256===NEAR);expect(owners).toHaveLength(1);return {j,bin:raw.subarray(28+l),owner:owners[0]}}
for(const [name,path,want,id,count] of inputs)it(name+' actual heading/history, SVG, isolated real Near GLB',async()=>{
 const r:any={status:'HOLD',name,source:[1504,SOURCE],sourceNativeSha256:want,fixtureId:id,actualBrowser:false,actualFullSceneGlb:false,actualRoute:false,physical:false,files:{}};const receipt=join(OUT,name+'-receipt.json');const save=()=>writeFileSync(receipt,JSON.stringify(r,null,2)+'\n');save();const keep=(n:string,b:Buffer)=>{const f=name+'-'+n;writeFileSync(join(OUT,f),b,{flag:'wx'});r.files[f]={bytes:b.length,sha256:H(b)};save();};
 const roots:THREE.Object3D[]=[];const prior=Object.getOwnPropertyDescriptor(globalThis,'FileReader');
 try{
 expect(inv()).toEqual([1504,SOURCE]);expect(Object.keys(process.env).filter(k=>k.startsWith('VITE_'))).toEqual([]);const original=readFileSync(path);expect(H(original)).toBe(want);const doc=JSON.parse(original.toString()) as FloorplanDocument;expect(doc.fixtures).toHaveLength(count);const hits=doc.fixtures.filter(f=>f.id===id);expect(hits).toHaveLength(1);const f=hits[0]!;expect(f).toMatchObject({rotation:0,assetPresetId:PRESET,model:'JWE-400TUC',width:.6,depth:.6,height:.8,placementMode:'floor',locked:false});
 const base=historyStateFromDocument(doc);const H0={past:[],present:base,future:[],lastKey:null,lastTime:0};const ctx={project:base.project,levelId:f.levelId,levels:base.levels,fixtures:base.fixtures,walls:base.walls,obstacles:base.obstacles,verticalConnections:base.verticalConnections,authoredWallThickness:true};const result=planExactFloorFixtureHeading(f,180,ctx);expect(result).toEqual({ok:true,fixture:{...f,rotation:180}});if(!result.ok)throw Error('heading gate:'+result.reason);
 expect(planExactFloorFixtureHeading({...f,locked:true},180,ctx).ok).toBe(false);expect(planExactFloorFixtureHeading(f,180,{...ctx,fixtures:[...ctx.fixtures,{...f,id:'new-test-collider'}]}).ok).toBe(false);
 const next={...base,fixtures:base.fixtures.map(v=>v.id===id?result.fixture:v)};const H1=historyReducer(H0,{type:'commit',next});expect(H1.past).toEqual([base]);expect(H1.present).toEqual(next);const undo=historyReducer(H1,{type:'undo'});expect(undo.present).toEqual(base);const redo=historyReducer(undo,{type:'redo'});expect(redo.present).toEqual(next);expect(redo.past).toEqual([base]);expect(H0.present).toEqual(base);const toDoc=(s:typeof base)=>({...doc,...s});const A0=toDoc(base),B=toDoc(H1.present),A1=toDoc(undo.present);expect(A0).toEqual(doc);expect(B).toEqual({...doc,fixtures:doc.fixtures.map(v=>v.id===id?{...v,rotation:180}:v)});expect(A1).toEqual(doc);expect(toDoc(redo.present)).toEqual(B);expect(H(readFileSync(path))).toBe(want);
 const jsons=await Promise.all([A0,B,A1].map(async d=>Buffer.from(await jsonBlob(d).arrayBuffer())));expect(jsons[0]).toEqual(jsons[2]);expect(jsons[0]).not.toEqual(jsons[1]);const re=parseDocument(jsons[1]!.toString());if(!re)throw Error('reopen HOLD');expect(re.fixtures.find(v=>v.id===id)?.rotation).toBe(180);expect(re.fixtures).toEqual(B.fixtures);expect(Buffer.from(await jsonBlob(re).arrayBuffer())).toEqual(jsons[1]);r.native={sourceByteUnchanged:true,oneHistory:true,undoRedoActual:true,exactOnlyRotationDiff:true,reopenedByteExact:true};save();
 const variants=[A0,B,A1],rots=[0,180,0],tags=['A0','B','A1'];
 // B1 was independently verified; prove exact aggregate against immutable historical original, not assumed prior state.
 const originalPath='/tmp/cafe-asset-lane/east34.floorplan.json',originalSha='a856a80286ba934b400e27ede5b79500e3bd47138ad254de30087543d8f7e11c';
 const originalRaw=readFileSync(originalPath);expect(H(originalRaw)).toBe(originalSha);const originalDoc=JSON.parse(originalRaw.toString()) as FloorplanDocument;
 const rt='fixture-fictional-cafe-morning-light-cold-table-reference';expect(originalDoc.fixtures.filter(q=>q.id===rt&&q.rotation===0)).toHaveLength(1);expect(doc.fixtures.filter(q=>q.id===rt&&q.rotation===180)).toHaveLength(1);
 const rotated=(d:FloorplanDocument,ids:string[])=>({...d,fixtures:d.fixtures.map(q=>ids.includes(q.id)?{...q,rotation:180}:q)});
 expect(A0).toEqual(rotated(originalDoc,[rt]));expect(A1).toEqual(rotated(originalDoc,[rt]));expect(B).toEqual(rotated(originalDoc,[rt,id]));
 r.aggregate={historicalOriginalSha256:originalSha,priorExactB1Sha256:want,oneAdditionalRotationOnly:true,twoRotationOnlyVsHistoricalOriginal:true,rt120AdjustmentPreservedInAllArms:true};save();
 // Independently scoped conservative product-reference AABB checks, not actual door trajectory, safety or installation.
 type Box=[number,number,number,number];const overlap=(a:Box,b:Box)=>Math.max(0,Math.min(a[0]+a[2],b[0]+b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[1]+a[3],b[1]+b[3])-Math.max(a[1],b[1]));
 const floor:Box=[0,0,9000,11500],kitchen:Box=[0,0,9000,3250];const mm=(x:number)=>Math.round(x*1000);
 expect(B.project.footprint).toEqual(originalDoc.project.footprint);expect(B.obstacles).toEqual([]);expect(B.verticalConnections).toEqual([]);expect(B.walls).toHaveLength(3);
 const nativeKitchen=B.zones.filter(q=>q.kind==='kitchen');expect(nativeKitchen).toHaveLength(1);expect([nativeKitchen[0]!.x,nativeKitchen[0]!.y,nativeKitchen[0]!.width,nativeKitchen[0]!.depth].map(mm)).toEqual(kitchen);
 const makeBoxes=(d:FloorplanDocument)=>{
  const j=d.fixtures.find(q=>q.id===id)!,r=d.fixtures.find(q=>q.id===rt)!;
  expect([j.x,j.y,j.width,j.depth].map(mm)).toEqual([2650,250,600,600]);expect([r.x,r.y,r.width,r.depth].map(mm)).toEqual([4750,250,1200,626]);
  const openJ:Box=[2650,j.rotation===180?250:-141,600,991],openR:Box=[4604,r.rotation===180?250:-131,1492,1007];
  const bandJ:Box=[2650,j.rotation===180?850:-650,600,900],bandR:Box=[4750,r.rotation===180?876:-650,1200,900];
  const others=d.fixtures.filter(q=>q.levelId===f.levelId&&q.id!==id&&q.id!==rt&&(q.placementMode===undefined||q.placementMode==='floor'));
  expect(others).toHaveLength(27);expect(others.every(q=>q.rotation===0||q.rotation===180)).toBe(true);
  const otherBoxes=others.map(q=>[q.x,q.y,q.width,q.depth].map(mm) as Box);
  const walls=d.walls.map(w=>{expect(w.start.x===w.end.x||w.start.y===w.end.y).toBe(true);const t=mm(w.thickness),x0=Math.min(mm(w.start.x),mm(w.end.x)),x1=Math.max(mm(w.start.x),mm(w.end.x)),y0=Math.min(mm(w.start.y),mm(w.end.y)),y1=Math.max(mm(w.start.y),mm(w.end.y));return [x0-t/2,y0-t/2,x1-x0+t,y1-y0+t] as Box});
  const scopes=[openJ,openR,bandJ,bandR];const floorOutside=scopes.map(b=>b[2]*b[3]-overlap(b,floor));const kitchenOutside=scopes.map(b=>b[2]*b[3]-overlap(b,kitchen));
  const otherAreas=scopes.map(b=>otherBoxes.reduce((sum,q)=>sum+overlap(b,q),0));const wallAreas=scopes.map(b=>walls.reduce((sum,q)=>sum+overlap(b,q),0));
  const crossMachineAreas=[overlap(openJ,openR),overlap(openJ,bandR),overlap(bandJ,openR),overlap(bandJ,bandR)];
  expect(otherAreas).toEqual([0,0,0,0]);expect(wallAreas).toEqual([0,0,0,0]);expect(crossMachineAreas).toEqual([0,0,0,0]);
  return {headings:[j.rotation,r.rotation],openJ,openR,bandJ,bandR,floorOutside,kitchenOutside,otherAreas,wallAreas,crossMachineAreas,otherFloorCount:27,wallCount:3};
 };
 const aggregateStatic=[originalDoc,A0,B,A1].map(makeBoxes);expect(aggregateStatic[0]!.floorOutside).toEqual([84600,195452,390000,780000]);expect(aggregateStatic[1]!.floorOutside).toEqual([84600,0,390000,0]);expect(aggregateStatic[2]!.floorOutside).toEqual([0,0,0,0]);expect(aggregateStatic[2]!.kitchenOutside).toEqual([0,0,0,0]);expect(aggregateStatic[1]).toEqual(aggregateStatic[3]);
 r.aggregateStatic={scope:'source-backed rectangle projections only, not physical paths',arms:aggregateStatic};save();
 expect(JSON.parse(jsons[0]!.toString())).toEqual(doc);expect(jsons[0]!.toString()).toBe(canonicalDocumentJson(doc));r.native.originalRawSha256=want;r.native.originalCanonicalSha256=H(jsons[0]!);for(let i=0;i<3;i++){const parsed=parseDocument(jsons[i]!.toString());expect(parsed).not.toBeNull();expect(Buffer.from(await jsonBlob(parsed!).arrayBuffer())).toEqual(jsons[i]);keep(tags[i]+'-native.json',jsons[i]!);}
 const csvs=await Promise.all(variants.map(async d=>Buffer.from(await fixturesCsvBlob(d).arrayBuffer()))),dxfs=await Promise.all(variants.map(async d=>Buffer.from(await dxfBlob(d,{levelId:f.levelId}).arrayBuffer())));
 expect(csvs[0]).toEqual(csvs[2]);expect(dxfs[0]).toEqual(dxfs[2]);
 const csvLines=csvs.map(c=>c.toString().split('\r\n')),targetRows=csvLines.map(lines=>lines.filter(l=>l.includes(','+id+',')));expect(targetRows.map(x=>x.length)).toEqual([1,1,1]);expect(csvLines[0]!.filter(l=>!l.includes(','+id+','))).toEqual(csvLines[1]!.filter(l=>!l.includes(','+id+',')));expect(targetRows[0]).not.toEqual(targetRows[1]);expect(targetRows[0]![0]!.replace(',800,0,',',800,180,')).toBe(targetRows[1]![0]);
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
 // No alternate SVG result can replace an ordinary JIS export HOLD. Independent raw outputs remain recorded.
 for(const mode of ['jis','fit'] as const){
  const results=variants.map(d=>{try{return {svg:Buffer.from(buildPlanSvg(d,{levelId:f.levelId,drawingScaleMode:mode,respectLayerVisibility:false}))}}catch(error){return {error:error instanceof Error?error.message:String(error)}}});
  if(results.every(q=>q.svg!==undefined)){
   const svgs=results.map(q=>q.svg!);expect(svgs[0]).toEqual(svgs[2]);const marks=svgs.map((x,i)=>mark(x.toString(),id,rots[i]!));closeArray(marks[0]!.centerSvg,marks[1]!.centerSvg);
   for(let i=0;i<2;i++)closeArray(marks[0]!.frontPanelLineDeltasSvg[i]!.map(x=>-x),marks[1]!.frontPanelLineDeltasSvg[i]!);
   expect(marks[0]!.nonTarget).toEqual(marks[1]!.nonTarget);expect(marks[0]!.notchDeltaSvg).toBeCloseTo(-marks[1]!.notchDeltaSvg,6);
   for(let i=0;i<3;i++)keep(tags[i]+'-'+mode+'.svg',svgs[i]!);
   r[mode+'Svg']={status:'PASS_'+mode.toUpperCase()+'_SYMBOL_ONLY',A0A1Exact:true,nonTargetFixtureSymbolsExact:true,marks:marks.map(({nonTarget,...v})=>({...v,nonTargetSiblingCount:nonTarget.length,nonTargetSha256:H(nonTarget.join('\n'))}))};
  }else{
   for(let i=0;i<3;i++)if(results[i]!.svg)keep(tags[i]+'-'+mode+'.svg',results[i]!.svg!);
   r[mode+'Svg']={status:'HOLD',outcomes:results.map(v=>v.svg?{svgSha256:H(v.svg)}:{error:v.error})};
  }save();
 }
 const t=doc.fixtureTypes.find(t=>t.id===f.fixtureTypeId)!;const asset=doc.assets.find(a=>a.id===t.assetModelId)!;expect(asset.byteLength).toBe(106360);const blob=await getBuiltinAssetBlob(asset.storageKey);expect(blob?.size).toBe(106360);const bytes=await blob!.arrayBuffer();expect(H(new Uint8Array(bytes))).toBe(NEAR);expect((await authenticateVerifiedNativeAsset(bytes))?.sha256).toBe(NEAR);Object.defineProperty(globalThis,'FileReader',{value:BlobFileReader,writable:true,configurable:true});
 const results:any[]=[];const glbs:Buffer[]=[];for(let i=0;i<3;i++){const v=variants[i]!,q=v.fixtures.find(s=>s.id===id)!;const source=await parseImportedGltfBuffer(bytes);roots.push(source);const root=createImportedFixtureRoot(source,q,t,asset,v.project,v.levels,v.fixtures,v.ceilings,1,v.walls,v.openings);roots.push(root);const wrapper=root.getObjectByName('VerifiedNativeFrontAlignment');expect(wrapper?.rotation.y).toBeCloseTo(Math.PI,8);const native=sceneProof(root,rots[i]!);const group=new THREE.Group();group.name='JWE400_Only_Fixture_Proof';group.add(root);const stage=createGlbExportStaging(group,createLevelPresentationState(),{generator:'floorplan v3.0',units:'meters',exportQuality:'detailed',proofScope:'isolated-fixture-only'});const encoded=await exportGlbFromStaging(stage);expect(encoded.type).toBe('model/gltf-binary');const raw=Buffer.from(await encoded.arrayBuffer());const parsed=readGlb(raw,id);expect(parsed.owner.extras.importedAssetRotationMilliDegrees).toBe(rots[i]!*1000);const again=await new GLTFLoader().parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength) as ArrayBuffer,'');roots.push(again.scene);const reopened=sceneProof(again.scene,rots[i]!);native.bounds.forEach((x,j)=>closeArray(x,reopened.bounds[j]!));closeArray(native.doorCenter,reopened.doorCenter);results.push({native,reopened,rawSha256:H(raw)});glbs.push(raw);keep(['A0','B','A1'][i]+'-isolated.glb',raw);}
 expect(glbs[0]).toEqual(glbs[2]);expect(glbs[1]).not.toEqual(glbs[0]);const a=readGlb(glbs[0]!,id),b=readGlb(glbs[1]!,id);expect(a.bin).toEqual(b.bin);const {owner:oa,j:ja}=a,{owner:ob,j:jb}=b;expect(oa.translation).toEqual(ob.translation);expect(oa.scale).toEqual(ob.scale);const clean=(j:any)=>{const c=structuredClone(j);const o=c.nodes.find((n:any)=>n.extras?.selectableId===id&&n.extras?.importedAssetVerifiedSha256===NEAR);delete o.rotation;delete o.matrix;delete o.extras.importedAssetRotationMilliDegrees;return c};expect(clean(ja)).toEqual(clean(jb));results[0].native.bounds.forEach((x:number[],i:number)=>closeArray(x,results[1].native.bounds[i]));closeArray(results[0].native.center,results[1].native.center);r.glb={sourceSHA:NEAR,sourceBytes:106360,originalAuthenticated:true,isolatedRealExport:true,actualReparse:true,A0A1Exact:true,unchangedBinaryGeometry:true,targetRotationOnly:true,results};expect(inv()).toEqual([1504,SOURCE]);expect(H(readFileSync(path))).toBe(want);expect(H(readFileSync(originalPath))).toBe(originalSha);r.status='PASS_HEADLESS_ORIENTATION_NATIVE_HISTORY_ISOLATED_GLB_SVG_RESULTS_SEPARATE';save();
 }catch(e){r.failure=String(e);save();throw e}finally{if(prior)Object.defineProperty(globalThis,'FileReader',prior);else delete (globalThis as any).FileReader;const g=new Set<THREE.BufferGeometry>(),m=new Set<THREE.Material>();roots.forEach(q=>q.traverse(o=>{if(o instanceof THREE.Mesh){g.add(o.geometry);for(const x of Array.isArray(o.material)?o.material:[o.material])m.add(x)}}));g.forEach(x=>x.dispose());m.forEach(x=>x.dispose());}
});

import {it,expect} from 'vitest';
import {readFileSync,writeFileSync,mkdirSync,renameSync,existsSync,readdirSync,lstatSync} from 'node:fs';
import {join,relative} from 'node:path';
import {createHash} from 'node:crypto';
import {parseDocument} from '../../src/lib/storage';
import {captureCanonicalDocument} from '../../src/lib/a3RecoveryCanonicalSource';
import {buildPlanSvg} from '../../src/lib/planSvg';
import {loadBusinessSample} from '../../src/lib/businessSampleLibrary';
import {buildCompactUnresolvedFacadeRailReferenceV1} from '../../src/lib/compactUnresolvedFacadeRailReferenceV1';
const root=process.cwd(),out='/tmp/compact-unresolved-facade-rail-1319-source-actual';
const expected=[1319,'1cca5a2f8d038589a28388b658b9b2b663e19cabf6f8018722520cf741228bc3'];
const H=(b:Buffer|string)=>createHash('sha256').update(b).digest('hex');
const pin=(p:string,h:string)=>{const b=readFileSync(p);expect(H(b),p).toBe(h);return b;};
const rec=(s:string)=>({bytes:Buffer.byteLength(s),sha256:H(s)});
function inventory(){const paths:string[]=[];const walk=(p:string)=>{for(const e of readdirSync(p)){const f=join(p,e),s=lstatSync(f);expect(s.isSymbolicLink()).toBe(false);if(s.isDirectory())walk(f);else{expect(s.isFile()).toBe(true);expect(s.nlink).toBe(1);paths.push(f);}}};walk(join(root,'src'));const h=createHash('sha256');for(const f of paths.sort()){const b=readFileSync(f);h.update(relative(root,f)+'\0'+b.length+'\0'+H(b)+'\n');}return[paths.length,h.digest('hex')];}
const inputs=[
{id:'fos6',p:'/tmp/localmart-fos6-variant-v1.floorplan.json',sha:'7933813b078442ffeb6623f5dcc39f2ef2f07116be09251c7de7bebbce005f25',ordinary:'/tmp/localmart-fos6-cad-v1/B/plan.svg',ordinarySHA:'7b94a153ba55dd7606af6ea72fd70b10a81bdd4512b50f10a7755d942fce3aff',variantSHA:'7b94a153ba55dd7606af6ea72fd70b10a81bdd4512b50f10a7755d942fce3aff'},
{id:'mugi',p:'/tmp/mugi-bl039-link-v1.floorplan.json',sha:'fbc1456089b1e93a2f6d0e686b2786abb4cb2ca394bd461a0540d9433307845b',ordinary:'/tmp/a3-worker-raster-parity-v2-b/ordinary.svg',ordinarySHA:'3c536890bbe0119392a9e2751ff5190966967b6564a0b0cf46e436f7c6f855a1',variantSHA:'307101a75dc314cd3100e70d2ec0982f249958564d96d542878837165e1b1cf0'},
{id:'localmart',p:join(root,'assets/samples/fictional-projects/localmart-ceil1.floorplan.json'),sha:'65ac124202139d34ff6a516cdc28ddf3b2662f7e0be87c667bfb72d0a923cc6a'},
{id:'dense34',p:join(root,'evidence/round14/fixtures/round14-34-zone.floorplan.json'),sha:'b796077186cca606d0d5968a6f182a9abbb0ca2370c0b877777193a28748d501'}
] as const;
type Case=typeof inputs[number]['id']|'mrs';
it('actual native source full-hatch reference, two labels only, original inverse, 3 no-op and dense fail closed',async()=>{
 expect(existsSync(out)).toBe(false);expect(inventory()).toEqual(expected);
 pin(join(root,'vite.config.ts'),'57f67251a0bba70e11c72aeb8eef7a4d31059155478185754b6b1614f87f1354');
 const adopted=JSON.parse(pin('/tmp/a3-raster-imagebitmap-1317-root-adoption-proof.json','ed0ba44837e213b91522ccfaf50fea090542ae24071f3028306752b9073e3a2e').toString());expect(adopted.commit).toBe('ea0849372e0b66490639eb006a2dc92b216df449');
 const locked=[
 ['/tmp/opening-pair-private-zip-actual-1314-v3/atomic-archives/fos6/opening-pair-reference.zip','b15601ace36c27958c789aba073807b782cb4b9da4a187fee352b9dbf4e22452'],
 ['/tmp/a3-worker-raster-parity-v2-b/ordinary.pdf','94df8a7890d4e0fe64ebf06fd8a4efe60716c8b6431d5536835670f305c69c7c'],
 ['/tmp/a3-worker-raster-parity-v2-b/ordinary.dxf','05024d215afca13aed7f623bc04595123b247f4381b8815dba505f9bfc233815'],
 ['/tmp/ceiling-hatch-reference-1315-raster-actual-resume-v2/mugi/A0.png','167958d917a94d8f22e5d5d221a1b3cee7d9642cbce4ac088377d8c86043e8d0'],
 [join(root,'assets/samples/convenience-mrs060-closed-freezer-trial.json'),'be1d94e3789073aa79e39459c2af8a7a4143e8653d75b4ffa9cea961297eca44']
 ] as const;for(const[p,h]of locked)pin(p,h);
 const files:Record<string,Record<string,string>>={},cases:unknown[]=[];
 async function inspect(id:Case,raw:string,sourcePath:string,known?:{ordinary:string;ordinarySHA:string;variantSHA:string}){
  const doc=parseDocument(raw);if(!doc)throw Error(id+' native parse HOLD');const before=captureCanonicalDocument(doc);if(!before)throw Error(id+' canonical HOLD');const level=doc.levels[0]!.id,opts={levelId:level,drawingScaleMode:'jis' as const,respectLayerVisibility:false};
  const a0=buildPlanSvg(doc,opts);if(known){expect(a0).toBe(pin(known.ordinary,known.ordinarySHA).toString());expect(H(a0)).toBe(known.ordinarySHA);}
  const v=await buildCompactUnresolvedFacadeRailReferenceV1(doc,level);
  const a1=buildPlanSvg(doc,opts);expect(a1).toBe(a0);expect(captureCanonicalDocument(doc)).toEqual(before);
  const arms:Record<string,string>={'source-original.json':raw,'A0.svg':a0,'A1.svg':a1};
  let edits:unknown[]=[],chosen:unknown=null;
  if(id==='dense34'){
   expect(v).toMatchObject({ok:false,issue:'unresolved-source-geometry-not-audited'});expect(Object.hasOwn(v,'svg')).toBe(false);expect([...a0.matchAll(/<g data-zone-label="/g)]).toHaveLength(34);
  }else{
   if(!v.ok)throw Error(id+' reference HOLD '+v.issue);expect(v.sourceSHA256).toBe(H(a0));expect(v.ordinarySourceUnchanged).toBe(true);expect(v.sourceScheduleUnchanged).toBe(true);expect(v.physicalAdmission).toBe(false);expect(v.publicExport).toBe(false);
   arms['B.svg']=v.svg;
   if(id==='mugi'){
    expect(v.noOpControl).toBe(false);expect(v.changedZoneCount).toBe(2);if(!('edits'in v))throw Error('MUGI edits HOLD');expect(v.edits).toHaveLength(4);expect(v.openingTagsUnchanged).toBe(true);expect(v.ceilingHatchUnchanged).toBe(true);expect(H(v.svg)).toBe(known!.variantSHA);
    let inverse=v.svg,cc=a0;for(const[old,now]of [...v.edits].reverse()){expect(inverse.split(now)).toHaveLength(2);inverse=inverse.replace(now,()=>old);}expect(inverse).toBe(a0);
    for(const[old]of v.edits.slice(0,2)){expect(cc.split(old)).toHaveLength(2);cc=cc.replace(old,'');}arms['C-diagnostic.svg']=cc;edits=v.edits;chosen=v.chosen;
   }else{expect(v.noOpControl).toBe(true);expect(v.changedZoneCount).toBe(0);expect(v.svg).toBe(a0);if(id==='mrs'){expect(a0).toContain('data-facade-rail-repair="relocated"');expect(a0).not.toContain('data-facade-rail-repair="unresolved"');}}
  }
  files[id]=arms;cases.push({id,sourcePath,sourceSHA:H(raw),files:Object.fromEntries(Object.entries(arms).map(([k,b])=>[k,rec(b)])),canonicalSHA:H(before.canonicalText),ownShapeSHA:H(before.ownShapeText),originalA0A1Exact:true,noOpControl:id!=='mugi'&&id!=='dense34',negativeNoVariant:id==='dense34',edits,chosen});
 }
 for(const c of inputs){const b=pin(c.p,c.sha);await inspect(c.id,b.toString(),c.p,'ordinary'in c?c:undefined);expect(readFileSync(c.p).equals(b)).toBe(true);}
 expect(await loadBusinessSample('convenience-mrs060-closed-freezer-trial',false,async raw=>{await inspect('mrs',raw,'existing businessSampleLibrary generated native, pinned manifest');return true;})).toBe(true);
 for(const[p,h]of locked)pin(p,h);expect(inventory()).toEqual(expected);
 mkdirSync(out);const partial=join(out,'cases.partial');mkdirSync(partial);for(const[id,arms]of Object.entries(files)){const d=join(partial,id);mkdirSync(d);for(const[n,b]of Object.entries(arms))writeFileSync(join(d,n),b,{flag:'wx'});}renameSync(partial,join(out,'cases'));
 writeFileSync(join(out,'receipt.json'),JSON.stringify({terminal:'COMPACT_UNRESOLVED_FACADE_REFERENCE_ACTUAL_SOURCE_PASS_ONLY',source:expected,cases,originalLockedFilesExact:true,negativeNoVariant:1,normalProductionChanged:false,publicExport:false,wholeQualityAdmitted:false,jisCertification:false},null,2)+'\n',{flag:'wx'});
},180000);

import {it,expect} from 'vitest';
import {readFileSync,writeFileSync,mkdirSync,existsSync,readdirSync,lstatSync,renameSync} from 'node:fs';
import {join,relative,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {buildMugiCompactZoneReferenceV2,chooseMugiCompactZoneCardsV2} from '../src/lib/mugiCompactZoneReferenceV2';
const H=(b:Buffer|string|Uint8Array)=>createHash('sha256').update(b).digest('hex');
const root=process.cwd(),out=process.env.FP_MUGI_COMPACT_ZONE_OUT??'';
const expected=[1315,'3ff516f837386705ea817caecd93468cd3366625707c717371265404a5b5d47c'];
const cases=[
 {id:'fos6',path:'/tmp/ceiling-hatch-reference-1315-source-actual/cases/fos6/B.svg',a:'19267004e0771bfd1cdc08217093f39cb3f31fe605264e84f05fffab2f715b86',b:'19267004e0771bfd1cdc08217093f39cb3f31fe605264e84f05fffab2f715b86',png:'/tmp/ceiling-hatch-reference-1315-raster-actual-resume-v2/fos6/B.png',pngSha:'5c135fe048f5733f80814dd17386502ba49ea93cc6b5104accad321f2cd49407'},
 {id:'mugi',path:'/tmp/ceiling-hatch-reference-1315-source-actual/cases/mugi/B.svg',a:'aea0715f6ea57252b94a53905cd45ad4d016b4d927834abbdb6cb6befdb8b190',b:'c70807d89e3b3dfbcf543d3942457c2611a9f65382d5a0cd546587ae052a6a50',png:'/tmp/ceiling-hatch-reference-1315-raster-actual-resume-v2/mugi/B.png',pngSha:'53620ee026f2d864b9a21e2002b964b015f3b54a6e105cb87b5551d9fd884360'},
] as const;
const pin=(p:string,h:string)=>{const b=readFileSync(p);expect(H(b)).toBe(h);return b};
const record=(b:Buffer|string)=>({bytes:Buffer.byteLength(b),sha256:H(b)});
function inventory(){
 const paths:string[]=[];const walk=(p:string)=>{for(const e of readdirSync(p)){const f=join(p,e),s=lstatSync(f);expect(s.isSymbolicLink()).toBe(false);if(s.isDirectory())walk(f);else{expect(s.isFile()).toBe(true);expect(s.nlink).toBe(1);paths.push(f);}}};walk(join(root,'src'));
 const h=createHash('sha256');for(const f of paths.sort()){const b=readFileSync(f);h.update(relative(root,f)+'\0'+b.length+'\0'+H(b)+'\n');}return [paths.length,h.digest('hex')];
}
it('exact private compact zone map cards, FOS6 no-op and MUGI source inverse, no ordinary changes',async()=>{
 expect(out).toBe('/tmp/mugi-compact-zone-reference-1315-source-actual');expect(resolve(out)).toBe(out);expect(existsSync(out)).toBe(false);
 expect(inventory()).toEqual(expected);pin(join(root,'vite.config.ts'),'57f67251a0bba70e11c72aeb8eef7a4d31059155478185754b6b1614f87f1354');
 const oldRaw=pin('/tmp/ceiling-hatch-reference-1315-source-actual/receipt.json','49959683c54d4e5acb1eaf0f50dcc2e670cab5d911a1df467051acf807a51fb4');
 const oldReceipt=JSON.parse(oldRaw.toString());expect(oldReceipt.terminal).toBe('CEILING_HATCH_REFERENCE_ACTUAL_SOURCE_PASS_ONLY');
 const oldRaster=pin('/tmp/ceiling-hatch-reference-1315-raster-actual-resume-v2/render-receipt.json','8e3de6a6621ab27abac42e3381220be2c6363ebfd4187a5d7a36516c2be554ca');expect(JSON.parse(oldRaster.toString()).terminal).toBe('ACTUAL_RASTER_8_FILES_WRITTEN_ONLY');
 const oldCompare=pin('/tmp/ceiling-hatch-reference-1315-raster-actual-resume-v2/independent-compare.json','b627aa8b38abc688f49d7f32a88ccf26ef45c8cd2d1498af4d874869b81222a8');expect(JSON.parse(oldCompare.toString()).terminal).toBe('CEILING_HATCH_REFERENCE_LOCAL_RASTER_METRICS_PASS_ONLY');
 const sealedPath='/tmp/opening-pair-private-zip-actual-1314-v3/atomic-archives/fos6/opening-pair-reference.zip',ordinaryPath='/tmp/opening-location-panel-actual-quarter1309/atomic-pairs/fos6/ordinary-A0/ordinary-plan.svg',mugiOrdinaryPath='/tmp/mugi-current1255-cad-w5-1303-native/plan.svg';
 const sealed=pin(sealedPath,'b15601ace36c27958c789aba073807b782cb4b9da4a187fee352b9dbf4e22452'),ordinary=pin(ordinaryPath,'7b94a153ba55dd7606af6ea72fd70b10a81bdd4512b50f10a7755d942fce3aff'),mugiOrdinary=pin(mugiOrdinaryPath,'3c536890bbe0119392a9e2751ff5190966967b6564a0b0cf46e436f7c6f855a1');
 const chosen=chooseMugiCompactZoneCardsV2();if(!chosen)throw Error('candidate HOLD');
 expect(chosen.candidateCounts).toEqual([2075,22]);expect(chosen.sales.box).toEqual([348,548,406,570]);expect(chosen.entrance.box).toEqual([412,576,479,598]);
 expect(chosen.sales.clearance).toBeCloseTo(2.9,10);expect(chosen.entrance.clearance).toBeCloseTo(14.783333333333417,10);
 const staged:{id:string;files:Record<string,string>;witness:unknown}[]=[];let negatives=0;
 for(const c of cases){
  const a=pin(c.path,c.a).toString('utf8');pin(c.png,c.pngSha);const r=await buildMugiCompactZoneReferenceV2(c.id,a);if(!r.ok)throw Error(c.id+': '+r.issue);
  expect(r.outputSHA256).toBe(c.b);expect(H(r.svg)).toBe(c.b);expect(r.sourceSHA256).toBe(c.a);expect(r.ordinarySourceUnchanged).toBe(true);expect(r.physicalAdmission).toBe(false);expect(r.publicExport).toBe(false);
  let restored=r.svg;const files:Record<string,string>={'A0.svg':a,'B.svg':r.svg};
  if(c.id==='mugi'){
   if(!('edits'in r))throw Error('MUGI edits HOLD');
   expect(r.noOpControl).toBe(false);expect(r.sourceScheduleUnchanged).toBe(true);expect(r.openingTagsUnchanged).toBe(true);
   for(const [old,changed]of [...r.edits].reverse()){expect(restored.split(changed)).toHaveLength(2);restored=restored.replace(changed,()=>old);}
   const [one,two]=r.edits;expect(one&&two).toBeTruthy();
   let diagnostic=a;
   for(const edit of [one!,two!]){expect(diagnostic.split(edit[0])).toHaveLength(2);diagnostic=diagnostic.replace(edit[0],'');}
   files['C-diagnostic.svg']=diagnostic;
  }else{expect(r.noOpControl).toBe(true);expect(r.svg).toBe(a);}
  expect(restored).toBe(a);files['A1.svg']=restored;
  const invalid:[typeof c.id|'mugi'|'fos6',string][]=[[c.id==='fos6'?'mugi':'fos6',a],[c.id,a+'\n'],[c.id,a.replace('id="zone-schedule"','id="zone-schedule-missing"')],[c.id,c.id==='mugi'?r.svg:ordinary.toString('utf8')]];
  for(const [id,input]of invalid){const n=await buildMugiCompactZoneReferenceV2(id,input);expect(n.ok).toBe(false);expect(Object.hasOwn(n,'svg')).toBe(false);negatives++;}
  expect(readFileSync(c.path,'utf8')).toBe(a);
  staged.push({id:c.id,files,witness:{id:c.id,sourcePath:c.path,oldRasterPath:c.png,oldRasterSHA:c.pngSha,exactInverse:true,noOpControl:c.id==='fos6',files:Object.fromEntries(Object.entries(files).map(([k,v])=>[k,record(v)])),negativeNoArtifact:4,edits:'edits'in r?r.edits:[]}});
 }
 expect(negatives).toBe(8);expect(readFileSync(sealedPath).equals(sealed)).toBe(true);expect(readFileSync(ordinaryPath).equals(ordinary)).toBe(true);expect(readFileSync(mugiOrdinaryPath).equals(mugiOrdinary)).toBe(true);expect(inventory()).toEqual(expected);
 mkdirSync(out);const partial=join(out,'cases.partial');mkdirSync(partial);
 for(const c of staged){const d=join(partial,c.id);mkdirSync(d);for(const [n,b]of Object.entries(c.files))writeFileSync(join(d,n),b,{flag:'wx'});}
 renameSync(partial,join(out,'cases'));writeFileSync(join(out,'receipt.json'),JSON.stringify({terminal:'MUGI_COMPACT_ZONE_REFERENCE_ACTUAL_SOURCE_PASS_ONLY',source:expected,cases:staged.map(c=>c.witness),chosen,negativeNoArtifact:negatives,originalSealedZipExact:true,originalOrdinarySvgExact:true,mugiOrdinarySourceExact:true,wholeDrawingSetComplete:false,browser:false,publicExport:false,physicalAdmission:false,jisCertification:false},null,2)+'\n',{flag:'wx'});
});

import {it,expect} from 'vitest';
import JSZip from 'jszip';
import {readFileSync,writeFileSync,mkdirSync,existsSync,readdirSync,lstatSync,renameSync} from 'node:fs';
import {join,relative,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {buildSparseCeilingHatchReferenceTrialV1,CEILING_HATCH_DENSE,CEILING_HATCH_SPARSE} from '../src/lib/ceilingHatchPresentationReferenceV1';
const H=(b:Buffer|string|Uint8Array)=>createHash('sha256').update(b).digest('hex');
const root=process.cwd(),out=process.env.FP_CEILING_HATCH_TRIAL_OUT??'';
const expected=[1315,'468322e8d1200d4c497bbf6427ac3eb2879d04e783e4284254ac88c0c393a723'];
const cases=[
 {id:'fos6',path:'/tmp/opening-location-panel-actual-quarter1309/atomic-pairs/fos6/FP-01.svg',a:'064162d385ba8fd9100c5654770305b1ab133b623c7a99abce030e11905aedfb',b:'19267004e0771bfd1cdc08217093f39cb3f31fe605264e84f05fffab2f715b86'},
 {id:'mugi',path:'/tmp/mugi-current1255-cad-w5-1303-native/plan.svg',a:'3c536890bbe0119392a9e2751ff5190966967b6564a0b0cf46e436f7c6f855a1',b:'aea0715f6ea57252b94a53905cd45ad4d016b4d927834abbdb6cb6befdb8b190'},
] as const;
const sealed='/tmp/opening-pair-private-zip-actual-1314-v3/atomic-archives/fos6/opening-pair-reference.zip';
const oldOrdinary='/tmp/opening-location-panel-actual-quarter1309/atomic-pairs/fos6/ordinary-A0/ordinary-plan.svg';
const record=(b:Buffer|string)=>({bytes:Buffer.byteLength(b),sha256:H(b)});
function inventory(){
 const paths:string[]=[];const walk=(p:string)=>{for(const e of readdirSync(p)){const f=join(p,e),s=lstatSync(f);expect(s.isSymbolicLink()).toBe(false);if(s.isDirectory())walk(f);else{expect(s.isFile()).toBe(true);expect(s.nlink).toBe(1);paths.push(f);}}};walk(join(root,'src'));
 const h=createHash('sha256');for(const f of paths.sort()){const b=readFileSync(f);h.update(relative(root,f)+'\0'+b.length+'\0'+H(b)+'\n');}return [paths.length,h.digest('hex')];
}
it('exact two source ceiling-hatch visualization trial; no ordinary output or sealed ZIP mutation',async()=>{
 expect(out).toBe('/tmp/ceiling-hatch-reference-1315-source-actual');expect(resolve(out)).toBe(out);expect(existsSync(out)).toBe(false);
 expect(inventory()).toEqual(expected);expect(H(readFileSync(join(root,'vite.config.ts')))).toBe('57f67251a0bba70e11c72aeb8eef7a4d31059155478185754b6b1614f87f1354');
 const zipRaw=readFileSync(sealed);expect(H(zipRaw)).toBe('b15601ace36c27958c789aba073807b782cb4b9da4a187fee352b9dbf4e22452');
 const zip=await JSZip.loadAsync(zipRaw,{checkCRC32:true});expect(Object.keys(zip.files)).toEqual(['FP-01.svg','FP-01-O01.svg','manifest.json']);
 const rawDetail=await zip.file('FP-01-O01.svg')!.async('uint8array');expect(H(rawDetail)).toBe('d896adc8445bec4952b6c2d1131a8f92d5caf44ba6f19e2023c7c5533b077cb9');
 const ordinary=readFileSync(oldOrdinary),mugiReceipt=readFileSync('/tmp/mugi-current1255-cad-w5-1303-native/receipt.json');
 expect(H(ordinary)).toBe('7b94a153ba55dd7606af6ea72fd70b10a81bdd4512b50f10a7755d942fce3aff');
 expect(H(mugiReceipt)).toBe('1565f722faa65033bf58a013b71cc07b5f32a5c5d62b27e6a39fdde2ebb52eb0');
 expect(JSON.parse(mugiReceipt.toString()).files['plan.svg']).toBe(cases[1].a);
 const yoruNoCeiling=readFileSync('/tmp/yoru-C320Z-cad-exact/B.svg','utf8');expect(H(yoruNoCeiling)).toBe('548cab7866abd9c957960394e36ac09a6ea5b3a57399ad06bcd50ed1b51fd360');
 const staged:{id:string;files:Record<string,string>;witness:unknown}[]=[];let count=0;
 for(const c of cases){
  const a=readFileSync(c.path,'utf8');expect(H(a)).toBe(c.a);
  if(c.id==='fos6')expect(Buffer.from(await zip.file('FP-01.svg')!.async('uint8array')).equals(Buffer.from(a))).toBe(true);
  const r=await buildSparseCeilingHatchReferenceTrialV1(c.id,a);if(!r.ok)throw Error(c.id+': '+r.issue);
  expect(r.outputSHA256).toBe(c.b);expect(H(r.svg)).toBe(c.b);expect(r.sourceSHA256).toBe(c.a);
  expect(r.pairedMemberReplacement).toBe(false);expect(r.publicExport).toBe(false);expect(r.jisCertification).toBe(false);expect(r.physicalAdmission).toBe(false);
  expect(r.sourceGeometryUnchanged).toBe(true);expect(r.ordinarySourceUnchanged).toBe(true);
  let restored=r.svg;for(const [old,changed]of [...r.edits].reverse()){expect(restored.split(changed)).toHaveLength(2);restored=restored.replace(changed,()=>old);}expect(restored).toBe(a);
  expect(a.split(CEILING_HATCH_DENSE)).toHaveLength(2);expect(r.svg.split(CEILING_HATCH_SPARSE)).toHaveLength(2);
  const diagnosticPattern=CEILING_HATCH_DENSE.replace('stroke-opacity="0.38"','stroke-opacity="0"').replace('fill-opacity="0.28"','fill-opacity="0"');
  const diagnostic=a.replace(CEILING_HATCH_DENSE,()=>diagnosticPattern);expect(diagnostic.replace(diagnosticPattern,()=>CEILING_HATCH_DENSE)).toBe(a);
  for(const [id,input]of [[c.id==='fos6'?'mugi':'fos6',a],[c.id,a+'\n'],[c.id,r.svg],[c.id,yoruNoCeiling],[c.id,a.replace(CEILING_HATCH_DENSE,'')]] as const){
   const n=await buildSparseCeilingHatchReferenceTrialV1(id,input);expect(n.ok).toBe(false);expect(Object.hasOwn(n,'svg')).toBe(false);count++;
  }
  expect(readFileSync(c.path,'utf8')).toBe(a);
  const files={'A0.svg':a,'B.svg':r.svg,'A1.svg':restored,'C-diagnostic.svg':diagnostic};
  staged.push({id:c.id,files,witness:{id:c.id,sourcePath:c.path,predictedBExact:true,semanticInverseExact:true,outputOnlyReference:true,files:Object.fromEntries(Object.entries(files).map(([k,v])=>[k,record(v)])),negativeNoArtifact:5,edits:r.edits}});
 }
 expect(count).toBe(10);expect(readFileSync(sealed).equals(zipRaw)).toBe(true);expect(readFileSync(oldOrdinary).equals(ordinary)).toBe(true);expect(inventory()).toEqual(expected);
 mkdirSync(out);const partial=join(out,'cases.partial');mkdirSync(partial);
 for(const c of staged){const d=join(partial,c.id);mkdirSync(d);for(const [n,b]of Object.entries(c.files))writeFileSync(join(d,n),b,{flag:'wx'});}
 renameSync(partial,join(out,'cases'));
 writeFileSync(join(out,'receipt.json'),JSON.stringify({terminal:'CEILING_HATCH_REFERENCE_ACTUAL_SOURCE_PASS_ONLY',source:expected,cases:staged.map(c=>c.witness),negativeNoArtifact:count,originalSealedZipExact:true,originalOrdinarySvgExact:true,mugiHistoricalSourceExact:true,wholeDrawingSetComplete:false,browser:false,publicExport:false,physicalAdmission:false,jisCertification:false},null,2)+'\n',{flag:'wx'});
});

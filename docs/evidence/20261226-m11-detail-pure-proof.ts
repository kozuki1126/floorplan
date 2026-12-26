/** Disposable evidence-only harness; NOT part of product source/adoption.
 * Place in isolated src/lib as tenantEntranceRevealDetailProofScratch.test.ts.
 * Set M11_DETAIL_SOURCE_DIR to original frozen M11 source directory and
 * M11_DETAIL_OUT to a NEW evidence directory; run this exact test once.
 */
import {it,expect} from 'vitest';
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import type {TenantDepthAuthoredCeilingSource} from './tenantDepthAuthoredCeilingAdmission';
import type {TenantDepthConceptSelection} from './tenantDepthConceptAdmission';
import {deriveTenantFrontageGeometry} from './tenantFrontageGeometry';
import {deriveTenantDepthEntranceRevealAdmission,type TenantEntranceRevealChoice} from './tenantDepthEntranceRevealAdmission';
import {buildTenantEntranceRevealDetailSvg} from './tenantEntranceRevealDetailSvg';
const pins={
 'm11-A-t120.json':'beb714961632db71e4df04f8519f0727226c91bf67e6e6ba36b1b2ea9e030174',
 'm11-B-t300.json':'3dfd7cc2e8d92839b4df95b5cfe8a51e72c8b6146edf5cefd1aa31c2846931c6',
 'm11-C-old-glass.json':'4424f81000d34f5c1153eac0d54eb88edf5381b42f47be5024705e70a5738d5e',
 'm11-D-sign-overlap.json':'5ba0c9b83b922cb4b3fee23066dd1cc38829be20b021f7bd2a4a52aa396ef83c',
 'm11-E-offset-centerline.json':'af1126431d047ca92a00aa78b3c00d68bf16dd10d62facb1ff779e607d603350',
 'm11-F-opening-mismatch.json':'1ee9c7adf5d4e67348de7ca54d74fe4bb69d0f98cc6ace9ff296eae9b3004aaf',
};
const sha=(s:string|Buffer)=>createHash('sha256').update(s).digest('hex');
const selection:TenantDepthConceptSelection={commonAreaId:'common',frontEntranceId:'entry',wallId:'interior-wall',passageId:'passage',stationMm:2800,normalOffsetMm:3900,verticalFovDeg:60};
const choice:TenantEntranceRevealChoice={frontWallId:'front-wall-authored',frontOpeningId:'front-passage-authored',ceilingId:'authored-ceiling'};
it('disposable actual generated SVG source proof for frozen M11 A/B/CDEF',()=>{
 const sourceArg=process.env.M11_DETAIL_SOURCE_DIR,outArg=process.env.M11_DETAIL_OUT;if(!sourceArg||!outArg)throw Error('explicit source and NEW output required');
 const sourceDir=resolve(sourceArg),out=resolve(outArg);if(existsSync(out)||out===sourceDir||!out.includes('m11-detail'))throw Error('unique evidence directory required');
 mkdirSync(out,{recursive:false});
 const records:Record<string,unknown>={};let pass=false;
 try{
  for(const [name,pin] of Object.entries(pins)){
   const bytes=readFileSync(join(sourceDir,name));expect(sha(bytes)).toBe(pin);
   const source=JSON.parse(bytes.toString()) as TenantDepthAuthoredCeilingSource;const before=JSON.stringify(source);
   const m=deriveTenantFrontageGeometry(source.project.tenantContext,source.levels,source.project.tenantFrontageLayouts,['e2']);
   if(!m.ok)throw Error(m.issue);
   const admitted=deriveTenantDepthEntranceRevealAdmission(source,m.master,selection,16/9,choice);
   const r=buildTenantEntranceRevealDetailSvg(source,m.master,selection,choice);
   expect(JSON.stringify(source)).toBe(before);expect(sha(readFileSync(join(sourceDir,name)))).toBe(pin);
   const key=name.slice(0,-5);
   if(key.startsWith('m11-A-')||key.startsWith('m11-B-')){
    if(!r.ok||!admitted.ok)throw Error(JSON.stringify({r,admitted}));
    const file=key+'.svg';writeFileSync(join(out,file),r.svg);
    records[key]={state:'generated',sourceSha:pin,svg:file,svgSha:sha(r.svg),manifest:{wallStationMm:admitted.manifest.wallStationMm,normalFacesMm:admitted.manifest.normalFacesMm,aperture:admitted.manifest.aperture,wallThicknessMm:admitted.manifest.wallThicknessMm,wallHeightMm:admitted.manifest.wallHeightMm,levelDatumMm:admitted.manifest.levelDatumMm,solids:admitted.manifest.solids.map(s=>({role:s.role,stationRangeMm:s.stationRangeMm,flRangeMm:s.flRangeMm,volumeM3:s.volumeM3})),netVolumeM3:admitted.manifest.netVolumeM3}};
   }else{
    if(r.ok||admitted.ok)throw Error('unexpected negative admission '+key);
    expect(r.reason).toBe(admitted.reason);expect('svg'in r).toBe(false);records[key]={state:'HOLD_NO_OUTPUT',sourceSha:pin,reason:r.reason};
   }
  }
  pass=true;
 }finally{writeFileSync(join(out,'source-proof.json'),JSON.stringify({pass,scope:'actual pure generator; not UI, WebGL, physical installation or JIS certification',records},null,2)+'\n');}
});

import {it,expect} from 'vitest';
import {createHash} from 'node:crypto';
import {mkdirSync,readFileSync,writeFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {parseDocument} from './storage';
import {walkthroughSourceCanonicalV1} from './walkthroughPlanV1';
import {buildPlanSvg,observePlanOpeningSchedule} from './planSvg';
import {dxfBlob,fixturesCsvBlob,zonesCsvBlob} from './exporters';
import type {FloorplanDocument} from '../types';

const ROOT='/workspace/scratch/ccdb7c42ce26/plan-svg-dense-schedule-candidate-1242';
const OLD='/tmp/cafe-east-court-native-proof-v1';
const OUT='/tmp/cafe-east-court-dense-schedule-native-1242-actual-v2';
const A='/tmp/cafe-p0-ceil1-xfx3-native-source/cafe-P0-CEIL1-XFX3-off-reference.floorplan.json';
const B='/tmp/cafe-east-court-v1.floorplan.json';
const sha=(b:Buffer|string)=>createHash('sha256').update(b).digest('hex');
const fixed=(p:string,h:string)=>{const b=readFileSync(p);expect(sha(b),p).toBe(h);return b};
const opts={levelId:'level_ground',drawingScaleMode:'jis'} as const;
const file=(p:string,s:Buffer|string)=>writeFileSync(join(OUT,p),s,{flag:'wx'});
const document=(s:Buffer)=>{const d=parseDocument(s.toString('utf8'));if(!d)throw Error('actual native rejected');return d;};
async function blob(b:Blob){return Buffer.from(await b.arrayBuffer())}
function targetSplit(svg:string){
 const start=svg.indexOf('<g id="zone-schedule"');
 if(start<0||svg.indexOf('<g id="zone-schedule"',start+1)!==-1)throw Error('unique target schedule');
 const tokens=svg.slice(start).matchAll(/<g(?:\s|>)|<\/g>/g);let depth=0;
 for(const m of tokens){
  depth+=m[0]==='</g>'?-1:1;
  if(depth===0){const end=start+m.index!+m[0].length;return {before:svg.slice(0,start),target:svg.slice(start,end),after:svg.slice(end)};}
 }
 throw Error('unbalanced target schedule');
}
function stable(v:unknown):unknown{
 if(Array.isArray(v))return v.map(stable);
 if(v!==null&&typeof v==='object')return Object.fromEntries(Object.entries(v).sort(([a],[b])=>a<b?-1:a>b?1:0).map(([k,x])=>[k,stable(x)]));
 return v;
}
const sourceText=(d:FloorplanDocument)=>JSON.stringify(stable(d),null,2)+'\n';
it('actual exact source A0/B native export, only target schedule changes, ordinary geometry/code unchanged',async()=>{
 expect(process.cwd()).toBe(ROOT);
 expect(process.env.FP_DENSE_ACTUAL_EXPORT_OUT).toBe(OUT);
 expect(existsSync(OUT)).toBe(false);
 fixed(join(ROOT,'src/lib/planSvg.ts'),'3484931f7cd804f9694bb0298420de3c522339e15ab3c7b6b421da8eb23f9c54');
 const aBytes=fixed(A,'c6a7a620c9a3081c91dd5becc7720b82d54da035b1cfee9a50133730572029e8');
 const bBytes=fixed(B,'a856a80286ba934b400e27ede5b79500e3bd47138ad254de30087543d8f7e11c');
 const oldA=fixed(join(OLD,'A0.svg'),'2b2bf04413db131d30536f78ef6a6801df91d8c2eb0c904bf21e03418267975e');
 const oldB=fixed(join(OLD,'B.svg'),'8b10c2835c344f67a36072b2615e4584c4e3fcd35e0e0bb2395dec93d3dea75a');
 const oldA0Dxf=fixed(join(OLD,'A0.dxf'),'330a486de5c5e06e26aa6876a0f9bedf97f2eb084e4e65451ee62c8afbc19f8e');
 const oldBDxf=fixed(join(OLD,'B.dxf'),'35855aa46324a6af43479edc6cddeec80fc248d49f412b89fdd9576808c8b613');
 const oldFixtures=fixed(join(OLD,'fixtures.csv'),'7e1e986691a0bc16dcef3037eaa5153d954b516d277a5da0f1dbe2fba33c11fd');
 const oldZones=fixed(join(OLD,'zones.csv'),'b84d54072bdcb46079ded01a7ebe42d2622d890cffa5311b5f3b2026f4ee30bc');
 const canon=fixed(join(OLD,'canonical-native.json'),'b480b2f91876006363c8f63d7dba8a4609c5b667fcc5d5ad8ba26cd94f66da3a');
 mkdirSync(OUT);
 const a=document(aBytes),b=document(bBytes);
 const report:{terminal:string;checks:Record<string,boolean>;error?:string;details?:unknown;browserAdmission:boolean;rendererAdmission:boolean;legalCertification:boolean}={terminal:'HOLD_DENSE_SCHEDULE_NATIVE',checks:{},browserAdmission:false,rendererAdmission:false,legalCertification:false};
 const gate=(k:string,v:boolean)=>{report.checks[k]=v;expect(v,k).toBe(true)};
 try{
  const rawB=JSON.parse(bBytes.toString('utf8'));
  const official=walkthroughSourceCanonicalV1(b);
  gate('official versioned scene canonical byte exact frozen',official!==null&&Buffer.from(official).equals(canon));
  gate('authored original revision and view retained for CAD',b.updatedAt===rawB.updatedAt&&b.updatedAt==='2026-12-27T09:45:08.024Z'&&JSON.stringify(stable(b.viewSettings))===JSON.stringify(stable(rawB.viewSettings)));
  gate('parsed native original entire semantic JSON exact',JSON.stringify(stable(b))===JSON.stringify(stable(rawB)));
  file('official-canonical.json',official!);
  const beforeA=sourceText(a),beforeB=sourceText(b);
  const aSvg=buildPlanSvg(a,opts);const {svg:bSvg,observation}=observePlanOpeningSchedule(b,opts);
  file('A0.svg',aSvg);file('B.svg',bSvg);
  gate('A0 original exact',Buffer.from(aSvg).equals(oldA));
  const oldSplit=targetSplit(oldB.toString('utf8')),newSplit=targetSplit(bSvg);
  gate('B all non-target prefix and suffix exact',oldSplit.before===newSplit.before&&oldSplit.after===newSplit.after);
  gate('B target actually changed',oldSplit.target!==newSplit.target);
  gate('new compact source lanes',bSvg.includes('data-compact-empty-vertical="true"')&&!newSplit.target.includes('unresolved-width'));
  const rows=observation?.rows??[];
  gate('all 10 exact source identities and geometric dimensions',rows.length===10&&rows.every((row,i)=>{const o=b.openings[i];return !!o&&row.openingId===o.id&&row.hostWallId===o.hostWallId&&row.widthM===o.width&&row.heightM===o.height&&row.offsetM===o.offset&&row.sillM===o.sillHeight}));
  gate('six east marks exact',rows.slice(4).every((r,i)=>r.mark==='W0'+(i+3)&&r.widthM===.9&&r.heightM===1.4&&r.sillM===.65));
  const allSourceTexts=[...oldSplit.target.matchAll(/data-opening-schedule-row="[^"]+" data-source-text="([^"]+)"/g)].map(x=>x[1]);
  const newSourceTexts=[...newSplit.target.matchAll(/data-opening-schedule-row="[^"]+" data-source-text="([^"]+)"/g)].map(x=>x[1]);
  gate('all opening schedule source text byte exact',allSourceTexts.length===10&&JSON.stringify(allSourceTexts)===JSON.stringify(newSourceTexts));
  gate('all visible opening lines complete and within data lanes',rows.every(r=>r.visibleLines.map(l=>l.text).join('').replace(/\s+/gu,'')===r.sourceText.replace(/\s+/gu,'')&&r.visibleLines.every(l=>l.estimatedWidth<=r.safeRight-r.x+1e-6)&&r.rowBottom<=625));
  gate('empty vertical and ceiling source visible',newSplit.target.includes('垂直動線なし')&&newSplit.target.includes('C01 主天井（架空意匠参考・FL2740） FL+2.74m t=60mm')&&newSplit.target.includes('data-row-bottom="685"'));
  const da=await blob(dxfBlob(a,{levelId:opts.levelId})),db=await blob(dxfBlob(b,{levelId:opts.levelId})),fc=await blob(fixturesCsvBlob(b,{levelId:opts.levelId})),zc=await blob(zonesCsvBlob(b,{levelId:opts.levelId}));
  file('A0.dxf',da);file('B.dxf',db);file('fixtures.csv',fc);file('zones.csv',zc);
  gate('ordinary DXF both and CSV both exact',da.equals(oldA0Dxf)&&db.equals(oldBDxf)&&fc.equals(oldFixtures)&&zc.equals(oldZones));
  gate('native no mutation',sourceText(a)===beforeA&&sourceText(b)===beforeB);
  gate('native source files exact post',sha(readFileSync(A))===sha(aBytes)&&sha(readFileSync(B))===sha(bBytes));
  report.details={originalB:sha(oldB),candidateB:sha(bSvg),unchangedPrefix:sha(oldSplit.before),unchangedSuffix:sha(oldSplit.after),sourceRows:rows};
  report.terminal='DENSE_SCHEDULE_ACTUAL_NATIVE_SCOPED_PASS_ONLY';
 }catch(e){report.error=String(e);throw e;}finally{file('receipt.json',JSON.stringify(report,null,2)+'\n')}
},60_000);

// Standalone private opt-in evidence only. No app runtime source writes or ordinary Vitest inclusion.
import {test,expect} from 'vitest';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync,existsSync,realpathSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {verifySource} from './contract.mjs';
import {parseDocument} from '../../src/lib/storage';
import {deriveExteriorShellOwnership} from '../../src/lib/exteriorShellOwnership';
import {deriveFacadeDesign} from '../../src/lib/facadeDesign';
import {deriveFacadeAssembly,facadeOpeningIntervalsFromPlans} from '../../src/lib/facadeAssembly';
import {buildPlanSvg} from '../../src/lib/planSvg';
import {dxfBlob,fixturesCsvBlob,zonesCsvBlob} from '../../src/lib/exporters';
import {planningReferenceStatus} from '../../src/lib/planningReservationReference';
import {walkthroughSourceCanonicalV1} from '../../src/lib/walkthroughPlanV1';
const sha=(b:Buffer|string)=>createHash('sha256').update(b).digest('hex');
const pin=(path:string,want:string)=>{expect(realpathSync(path)).toBe(path);const b=readFileSync(path);expect(sha(b)).toBe(want);return b};
const centers=[3800,5031,6469,7906,9344,10781],host='wall-fictional-cafe-east-court-v1-fixed-window-host',ids=centers.map((_,i)=>'opening-fictional-cafe-east-court-v1-fixed-'+String(i+1).padStart(2,'0'));
const pair=(v:number[])=>[v.slice(0,2).join(','),v.slice(2).join(',')].sort().join('|');
function dxfWindows(dxf:string){
 const rows=dxf.trimEnd().split(/\r?\n/).map(s=>s.trim());let e:Record<string,string>={};const all:string[]=[];
 const flush=()=>{if(e['0']==='LINE'&&e['8']==='OPENING_WINDOW')all.push(pair(['10','20','11','21'].map(k=>Math.round(Number(e[k])*1000))))};
 for(let i=0;i+1<rows.length;i+=2){const k=rows[i],v=rows[i+1];if(k==='0'){flush();e={}}e[k]=v;}flush();return all.sort();
}
function subtract(a:string[],b:string[]){const r=[...a];for(const q of b){const i=r.indexOf(q);expect(i).toBeGreaterThanOrEqual(0);r.splice(i,1)}return r.sort()}
test('fictional east court source native parse facade and drawing independently',async()=>{
 const root=realpathSync(process.cwd());verifySource(root);
 const base=pin(process.env.EAST_BASE!,'c6a7a620c9a3081c91dd5becc7720b82d54da035b1cfee9a50133730572029e8');
 const v=pin(process.env.EAST_VARIANT!,'a856a80286ba934b400e27ede5b79500e3bd47138ad254de30087543d8f7e11c');
 const a=parseDocument(base.toString()),b=parseDocument(v.toString());expect(a).not.toBeNull();expect(b).not.toBeNull();if(!a||!b)throw Error('native parse');
 expect(b.project.id).toBe('fictional-cafe-morning-light-east-court-v1');expect(b.walls).toHaveLength(3);expect(b.openings).toHaveLength(10);
 const reverse=structuredClone(b);reverse.walls=reverse.walls.filter(w=>w.id!==host);reverse.openings=reverse.openings.filter(o=>!ids.includes(o.id));
 for(const k of ['id','name','notes'] as const)reverse.project[k]=a.project[k];
 expect(reverse).toEqual(a);expect(planningReferenceStatus(b)).toBe('edited-layout');
 const level=b.levels[0];expect(level.id).toBe('level_ground');const wall=b.walls.find(w=>w.id===host)!;expect(wall).toMatchObject({start:{x:9,y:0},end:{x:9,y:11.5},thickness:.16,height:2.8,baseOffset:0});
 for(const [i,id] of ids.entries()){expect(b.openings.filter(o=>o.id===id)).toEqual([expect.objectContaining({hostWallId:host,kind:'window',operation:'fixed',offset:centers[i]/1000,width:.9,height:1.4,sillHeight:.65})])}
 const ownership=deriveExteriorShellOwnership({project:b.project,levelId:level.id,zones:b.zones,walls:b.walls,openings:b.openings});
 expect(ownership.exteriorAuthoredWallIds.has(host)).toBe(true);
 for(const id of ids)expect(ownership.exteriorOpeningPlans3D.filter(p=>p.opening.id===id)).toEqual([expect.objectContaining({source:'authored',wall:expect.objectContaining({id:host})})]);
 const d=deriveFacadeDesign({project:b.project,level,walls:b.walls,openings:b.openings,storeyRole:'base'});expect(d.ok).toBe(true);if(!d.ok)throw Error('facade failed');
 const edge=d.design.edges.filter(e=>e.edgeIndex===1&&e.ringRole==='outer');expect(edge).toHaveLength(1);expect(edge[0].isPrimary).toBe(false);
 const elev=d.design.facadeElevations.find(e=>e.edgeId===edge[0].id)!;
 expect(elev.glazing).toMatchObject({envelopeRole:'side',knownGlazingAreaMm2:7560000,targetGlazingAreaMm2:6440000,uncommittedGlazingAreaMm2:0});
 expect(elev.openings.map(o=>o.sourceOpeningId).sort()).toEqual([...ids].sort());
 const intervals=facadeOpeningIntervalsFromPlans(d.design,ownership.exteriorOpeningPlans3D);
 const east=intervals.filter(i=>i.elevationId===elev.id);expect(east).toHaveLength(6);
 for(const [i,id] of ids.entries())expect(east.filter(x=>x.sourceId===id)).toEqual([expect.objectContaining({kind:'window',startStationMm:centers[i]-450,endStationMm:centers[i]+450,bottomMm:650,topMm:2050})]);
 const assembly=deriveFacadeAssembly({design:d.design,storeyRole:'base',actualOpeningIntervals:intervals});
 expect(assembly.elements.filter(e=>e.elevationId===elev.id&&e.kind==='glazing')).toHaveLength(0);
 const out=resolve(process.env.EAST_OUT!);expect(out.startsWith('/tmp/cafe-east-court-native-')).toBe(true);expect(existsSync(out)).toBe(false);
 const aSvg=buildPlanSvg(a,{levelId:level.id}),bSvg=buildPlanSvg(b,{levelId:level.id});for(const id of ids)expect(bSvg.split('data-opening-id="'+id+'"').length-1).toBe(1);
 expect((bSvg.match(new RegExp('data-wall-id="'+host+'"','g'))??[]).length).toBe(7);
 const aDxf=await dxfBlob(a,{levelId:level.id}).text(),bDxf=await dxfBlob(b,{levelId:level.id}).text();
 const expectNew:string[]=[];
 for(const c of centers){const y1=11500-(c-450),y2=11500-(c+450);for(const y of [y1,y2])expectNew.push(pair([8908,y,9092,y]));for(const x of [8975,9000,9025])expectNew.push(pair([x,y1,x,y2]))}
 expect(subtract(dxfWindows(bDxf),dxfWindows(aDxf))).toEqual(expectNew.sort());
 const aFix=await fixturesCsvBlob(a,{levelId:level.id}).text(),bFix=await fixturesCsvBlob(b,{levelId:level.id}).text(),aZones=await zonesCsvBlob(a,{levelId:level.id}).text(),bZones=await zonesCsvBlob(b,{levelId:level.id}).text();
 expect(aFix).toBe(bFix);expect(aZones).toBe(bZones);
 const canonical=walkthroughSourceCanonicalV1(b);expect(canonical).not.toBeNull();expect(canonical).not.toBe(walkthroughSourceCanonicalV1(a));
 mkdirSync(out);for(const [p,s] of Object.entries({'A0.svg':aSvg,'B.svg':bSvg,'A0.dxf':aDxf,'B.dxf':bDxf,'fixtures.csv':bFix,'zones.csv':bZones,'canonical-native.json':canonical!}))writeFileSync(join(out,p),s,{flag:'wx'});
 expect(sha(readFileSync(process.env.EAST_BASE!))).toBe(sha(base));expect(sha(readFileSync(process.env.EAST_VARIANT!))).toBe(sha(v));verifySource(root);
 writeFileSync(join(out,'receipt.json'),JSON.stringify({terminal:'EAST_COURT_NATIVE_PARSE_CAD_FACADE_PASS_ONLY',originalSha:sha(base),variantSha:sha(v),canonicalSha:sha(canonical!),sixSourceIds:ids,exactFixtureCsvSha:sha(bFix),exactZoneCsvSha:sha(bZones),addedDxfOpeningWindowLines:30,sourceUnchanged:true,rendererAdmission:false,videoAdmission:false},null,2)+'\n',{flag:'wx'});
},120000);

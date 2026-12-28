// Private source-only native CAD readback (no application mutation).
import {test,expect} from 'vitest';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync,existsSync,realpathSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {verifySource,SOURCE_INVENTORY} from './contract.mjs';
import {parseDocument} from '../../src/lib/storage';
import {buildPlanSvg} from '../../src/lib/planSvg';
import {dxfBlob,fixturesCsvBlob,zonesCsvBlob} from '../../src/lib/exporters';
import {walkthroughSourceCanonicalV1} from '../../src/lib/walkthroughPlanV1';
import {planningReferenceStatus} from '../../src/lib/planningReservationReference';
import {TARGETS} from './n180DiscoveryContract.mjs';
const sha=(b:Buffer|string)=>createHash('sha256').update(b).digest('hex');
const AS='c6a7a620c9a3081c91dd5becc7720b82d54da035b1cfee9a50133730572029e8',BS='49a4ae97f3f40208e4baf7576244131e7f31b5a6d223996d483fed9e6eece27c';
const AC='34112629de16ea6b2b13cc4579c015299db88a5d322f2cb176e4c9645399cb61';
const targetSet=new Set(TARGETS);
function csv(s:string){const rows:string[][]=[];let r:string[]=[],v='',q=false;for(let i=0;i<s.length;i++){const c=s[i];if(i===0&&c==='\uFEFF')continue;if(q){if(c==='"'&&s[i+1]==='"'){v+='"';i++}else if(c==='"')q=false;else v+=c}else if(c==='"'){expect(v).toBe('');q=true}else if(c===','){r.push(v);v=''}else if(c==='\r'&&s[i+1]==='\n'){r.push(v);rows.push(r);r=[];v='';i++}else v+=c}expect(q).toBe(false);r.push(v);rows.push(r);return rows}
function tags(s:string,key:string){return [...s.matchAll(new RegExp('<[^>]+ '+key+'="[^"]+"[^>]*>','g'))].map(m=>m[0]);}
function attr(s:string,k:string){const m=s.match(new RegExp(' '+k+'="([^"]*)"'));return m?.[1]}
function polygonMap(s:string){const out=new Map<string,string>();for(const t of tags(s,'data-fixture-id')){if(!t.startsWith('<polygon ')||!attr(t,'data-fixture-kind'))continue;const id=attr(t,'data-fixture-id')!;expect(out.has(id)).toBe(false);out.set(id,t)}expect(out.size).toBe(34);return out;}
function coords(t:string){return attr(t,'points')!.trim().split(/\s+/).map(p=>p.split(',').map(Number)).map(p=>p.map(v=>Math.round(v*1e6)/1e6).join(',')).sort()}
type Pair=[string,string];function entities(s:string){const l=s.trimEnd().split(/\r?\n/);expect(l.length%2).toBe(0);const ee:Pair[][]=[];let cur:Pair[]=[];for(let i=0;i<l.length;i+=2){const k=l[i].trim(),v=l[i+1];if(k==='0'&&cur.length){ee.push(cur);cur=[]}cur.push([k,v])}if(cur.length)ee.push(cur);return ee}
function field(e:Pair[],k:string){return e.find(q=>q[0]===k)?.[1]}
function sourceId(e:Pair[]){
 const chunks=e.filter(p=>p[0]==='1000').map(p=>p[1]).filter(v=>v.startsWith('FIXTURE_ID UTF8HEX ')).map(v=>v.match(/^FIXTURE_ID UTF8HEX (\d+)\/(\d+) ([0-9a-f]+)$/i)!);
 if(!chunks.length)return e.filter(p=>p[0]==='1000').map(p=>p[1]).find(v=>v.startsWith('FIXTURE_ID='))?.slice(11)
 expect(chunks.every(Boolean)).toBe(true);chunks.sort((a,b)=>+a[1]-+b[1]);expect(chunks.length).toBe(+chunks[0][2]);return Buffer.from(chunks.map(x=>x[3]).join(''),'hex').toString('utf8')
}
function lineSig(e:Pair[]){expect(field(e,'0')).toBe('LINE');const f=(x:string,y:string)=>[Math.round(Number(field(e,x))*1000),Math.round(Number(field(e,y))*1000)].join(',');return [f('10','20'),f('11','21')].sort().join('|')}
function dxfPartition(s:string){const es=entities(s);const target=new Map<string,any>(),other:Pair[][]=[];let i=0;while(i<es.length){const e=es[i],id=sourceId(e);if(id&&targetSet.has(id)){expect(target.has(id)).toBe(false);const four=es.slice(i,i+4);expect(four).toHaveLength(4);expect(four.every(q=>field(q,'8')==='FIXTURE')).toBe(true);target.set(id,{lines:four.map(lineSig).sort(),metadata:e.filter(q=>q[0]==='1000'||q[0]==='1001')});i+=4}else{other.push(e);i++}}expect(target.size).toBe(6);return {target,other}}
test('CEIL1 N180 actual native parse and CAD readback only',async()=>{
 const root=realpathSync(process.cwd());expect(SOURCE_INVENTORY.files).toBe(1242);expect(SOURCE_INVENTORY.sha256).toBe('28c9463654056c085318c6dd892144c0e16e12dbfe476c752fe1d7b79c7dedc6');verifySource(root);
 const aPath=process.env.N180_BASE!,bPath=process.env.N180_VARIANT!;expect(realpathSync(aPath)).toBe(aPath);expect(realpathSync(bPath)).toBe(bPath);const ba=readFileSync(aPath),bb=readFileSync(bPath);expect(sha(ba)).toBe(AS);expect(sha(bb)).toBe(BS);
 const a=parseDocument(ba.toString('utf8')),b=parseDocument(bb.toString('utf8'));expect(a).not.toBeNull();expect(b).not.toBeNull();if(!a||!b)throw Error('parse');expect(a.fixtures).toHaveLength(34);expect(b.fixtures).toHaveLength(34);expect(b.openings).toHaveLength(4);expect(b.walls).toHaveLength(2);expect(b.ceilings).toHaveLength(1);expect(b.project.planningReference?.gaps).toHaveLength(4);
 const rev=structuredClone(b);for(const id of TARGETS){const f=rev.fixtures.find(x=>x.id===id)!;expect(f.rotation).toBe(180);f.rotation=0}
 expect(rev).toEqual(a);expect(planningReferenceStatus(b)).toBe('edited-layout');
 const aBefore=JSON.stringify(a),bBefore=JSON.stringify(b),levelId='level_ground';const ca=walkthroughSourceCanonicalV1(a),cb=walkthroughSourceCanonicalV1(b);expect(ca).not.toBeNull();expect(cb).not.toBeNull();expect(sha(ca!)).toBe(AC);expect(cb).not.toBe(ca);
 const aCsv=await fixturesCsvBlob(a,{levelId}).text(),bCsv=await fixturesCsvBlob(b,{levelId}).text();const x=csv(aCsv),y=csv(bCsv);expect(x).toHaveLength(35);expect(y).toHaveLength(35);expect(x[0]).toEqual(y[0]);expect(x[0][13]).toBe('回転(度)');
 let differences=0;for(let i=1;i<x.length;i++){expect(x[i][1]).toBe(y[i][1]);if(targetSet.has(x[i][1])){expect(x[i][13]).toBe('0');expect(y[i][13]).toBe('180');const rr=[...y[i]];rr[13]='0';expect(rr).toEqual(x[i]);differences++}else expect(y[i]).toEqual(x[i])}expect(differences).toBe(6);
 const az=await zonesCsvBlob(a,{levelId}).text(),bz=await zonesCsvBlob(b,{levelId}).text();expect(az).toBe(bz);
 const as=buildPlanSvg(a,{levelId}),bs=buildPlanSvg(b,{levelId});const am=polygonMap(as),bm=polygonMap(bs);
 for(const [id,v]of am){const z=bm.get(id)!;expect(z).toBeDefined();if(targetSet.has(id)){expect(coords(z)).toEqual(coords(v));const without=(x:string)=>x.replace(/ points="[^"]*"/,' points="FIXED_RECT"');expect(without(z)).toBe(without(v))}else expect(z).toBe(v)}
 for(const k of ['data-wall-id','data-opening-id','data-ceiling-id'])expect(tags(bs,k)).toEqual(tags(as,k));
 const ad=await dxfBlob(a,{levelId}).text(),bd=await dxfBlob(b,{levelId}).text(),ap=dxfPartition(ad),bp=dxfPartition(bd);
 for(const id of TARGETS)expect(bp.target.get(id)).toEqual(ap.target.get(id));expect(bp.other).toEqual(ap.other);
 expect(JSON.stringify(a)).toBe(aBefore);expect(JSON.stringify(b)).toBe(bBefore);expect(sha(readFileSync(aPath))).toBe(AS);expect(sha(readFileSync(bPath))).toBe(BS);verifySource(root);
 const out=resolve(process.env.N180_CAD_OUT!);expect(out.startsWith('/tmp/cafe-ceil1-n180-cad-')).toBe(true);expect(existsSync(out)).toBe(false);mkdirSync(out);
 const files={'A0.svg':as,'B.svg':bs,'A0.dxf':ad,'B.dxf':bd,'A0-fixtures.csv':aCsv,'B-fixtures.csv':bCsv,'zones.csv':az,'canonical-A0.json':ca!,'canonical-B.json':cb!};for(const [p,v]of Object.entries(files))writeFileSync(join(out,p),v,{flag:'wx'});
 writeFileSync(join(out,'receipt.json'),JSON.stringify({terminal:'CEIL1_N180_NATIVE_CAD_ORIENTATION_ONLY_PASS',originalSha:AS,variantSha:BS,canonicalA0:sha(ca!),canonicalB:sha(cb!),targets:TARGETS,fixtureCsvSixRotationCellsOnly:true,closedFootprintsAll34Exact:true,nonTargetSvgDxfAndWallsOpeningsCeilingExact:true,sourceUnchanged:true,files:Object.fromEntries(Object.entries(files).map(([k,v])=>[k,sha(v)])),rendererAdmission:false,videoAdmission:false},null,2)+'\n',{flag:'wx'});
},120000);

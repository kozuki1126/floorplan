import {test,expect} from 'vitest';
import {readFileSync,writeFileSync,mkdirSync,existsSync,realpathSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {verifySource,SOURCE_INVENTORY} from './contract.mjs';
import {parseDocument} from '../../src/lib/storage';
import {walkthroughSourceCanonicalV1} from '../../src/lib/walkthroughPlanV1';
import {buildPlanSvg} from '../../src/lib/planSvg';
import {buildWallElevationSvg} from '../../src/lib/wallElevationSvg';
import {dxfBlob,fixturesCsvBlob,zonesCsvBlob} from '../../src/lib/exporters';
import {zoneUsesExplicitFrontWallAuthorityV1} from '../../src/lib/zoneFrontWallAuthorityV1';
import {deriveExteriorShellOwnership} from '../../src/lib/exteriorShellOwnership';
import {analyzeRoomConnectivity} from '../../src/lib/roomConnectivity';
const A='/tmp/yoru-B1-authority.floorplan.json',B='/tmp/yoru-B1-C320Z-private.floorplan.json',P='/tmp/yoru-B1-cad-exact',Q='/tmp/yoru-B1-raw-independent.json';
const AS='c8e4ed06dac2d9359ba38334a6ed7566be57b48a7025e56abf874b447a6d6bd7',BS='5c2c65b3460bf744fcb75ca1079c71e564c68bc832960e2148cadee1feffb53c',PS='237d54c63158818614c9767bf647c257ad2f9a8967ea0ceede854819418c4ee6',QS='56d7e48de2d56553f91e46334a90ecaf749b74a0ea713717a2da914124b2c383';
const W='wall-fictional-ramen-yoru-b1-kitchen-front',O='opening-fictional-ramen-yoru-b1-kitchen-passage',Z='zone-fictional-ramen-yoru-kitchen',S='zone-fictional-ramen-yoru-service',levelId='level_ground';
const sha=(b:Uint8Array|string)=>createHash('sha256').update(b).digest('hex');const isStool=(id:string)=>/^fixture-fictional-ramen-yoru-stool[0-4]$/.test(id);
type Pair=[string,string];function entities(s:string){const l=s.trimEnd().split(/\r?\n/);expect(l.length%2).toBe(0);const ee:Pair[][]=[];let cur:Pair[]=[];for(let i=0;i<l.length;i+=2){const k=l[i].trim(),v=l[i+1];if(k==='0'&&cur.length){ee.push(cur);cur=[]}cur.push([k,v])}if(cur.length)ee.push(cur);return ee;}
const field=(e:Pair[],k:string)=>e.find(q=>q[0]===k)?.[1];
const tags=(s:string,k:string)=>[...s.matchAll(new RegExp('<[^>]+ '+k+'="[^"]+"[^>]*>','g'))].map(m=>m[0]);
const attr=(t:string,k:string)=>t.match(new RegExp(' '+k+'="([^"]+)"'))?.[1];
const pts=(t:string)=>attr(t,'points')!.split(' ').map(p=>p.split(',').map(Number));
const close=(a:number,b:number)=>expect(Math.abs(a-b)).toBeLessThan(1e-6);
function groupLines(ee:Pair[][],layer:string,key:string){
 const m=new Map<string,Pair[][]>();let id='';for(const e of ee.filter(e=>field(e,'8')===layer&&field(e,'0')==='LINE')){
  const chunks=e.filter(([k,v])=>k==='1000'&&v.startsWith(key+' UTF8HEX ')).map(([,v])=>v.match(new RegExp('^'+key+' UTF8HEX (\\d+)/(\\d+) ([0-9A-F]+)$')));if(chunks.length){expect(chunks.every(Boolean)).toBe(true);const parts=chunks.map((x,i)=>{expect(Number(x![1])).toBe(i+1);expect(Number(x![2])).toBe(chunks.length);expect(x![3].length%2).toBe(0);return x![3]});const hex=parts.join('');id=Buffer.from(hex,'hex').toString('utf8');expect(Buffer.from(id,'utf8').toString('hex').toUpperCase()).toBe(hex);expect(m.has(id)).toBe(false);m.set(id,[])}
  expect(id).not.toBe('');m.get(id)!.push(e);
 }for(const v of m.values())expect(v).toHaveLength(4);return m;
}
test('YORU C320Z actual canonical geometry CAD source only, no renderer',async()=>{
 const root=realpathSync(process.cwd());expect(SOURCE_INVENTORY).toMatchObject({files:1255,sha256:'f128aef2c3f0b6df2e03bab15e7899454b630177875e9ac5304a76b509d0d1eb'});verifySource(root);
 const ar=readFileSync(A),br=readFileSync(B),pr=readFileSync(join(P,'receipt.json')),qr=readFileSync(Q);expect(sha(ar)).toBe(AS);expect(sha(br)).toBe(BS);expect(sha(pr)).toBe(PS);expect(sha(qr)).toBe(QS);
 const prior=JSON.parse(pr.toString()),rawPrior=JSON.parse(qr.toString());expect(prior.terminal).toBe('YORU_B1_NATIVE_CAD_PASS_ONLY');expect(prior.candidateSha).toBe(AS);expect(rawPrior.rawSha[1]).toBe('8f75858bdbfe1bc4deebf58dc781d4f38b1b8b11e21a85008287283a35cffcd6');
 const a=parseDocument(ar.toString('utf8')),b=parseDocument(br.toString('utf8'));if(!a||!b)throw Error('native parser HOLD');
 const inverse=structuredClone(b);const stools=inverse.fixtures.filter(f=>isStool(f.id));expect(stools).toHaveLength(5);for(const f of stools){expect(f.y).toBe(5.82);f.y=5.5}
 const zone=inverse.zones.find(z=>z.id===S)!;expect(zone.depth).toBe(2.44);zone.depth=2.1;expect(inverse).toEqual(a);
 expect([a.ceilings.length,b.ceilings.length,a.fixtures.length,b.fixtures.length,a.assets.length,b.assets.length]).toEqual([0,0,24,24,12,12]);expect(b.project.planningReference?.gaps).toEqual(a.project.planningReference?.gaps);expect(b.project.planningReference?.gaps).toHaveLength(5);
 for(const d of [a,b]){
  const ownership=deriveExteriorShellOwnership({project:d.project,levelId,zones:d.zones,walls:d.walls,openings:d.openings});expect(ownership.exteriorAuthoredWallIds.has(W)).toBe(false);
  expect(zoneUsesExplicitFrontWallAuthorityV1(d.zones.find(z=>z.id===Z)!,d.walls.filter(w=>!ownership.exteriorAuthoredWallIds.has(w.id)),d.openings,d.levels[0].height)).toBe(true);
  expect(analyzeRoomConnectivity(d.zones,d.walls,d.openings).rooms.find(r=>r.zoneId===Z)).toMatchObject({reachable:true,openingIds:[O]});
 }
 const aa=JSON.stringify(a),bb=JSON.stringify(b),ca=walkthroughSourceCanonicalV1(a),cb=walkthroughSourceCanonicalV1(b);if(ca===null||cb===null)throw Error('canonical HOLD');expect(sha(ca)).toBe(prior.canonicalB);expect(cb).not.toBe(ca);
 const ac=await fixturesCsvBlob(a,{levelId}).text(),bc=await fixturesCsvBlob(b,{levelId}).text(),az=await zonesCsvBlob(a,{levelId}).text(),bz=await zonesCsvBlob(b,{levelId}).text();
 // Readback the reporting-only columns, preserve complete original line bytes other than declared values.
 let count=0;const ef=ac.split('\r\n').map(line=>{if(!line.includes('fixture-fictional-ramen-yoru-stool'))return line;count++;expect(line).toContain(',5.500,400,420,900,0,');expect(line).toContain(',5500,400,420');return line.replace(',5.500,400,420,900,0,',',5.820,400,420,900,0,').replace(',5500,400,420',',5820,400,420')}).join('\r\n');expect(count).toBe(5);expect(bc).toBe(ef);
 count=0;const ez=az.split('\r\n').map(line=>{if(!line.includes(S))return line;count++;expect(line).toContain(',3.700,2.100,7.770,8.4,');return line.replace(',3.700,2.100,7.770,8.4,',',3.700,2.440,9.028,9.8,')}).join('\r\n');expect(count).toBe(1);expect(bz).toBe(ez);
 const as=buildPlanSvg(a,{levelId}),bs=buildPlanSvg(b,{levelId});
 const allAf=tags(as,'data-fixture-id'),allBf=tags(bs,'data-fixture-id');expect(allAf).toHaveLength(26);expect(allBf).toHaveLength(26);const af=allAf.filter(t=>t.startsWith('<polygon')),bf=allBf.filter(t=>t.startsWith('<polygon'));expect(af).toHaveLength(24);expect(bf).toHaveLength(24);const other=allAf.filter(t=>!t.startsWith('<polygon'));expect(other).toHaveLength(2);expect(other.every(t=>t.includes('data-role="fixture-table-only-top"'))).toBe(true);expect(allBf.filter(t=>!t.startsWith('<polygon'))).toEqual(other);
 let svgScale=0;for(let i=0;i<af.length;i++){const x=af[i],y=bf[i],id=attr(x,'data-fixture-id')!;expect(attr(y,'data-fixture-id')).toBe(id);if(!isStool(id))expect(y).toBe(x);else {
  const p=pts(x),q=pts(y);expect(p.length).toBe(q.length);const scale=(Math.max(...p.map(v=>v[0]))-Math.min(...p.map(v=>v[0])))/.4;if(!svgScale)svgScale=scale;close(scale,svgScale);
  for(let k=0;k<p.length;k++){close(q[k][0],p[k][0]);close(q[k][1],p[k][1]+.32*scale)}
  expect(y.replace(/ points="[^"]+"/,' points="#"').replace('data-plan-y-min-mm="5820"','data-plan-y-min-mm="5500"')).toBe(x.replace(/ points="[^"]+"/,' points="#"'));
 }}
 const ap=tags(as,'data-print-zone-kind').filter(t=>t.startsWith('<polygon')),bp=tags(bs,'data-print-zone-kind').filter(t=>t.startsWith('<polygon'));expect(ap.length).toBe(bp.length);
 count=0;for(let i=0;i<ap.length;i++){const x=ap[i],y=bp[i];if(attr(x,'data-print-zone-kind')!=='service')expect(y).toBe(x);else{count++;const p=pts(x),q=pts(y),south=Math.max(...p.map(t=>t[1]));for(let k=0;k<p.length;k++){close(q[k][0],p[k][0]);close(q[k][1],p[k][1]+(Math.abs(p[k][1]-south)<1e-6?.34*svgScale:0))}expect(y.replace(/ points="[^"]+"/,' points="#"')).toBe(x.replace(/ points="[^"]+"/,' points="#"'))}}
 expect(count).toBe(1);
 expect(tags(bs,'data-wall-id')).toEqual(tags(as,'data-wall-id'));expect(tags(bs,'data-opening-id')).toEqual(tags(as,'data-opening-id'));
 const elevation=buildWallElevationSvg(b,W,1);expect(elevation).toBe(buildWallElevationSvg(a,W,1));
 const ad=await dxfBlob(a,{levelId}).text(),bd=await dxfBlob(b,{levelId}).text(),ae=entities(ad),be=entities(bd);
 const fx0=groupLines(ae,'FIXTURE','FIXTURE_ID'),fx1=groupLines(be,'FIXTURE','FIXTURE_ID');expect(fx0.size).toBe(24);expect([...fx1.keys()]).toEqual([...fx0.keys()]);
 for(const [id,es]of fx0){const want=isStool(id)?es.map(e=>e.map(([k,v])=>[k,['20','21'].includes(k)?(Number(v)-.32).toFixed(3):v==='PLAN_Y_MIN_MM=5500'?'PLAN_Y_MIN_MM=5820':v])):es;expect(fx1.get(id)).toEqual(want)}
 const z0=groupLines(ae,'ZONE','ZONE_ID'),z1=groupLines(be,'ZONE','ZONE_ID');expect(z0.size).toBe(5);expect([...z1.keys()]).toEqual([...z0.keys()]);
 for(const [id,es]of z0){const want=id===S?es.map(e=>e.map(([k,v])=>[k,['20','21'].includes(k)&&v==='5.600'?'5.260':v])):es;expect(z1.get(id)).toEqual(want)}
 const geo=/^(SHELL|SHELL_VOID|WALL_.*|OPENING_.*|OBSTACLE|CEILING|VERTICAL_.*|FACADE(?:_.*)?|DIMENSION)$/;
 expect(be.filter(e=>geo.test(field(e,'8')??''))).toEqual(ae.filter(e=>geo.test(field(e,'8')??'')));
 const zoneMeta=(ee:Pair[][])=>ee.flatMap(e=>e.filter(([k,v])=>k==='999'&&v.startsWith('ZONE_META_V1 ')));expect(zoneMeta(be)).toEqual(zoneMeta(ae));
 // Annotation reflow is an explicit separate visual review, not an unchanged assertion.
 const aText=ae.filter(e=>field(e,'0')==='TEXT'&&field(e,'8')==='TEXT'),bText=be.filter(e=>field(e,'0')==='TEXT'&&field(e,'8')==='TEXT');
 expect(bText.every(e=>Number.isFinite(Number(field(e,'10')))&&Number.isFinite(Number(field(e,'20'))))).toBe(true);expect(bText.some(e=>field(e,'1')?.includes('service 9.0m2'))).toBe(true);
 expect(JSON.stringify(a)).toBe(aa);expect(JSON.stringify(b)).toBe(bb);expect(sha(readFileSync(A))).toBe(AS);expect(sha(readFileSync(B))).toBe(BS);verifySource(root);
 const baseline={'canonical-B.json':ca,'B.svg':as,'B.dxf':ad,'B-wall-elevation.svg':elevation,'fixtures.csv':ac,'zones.csv':az};
 for(const [name,body]of Object.entries(baseline)){expect(sha(body)).toBe(prior.files[name]);expect(sha(readFileSync(join(P,name)))).toBe(prior.files[name])}
 const out=process.env.YORU_C320Z_CAD_OUT!;expect(out).toBe('/tmp/yoru-C320Z-cad-exact');expect(existsSync(out)).toBe(false);mkdirSync(out);
 const files={'canonical-A0.json':ca,'canonical-B.json':cb,'A0.svg':as,'B.svg':bs,'A0.dxf':ad,'B.dxf':bd,'B-wall-elevation.svg':elevation,'A0-fixtures.csv':ac,'B-fixtures.csv':bc,'A0-zones.csv':az,'B-zones.csv':bz};
 for(const [k,v]of Object.entries(files))writeFileSync(join(out,k),v,{flag:'wx'});
 writeFileSync(join(out,'receipt.json'),JSON.stringify({terminal:'YORU_C320Z_NATIVE_CAD_PASS_ONLY',originalSha:AS,candidateSha:BS,canonicalA0:sha(ca),canonicalB:sha(cb),priorB1CadSha:PS,priorB1RawReceiptSha:QS,sourceInventory:SOURCE_INVENTORY,fixtureRowsExactExceptFiveY:true,zoneCsvExactExceptServiceDepthAreaRatio:true,sourceUnchanged:true,fixtureDxfGroups:24,zoneDxfGroups:5,svgScale,annotationReflow:{A0:aText.map(e=>field(e,'1')),B:bText.map(e=>field(e,'1')),visualReviewPending:true},ceilingCount:0,rendererAdmission:false,files:Object.fromEntries(Object.entries(files).map(([k,v])=>[k,sha(v)]))},null,2)+'\n',{flag:'wx'});
},120000);

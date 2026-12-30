import {expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {renderToStaticMarkup} from 'react-dom/server';
import type {FloorplanDocument,Fixture} from '../types';
import {directionalApplianceAdvisoryV3,type DirectionalApplianceAdvisoryContext} from '../lib/directionalApplianceAdvisoryV3';
import {directionalApplianceAdvisoryV4} from '../lib/directionalApplianceAdvisoryV4';
import {DirectionalApplianceAdvisoryDisclosureV3} from './DirectionalApplianceAdvisoryDisclosureV3';
import {DirectionalApplianceAdvisoryDisclosureV4} from './DirectionalApplianceAdvisoryDisclosureV4';

const sources={
 eastA:['/tmp/cafe-asset-lane/east34.floorplan.json','a856a80286ba934b400e27ede5b79500e3bd47138ad254de30087543d8f7e11c'],
 eastB:['/tmp/bs2-east34-b2-native-worker-actual-v1/output/east34-B-native.json','4ee6a940b6ac67c9ec916eff6241a6e1f4c877892be8cdd027873327db188add'],
 yoruA:['/tmp/yoru-hierarchy-private-v1-compact1470-actual/ordinary-native.json','e85f66ab7ce5a68e66d261b12add0f8e51218c124f46802ed3e9bf2cdfc871f1'],
 yoruB:['/tmp/bs2-yoru-native-worker-actual-v1/output/yoru-B-native.json','d01e6b9a3580c3f9cca97c5c1cfc0f3e6f07bbd4f2373682a61121a7269b95dc'],
 hibikiA:['/tmp/hibiki-h1-private-export-v1-1490-actual/ordinary-native.json','4f75a0c03c8c32809a973ccb5f258bdc26f847709778c1661032c82e2081839c'],
 hibikiB:['/tmp/sar350tvc-hibiki-b2-native-worker-actual-v1/output/hibiki-B-native.json','505e0d131affad65c38056d081c84d64799442edd479c6aed32bd8d9348544ca'],
 localA:['/tmp/floorpoint-coverage-localmart-native.json','29fd6955f3e94f915dd76383e03dd050028fd39de8c7d4cbf42217c5e850b4e7'],
 localB:['/tmp/mrs060-oriented-sample-candidate-v1/local-mart-mrs060-orientation-v1.floorplan.json','dd0b32982843184192959b3c9f47eb2148e06a387ee54ec5d02bcdc53bedaa6d'],
 mugiA:['/tmp/mugi-flow/current30.floorplan.json','fbc1456089b1e93a2f6d0e686b2786abb4cb2ca394bd461a0540d9433307845b'],
 mugiB:['/tmp/hr120bt-mugi-native-worker-actual-v1/output/mugi-B-native.json','5505e1c16bf0edde73fce80f63c37664fa033d644b1f292ca3a15c2d44d60846']
} as const;
function load(k:keyof typeof sources){
 const [p,h]=sources[k],raw=readFileSync(p);expect(createHash('sha256').update(raw).digest('hex')).toBe(h);const d=JSON.parse(raw.toString()) as FloorplanDocument;
 const c:DirectionalApplianceAdvisoryContext={project:d.project,levelId:'level_ground',levels:d.levels,fixtures:d.fixtures,fixtureTypes:d.fixtureTypes,assets:d.assets,walls:d.walls,obstacles:d.obstacles,verticalConnections:d.verticalConnections};return c;
}
const id=(c:DirectionalApplianceAdvisoryContext,model:string)=>{const fs=c.fixtures.filter(f=>f.model===model);expect(fs).toHaveLength(1);return fs[0]!.id};
function get(c:DirectionalApplianceAdvisoryContext,id:string){
 const before=JSON.stringify(c),r=directionalApplianceAdvisoryV4(c,id);expect(JSON.stringify(c)).toBe(before);
 if(r.status!=='authored-review'&&r.status!=='authored-no-positive-overlap')throw Error(r.status);
 expect(r).toMatchObject({manufacturerFrontMinimumMm:null,manufacturerOpeningEnvelopeMm:null,manufacturerAirflowFrontMm:null,authoredReference:{frontMm:900,sideMm:100},physicalApproved:false,routeApproved:false,airflowApproved:false,automaticRotation:false});
 return r;
}
for(const [a,b] of [['eastA','eastB'],['yoruA','yoruB']] as const)it(a+' source vs actual BS2 candidate, dedicated handwash remains unresolved',()=>{
 for(const arm of [a,b]){const c=load(arm),r=get(c,id(c,'BS2-126N')),w=get(c,id(c,'BSHD-064H'));
 expect(r.frontDirection).toBe(arm===a?'-Y':'+Y');
 if(arm===a)expect(r.hits).toContainEqual(expect.objectContaining({region:'authored-front',kind:'floor-boundary',overlapAreaMm2:780000}));else expect(r.hits).toEqual([]);
 expect(w.frontDirection).toBe('-Y');expect(w.hits).toContainEqual(expect.objectContaining({region:'authored-front',kind:'floor-boundary',overlapAreaMm2:390000}));}
});
it('HIBIKI separate SAR A0→actual B3 candidates clear author bands only; BS2 still unresolved',()=>{
 for(const k of ['hibikiA','hibikiB'] as const){const c=load(k),sar=c.fixtures.filter(f=>f.model==='SAR-350TVC');expect(sar).toHaveLength(2);
  for(const f of sar){const r=get(c,f.id);expect(r.frontDirection).toBe(k==='hibikiA'?'+X':'-X');if(k==='hibikiA'){expect(r.hits).toContainEqual(expect.objectContaining({region:'authored-front',kind:'floor-boundary',overlapAreaMm2:400500}));expect(r.flags.wall).toBe(true)}else expect(r.hits).toEqual([])}
  const s=get(c,id(c,'BS2-126N'));expect(s.hits).toContainEqual(expect.objectContaining({region:'authored-front',kind:'floor-boundary',overlapAreaMm2:660000}));expect(s.flags.wall).toBe(true);}
});
it('LOCAL six SAR south-facing side-hint overlaps persist in both original and unrelated MRS candidate',()=>{
 for(const k of ['localA','localB'] as const){const c=load(k),sar=c.fixtures.filter(f=>f.model==='SAR-350TVC').sort((a,b)=>a.x-b.x);expect(sar).toHaveLength(6);
  for(const [i,f] of sar.entries()){const r=get(c,f.id);expect(r.frontDirection).toBe('+Y');expect(r.flags).toMatchObject({closed:false,authoredFront:false,authoredSide:true});expect(r.hits).toHaveLength(i===0||i===5?1:2);expect(r.hits.every(h=>h.region.startsWith('authored-side')&&h.kind==='other-floor-fixture'&&h.overlapAreaMm2===48000)).toBe(true);}
 }
});
it('MUGI BS2 north-facing author front unresolved despite separate HR candidate',()=>{
 for(const k of ['mugiA','mugiB'] as const){const c=load(k),r=get(c,id(c,'BS2-126N'));expect(r.frontDirection).toBe('-Y');expect(r.hits).toContainEqual(expect.objectContaining({region:'authored-front',kind:'floor-boundary',overlapAreaMm2:660000}));expect(r.flags.wall).toBe(true)}
});
it('strict identity or missing author values HOLD, valid actual inputs not assumed as manufacturer minimum',()=>{
 const c=load('eastA'),key=id(c,'BS2-126N'),f=c.fixtures.find(q=>q.id===key)!,t=c.fixtureTypes.find(q=>q.id===f.fixtureTypeId)!;
 for(const patch of [{assetPresetId:undefined},{width:1.201},{rotation:45},{sourceUrl:undefined},{placementMode:'surface'},{model:'unknown'}] as Partial<Fixture>[]){
  const r=directionalApplianceAdvisoryV4({...c,fixtures:c.fixtures.map(q=>q.id===key?{...q,...patch}:q)},key);expect(r.status).toBe('authored-not-assessed');expect(r).not.toHaveProperty('manufacturerFrontMinimumMm');
 }
 const bad={...c,fixtureTypes:c.fixtureTypes.map(q=>q.id===t.id?{...q,frontClearance:NaN}:q)};expect(directionalApplianceAdvisoryV4(bad,key).status).toBe('authored-not-assessed');
 const changed={...c,fixtureTypes:c.fixtureTypes.map(q=>q.id===t.id?{...q,frontClearance:.7,sideClearance:.05}:q)};const r=directionalApplianceAdvisoryV4(changed,key);expect(r).toMatchObject({authoredReference:{frontMm:700,sideMm:50},manufacturerFrontMinimumMm:null});
 expect(directionalApplianceAdvisoryV4({...c,assets:c.assets.filter(a=>a.id!==t.assetModelId)},key).status).toBe('authored-not-assessed');
});
it('exact V3 old results and SSR preserved for JWE, RT120, HR120, MRS, unrelated fixture',()=>{
 for(const [k,model] of [['eastA','JWE-400TUC'],['eastA','RT-120MNCG-ML'],['hibikiA','HR-120BT'],['hibikiA','MRS-060FWSR2-15']] as const){
  const c=load(k),f=id(c,model),a=directionalApplianceAdvisoryV3(c,f),b=directionalApplianceAdvisoryV4(c,f);expect(b).toEqual(a);
  expect(renderToStaticMarkup(<DirectionalApplianceAdvisoryDisclosureV4 result={b}/>)).toBe(renderToStaticMarkup(<DirectionalApplianceAdvisoryDisclosureV3 result={a}/>));
 }
 const c=load('eastA'),chair=c.fixtures.find(q=>q.kind==='chair')!;expect(directionalApplianceAdvisoryV4(c,chair.id)).toEqual(directionalApplianceAdvisoryV3(c,chair.id));
});
it('collapsed warning shows actual side/front concern; handwash only routes to dedicated utility reference',()=>{
 const c=load('localA'),sar=c.fixtures.find(q=>q.model==='SAR-350TVC')!,r=get(c,sar.id);
 const html=renderToStaticMarkup(<DirectionalApplianceAdvisoryDisclosureV4 result={r}/>);expect(html).toContain('側面入力帯');expect(html).toContain('メーカー・法令値ではありません');expect(html).toContain('施工・安全未確認');expect(html).toContain('メーカー前方最小値');expect(html).toContain('前面開放');
 const east=load('eastB'),w=get(east,id(east,'BSHD-064H')),hw=renderToStaticMarkup(<DirectionalApplianceAdvisoryDisclosureV4 result={w}/>);expect(hw).toContain('前面入力帯');expect(hw).toContain('専用手洗い器・給排水参考');expect(hw).not.toContain('25A');expect(hw).not.toContain('50A');expect(hw).not.toContain('回転する');
});

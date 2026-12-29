import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {parseDocument} from './storage';
import {captureCanonicalDocument} from './a3RecoveryCanonicalSource';
import {inspectGenericOpeningReferenceSourceV1,buildGenericOpeningDetailReferenceV1} from './genericOpeningDetailReferenceV1';
const load=(name:string)=>{
 const raw=readFileSync('assets/samples/fictional-projects/'+name+'.floorplan.json','utf8');
 const doc=parseDocument(raw);if(!doc)throw Error('fixture parse');
 return {raw,doc,level:doc.levels[0]!.id};
};
describe('generic authored opening reference, independent opt-in only',()=>{
 it('retains ATELIER four explicit source IDs and nominal row semantics',()=>{
  const {raw,doc,level}=load('atelier-facility'),before=captureCanonicalDocument(doc);
  const r=inspectGenericOpeningReferenceSourceV1(doc,level);expect(r.ok).toBe(true);if(!r.ok)throw Error(r.issue);
  expect(r.rows.map(x=>x.mark)).toEqual(['D01','P01','W01','W02']);
  expect(r.rows.map(x=>x.openingId)).toEqual(doc.openings.map(x=>x.id));
  expect(r.rows.map(x=>[x.widthMm,x.heightMm,x.offsetMm,x.sillMm])).toEqual([['1100','2100','1650','0'],['2400','2250','4200','0'],['2400','2050','1500','200'],['2400','2050','6900','200']]);
  expect(r.rows.map(x=>x.sourceLeafCount)).toEqual([1,1,1,1]);
  expect(r.rows.map(x=>x.symbolLeafCount)).toEqual([1,0,0,0]);
  expect(r.rows.every(x=>x.sourceOpensToward===null)).toBe(true);
  expect(JSON.parse(raw).openings.every((x:Record<string,unknown>)=>!Object.hasOwn(x,'opensToward'))).toBe(true);
  expect(r.placements).toHaveLength(4);expect(r.placements.every(x=>x.otherClearance>=4&&x.targetAfter6Clearance>=2&&x.cardClearance>=4)).toBe(true);
  expect(captureCanonicalDocument(doc)).toEqual(before);
 });
 it('retains six MUGI authored opening roles incl P01, original reference is separate',()=>{
  const {doc,level}=load('mugi-xfx-off');const r=inspectGenericOpeningReferenceSourceV1(doc,level);expect(r.ok).toBe(true);if(!r.ok)throw Error(r.issue);
  expect(r.rows.map(x=>x.mark)).toEqual(['D01','W01','W02','D02','W03','P01']);
  expect(r.rows.map(x=>x.symbolLeafCount)).toEqual([2,0,0,2,0,0]);
  expect(r.rows.map(x=>x.sourceLeafCount)).toEqual([2,1,1,2,1,1]);
  expect(r.placements).toHaveLength(6);
 });
 it('holds a seven-row source rather than truncating or shrinking',()=>{
  const {doc,level}=load('hibiki-original');
  expect(inspectGenericOpeningReferenceSourceV1(doc,level)).toMatchObject({ok:false,issue:'source-scope-hold',referenceSheetComplete:false});
 });
 it('rejects source clamp, missing host, duplicate source ID and overlapping gap',()=>{
  const {doc,level}=load('atelier-facility');
  const clone=()=>structuredClone(doc);
  const bad=clone();bad.openings[0]!.offset=999;expect(inspectGenericOpeningReferenceSourceV1(bad,level).ok).toBe(false);
  const host=clone();host.openings[0]!.hostWallId='missing';expect(inspectGenericOpeningReferenceSourceV1(host,level)).toMatchObject({ok:false,issue:'registered-host-hold'});
  const duplicate=clone();duplicate.openings[1]!.id=duplicate.openings[0]!.id;expect(inspectGenericOpeningReferenceSourceV1(duplicate,level)).toMatchObject({ok:false,issue:'source-scope-hold'});
  const overlap=clone();overlap.openings[2]!.offset=overlap.openings[1]!.offset;expect(inspectGenericOpeningReferenceSourceV1(overlap,level)).toMatchObject({ok:false,issue:'wall-cut-merge-hold'});
 });
 it('retains exact decimal dimensions, no integer metadata substitution',()=>{
  const {doc,level}=load('atelier-facility');doc.openings[0]!.width=1.1001;doc.openings[0]!.offset=1.6502;
  const r=inspectGenericOpeningReferenceSourceV1(doc,level);expect(r.ok).toBe(true);if(!r.ok)throw Error(r.issue);
  expect(r.rows[0]).toMatchObject({widthMm:'1100.1',offsetMm:'1650.2'});
 });
 it('unknown legacy swing direction and leaf remain unknown, not drawn as real leaf',()=>{
  const {doc,level}=load('atelier-facility');const o=doc.openings[0]!;o.operation='swing-in';delete o.leafCount;delete o.opensToward;
  const r=inspectGenericOpeningReferenceSourceV1(doc,level);expect(r.ok).toBe(true);if(!r.ok)throw Error(r.issue);
  expect(r.rows[0]).toMatchObject({sourceLeafCount:null,sourceOpensToward:null,symbolLeafCount:1});
  expect(r.rows[0]!.lines.join(' ')).toContain('方向未確認');
  expect(r.rows[0]!.lines.join(' ')).toContain('枚数未確認');
  expect(r.primitives.filter(x=>x.owner===o.id).every(x=>x.role.startsWith('opening-jamb'))).toBe(true);
 });
 it('deterministic standalone result, not ordinary pair, no source writes or partial artifacts',async()=>{
  const {doc,level}=load('atelier-facility'),before=captureCanonicalDocument(doc);
  const a=await buildGenericOpeningDetailReferenceV1(doc,level),b=await buildGenericOpeningDetailReferenceV1(doc,level);
  expect(a.ok).toBe(true);if(!a.ok||!b.ok)throw Error('source output HOLD');
  expect(a).toEqual(b);expect(a.manifest).toMatchObject({primaryPlanRendered:false,drawingSetComplete:false,physicalAdmission:false,jisCertification:false});
  expect(a.svg.match(/data-opening-detail-row=/g)).toHaveLength(4);expect(a.svg).toContain('施工・申請用途不可');
  expect(captureCanonicalDocument(doc)).toEqual(before);
  doc.openings[0]!.hostWallId='missing';const hold=await buildGenericOpeningDetailReferenceV1(doc,level);expect(hold.ok).toBe(false);expect('svg'in hold).toBe(false);
 });
});

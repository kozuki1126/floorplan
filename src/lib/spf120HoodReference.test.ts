import {describe,it,expect} from 'vitest';
import {SPF120_REFERENCE,SPF120_REFERENCE_SHAPES,SPF120_DRAWING_SELECTION,buildSpf120ReferenceDrawing} from './spf120HoodReference';
import {parseSvg} from './svgCanvasRenderer';

const rows=(raw:string)=>{
 const lines=raw.trimEnd().split('\r\n'),out:Array<{kind:string,attrs:Map<string,string>,xdata:string[]}>=[];let active=false,r:typeof out[number]|null=null;
 for(let i=0;i+1<lines.length;i+=2){const k=lines[i]!,v=lines[i+1]!;
  if(k==='2'&&v==='ENTITIES'){active=true;continue;}if(!active)continue;
  if(k==='0'){if(r)out.push(r);if(v==='ENDSEC')break;r={kind:v,attrs:new Map(),xdata:[]};}
  else if(r){if(k==='1000')r.xdata.push(v);else if(!r.attrs.has(k))r.attrs.set(k,v);}
 }return out;
};
const value=(q:ReturnType<typeof rows>[number],k:string)=>q.xdata.find(v=>v.startsWith(k+'='))?.slice(k.length+1);
describe('SPF-120 unregistered body drawing, not mounted equipment',()=>{
 it('source variant and historical raw geometry exact; no consent or demand fulfillment',()=>{
  expect(SPF120_REFERENCE.nominalMm).toEqual({width:1200,depth:700,height:850});
  expect(SPF120_REFERENCE.alternateMm).toEqual({width:1200,depth:850,height:700});
  expect(SPF120_REFERENCE.geometry.map(g=>[g.triangles,g.draws,g.materials])).toEqual([[224,3,3],[224,3,3],[140,3,3]]);
  expect(SPF120_REFERENCE.sheetThicknessMm).toBe(1);expect(SPF120_REFERENCE.frontApronMm).toBe(300);expect(SPF120_REFERENCE.rearLowerHorizontalMm).toBe(300);
  expect(SPF120_REFERENCE.roofState).toBe('unmachined-closed-no-duct-opening');expect(SPF120_REFERENCE.operationalAirflowM3h).toBeNull();expect(SPF120_REFERENCE.mountBottomFlMm).toBeNull();expect(SPF120_REFERENCE.mountHost).toBeNull();expect(SPF120_REFERENCE.demandFulfilled).toBe(false);expect(SPF120_REFERENCE.referenceState).toBe('unregistered-reference');
  expect(SPF120_REFERENCE.nativeGate).toBe('unregistered-not-attempted');expect(SPF120_REFERENCE.visualGate).toBe('studio-reference-only-hold');
  expect(SPF120_REFERENCE.catalogueFlowIsPerformanceCertification).toBe(false);
 });
 it('explicit original id/revision/variant only; alternate and general-return grille never alias',()=>{
  for(const x of [{...SPF120_DRAWING_SELECTION,id:'kyoritsu-gvfr200x200-face216-depth74-reference'},{...SPF120_DRAWING_SELECTION,variant:'D850-H700'},{...SPF120_DRAWING_SELECTION,revision:'0.2.0'}])expect(buildSpf120ReferenceDrawing(x)).toEqual({ok:false,issue:'reference-not-exact'});
 });
 it('A3 1:10 source envelope, estimated side separately, unmachined top not installed or drilled',()=>{
  const r=buildSpf120ReferenceDrawing(SPF120_DRAWING_SELECTION);if(!r.ok)throw Error(r.issue);
  const svg=parseSvg(r.svg);expect(svg.attributes).toMatchObject({width:'420mm',height:'297mm','data-scale-denominator':'10','data-scope':'reference-only-not-construction'});
  const nodes=svg.children.filter(n=>n.name==='polygon');expect(nodes).toHaveLength(5);
  const bounds=(v:string,role:string)=>{const p=nodes.find(n=>n.attributes['data-view']===v&&n.attributes['data-role']===role)!;const pairs=p.attributes.points!.split(' ').map(q=>q.split(',').map(Number));const xs=pairs.map(q=>q[0]!),ys=pairs.map(q=>q[1]!);return [(Math.max(...xs)-Math.min(...xs))*10,(Math.max(...ys)-Math.min(...ys))*10];};
  expect(bounds('front','source-envelope')).toEqual([1200,850]);expect(bounds('front','source-front-apron')).toEqual([1200,300]);expect(bounds('side','source-envelope')).toEqual([700,850]);expect(bounds('side','estimated-side-profile')).toEqual([700,850]);expect(bounds('top','unmachined-top-outline')).toEqual([1200,700]);
  expect(SPF120_REFERENCE_SHAPES.find(x=>x.role==='estimated-side-profile')?.points).toEqual([[0,550],[0,850],[700,850],[700,0],[400,0]]);
  expect(r.svg).toContain('BL-026 厨房排気・給気要求は未充足');expect(r.svg).toContain('上板未加工・ダクト穴なし');expect(r.svg).toContain('設置FL、取付方式、固定・加工未確認');
 });
 it('independent R12 equipment-model mm, exact unit geometry, estimate layer, no placed entities',()=>{
  const r=buildSpf120ReferenceDrawing(SPF120_DRAWING_SELECTION);if(!r.ok)throw Error(r.issue);
  expect(r.dxf).toContain('AC1009');expect(r.dxf).toContain('FLOORPLAN_SPF');expect(r.dxf).toContain('$INSUNITS\r\n70\r\n4');
  const all=rows(r.dxf),lines=all.filter(x=>x.kind==='LINE');expect(lines).toHaveLength(21);
  expect(all.every(x=>value(x,'MODEL_UNIT')==='MM'&&value(x,'MODEL_SCALE')==='1:1'&&value(x,'MOUNT_FL')==='UNKNOWN'&&value(x,'DEMAND_FULFILLED')==='FALSE')).toBe(true);
  const side=lines.filter(x=>value(x,'ROLE')==='estimated-side-profile');expect(side).toHaveLength(5);expect(side.every(x=>x.attrs.get('8')==='SPF_ESTIMATE')).toBe(true);
  for(const [v,role,w,h] of [['front','source-envelope',1200,850],['side','source-envelope',700,850],['top','unmachined-top-outline',1200,700]] as const){
   const ls=lines.filter(q=>value(q,'VIEW')===v&&value(q,'ROLE')===role),xs=ls.flatMap(x=>[Number(x.attrs.get('10')),Number(x.attrs.get('11'))]),ys=ls.flatMap(x=>[Number(x.attrs.get('20')),Number(x.attrs.get('21'))]);expect(ls).toHaveLength(4);expect(Math.max(...xs)-Math.min(...xs)).toBe(w);expect(Math.max(...ys)-Math.min(...ys)).toBe(h);
  }
  expect(all.every(x=>x.kind==='LINE'||x.kind==='TEXT')).toBe(true);expect(r.dxf).not.toContain('FIXTURE_ID=');expect(r.dxf).not.toContain('PROJECT_ID=');
 });
});

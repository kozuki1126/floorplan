import type {Level,TenantFrontageElementV1} from '../types';
import {sanitizeTenantContextV1} from './tenantContextV1';
import {inspectTenantFrontageLayoutsV1} from './tenantFrontageLayoutsV1';
import type {TenantElevationDownloadInput} from './tenantFrontageElevationDownload';

/** Independent zero-thickness conceptual elevation; DXF model space 1 unit=1m.
 * Coordinates are the canonical common-side view station and local FL, not
 * world-plan XY, paper coordinates, a scaled SVG, or an installed assembly. */
export const TENANT_ELEVATION_DXF_PROFILE='tenant-frontage-concept-elevation-r12-m-v1';
export const TENANT_ELEVATION_DXF_APP='FLOORPLAN_TE';
type Issue='invalid-selection'|'invalid-context'|'invalid-collection'|'selected-layout-hold'|'unknown-height'|'canonical-mismatch'|'active-level-hold';
export type TenantElevationDxfResult={ok:false;issue:Issue;reason?:string}|{ok:true;dxf:string;profile:typeof TENANT_ELEVATION_DXF_PROFILE;edgeId:string;layoutId:string;omittedUnknownCount:number;reviewIssues:readonly string[];filename:string};
const fail=(issue:Issue,reason?:string):TenantElevationDxfResult=>({ok:false,issue,...(reason?{reason}:{})});
const layers=[
 ['0',7,'CONTINUOUS'],['TE_REFERENCE',8,'DASHED'],['TE_OPAQUE',7,'CONTINUOUS'],['TE_GLASS',4,'CONTINUOUS'],
 ['TE_ENTRANCE_NEGATIVE',3,'DASHED'],['TE_SIGN_OVERLAY',2,'CONTINUOUS'],['TE_SHUTTER_CLOSED',6,'CONTINUOUS'],['TE_NOTES',7,'CONTINUOUS'],
] as const;
const role=(e:TenantFrontageElementV1)=>e.kind==='panel'?(e.panelKind==='glass'?'TE_GLASS':'TE_OPAQUE'):e.kind==='entrance'?'TE_ENTRANCE_NEGATIVE':e.kind==='sign'?'TE_SIGN_OVERLAY':e.kind==='security-shutter'?'TE_SHUTTER_CLOSED':'TE_NOTES';
const finite=(...v:number[])=>v.every(Number.isFinite);
/** 12 decimal places in metres (sub-nanometre serialization bound).
 * Authored original IEEE round-trip station/FL numbers are also XDATA, never
 * inferred from a displayed rounded label or a reconstructed project edge. */
const coord=(m:number)=>{if(!Number.isFinite(m))throw Error('nonfinite coordinate');const s=m.toFixed(12).replace(/\.?0+$/,'');return s===''||s==='-0'?'0':s;};
const utf8hex=(value:unknown)=>Array.from(new TextEncoder().encode(JSON.stringify(value)),v=>v.toString(16).padStart(2,'0')).join('').toUpperCase();
const safeName=(s:string)=>encodeURIComponent(s).replace(/%/g,'_').slice(0,56);
/** XDATA 1000 values ASCII and <=255 bytes, including complete UTF-8 JSON.
 * R12 may omit INSUNITS when a CAD engine resaves; UNIT=M is durable APPID
 * XDATA. DXF TEXT deliberately ASCII; Japanese is losslessly metadata only. */
export function buildTenantFrontageElevationDxf(rawContext:unknown,levels:readonly Pick<Level,'id'|'height'|'elevation'>[],rawLayouts:unknown,edgeId:string):TenantElevationDxfResult{
 if(typeof edgeId!=='string'||!edgeId)return fail('invalid-selection');
 const context=sanitizeTenantContextV1(rawContext);if(!context)return fail('invalid-context');
 const inspection=inspectTenantFrontageLayoutsV1(rawLayouts,context,levels);if(!inspection.ok)return fail('invalid-collection',inspection.issue);
 const selected=inspection.rows.find(r=>r.layout.edgeId===edgeId);
 if(!selected||selected.state!=='concept-valid')return fail('selected-layout-hold',selected?.state==='hold'?(selected.frameIssue??selected.layoutIssue??selected.issue):'no-authored-layout');
 const {frame,layout,elements,reviewIssues}=selected.master;
 if(frame.owner!=='tenant'&&frame.owner!=='shared')return fail('canonical-mismatch');
 if(layout.heightMm===null)return fail('unknown-height','frontage-height-unknown');
 const width=frame.lengthMmExact,height=layout.heightMm,fl0=frame.levelElevationM*1000;
 const edge=context.edges.find(e=>e.id===edgeId);
 if(!edge||!finite(width,height,fl0)||width<=0||height<=0)return fail('canonical-mismatch');
 const buffer:string[]=[];
 const push=(...v:(string|number)[])=>{for(const x of v){const s=String(x);if(!/^[\x20-\x7e]*$/.test(s))throw Error('non-ascii DXF field');buffer.push(s);}};
 const base={PROFILE:TENANT_ELEVATION_DXF_PROFILE,UNIT:'M',SCOPE:'CONCEPT_ONLY_NOT_APPROVED_NOT_CONSTRUCTION',LAYOUT_ID:layout.id,EDGE_ID:edgeId,LEVEL_ID:frame.levelId,OWNER:frame.owner,VIEW_X:'COMMON_SIDE_LEFT_TO_RIGHT',VIEW_Y:'FL_LOCAL_UP',VIEW_REVERSED:String(frame.viewReversed),FL0_BUILDING_MM:String(fl0),WIDTH_MM_EXACT:String(width),HEIGHT_MM_EXACT:String(height)};
 const xd=(fields:Record<string,string>,payload?:unknown)=>{
  push(1001,TENANT_ELEVATION_DXF_APP);
  Object.entries({...base,...fields}).forEach(([k,v])=>{if(k.length+v.length+1>255)throw Error('XDATA field length');push(1000,k+'='+v);});
  if(payload!==undefined){
   const parts=utf8hex(payload).match(/.{1,192}/g)??[];
   if(parts.length>64)throw Error('XDATA payload bound');
   parts.forEach((part,i)=>push(1000,'UTF8HEX_JSON_'+(i+1)+'/'+parts.length+'='+part));
  }
 };
 const line=(layer:string,x:number,y:number,x2:number,y2:number,fields:Record<string,string>,payload?:unknown)=>{
  if(!finite(x,y,x2,y2)||(coord(x)===coord(x2)&&coord(y)===coord(y2)))throw Error('collapsed entity');
  push(0,'LINE',8,layer,10,coord(x),20,coord(y),30,0,11,coord(x2),21,coord(y2),31,0);xd(fields,payload);
 };
 const box=(layer:string,l:number,b:number,r:number,t:number,fields:Record<string,string>,payload?:unknown)=>{
  if(!finite(l,b,r,t)||r<=l||t<=b)throw Error('invalid rectangle');
  const p=[[l,b],[r,b],[r,t],[l,t]] as const;p.forEach((a,i)=>{const q=p[(i+1)%4]!;line(layer,a[0]/1000,a[1]/1000,q[0]/1000,q[1]/1000,{...fields,SEGMENT:String(i+1)},i===0?payload:undefined);});
 };
 const note=(s:string,y:number,fields:Record<string,string>,payload?:unknown)=>{
  if(s.length>255)throw Error('TEXT bound');push(0,'TEXT',8,'TE_NOTES',10,0,20,coord(y),30,0,40,.12,1,s,50,0);xd(fields,payload);
 };
 try{
  push(0,'SECTION',2,'HEADER',9,'$ACADVER',1,'AC1009',9,'$INSUNITS',70,6,0,'ENDSEC',0,'SECTION',2,'TABLES');
  push(0,'TABLE',2,'LTYPE',70,2,0,'LTYPE',2,'CONTINUOUS',70,0,3,'Solid',72,65,73,0,40,0,0,'LTYPE',2,'DASHED',70,0,3,'Concept negative outline',72,65,73,2,40,.15,49,.10,49,-.05,0,'ENDTAB');
  push(0,'TABLE',2,'APPID',70,1,0,'APPID',2,TENANT_ELEVATION_DXF_APP,70,0,0,'ENDTAB',0,'TABLE',2,'LAYER',70,layers.length);
  layers.forEach(([n,color,lt])=>push(0,'LAYER',2,n,70,0,62,color,6,lt));push(0,'ENDTAB',0,'ENDSEC',0,'SECTION',2,'ENTITIES');
  box('TE_REFERENCE',0,0,width,height,{ROLE:'REFERENCE_OUTLINE'},{context:{id:context.id,facilityName:context.facilityName,unitName:context.unitName,evidence:context.evidence},edge:{id:edge.id,evidence:edge.evidence},layoutEvidence:layout.evidence,reviewIssues});
  note('CONCEPT ONLY - NOT FOR CONSTRUCTION - 1 UNIT = 1 M',-.25,{ROLE:'SCOPE_NOTE',TEXT_POLICY:'ASCII_VISIBLE_UTF8_HEX_XDATA'});
  note('COMMON SIDE VIEW / Y=LOCAL FL / OWNER '+frame.owner.toUpperCase()+' / APPROVAL UNKNOWN',-.48,{ROLE:'FRAME_NOTE'});
  let omittedUnknownCount=0;
  elements.forEach((g,i)=>{
   const e=layout.elements.find(e=>e.id===g.id);if(!e||e.kind!==g.kind)throw Error('master identity mismatch');
   const mark='E'+String(i+1).padStart(2,'0'),known=e.kind!=='unknown',r=g.rect,v=g.viewRect;
   const fields={ROLE:known?'COMPONENT':'UNKNOWN_OMITTED',COMPONENT_ID:e.id,MARK:mark,KIND:e.kind,EVIDENCE:e.evidence.state,...(e.kind==='security-shutter'?{ENTRANCE_ID:e.entranceId,POSE:'CLOSED_REFERENCE_ONLY'}:{}),...(r?{STATION_START_MM:String(r.startStationMm),STATION_END_MM:String(r.endStationMm),FL_BOTTOM_MM:String(r.bottomFlMm),FL_TOP_MM:String(r.topFlMm)}:{})};
   if(known){if(!r||!v||g.widthMm===null||g.heightMm===null)throw Error('missing master rectangle');box(role(e),v.leftMm,v.bottomFlMm,v.rightMm,v.topFlMm,fields,{authored:e});}
   else{omittedUnknownCount++;} // known authored unknown rect stays metadata only
   // Explicit ASCII register outside the elevation (TE_NOTES only). Unknown
   // authored dimensions/evidence remain in XDATA; no fake geometry appears.
   note(mark+' '+e.id+' '+(known?role(e).replace('TE_',''):'UNKNOWN OMITTED'),-.75-i*.19,{...fields,ROLE:known?'COMPONENT_REGISTER':'UNKNOWN_OMITTED'},known?undefined:{authored:e});
  });
  push(0,'ENDSEC',0,'EOF');
  return {ok:true,dxf:buffer.join('\r\n')+'\r\n',profile:TENANT_ELEVATION_DXF_PROFILE,edgeId,layoutId:layout.id,omittedUnknownCount,reviewIssues,filename:'tenant-frontage_'+safeName(frame.levelId)+'_'+safeName(edgeId)+'_R12-m_CONCEPT-NOT-FOR-CONSTRUCTION.dxf'};
 }catch(e){return fail('canonical-mismatch',e instanceof Error?e.message:'serialization');}
}
/** Explicit persisted selected edge and active level, not primary/default edge. */
export function prepareTenantElevationDxfDownload(input:TenantElevationDownloadInput):TenantElevationDxfResult{
 if(!input.selectedEdgeId)return fail('invalid-selection');
 const c=sanitizeTenantContextV1(input.context);if(!c)return fail('invalid-context');
 if(!input.activeLevelId||c.levelId!==input.activeLevelId||input.levels.filter(l=>l.id===input.activeLevelId).length!==1)return fail('active-level-hold');
 return buildTenantFrontageElevationDxf(c,input.levels,input.layouts,input.selectedEdgeId);
}
export function downloadTenantElevationDxf(input:TenantElevationDownloadInput,save:(blob:Blob,filename:string)=>void):TenantElevationDxfResult{
 const r=prepareTenantElevationDxfDownload(input);if(r.ok)save(new Blob([r.dxf],{type:'application/dxf'}),r.filename);return r;
}

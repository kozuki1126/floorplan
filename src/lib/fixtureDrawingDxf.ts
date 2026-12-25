import type { FloorplanDocument } from '../types';
import { buildEquipmentDrawingSvg } from './fixtureDrawingSvg';
import { parseSvg,type SvgNode } from './svgCanvasRenderer';

/** Native R12 model-space concept orthographic drawing. This is intentionally
 * separate from the architectural metre DXF and the scaled A3 SVG/PDF.
 * The body envelope is registered local millimetres, not world location.
 * No formal JIS, manufacturing, installation or tolerance certification. */
export const EQUIPMENT_DXF_PROFILE='equipment-orthographic-r12-mm';
const APP='FLOORPLAN_EQ';
type View='front'|'top'|'right';
type Dims={width:number;depth:number;height:number};
type Point={x:number;y:number};
type Meta={
 projectId:string;levelId:string;fixtureId:string;revision:string;registeredDimensionsMm:Dims;
 manufacturerNominalDimensionsMm:Dims|null;fixedReferenceEnvelopeDimensionsMm?:Dims|null;
 status:string;scaleDenominator:number;conformityClaim:string;drawingProfile:string;
 reference:{presetId:string;revision:string;nearSha256:string;sourceUrl:string}|null;
 model?:string|null;manufacturer?:string|null;nominalSourceUrl?:string|null;manufacturerNominalDetailsMm?:unknown;dimensionScope?:string;actualFrontProjectionStatus?:string;actualOccupiedEnvelopeStatus?:string;registeredNominalDisplayEnvelopeDimensionsMm?:Dims;cimbaliReferenceScope?:boolean;cimbaliFixedReferenceSource?:boolean;sscReferenceScope?:boolean;sscFixedReferenceSource?:boolean;agvClosedSource?:boolean;zapA25706SingleSource?:boolean;kzDoubleSource?:boolean;byfpVisibleSource?:boolean;epdClosedSource?:boolean;okamura6hSingleSource?:boolean;yh650ReferenceScope?:boolean;yh650Source?:boolean;jtsb116lhReferenceScope?:boolean;jtsb116lhSource?:boolean;mih02cReferenceScope?:boolean;mih02cFixedSource?:boolean;gk2509s3ReferenceScope?:boolean;gk2509s3Source?:boolean;cl513ClosedReferenceScope?:boolean;cl513ClosedSource?:boolean;mod2StaticReferenceScope?:boolean;mod2EmptyHopperSource?:boolean;bkw62kWallFixingRequired?:boolean;bkw62kReinforcementRequired?:boolean;bkw62kOpenSource?:boolean;basketStandReferenceScope?:boolean;basketStandSource?:boolean;jcmcClosedReferenceScope?:boolean;jcmcClosedSource?:boolean;wireWagonReferenceScope?:boolean;wireWagonSource?:boolean;kallaxWallAnchoringRequired?:boolean;kallaxActualAnchoringStatus?:string;kallaxAnchoringSourceUrl?:string;h80WallAnchoringRequired?:boolean;h80ActualAnchoringStatus?:string;h80AnchoringSourceUrl?:string;wallAnchoringRequired?:boolean;actualAnchoringStatus?:string;anchoringSourceUrl?:string;daikinClosedBodySource?:boolean;ft90ClosedReference?:boolean;checkoutProoferReference?:{valid:boolean;type?:string;topSupport:string;installation:string;nominalHeightMm?:number;registeredHeightMm?:number;nominalDepthMm?:number;closedDepthMm?:number};bwWidthVariantReference?:{valid:boolean;topSupport:string;installation:string;model?:string;worktopHeightMm?:number;backguardHeightMm?:number;backguardDepthMm?:number;referenceHeightMm?:number;nominalDeckDepthMm?:number;modelFlatDeckDepthMm?:number;legDiameterMm?:number;legPitchXMm?:number;legPitchYMm?:number};strictRefrigerationReference?:{valid:boolean;topSupport:string;installation:string;model?:string;nominalDepthMm?:number;frontReferenceProjectionMm?:number;closedReferenceDepthMm?:number;projectionComponent?:string};bw126BackguardReference?:boolean;tre3sBackguardReference?:boolean;vedboTableOnlySource?:boolean;fosSingleShelfSource?:boolean;frbcClosedExteriorSource?:boolean;bsm126rBackguardReference?:boolean;closedHandleReference?:boolean;topSupport?:boolean;
};
const num=(v:number)=>{if(!Number.isFinite(v))throw new Error('機器DXF座標を確認してください');return Number(v.toFixed(6)).toString();};
const at=(e:SvgNode,k:string)=>{const a=e.attributes[k],n=Number(a);if(a===undefined||a.trim()===''||!Number.isFinite(n))throw new Error('機器DXF参考座標を確認してください');return n;};
const hex=(s:string)=>Array.from(new TextEncoder().encode(s),b=>b.toString(16).padStart(2,'0')).join('').toUpperCase();
const ascii=(s:string,fallback:string)=>/^[ -~]+$/.test(s)&&s.length<=120?s:fallback;
const dimensionText=(d:Dims)=>`W ${num(d.width)} D ${num(d.depth)} H ${num(d.height)}`;
const views:View[]=['front','top','right'];
export function buildEquipmentDrawingDxf(doc:FloorplanDocument,fixtureId:string):string{
  const root=parseSvg(buildEquipmentDrawingSvg(doc,fixtureId));
  const meta=JSON.parse(root.children.find(n=>n.name==='metadata')?.children[0]?.text??'null') as Meta|null;
  if(!meta||meta.conformityClaim!=='not-certified'||meta.drawingProfile!=='a3-equipment-orthographic-preview'||meta.fixtureId!==fixtureId)throw new Error('機器DXF識別を確認してください');
  const d=meta.registeredDimensionsMm,W=d.width,D=d.depth,H=d.height,den=meta.scaleDenominator;
  if(![W,D,H,den].every(n=>Number.isFinite(n)&&n>0))throw new Error('機器DXF登録寸法を確認してください');
  const gap=Math.max(.1,Math.max(W,D,H)*.3),th=Math.max(.001,Math.min(Math.max(W,D,H)*.025,(W+D+gap)/95)),offset=gap*.27,tick=gap*.028;
  const layout:Record<View,{x:number;y:number;w:number;h:number}>={front:{x:0,y:0,w:W,h:H},top:{x:0,y:H+gap,w:W,h:D},right:{x:W+gap,y:0,w:D,h:H}};
  const out:string[]=[];
  const push=(...pairs:(string|number)[])=>out.push(...pairs.map(String));
  // ACI 7 adapts to white/black CAD backgrounds. Meaning remains in the
  // distinct layers and simple R12 line patterns, not a color cue alone.
  // Do not add R2000 lineweight tags to this R12 model-space file.
  const layers:[string,number,string][]=[
    ...views.flatMap(v=>[[`EQ_ENV_${v.toUpperCase()}`,7,'CONTINUOUS'],[`EQ_REF_${v.toUpperCase()}`,7,'EQ_REF'],[`EQ_NOM_${v.toUpperCase()}`,7,'EQ_NOM']] as [string,number,string][]),
    ['EQ_DIM',7,'CONTINUOUS'],['EQ_TEXT',7,'CONTINUOUS'],['EQ_INFO',7,'CONTINUOUS'],
  ];
  push(0,'SECTION',2,'HEADER',9,'$ACADVER',1,'AC1009',9,'$LUNITS',70,2,9,'$LUPREC',70,3,0,'ENDSEC');
  push(999,'EQUIPMENT CONCEPT ORTHOGRAPHIC - NOT CERTIFIED - NO FABRICATION/INSTALLATION');
  push(999,'MODEL SPACE 1 UNIT = 1 MM; SCALE 1:1; SET CAD INSERT/IMPORT SOURCE UNITS TO MILLIMETRES; R12 AUTO SCALING NOT GUARANTEED');
  push(999,'ARCHITECTURAL DXF IS A DIFFERENT PROFILE AND USES METRES. DO NOT MERGE WITHOUT UNIT CONVERSION.');
  push(999,`PROFILE ${EQUIPMENT_DXF_PROFILE}; TOP FRONT EDGE AT BOTTOM; RIGHT FRONT EDGE AT LEFT`);
  const identity={PROJECT_ID:meta.projectId,LEVEL_ID:meta.levelId,FIXTURE_ID:meta.fixtureId,REVISION:meta.revision,STABLE_ID:`floorplan:${meta.projectId}:level:${meta.levelId}:fixture:${meta.fixtureId}:profile:${EQUIPMENT_DXF_PROFILE}`};
  for(const [field,value]of Object.entries(identity)){
    const parts=hex(value).match(/.{1,96}/g)??[''];parts.forEach((part,i)=>push(999,`EQ_LINEAGE_V1 FIELD ${field} UTF8HEX ${i+1}/${parts.length} ${part}`));
  }
  push(0,'SECTION',2,'TABLES',0,'TABLE',2,'LTYPE',70,3);
  push(0,'LTYPE',2,'CONTINUOUS',70,0,3,'Registered envelope or annotation',72,65,73,0,40,0);
  const dash=(name:string,a:number,b:number,description:string)=>push(0,'LTYPE',2,name,70,0,3,description,72,65,73,2,40,num(a+b),49,num(a),74,0,49,num(-b),74,0);
  // Model-mm line-type lengths correspond with source paper reference at its
  // chosen plot scale; CAD plot weights remain downstream settings.
  dash('EQ_REF',den*1.5,den,'Independent model reference, not hidden');dash('EQ_NOM',den*.5,den,'Official nominal body range');
  push(0,'ENDTAB',0,'TABLE',2,'APPID',70,1,0,'APPID',2,APP,70,0,0,'ENDTAB');
  push(0,'TABLE',2,'LAYER',70,layers.length);layers.forEach(([name,color,lt])=>push(0,'LAYER',2,name,70,0,62,color,6,lt));push(0,'ENDTAB',0,'ENDSEC',0,'SECTION',2,'ENTITIES');
  const xdata=(fields:Record<string,string>)=>{
    push(1001,APP,1000,'SCHEMA=1',1000,'MODEL_UNIT=MM',1000,'MM_PER_UNIT=1',1000,'METRES_PER_UNIT=0.001',1000,'MODEL_SCALE=1:1',1000,`PROFILE=${EQUIPMENT_DXF_PROFILE}`);
    let budget=0;
    for(const [key,val]of Object.entries(fields)){
      if(/^[A-Za-z0-9_.:/-]+$/.test(val)&&val.length<=120){push(1000,`${key}=${val}`);budget+=val.length+key.length;continue;}
      const encoded=hex(val),parts=encoded.match(/.{1,96}/g)??[''];budget+=encoded.length+parts.length*(key.length+24);
      if(budget>10000)throw new Error('機器DXF識別情報が長すぎます');
      parts.forEach((part,i)=>push(1000,`${key} UTF8HEX ${i+1}/${parts.length} ${part}`));
    }
  };
  const line=(layer:string,p:Point,q:Point,fields:Record<string,string>)=>{
    if(num(p.x)===num(q.x)&&num(p.y)===num(q.y))return;
    push(0,'LINE',8,layer,10,num(p.x),20,num(p.y),30,0,11,num(q.x),21,num(q.y),31,0);xdata(fields);
  };
  const arc=(layer:string,c:Point,r:number,a:number,b:number,fields:Record<string,string>)=>{
    if(r<=0)throw new Error('機器DXF円弧寸法を確認してください');
    push(0,'ARC',8,layer,10,num(c.x),20,num(c.y),30,0,40,num(r),50,a,51,b);xdata(fields);
  };
  const rect=(layer:string,x:number,y:number,w:number,h:number,r:number,fields:Record<string,string>)=>{
    if(w<=0||h<=0||r<0||r>Math.min(w,h)/2)throw new Error('機器DXF矩形寸法を確認してください');
    const x2=x+w,y2=y+h;
    line(layer,{x:x+r,y},{x:x2-r,y},fields);line(layer,{x:x2,y:y+r},{x:x2,y:y2-r},fields);
    line(layer,{x:x2-r,y:y2},{x:x+r,y:y2},fields);line(layer,{x,y:y2-r},{x,y:y+r},fields);
    if(r){arc(layer,{x:x2-r,y:y+r},r,270,360,fields);arc(layer,{x:x2-r,y:y2-r},r,0,90,fields);arc(layer,{x:x+r,y:y2-r},r,90,180,fields);arc(layer,{x:x+r,y:y+r},r,180,270,fields);}
  };
  const text=(layer:string,x:number,y:number,value:string,fields:Record<string,string>,align=false,angle=0)=>{
    if(!/^[ -~]+$/.test(value)||value.length>200)throw new Error('機器DXF注記を確認してください');
    // Increase native cap height only; preserve annotation anchors and all
    // physical geometry. Existing row/dimension spacing uses original th.
    // Quantize the original height before the tested display-only multiplier.
    const height=Number(num(th))*(fields.ROLE==='dimension-label'?1.25:1.12);
    push(0,'TEXT',8,layer,10,num(x),20,num(y),30,0,40,num(height),1,value,50,angle);
    if(align)push(72,1,11,num(x),21,num(y),31,0,73,0);
    xdata(fields);
  };
  const dimensions={REGISTERED_W_MM:num(W),REGISTERED_D_MM:num(D),REGISTERED_H_MM:num(H),REFERENCE_STATUS:meta.status,CONFORMITY:'NOT_CERTIFIED',...(meta.daikinClosedBodySource?{DAIKIN_CLOSED_BODY_D_MM:"233",DAIKIN_INSTALLED_REFERENCE_D_MM:"235",DAIKIN_OPEN_REFERENCE_D_MM:"414",DAIKIN_ACTUAL_FIXING_STATUS:"UNVERIFIED"}:{}),...(meta.checkoutProoferReference?{CHECKOUT_PROOFER_REFERENCE_STATUS:meta.checkoutProoferReference.valid?'VALID':'NEEDS_REVIEW',CHECKOUT_PROOFER_TOP_SUPPORT:'UNVERIFIED',CHECKOUT_PROOFER_INSTALLATION:'UNVERIFIED',...(meta.checkoutProoferReference.valid?(meta.checkoutProoferReference.type==='checkout'?{CHECKOUT_FLAT_NOMINAL_H_MM:'900',CHECKOUT_FLAT_REGISTERED_H_MM:'910',CHECKOUT_FLAT_HEIGHT_DIFFERENCE_MM:'10',CHECKOUT_FLAT_HEIGHT_DIFFERENCE_LOCATION:'UNVERIFIED',CHECKOUT_FLAT_OPEN_W_MM:'1155',CHECKOUT_FLAT_OPEN_D_MM:'577',CHECKOUT_FLAT_OPEN_H_MM:'647',CHECKOUT_FLAT_TOP_T_MM:'30',CHECKOUT_FLAT_DRAWER_COUNT:'2',CHECKOUT_FLAT_DRAWER_EXTERIOR:'APPROXIMATE',CHECKOUT_FLAT_OPENING_FL_POSITION:'APPROXIMATE'}:{MBKH_NOMINAL_D_MM:'645',MBKH_FRONT_HANDLE_MM:'35',MBKH_CLOSED_D_MM:'680',MBKH_LEG_PITCH_W_MM:'663',MBKH_LEG_PITCH_D_MM:'496',MBKH_LEG_HEIGHT_MM:'125',MBKH_LEG_SOURCE_SIDE_OFFSET_MM:'55',MBKH_LEG_MODELED_SIDE_OFFSET_MM:'53.5',MBKH_LEG_DIMENSION_CONFLICT_MM:'3',MBKH_RAIL_COUNT:'10',MBKH_RAIL_PITCH_MM:'65',MBKH_COMBINATION_HEIGHT_REFERENCE_MM:'1560',MBKH_COMBINATION_INSTALLATION:'UNVERIFIED'}):{})}:{}),...(meta.bwWidthVariantReference?{BW_WIDTH_REFERENCE_STATUS:meta.bwWidthVariantReference.valid?'VALID':'NEEDS_REVIEW',BW_WIDTH_TOP_SUPPORT:'UNVERIFIED',BW_WIDTH_INSTALLATION:'UNVERIFIED',...(meta.bwWidthVariantReference.valid?{BW_WIDTH_MODEL:meta.bwWidthVariantReference.model!,BW_WIDTH_WORKTOP_H_MM:'800',BW_WIDTH_BACKGUARD_H_MM:'150',BW_WIDTH_BACKGUARD_D_MM:'60',BW_WIDTH_FULL_REFERENCE_H_MM:'950',BW_WIDTH_NOMINAL_DECK_D_MM:'540',BW_WIDTH_MODEL_FLAT_D_MM:'530',BW_WIDTH_LEG_DIAMETER_MM:'38',BW_WIDTH_LEG_PITCH_X_MM:num(meta.bwWidthVariantReference.legPitchXMm!),BW_WIDTH_LEG_PITCH_Y_MM:'495'}:{})}:{}),...(meta.strictRefrigerationReference?{REFRIGERATION_REFERENCE_STATUS:meta.strictRefrigerationReference.valid?'VALID':'NEEDS_REVIEW',REFRIGERATION_TOP_SUPPORT:'UNVERIFIED',REFRIGERATION_INSTALLATION:'UNVERIFIED',...(meta.strictRefrigerationReference.valid?{REFRIGERATION_MODEL:meta.strictRefrigerationReference.model!,REFRIGERATION_BODY_D_MM:num(meta.strictRefrigerationReference.nominalDepthMm!),REFRIGERATION_FRONT_REFERENCE_PROJECTION_MM:num(meta.strictRefrigerationReference.frontReferenceProjectionMm!),REFRIGERATION_CLOSED_D_MM:num(meta.strictRefrigerationReference.closedReferenceDepthMm!),REFRIGERATION_PROJECTION_COMPONENT:'APPROXIMATE'}:{})}:{}),...(meta.ft90ClosedReference?{FT90_BODY_D_MM:'600',FT90_HANDLE_PROJECTION_MM:'26',FT90_CLOSED_D_MM:'626',FT90_OPEN_D_REFERENCE_MM:'1143',FT90_OPEN_CLEARANCE:'UNVERIFIED',FT90_TOP_SUPPORT:'UNVERIFIED'}:{}),...(meta.bw126BackguardReference?{BW126_WORKTOP_H_MM:'800',BW126_BACKGUARD_H_MM:'150',BW126_BACKGUARD_D_MM:'60',BW126_NOMINAL_DECK_D_MM:'540',BW126_MODEL_FLAT_D_MM:'530',BW126_TOP_SUPPORT:'UNVERIFIED'}:{}),...(meta.tre3sBackguardReference?{TRE3S_WORKTOP_H_MM:'850',TRE3S_BACKGUARD_H_MM:'150',TRE3S_BACKGUARD_D_MM:'60',TRE3S_BOWL_DEPTH_MM:'280',TRE3S_BOWL_PLAN:'APPROXIMATE',TRE3S_TOP_SUPPORT:'NONE'}:{}),...(meta.vedboTableOnlySource?{VEDBO_TABLE_ONLY:'YES',VEDBO_EXPLICIT_SEATS:'0',VEDBO_TOP_SUPPORT:'NONE'}:{}),...(meta.fosSingleShelfSource?{FOS_SINGLE_SIDE:'YES',FOS_UPPER_SHELVES:'2',FOS_SHELF_HEIGHTS:'ILLUSTRATIVE',FOS_TOP_SUPPORT:'NONE'}:{}),...(meta.frbcClosedExteriorSource?{FRBC_TOP_SUPPORT:'NONE',FRBC_STAGE_COUNT_SOURCE:'12',FRBC_INTERNAL_TRAYS_MODELED:'NO',FRBC_OPENING_MODELED:'NO'}:{}),...(meta.bsm126rBackguardReference?{BSM126R_WORKTOP_H_MM:'800',BSM126R_BACKGUARD_H_MM:'150',BSM126R_BACKGUARD_D_MM:'60',BSM126R_TOP_SUPPORT:'NONE'}:{}),...(meta.closedHandleReference?{MEHX_TOP_SUPPORT:'NONE',MEHX_CLOSED_HANDLE_MM:'32'}:{}),...(meta.cimbaliFixedReferenceSource?{CIMBALI_FIXED_W_MM:'604',CIMBALI_FIXED_D_MM:'600',CIMBALI_FIXED_H_MM:'558',CIMBALI_NOMINAL_D_MM:'547',CIMBALI_BODY_TOP_MM:'548',CIMBALI_CURRENT_OCCUPIED_EXTENT:'UNVERIFIED'}:{}),...(meta.sscFixedReferenceSource?{SSC_FIXED_W_MM:'740',SSC_FIXED_D_MM:'625',SSC_FIXED_H_MM:'715',SSC_BODY_W_MM:'680',SSC_BODY_D_MM:'560',SSC_BODY_H_MM:'685',SSC_CURRENT_OCCUPIED_EXTENT:'UNVERIFIED',SSC_FLEXIBLE_UTILITIES:'EXCLUDED'}:{}),...(meta.agvClosedSource?{AGV_BODY_D_MM:'460',AGV_CLOSED_D_MM:'474.5',AGV_HANDLE_PROJECTION_MM:'14.5',AGV_INTERIOR_D_MM:'418.5',AGV_OPEN_D_REFERENCE_MM:'851.5',AGV_TOP_SUPPORT:'UNVERIFIED'}:{}),...(meta.kzDoubleSource?{KZ_DOUBLE_STAGE_D_MM:'400',KZ_DOUBLE_STAGE_COUNT:'2',KZ_DOUBLE_GRID_SOURCE_PITCH_MM:'50',KZ_DOUBLE_SUPPORT:'UNVERIFIED'}:{}),...(meta.zapA25706SingleSource?{ZAP_A25706_STANDALONE_W_MM:'925',ZAP_A25706_STANDALONE_D_MM:'515',ZAP_A25706_CATALOGUE_W_MM:'900',ZAP_A25706_CATALOGUE_D_MM:'450',ZAP_A25706_BASE_FL_MM:'110',ZAP_A25706_UPPER_SHELVES:'EXCLUDED',ZAP_A25706_TOP_SUPPORT:'UNVERIFIED'}:{}),...(meta.byfpVisibleSource?{BYFP_VISIBLE_LIP_MM:'8',BYFP_ASSEMBLY_REF_MM:'46',BYFP_CONCEALED_BODY_REF_MM:'575',BYFP_OPENING_REF_MM:'585-595',BYFP_CONCEALED_MODELED:'NO',BYFP_TOP_SLOT:'ROOM_FACING_UNDERSIDE'}:{}),...(meta.epdClosedSource?{EPD_DISPLAY_INNER_H_MM:'272',EPD_DISPLAY_INNER_W_D:'UNVERIFIED',EPD_CLOSED_REFERENCE:'STATIC',EPD_LIGHT_STATE:'OFF_REFERENCE',EPD_TOP_SUPPORT:'UNVERIFIED'}:{}),...(meta.okamura6hSingleSource?{OKAMURA6H_STANDALONE_W_MM:'1240',OKAMURA6H_CATALOGUE_NOMINAL_W_MM:'1200',OKAMURA6H_LINKED_W_REFERENCE_MM:'1200',OKAMURA6H_SHELF_COUNT:'5',OKAMURA6H_SHELF_POSITIONS:'APPROXIMATE',OKAMURA6H_TOP_SUPPORT:'UNVERIFIED'}:{}),...(meta.yh650ReferenceScope?{YH650_ACTUAL_FIXING:'UNVERIFIED',YH650_PAPER_FIT:'UNVERIFIED',YH650_LOAD:'UNVERIFIED'}:{}),...(meta.yh650Source?{YH650_SHELF_THICKNESS_MM:'15',YH650_LOCAL_SHELF_BOTTOM_MM:'82',YH650_LOCAL_SHELF_TOP_MM:'97',YH650_SOURCE_SHELF_TOP_FL_MM:'700',YH650_SOURCE_HEIGHT_APPLIED:'NO'}:{}),...(meta.jtsb116lhReferenceScope?{JTSB116LH_ACTUAL_FIXING:'UNVERIFIED',JTSB116LH_HAND_CLEARANCE:'UNVERIFIED',JTSB116LH_AIRFLOW_VERIFIED:'NO'}:{}),...(meta.jtsb116lhSource?{JTSB116LH_BODY_D_MM:'219',JTSB116LH_REAR_REFERENCE_MM:'2',JTSB116LH_FIXED_D_MM:'221',JTSB116LH_SOURCE_THROAT_MM:'77'}:{}),...(meta.mih02cReferenceScope?{MIH02C_OPERATION_STATUS:'UNVERIFIED',MIH02C_TOP_SUPPORT:'NONE'}:{}),...(meta.mih02cFixedSource?{MIH02C_CATALOG_H_MM:'120',MIH02C_FIXED_H_MM:'135',MIH02C_REAR_LIP_H_MM:'15',MIH02C_REAR_LIP_D_MM:'40',MIH02C_PLATE_W_MM:'275',MIH02C_PLATE_D_MM:'300'}:{}),...(meta.gk2509s3ReferenceScope?{GK2509S3_ACTUAL_FIXING:'UNVERIFIED',GK2509S3_AIRFLOW_VERIFIED:'NO',GK2509S3_TOP_SUPPORT:'NONE'}:{}),...(meta.gk2509s3Source?{GK2509S3_BODY_D_MM:'190',GK2509S3_PROJECTED_D_MM:'215',GK2509S3_REAR_PLATE_REF_MM:'25'}:{}),...(meta.cl513ClosedReferenceScope?{CL513_ACTUAL_FIXING:'UNVERIFIED',CL513_TOP_SUPPORT:'NONE'}:{}),...(meta.cl513ClosedSource?{CL513_CLOSED_DOOR:'YES',CL513_INTERIOR_MODELED:'NO',CL513_OPEN_DOOR_MODELED:'NO',CL513_LOUVERS_DECORATIVE:'YES',CL513_AIRFLOW_VERIFIED:'NO'}:{}),...(meta.mod2StaticReferenceScope?{MOD2_OPERATION_STATUS:'UNVERIFIED',MOD2_TOP_SUPPORT:'NONE'}:{}),...(meta.mod2EmptyHopperSource?{MOD2_HOPPER_DIA_MM:'190',MOD2_HOPPER_H_MM:'200',MOD2_HOPPER_BASE_MM:'425',MOD2_TRAY_FL_MM:'50',MOD2_RECEIVER_FL_REFERENCE_MM:'175',MOD2_RECEIVER_RANGE_SOURCE_MM:'125 140',MOD2_EMPTY_HOPPER:'YES'}:{}),...(meta.bkw62kWallFixingRequired?{BKW62K_WALL_FIXING:'REQUIRED',BKW62K_REINFORCEMENT:'REQUIRED',BKW62K_ACTUAL_MOUNTING:'UNVERIFIED',BKW62K_ACTUAL_SEAT_FL:'UNVERIFIED'}:{}),...(meta.bkw62kOpenSource?{BKW62K_OPEN_D_MM:'280',BKW62K_CLOSED_D_SOURCE_MM:'98',BKW62K_SEAT_FL_SOURCE_MM:'450',BKW62K_LOCAL_SEAT_Z_APPROX_MM:'144 171',BKW62K_CLOSED_MODELED:'NO'}:{}),...(meta.basketStandReferenceScope?{BASKET_STAND_TOP_SUPPORT:'NONE',BASKET_STAND_LOAD_STATUS:'UNVERIFIED'}:{}),...(meta.basketStandSource?{BASKET_STAND_QUANTITY:'3',BASKET_STAND_BASKET_W_MM:'290',BASKET_STAND_BASKET_D_MM:'330',BASKET_STAND_BASKET_H_MM:'200',BASKET_STAND_BOTTOM_FL_REFERENCE_MM:'90 350 610',BASKET_STAND_ELEVATIONS:'APPROXIMATE',BASKET_STAND_MESH_DRAWING:'SCHEMATIC'}:{}),...(meta.jcmcClosedReferenceScope?{JCMC_CURRENT_OCCUPIED_EXTENT:'UNVERIFIED',JCMC_TOP_SUPPORT:'NONE'}:{}),...(meta.jcmcClosedSource?{JCMC_CLOSED_W_MM:'1104',JCMC_CLOSED_D_MM:'743',JCMC_CLOSED_H_MM:'852',JCMC_BODY_W_MM:'1100',JCMC_BODY_D_MM:'690',JCMC_BODY_H_MM:'716',JCMC_SOURCE_OPEN_ANGLE_DEG:'85',JCMC_INTERIOR_MODELED:'NO'}:{}),...(meta.wireWagonReferenceScope?{WIRE_WAGON_ADJUSTMENT_STATUS:'UNVERIFIED',WIRE_WAGON_TOP_SUPPORT:'NONE'}:{}),...(meta.wireWagonSource?{WIRE_WAGON_MAX_DEPTH_MM:'710',WIRE_WAGON_ADJUSTABLE_POSITIONS:'5',WIRE_WAGON_SHELF_FL_REFERENCE_MM:'150',WIRE_WAGON_SHELF_FL_STATUS:'APPROXIMATE',WIRE_WAGON_MESH_DRAWING:'SCHEMATIC'}:{}),...(meta.kallaxWallAnchoringRequired?{KALLAX_WALL_ANCHORING:'REQUIRED',KALLAX_ANCHORING_STATUS:'UNVERIFIED',KALLAX_ANCHORING_SOURCE_URL:meta.kallaxAnchoringSourceUrl??''}:{}),...(meta.h80WallAnchoringRequired?{H80_WALL_ANCHORING:'REQUIRED',H80_ANCHORING_STATUS:'UNVERIFIED',H80_ANCHORING_SOURCE_URL:meta.h80AnchoringSourceUrl??'',H80_RAIL_INCLUDED:'NO',H80_RAIL_INCLUSIVE_D_REFERENCE_MM:'415'}:{}),...(meta.wallAnchoringRequired&&!meta.h80WallAnchoringRequired&&!meta.kallaxWallAnchoringRequired&&!meta.bkw62kWallFixingRequired?{BILLY_WALL_ANCHORING:'REQUIRED',BILLY_ANCHORING_STATUS:'UNVERIFIED',BILLY_ANCHORING_SOURCE_URL:meta.anchoringSourceUrl??''}:{}),...(meta.dimensionScope?{DIMENSION_SCOPE:meta.dimensionScope,ACTUAL_FRONT_PROJECTION_STATUS:'UNVERIFIED',ACTUAL_OCCUPIED_ENVELOPE_STATUS:'UNVERIFIED'}:{})};
  const nominal=meta.manufacturerNominalDimensionsMm;
  const official:Record<string,string>=nominal?{NOMINAL_W_MM:num(nominal.width),NOMINAL_D_MM:num(nominal.depth),NOMINAL_H_MM:num(nominal.height),...(meta.nominalSourceUrl?{NOMINAL_SOURCE_URL:meta.nominalSourceUrl}:{}),...(meta.manufacturerNominalDetailsMm?{NOMINAL_DETAIL_JSON:JSON.stringify(meta.manufacturerNominalDetailsMm)}:{})}:{};
  const fixed=meta.fixedReferenceEnvelopeDimensionsMm;
  const fixedFields:Record<string,string>=fixed?{FIXED_ENV_W_MM:num(fixed.width),FIXED_ENV_D_MM:num(fixed.depth),FIXED_ENV_H_MM:num(fixed.height)}:{};
  const refFields:Record<string,string>=meta.reference?{REFERENCE_PRESET:meta.reference.presetId,REFERENCE_REVISION:meta.reference.revision,REFERENCE_SHA256:meta.reference.nearSha256,REFERENCE_URL:meta.reference.sourceUrl}:{};
  // Every projection has independent extent identity in entity XDATA. Shape
  // reference primitives get their own role/view; unrelated source floor pose
  // is intentionally not included in model-space geometry.
  for(const v of views){
    const l=layout[v],view=root.children.find(n=>n.attributes['data-role']==='equipment-view'&&n.attributes['data-view']===v);
    if(!view)throw new Error('機器DXF三面図を確認してください');
    const envelope=view.children.find(n=>n.attributes['data-role']==='equipment-registered-envelope');
    if(!envelope)throw new Error('機器DXF登録包絡を確認してください');
    const ex=at(envelope,'x'),ey=at(envelope,'y');
    // The source SVG is rounded in paper space; registered CAD extents are
    // directly the authored mm. Reference geometry uses local deltas only.
    const map=(x:number,y:number):Point=>({x:l.x+(x-ex)*den,y:l.y+l.h-(y-ey)*den});
    const visit=(e:SvgNode)=>{
      const role=e.attributes['data-role']??'';
      if(e===envelope||e.name==='text')return;
      if(e.name==='g'&&role==='equipment-reference-lines'){e.children.forEach(visit);return;}
      const nominalBody=role==='equipment-checkout-proofer-nominal-body'||role==='equipment-bw-width-nominal-body'||role==='equipment-refrigeration-nominal-body'||role==='equipment-jtsb116lh-nominal-body'||role==='equipment-mih02c-nominal-body'||role==='equipment-gk2509s3-nominal-body'||role==='equipment-meg-nominal-body'||role==='equipment-rft-nominal-body'||role==='equipment-mehx-nominal-body'||role==='equipment-bsm126r-nominal-body'||role==='equipment-tre3s-nominal-body'||role==='equipment-bw126-nominal-body'||role==='equipment-ft90-nominal-body'||role==='equipment-agv-nominal-body'||role==='equipment-ssc-nominal-body'||role==='equipment-cimbali-nominal-body'||role==='equipment-jcmc-nominal-body';
      if((!nominalBody&&!role.startsWith('equipment-reference-'))||!['line','rect'].includes(e.name)||e.attributes.transform||e.children.length)throw new Error('機器DXF参考線形式を確認してください');
      if(!meta.reference)throw new Error('機器DXF未確認参考線を拒否しました');
      const layer=`EQ_${nominalBody?'NOM':'REF'}_${v.toUpperCase()}`,fields={ROLE:role,VIEW:v};
      if(e.name==='line')line(layer,map(at(e,'x1'),at(e,'y1')),map(at(e,'x2'),at(e,'y2')),fields);
      else{const x=at(e,'x'),y=at(e,'y'),w=at(e,'width'),h=at(e,'height'),p=map(x,y+h);rect(layer,p.x,p.y,w*den,h*den,e.attributes.rx===undefined?0:at(e,'rx')*den,fields);}
    };
    view.children.forEach(visit);
    rect(`EQ_ENV_${v.toUpperCase()}`,l.x,l.y,l.w,l.h,0,{ROLE:'registered-envelope',VIEW:v,...identity,...dimensions,...official,...fixedFields,...refFields});
    const label=v==='front'?'FRONT / LOCAL BASE':v==='top'?(meta.byfpVisibleSource?'UNDERSIDE / ROOM FACING':'TOP / FRONT EDGE BELOW'):'RIGHT / FRONT EDGE LEFT';
    text('EQ_TEXT',l.x,l.y+l.h+th*1.5,label,{ROLE:'view-label',VIEW:v});
  }
  const horizontal=(view:View,axis:'W'|'D',value:number)=>{
    const l=layout[view],x=l.x,y=-offset,x2=x+l.w,f={ROLE:'dimension',AXIS:axis,VALUE_MM:num(value),VIEW:view};
    line('EQ_DIM',{x,y},{x:x2,y},f);
    for(const v of [x,x2]){
      line('EQ_DIM',{x:v,y:0},{x:v,y:y-tick},{...f,ROLE:'dimension-witness'});
      line('EQ_DIM',{x:v-tick,y:y-tick},{x:v+tick,y:y+tick},{...f,ROLE:'dimension-tick'});
    }
    text('EQ_DIM',x+l.w/2,y-th*1.6,`${axis} ${num(value)}`,{...f,ROLE:'dimension-label'},true);
  };
  horizontal('front','W',W);horizontal('right','D',D);
  const hfields={ROLE:'dimension',AXIS:'H',VALUE_MM:num(H),VIEW:'front'};
  line('EQ_DIM',{x:-offset,y:0},{x:-offset,y:H},hfields);
  for(const y of [0,H]){
    line('EQ_DIM',{x:0,y},{x:-offset-tick,y},{...hfields,ROLE:'dimension-witness'});
    line('EQ_DIM',{x:-offset-tick,y:y-tick},{x:-offset+tick,y:y+tick},{...hfields,ROLE:'dimension-tick'});
  }
  text('EQ_DIM',-offset-th*1.6,H/2,`H ${num(H)}`,{...hfields,ROLE:'dimension-label'},true,90);
  const top=layout.top.y+D+gap*.30;
  const labels=[
    'EQUIPMENT CONCEPT ORTHOGRAPHIC - NOT CERTIFIED',
    'MODEL SPACE 1:1 - 1 UNIT = 1 MM - SET CAD IMPORT TO MM',
    'BUILDING PLAN DXF USES METRES - DO NOT COMBINE WITHOUT CONVERSION',
    `FIXTURE: ${ascii(meta.fixtureId,'SEE XDATA')} / LEVEL: ${ascii(meta.levelId,'SEE XDATA')}`.slice(0,200),
    `MODEL: ${ascii(meta.model??'','SEE SVG METADATA')}`,
    `${(meta.sscReferenceScope||meta.cimbaliReferenceScope)?'REGISTERED DRAWING FIXED REFERENCE':meta.dimensionScope?'REGISTERED NOMINAL DISPLAY':'REGISTERED'} ${dimensionText(d)} MM`,
    nominal?`MANUFACTURER NOMINAL ${fixed||meta.dimensionScope?'BODY ':''}${dimensionText(nominal)} MM`:'MANUFACTURER NOMINAL: UNVERIFIED',
    ...(fixed?[`FIXED REFERENCE ENVELOPE ${dimensionText(fixed)} MM`]:[]),
    (meta.sscReferenceScope||meta.cimbaliReferenceScope)?'SOLID: DRAWING FIXED REFERENCE; CURRENT OCCUPIED EXTENT UNVERIFIED':meta.dimensionScope?'SOLID: NOMINAL DISPLAY; ACTUAL FRONT PROJECTION AND FULL OCCUPANCY UNVERIFIED':meta.reference?'SOLID: REGISTERED ENVELOPE / DASHED: INDEPENDENT MODEL REFERENCE': 'SOLID: REGISTERED ENVELOPE / NO VERIFIED REFERENCE GEOMETRY',
    ...(meta.reference&&fixed?['SHORT DASH: OFFICIAL NOMINAL BODY RANGE']:[]),
    `STATUS: ${ascii(meta.status.toUpperCase(),'SEE XDATA')}`,
    ...(meta.daikinClosedBodySource?['CLOSED BODY D233; INSTALLED D235 AND OPEN D414 SOURCE ONLY; ACTUAL FIXING UNVERIFIED']:[]),...(meta.cimbaliFixedReferenceSource?['2025 DRAWING FIXED REF 604 X 600 X 558; NOMINAL604 X 547 X 558; CURRENT OCCUPIED EXTENT UNVERIFIED','BODY TOP548 RAIL558 TRAY190 OUTLET311; FEET PHI50 PITCH340 X315; STATIC ONLY']:[]),...(meta.sscFixedReferenceSource?['2020 DRAWING FIXED REF 740 X 625 X 715; BODY680 X 560 X 685; CURRENT OCCUPIED EXTENT UNVERIFIED','LEFT60 FRONT65 TOP30 SOURCE; MAINTENANCE REAR300 LEFT500 NOT CHECKED; UTILITIES EXCLUDED']:[]),...(meta.agvClosedSource?['BODY D460 + HANDLE14.5 = CLOSED D474.5; OPEN D851.5 SOURCE ONLY; NO SUPPORT CERT']:[]),...(meta.kzDoubleSource?['KZ DOUBLE EMPTY NET BODY; STAGES D400 X2; SOURCE GRID PITCH50; EXTRA SHELVES AND LINKING EXCLUDED; LOAD INSTALLATION UNVERIFIED']:[]),...(meta.zapA25706SingleSource?['STANDALONE W925 D515; CATALOGUE W900 D450; BASE FL110 ONLY; NO UPPER SHELVES','MODEL MESH 35X42 BAYS; DRAWING SCHEMATIC 7X7; NO SUPPORT OR LOAD CERT']:[]),...(meta.byfpVisibleSource?['VISIBLE 620 X 620 X 8; ASSEMBLY46 / BODY575 / OPENING585-595 SOURCE ONLY','TOP SLOT = ROOM-FACING UNDERSIDE; NO AIRFLOW OR INSTALL CERT']:[]),...(meta.epdClosedSource?['DISPLAY INNER H272 SOURCE; INNER W/D UNVERIFIED; CLOSED STATIC OFF; NO SUPPORT CERT']:[]),...(meta.okamura6hSingleSource?['STANDALONE W1240; NOMINAL/LINKED W1200 SOURCE ONLY; 5 LEVELS; LOAD UNVERIFIED']:[]),...(meta.yh650ReferenceScope?['STATIC EMPTY WALL REFERENCE; PAPER FIT, CUTTING, LOAD AND INSTALLATION UNVERIFIED']:[]),...(meta.yh650Source?['SHELF T15; LOCAL H82 TO 97; SOURCE SHELF TOP FL700 NOT APPLIED']:[]),...(meta.jtsb116lhReferenceScope?['STATIC OFF SIDE OPEN WALL REFERENCE; HAND CLEARANCE, FIXING, AIRFLOW AND INSTALLATION UNVERIFIED']:[]),...(meta.jtsb116lhSource?['BODY D219 PLUS REAR2; FIXED REFERENCE D221; SOURCE THROAT DATUM ONLY']:[]),...(meta.mih02cReferenceScope?['STATIC OFF INDUCTION; NO OPERATION, HEAT, LOAD, ELECTRICAL OR INSTALLATION VERIFICATION']:[]),...(meta.mih02cFixedSource?['CATALOG H120 + REAR LIP15; FIXED REFERENCE H135']:[]),...(meta.gk2509s3ReferenceScope?['STATIC HORIZONTAL WALL REFERENCE; FIXING, AIRFLOW AND INSTALLATION UNVERIFIED']:[]),...(meta.gk2509s3Source?['BODY D190 + REAR REFERENCE25; PROJECTED D215']:[]),...(meta.cl513ClosedReferenceScope?['STATIC OPAQUE CLOSED EXTERIOR; FIXING, ANTI-TIP, LOAD AND INSTALLATION UNVERIFIED']:[]),...(meta.cl513ClosedSource?['ONE CLOSED DOOR; 3 STATIC HINGE CUES / 12 DECORATIVE OPAQUE LOUVER CUES; NO INTERIOR OR AIRFLOW']:[]),...(meta.mod2StaticReferenceScope?['STATIC EMPTY HOPPER, CLOSED LID; OPERATION, LOAD, ELECTRICAL AND INSTALLATION UNVERIFIED']:[]),...(meta.mod2EmptyHopperSource?['HOPPER PHI190 H200 FL425; TRAY FL50; RECEIVER SOURCE125-140, SELECTED FL175 REFERENCE']:[]),...(meta.bkw62kWallFixingRequired?['BK-W62K: WALL FIXING AND REINFORCEMENT REQUIRED - UNVERIFIED; NO SAFETY CERTIFICATION']:[]),...(meta.bkw62kOpenSource?['OPEN D280; CLOSED D98 SOURCE ONLY; INSTALLED SEAT FL450 SOURCE ONLY; LOCAL SEAT Z144-171 APPROX']:[]),...(meta.basketStandReferenceScope?['STATIC STATIONARY THREE BASKETS; LOAD AND ASSEMBLY UNVERIFIED']:[]),...(meta.basketStandSource?['3 BASKETS EACH290 X330 X200 SOURCE; BOTTOM FL90/350/610 APPROX; WIRE DRAWING SCHEMATIC']:[]),...(meta.jcmcClosedReferenceScope?['STATIC CLOSED LID ONLY; CURRENT OCCUPIED EXTENT AND INSTALLATION UNVERIFIED']:[]),...(meta.jcmcClosedSource?['CLOSED1104 X743 X852; BODY1100 X690 X716 FL75 TO791; HINGE40 SOURCE','INTERIOR960 X550 X616 AND OPEN85 DEGREES SOURCE ONLY - NOT MODELED']:[]),...(meta.wireWagonReferenceScope?['STATIC SINGLE LOWEST SHELF REFERENCE; ADJUSTMENT, LOAD AND ROLLING UNVERIFIED']:[]),...(meta.wireWagonSource?['MAX BASKET D710 / 5 SETTINGS SOURCE; SHELF FL150 APPROX; WIRE DRAWING SCHEMATIC']:[]),...(meta.kallaxWallAnchoringRequired?['KALLAX: WALL FIXING REQUIRED - UNVERIFIED; UPRIGHT ONLY']:[]),...(meta.h80WallAnchoringRequired?['METOD H80-5: WALL FIXING REQUIRED - UNVERIFIED; RAIL D415 SOURCE ONLY']:[]),...(meta.checkoutProoferReference?.valid?(meta.checkoutProoferReference.type==='checkout'?['CATALOG H900 / DRAWING H910; +10 LOCATION AND HEIGHT ADJUSTMENT UNVERIFIED','OPENING 1155 X 577 X 647; FL POSITION AND DRAWER FACES APPROXIMATE']:['CASE D645 + HANDLE35 = CLOSED D680; LEG PITCH663 X 496; 55+663+55=773, W770 DIFF3','10 RAILS PITCH65; COMBINATION H1560 SOURCE ONLY - INSTALLATION UNVERIFIED']):[]),...(meta.bwWidthVariantReference?.valid?['WORKTOP H800 + BG150; DECK D540 / MODEL FLAT D530; SUPPORT/INSTALL UNVERIFIED','LEG DIA 38; PITCH '+meta.bwWidthVariantReference.legPitchXMm+' X 495; DATUM ENDPOINTS SCHEMATIC']:[]),...(meta.strictRefrigerationReference?.valid?['CLOSED REFERENCE D'+meta.strictRefrigerationReference.closedReferenceDepthMm+'; NOMINAL D'+meta.strictRefrigerationReference.nominalDepthMm+' + FRONT REF '+meta.strictRefrigerationReference.frontReferenceProjectionMm+'; SUPPORT / INSTALL UNVERIFIED',meta.strictRefrigerationReference.model==='HRF-120BT3'?'FRONT SOURCE DOORS 563 X 706; PANEL/FOOT DATUM; FOOT SHAPE NOT DRAWN':meta.strictRefrigerationReference.model==='RT-150MNCJ'?'SOURCE CLOSED DOORS 570 X 623; LEG PITCH1120 X 423; FOOT SHAPE NOT DRAWN; OPEN D1143 SOURCE ONLY':'FRONT SOURCE WIDTH POSITIONS 220/629/51; DATUM ENDPOINTS AND GLASS SEAM SCHEMATIC']:[]),...(meta.ft90ClosedReference?['BODY D600 + HANDLE26; CLOSED D626; OPEN D1143 SOURCE ONLY; NO SUPPORT CERT']:[]),...(meta.bw126BackguardReference?['WORKTOP H800 + BG H150 D60; FULL REFERENCE H950; DECK D540 / MODEL FLAT D530; NO SUPPORT CERT']:[]),...(meta.tre3sBackguardReference?['WORKTOP H850 + BG H150 D60; FULL REFERENCE H1000; 3 BOWLS D280; PLAN APPROXIMATE']:[]),...(meta.vedboTableOnlySource?['TABLE ONLY; NO CHAIRS; EXPLICIT SEATS 0; ROUNDED/LEG SHAPES APPROXIMATE; SUPPORT UNVERIFIED']:[]),...(meta.fosSingleShelfSource?['SINGLE SIDE; BASE PLUS 2 SHELVES; HEIGHT POSE ILLUSTRATIVE; SUPPORT AND LOAD UNVERIFIED']:[]),...(meta.frbcClosedExteriorSource?['CLOSED EXTERIOR; 12 STAGES SOURCE ONLY; NO INTERNAL TRAYS OR OPENING MODELED']:[]),...(meta.bsm126rBackguardReference?['WORKTOP H800 + BACKGUARD H150 D60; FULL REFERENCE H950; TOP SUPPORT NONE']:[]),...(meta.closedHandleReference?['CLOSED HANDLE +32MM; TOP SUPPORT NOT VERIFIED']:[]),...(meta.wallAnchoringRequired&&!meta.h80WallAnchoringRequired&&!meta.kallaxWallAnchoringRequired&&!meta.bkw62kWallFixingRequired?['BILLY: WALL ANCHORING REQUIRED BY MAKER; ACTUAL FIXING UNVERIFIED']:[]),
    'NOT FOR FABRICATION, INSTALLATION OR APPROVAL - NOT JIS CERTIFIED',
  ];
  labels.forEach((v,i)=>text('EQ_INFO',0,top+(labels.length-1-i)*th*1.7,v,{ROLE:'drawing-info',...(!i?{...identity,...dimensions,...official,...fixedFields,...refFields}:{})}));
  push(0,'ENDSEC',0,'EOF');
  return out.join('\r\n')+'\r\n';
}
export function equipmentDrawingDxfBlob(doc:FloorplanDocument,fixtureId:string):Blob{return new Blob([buildEquipmentDrawingDxf(doc,fixtureId)],{type:'application/dxf'});}

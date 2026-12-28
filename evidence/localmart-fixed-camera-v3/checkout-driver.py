#!/usr/bin/env python3
"""LOCAL MART V3 checkout-only fixed whole-fixture framing static probes only; no render."""
import argparse,hashlib,importlib.util,json,pathlib,sys
import bpy
from mathutils import Vector
PLAN='c43c2bc552fbc4f986d5244450a352ca55d20943abed11b97b5f0c8cd18cae9e'
V2HOLD='24161e21634eedef3fb1f8bfbd5b8fedc8b61b8ce650e35184b8e74f471a37b7'
DRIVER='c96249ee5b81a4e2db1f46a0b1bee35d669bbd0df2b8275cfe747643c3e9030b'
STATIC='bb757db65b663a74f51e5ccf3b7a439dfe8b222c2853f7072ce0b9d9f036da35'
STILLS='f9edc4d2c713772fe69887fd623d1971cb78b070a4fdca8b5fc90dd82ccb5d3e'
IMPORTED='311fa408c38c4bbc9e4f90c8f157f05dfca38754490c6ca18d60e63fce967858'
IDS=['I-checkout-v3']
def H(b):return hashlib.sha256(b).hexdigest()
def need(v,m):
 if not v:raise ValueError(m)
def read(p,h):
 need(p.is_file()and not p.is_symlink(),'regular '+str(p));b=p.read_bytes();need(H(b)==h,'SHA '+str(p));return b
def module(p):
 read(p,DRIVER);s=importlib.util.spec_from_file_location('static_v1',p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
def projection(base,objects,s,plan):
 eye=base.xyz(s['eyeMm']);t=base.xyz(s['targetMm']);f=(t-eye).normalized();right=f.cross(Vector((0,0,1))).normalized();up=right.cross(f).normalized()
 pts=[];behind=0;mesh=0;allnative=[];lens=s['lensMm'];sensor=plan['sensorWidthMm'];sv=sensor*plan['aspect'][1]/plan['aspect'][0];sid=s['targetFixtureId']
 for o in objects:
  if o.type!='MESH'or base.object_role(o)['sourceId']!=sid:continue
  mesh+=1
  for v in o.data.vertices:
   w=o.matrix_world@v.co;allnative.append([1000*w.x+5400,4800-1000*w.y,1000*w.z]);q=w-eye;z=q.dot(f)
   if z<=plan['nearClipMm']/1000:behind+=1
   else:pts.append([.5+q.dot(right)*lens/(sensor*z),.5+q.dot(up)*lens/(sv*z)])
 need(mesh and pts and mesh in (4,5),'source target projected mesh roster')
 mn=[min(v[i]for v in pts)for i in (0,1)];mx=[max(v[i]for v in pts)for i in (0,1)]
 aabb=[[min(v[i]for v in allnative)for i in range(3)],[max(v[i]for v in allnative)for i in range(3)]]
 # Equivalent actual imported original source bounds; 0.001mm numerical precision guard, no reshape.
 expected=s['sourceExpectedAabbMm'];need(max(abs(aabb[j][i]-expected[j][i])for i in range(3)for j in (0,1))<.001,'actual source target bounds')
 return {'sourceId':sid,'sourceAabbMm':aabb,'meshCount':mesh,'vertices':len(pts)+behind,'verticesAtOrBehindNear':behind,'bboxNormalizedBottomLeft':[mn,mx],'sizePx':[(mx[0]-mn[0])*640,(mx[1]-mn[1])*360],'projectionPass':behind==0 and min(mn)>=.04 and max(mx)<=.96,'scope':'complete geometric projection only; not visibility/operation/readability'}
def main():
 p=argparse.ArgumentParser()
 for n in ['raw','native','canonical','compare','phase0','original-plan','static','stills','driver','v2-hold','plan','out']:p.add_argument('--'+n,type=pathlib.Path,required=True)
 a=p.parse_args(sys.argv[sys.argv.index('--')+1:]);need(not a.out.exists(),'fresh output')
 r={'terminal':'HOLD','scope':'static independent checkout source camera whole-fixture framing, no rendered quality or physical passability','rendererAdmission':False,'videoAdmission':False,'packageAdmission':False}
 try:
  need(bpy.app.version_string=='4.3.2','Blender exact version');base=module(a.driver)
  raw=read(a.raw,base.RAW);native=json.loads(read(a.native,base.NATIVE));read(a.canonical,base.CANON);c=json.loads(read(a.compare,base.COMPARE));p0=json.loads(read(a.phase0,base.PHASE0));original=json.loads(read(a.original_plan,base.PLAN));static=json.loads(read(a.static,STATIC));stills=json.loads(read(a.stills,STILLS));p2=json.loads(read(a.plan,PLAN));hold=json.loads(read(a.v2_hold,V2HOLD))
  need(hold['terminal']=='HOLD' and hold['unchanged'] and hold['shots'][0]['pass'] and not hold['shots'][1]['pass'] and hold['shots'][1]['projection']['projectionPass'] and hold['shots'][1]['probes']['targetHitCount']==0 and p2['v2HoldSHA']==V2HOLD,'preserved V2 HOLD exact')
  need(c['terminal']=='LOCALMART_RAW_A0_A1_STATIC_REFERENCE_PASS_ONLY'and c['wholeGlbByteExact'] and p0['canonicalSha']==base.CANON and p0['importPass']==21,'raw source lineage')
  need(static['terminal']=='LOCALMART_FIXED_CAMERA_STATIC_PROBES_PASS_ONLY'and all(static['gates'].values())and static['geometryMaterialUnchanged']and static['import']['geometryMaterialFingerprint']==IMPORTED,'prior static baseline')
  need(stills['terminal']=='LOCALMART_THREE_FIXED_STILLS_TECHNICAL_ONLY_VISUAL_REVIEW_PENDING'and stills['importedFingerprintBefore']==stills['importedFingerprintAfter']==IMPORTED,'prior actual stills')
  evidence={x['id']:x for x in stills['frames']};need(evidence['I-central']['targetProjection']['fullyWithinImage']and not evidence['I-refrigeration']['targetProjection']['fullyWithinImage']and not evidence['I-checkout']['targetProjection']['fullyWithinImage'],'prior exact crop evidence')
  need(native['project']['id']=='fiction-localmart'and not native['ceilings']and len(native['fixtures'])==21 and base.raw_opening(raw)==static['entry'],'native source constraints')
  need([s['id']for s in p2['shots']]==IDS and p2['sourceRawSHA']==base.RAW and p2['sourceGeometryFingerprint']==IMPORTED and p2['gates']['fullFixtureProjectionMargin']==.04,'exact V3 checkout prereg')
  need(all(p2['gates'][k]==original[k]for k in ('eyeMarginMm','nearFrustumProbeMm','targetRayHalfOffsetMm','targetHitsMinimumOf5','targetCenterRequired','sensorWidthMm','aspect','nearClipMm')),'unchanged original static gates')
  # Source front correction independently verify exact root; no screen orientation invented.
  import struct
  glb=json.loads(raw[20:20+struct.unpack_from('<I',raw,12)[0]])
  pos=[n for n in glb['nodes']if n.get('extras',{}).get('selectableId')=='fx-mart-pos'and n.get('extras',{}).get('importedAssetId')]
  need(len(pos)==1 and pos[0]['extras']['importedAssetFrontCorrectionMilliDegrees']==180000 and pos[0]['extras']['importedAssetRotationMilliDegrees']==0,'source checkout front transform')
  bvh,role,tri,nmesh,objects=base.init_bvh(a.raw);finger=base.digest(objects);rt,rs=base.fixture_role_triangles(objects)
  need(finger==IMPORTED and tri==86690 and nmesh==975 and rt==static['import']['fixtureRoleTriangles']and rs==static['import']['fixtureRoleSourceSha'],'unchanged imported source')
  # Recompute both independent revised views using the original BVH contract.
  r['shots']=[]
  for s in p2['shots']:
   probes=base.probes(s,original,bvh,role);proj=projection(base,objects,s,original)
   r['shots'].append({'id':s['id'],'probes':probes,'projection':proj,'pass':probes['pass']and proj['projectionPass']})
  r['source']={'rawSha':base.RAW,'nativeSha':base.NATIVE,'canonicalSha':base.CANON,'originalPlanSha':base.PLAN,'originalStaticSha':STATIC,'originalStillsReceiptSha':STILLS,'planV3Sha':PLAN,'priorV2HoldSha':V2HOLD}
  r['importedFingerprintBefore']=finger;r['importedFingerprintAfter']=base.digest(objects);r['unchanged']=r['importedFingerprintBefore']==r['importedFingerprintAfter'] and H(a.raw.read_bytes())==base.RAW
  need(r['unchanged']and all(s['pass']for s in r['shots']),'V3 checkout whole-fixture projection/static gates')
  r['terminal']='LOCALMART_V3_CHECKOUT_FRAMING_STATIC_PASS_ONLY'
 except Exception as e:r['error']=str(e)
 a.out.write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n');print(r['terminal'],r.get('error'));return 0 if r['terminal']=='LOCALMART_V3_CHECKOUT_FRAMING_STATIC_PASS_ONLY'else 2
if __name__=='__main__':sys.exit(main())

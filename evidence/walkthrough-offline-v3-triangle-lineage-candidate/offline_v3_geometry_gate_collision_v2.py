#!/usr/bin/env python3
"""Blender-only static BVH gate for exact frozen offline v3 frame120.

Separate V2: exact actual unoriented source-face lineage, original V1 HOLD retained.
No camera/light creation, rendering, encoding, producer or ledger writes.
Visual fidelity remains HOLD because 64 inverse-winding raw faces were removed.
This is a surface/intersection diagnostic, not usable circulation/door/quality approval.
"""
import argparse,hashlib,importlib.util,json,math,os
from pathlib import Path
import struct,sys
sys.dont_write_bytecode=True
import bpy
from mathutils import Vector

PINS={
 'walkthrough_offline_ledger_v3.py':'0e77b446f25bee9697dc256407fd671cc68c3bb7cc82aad298f08802d03f73bb',
 'walkthrough_offline_preflight_v3.py':'ba47a0c8b2b352bdea08c25b65008b1a8287a6ec37cb3c522074e0c63e9ba173',
 'walkthrough_offline_package_v3.py':'021a5c95f92a0095c87933b0a6273b7f2615aae4c989adb1d66e27a93a1edd61',
 'walkthrough_frame_ledger_v1.py':'32c3fd9daf0eff7a8b98fd445c8e380b083c8ac30766eee0e33a4797561c758a',
 'walkthrough_package_preflight_v1.py':'d32afe983880a79313fb9e4c327669595c0dd1528dfbdabd18408453720a2892',
 'walkthrough_camera_math_v1.py':'276178e44df811f3e8e4c42ccee108d3e960d9ea4c5c728fa5351d6944585386'}
LINEAGE='dcd4aa0a82fa503a833ce9ae98674cf631b9b0961d6029dee79c5e5dca899bac'
INITIAL_HOLD='0d481863e227f63460fa6e3a3cffddc1d8423e186c6a4469b1b8ea32befcb2cf'
LINEAGE_BINARY='0dfe9af0f3e67643ecf15327fa5e14e7315f61d1a81afdcafe76a71b1918e2b4'
LINEAGE_FINGERPRINT='e855d206fc50213c43b87a2cda0c8df4c705c928c1ae28a6b450030ff1c6754b'
BASE_HELPER='bb4bc13b0c6a9a15b17af6deff921c43b092b49e64e9fce793c17c4097966704'
ARCHIVE='8933e28cab98c12364cf8ab03af33b9520095f55af2753003ecbd8fc9ea905e5'
RECEIPT='5a36c7c658f6239b95a23f9a96562e9a86268f0874bd2c625d58ff518c491661'
JOB='b7692d5b674ca179f583d08d02b421c9352c3fb641a3ba425fbebbc48e142100'
JOURNAL='4a73ad63deed3922933f54b184df44a5b859da301cfb47cb71b98f380071e045'
HANDOFF='f75a7deaef4ff4f5e862b54ab837d3b8b0b23f68190ef95b5efedbcc6cc63ce8'
PLAN='dbcde142c51fd77a2401246fb87e8ea6ad5b21b1c6eb770f39451afa59aa6316'
SCENE='12d92d61afc1c8c19f6066fe8c53d0962a2b109d64d6090bed11275f19313701'
DOOR='opening-fictional-cafe-morning-light-entry'
POSE='c5a476416dea7b7e18318b65b546c2c7ee976ff10abfa284a9075cae75c7a982'
FRAME=120
FLAGS={'rendererAdmission':False,'packageAdmission':False,'videoAdmission':False,'audio':'none','video':'none'}
MARGIN=.23;NEAR=.35;STEP=.05
def sha(raw):return hashlib.sha256(raw).hexdigest()
def hashfile(path):
 h=hashlib.sha256()
 with path.open('rb')as f:
  for block in iter(lambda:f.read(1024*1024),b''):h.update(block)
 return h.hexdigest()
def need(value,code):
 if not value:raise ValueError(code)
def canonical(x):return json.dumps(x,sort_keys=True,separators=(',',':'),ensure_ascii=False,allow_nan=False).encode()
def exact(path,pin):
 raw=path.read_bytes();need(sha(raw)==pin,'input-sha:'+path.name);return raw
def module(name,path,pin):
 exact(path,pin);s=importlib.util.spec_from_file_location(name,path);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
def add_args(p):
 for k in ('scripts-root','geometry-helper','native-dir','producer-dir','package','preflight-receipt','ledger-root','handoff','triangle-lineage-receipt','initial-static-hold'):
  p.add_argument('--'+k,type=Path,required=True)
def inputs(args):
 need(bpy.app.version_string=='4.3.2','blender-version')
 for n,h in PINS.items():exact(args.scripts_root/n,h)
 sys.path.insert(0,str(args.scripts_root))
 import walkthrough_offline_ledger_v3 as o
 import walkthrough_offline_package_v3 as v
 import walkthrough_frame_ledger_v1 as l
 import walkthrough_camera_math_v1 as c
 base=module('reviewed_w5_bvh_helpers',args.geometry_helper,BASE_HELPER)
 src=args.native_dir;prod=args.producer_dir
 paths={'native':src/'cafe.floorplan.json','canonical':src/'cafe-canonical-source.json','sidecar':src/'cafe-walkthrough-plan-v1.json','scene':prod/'worker/offline-diagnostic.glb','producerManifest':prod/'manifest.json','supervisor':prod/'supervisor.json','worker':prod/'worker/receipt.json'}
 data={k:l.safe_read(path,v.CAPS[k])for k,path in paths.items()};v.exact_inputs(data)
 archive=exact(args.package,ARCHIVE);raw=exact(args.preflight_receipt,RECEIPT);hraw=exact(args.handoff,HANDOFF)
 verified=json.loads(raw);context={'receipt':raw,'receiptSha':RECEIPT,'jobSha':JOB,'archive':archive,'archiveSha':ARCHIVE,'inputs':data,'settings':verified['job']['settings']}
 job=o.verified_job(context)
 need(job['sceneSha256']==SCENE and job['frameRate']==24 and job['frameCount']==312 and job['settings']=={'width':1280,'height':720,'samples':32,'profile':'planned-blender-cycles-offline-v3-not-admitted'},'job-identity')
 selected=o.cold_handoff(args.ledger_root,context,JOURNAL,mode='benchmark',expected_plan_sha=PLAN,benchmark_index=FRAME)
 need(canonical(selected)==canonical(json.loads(hraw))and selected['selected']['slot']['index']==FRAME,'handoff-not-current')
 pose=c.audit(data['native'],data['canonical'],data['sidecar'],v.PINS['native'],v.PINS['canonical'],v.PINS['sidecar'])
 need(pose['poseSetSha256']==POSE==job['cameraSourceMathPoseSetSha256']and canonical(pose['frames'][FRAME])==canonical(selected['selected']['pose']),'camera-pose-mismatch')
 return o,c,base,context,job,selected,pose,paths
def raw_triangle_count(raw):
 n=struct.unpack_from('<I',raw,12)[0];j=json.loads(raw[20:20+n]);count=0
 for node in j['nodes']:
  if 'mesh'not in node:continue
  for p in j['meshes'][node['mesh']]['primitives']:
   total=j['accessors'][p.get('indices',p['attributes']['POSITION'])]['count']
   need(total%3==0 and p.get('mode',4)==4,'non-triangle-primitive');count+=total//3
 return count
def sampled_40hz(c,doc,plan,coords,elev,bvh,role,base):
 total=segments=near=0;nearest=math.inf;maxseg=0.;issues=[];rows=[];global_tick=0
 for shot in plan['shots']:
  count=round(shot['durationSeconds']*40);need(count==shot['durationSeconds']*40 and len(shot['position']['keys'])==2,'bounded-track')
  prev=None;prev_quat=None
  for tick in range(count+1):
   pose,q=c.frame_pose(shot,{'index':global_tick+tick,'localFrame':tick},40,plan['aspect'],coords,elev,prev_quat);prev_quat=q
   x=Vector(pose['blenderEyeM']);f=Vector(pose['blenderForward']).normalized();up=Vector(pose['blenderUp']).normalized();right=f.cross(up).normalized()
   hit=base.hit_summary(bvh.find_nearest(x),role)
   if hit is None or hit['distanceM']<MARGIN:issues.append({'kind':'eye-margin','shot':shot['id'],'tick':tick,'hit':hit})
   if hit:nearest=min(nearest,hit['distanceM'])
   if prev is not None:
    distance=(x-prev).length;segments+=1;maxseg=max(maxseg,distance)
    if distance>STEP:issues.append({'kind':'segment-step','shot':shot['id'],'tick':tick,'distanceM':distance})
    if distance>0:
     cross=base.hit_summary(bvh.ray_cast(prev,(x-prev).normalized(),distance),role)
     if cross:issues.append({'kind':'segment-hit','shot':shot['id'],'tick':tick,'hit':cross})
   hf=math.tan(math.radians(pose['lens']['horizontalFovDeg'])/2);vf=math.tan(math.radians(pose['lens']['verticalFovDeg'])/2)
   for a,b in base.DIRECTIONS:
    q=base.hit_summary(bvh.ray_cast(x,(f+right*(a*hf)+up*(b*vf)).normalized(),NEAR),role);near+=1
    if q:issues.append({'kind':'near-frustum-hit','shot':shot['id'],'tick':tick,'direction':[a,b],'hit':q})
   rows.append({'shotId':shot['id'],'localTick':tick,'eyeM':pose['blenderEyeM'],'eyeDistanceM':hit['distanceM']if hit else None});prev=x;total+=1
  global_tick+=count # no continuous segment across cut
 return {'samples':total,'segments':segments,'nearFrustumProbes':near,'minEyeM':nearest if math.isfinite(nearest)else None,'maxSegmentM':maxseg,'issueCount':len(issues),'firstIssues':issues[:100],'witnessSha256':sha(canonical(rows))}
def static_gate(args):
 o,c,base,context,job,selected,pose,paths=inputs(args)
 scene_raw=context['inputs']['scene'];need(sha(scene_raw)==SCENE,'source-scene')
 count=raw_triangle_count(scene_raw);need(count==187018,'raw-triangle-count')
 # The Blender importer reads this exact regular private source. No legacy
 # browser GLB/fingerprint is assumed equal to the current offline source.
 bvh,role,triangles,mesh_objects,imported=base.init_bvh(paths['scene'])
 # V1 evidence remains exact and immutable; V2 is not a rendering-equivalence gate.
 old=json.loads(exact(args.initial_static_hold,INITIAL_HOLD));need(old['terminal']=='HOLD_STATIC_INPUT_OR_GEOMETRY'and old['issue']=='imported-triangle-count','initial-hold-drift')
 lineage=json.loads(exact(args.triangle_lineage_receipt,LINEAGE));rows=lineage['rows'];dups=[r for r in rows if r['duplicateIndexPairs']]
 need(lineage['terminal']=='OFFLINE_V3_UNORIENTED_TRIANGLE_LINEAGE_PASS_ONLY' and lineage['sceneSha256']==SCENE and lineage['blenderVersion']==bpy.app.version_string and lineage['blenderBinarySha256']==LINEAGE_BINARY==hashfile(Path(bpy.app.binary_path)) and lineage['importedFingerprint']==LINEAGE_FINGERPRINT and lineage['issues']==[],'lineage-identity')
 need(len(rows)==mesh_objects==lineage['meshNodeCount']==1070 and len({r['nodeIndex']for r in rows})==1070 and all(r['roleExact'] and r['expectedUnorientedSha256']==r['actualUnorientedSha256']==r['evaluatedUnorientedSha256'] and r['uniqueIndexTriangles']==r['importTriangles']==r['evaluatedTriangles'] and r['evaluatedWorldMatrixExact']for r in rows),'lineage-per-node')
 need(len(dups)==16 and all(r['meshIndex']==1004 and len(r['duplicateIndexPairs'])==4 and r['rawTriangles']-r['importTriangles']==4 and r['orientedMissing']==4 and r['orientedAdded']==0 for r in dups) and all(r['rawTriangles']==r['importTriangles'] and r['orientedMissing']==r['orientedAdded']==0 for r in rows if not r['duplicateIndexPairs']),'lineage-duplicate-delta')
 need(hashfile(paths['scene'])==SCENE and count==lineage['rawTriangleCount']==sum(r['rawTriangles']for r in rows)==187018 and triangles==lineage['actualTriangleCount']==lineage['evaluatedTriangleCount']==sum(r['importTriangles']for r in rows)==count-64,'imported-unoriented-triangle-count')
 start=base.digest(imported);need(start==LINEAGE_FINGERPRINT,'fresh-import-fingerprint-not-lineage')
 doc=json.loads(context['inputs']['native']);side=json.loads(context['inputs']['sidecar']);coords,elev=c.native_context(doc,side)
 expected={f['id']for f in doc['fixtures']}
 seen={base.object_role(x)['sourceId']for x in imported if x.type=='MESH'and base.object_role(x)['sourceProps'].get('importedAssetVerifiedSha256')}
 need(len(expected)==30 and seen==expected,'native-fixture-roster')
 gate24=base.frame_probe(pose['frames'],bvh,role)
 gate40=sampled_40hz(c,doc,side,coords,elev,bvh,role,base)
 op=[x for x in doc['openings']if x['id']==DOOR]
 need(len(op)==1 and op[0]['operation']=='sliding'and op[0]['leafCount']==2 and op[0]['width']==1.6 and op[0]['height']==2.1 and selected['selected']['pose']['transitionAtFirstFrame']=={'kind':'hard-cut','reason':'closed-door-reference','openingId':DOOR},'closed-door-source')
 leaves=[base.object_role(x)for x in imported if x.type=='MESH'and base.object_role(x)['sourceId']==DOOR and base.object_role(x)['sourceProps'].get('openingDoorLeaf')is True]
 need(len(leaves)==2 and {x['sourceProps']['leafIndex']for x in leaves}=={0,1},'closed-door-leaf-roster')
 door_rays=[]
 for x in (.15,.95):
  h=base.hit_summary(bvh.ray_cast(Vector((x,-6.15,1.62)),Vector((0,1,0)),.8),role)
  door_rays.append({'originM':[x,-6.15,1.62],'direction':[0,1,0],'maxM':.8,'hit':h})
 door_ok=all(h['hit']and h['hit']['role']['sourceId']==DOOR and h['hit']['role']['sourceProps'].get('openingDoorLeaf')is True for h in door_rays)and {h['hit']['role']['sourceProps']['leafIndex']for h in door_rays}=={0,1}
 need(base.digest(imported)==start and hashfile(paths['scene'])==SCENE,'imported-scene-mutated')
 # Current ledger remains all-pending, no generated frame or receipt.
 again=o.cold_handoff(args.ledger_root,context,JOURNAL,mode='benchmark',expected_plan_sha=PLAN,benchmark_index=FRAME)
 need(canonical(again)==canonical(selected),'handoff-changed')
 ok=gate24['frames']==312 and gate24['nearFrustumProbes']==1560 and not gate24['issues']and gate40['samples']==522 and gate40['segments']==520 and gate40['nearFrustumProbes']==2610 and gate40['issueCount']==0 and door_ok
 report={'terminal':'OFFLINE_V3_STATIC_COLLISION_V2_PASS_ONLY'if ok else 'HOLD_STATIC_COLLISION_V2','source':{'archiveSha256':ARCHIVE,'sceneSha256':SCENE,'jobFingerprintSha256':JOB,'preflightReceiptSha256':RECEIPT,'journalSha256':JOURNAL,'handoffSha256':HANDOFF,'planSha256':PLAN,'poseSetSha256':POSE,'frameIndex':FRAME},'blenderVersion':bpy.app.version_string,'blenderBinarySha256':hashfile(Path(bpy.app.binary_path)),'geometryHelperSha256':BASE_HELPER,'gateDriverSha256':hashfile(Path(__file__)),'sourcePins':PINS,'meshTriangles':triangles,'rawMeshTriangles':count,'importedUnorientedMeshTriangles':triangles,'inverseWindingDuplicatesRemoved':64,'triangleLineageReceiptSha256':LINEAGE,'initialStaticHoldSha256':INITIAL_HOLD,'visualFidelity':'HOLD_INVERSE_WINDING_SOURCE_FACE_REMOVAL','meshObjects':mesh_objects,'sourceFixtureCount':len(seen),'importedFingerprint':start,'thresholds':{'sampleMarginM':MARGIN,'nearFrustumM':NEAR,'maxSegmentM':STEP},'frame24':gate24,'continuous40':gate40,'door':{'sourceOpeningId':DOOR,'leafObjects':leaves,'rays':door_rays,'staticLeafRayGate':door_ok,'noCrossCutInterpolation':True},**FLAGS,'scope':'static surface/intersection and authored closed-leaf reference only; not body clearance, actual door operation, egress, visual quality, or renderer execution admission'}
 return report,base,imported,selected
def main():
 p=argparse.ArgumentParser();add_args(p);p.add_argument('--out',type=Path,required=True);a=p.parse_args(sys.argv[sys.argv.index('--')+1:])
 need(not a.out.exists()and not a.out.is_symlink(),'fresh-gate-receipt')
 try:report,*_=static_gate(a)
 except Exception as e:report={'terminal':'HOLD_STATIC_COLLISION_V2_INPUT_OR_GEOMETRY','issue':str(e),**FLAGS}
 with a.out.open('x',encoding='utf-8')as f:json.dump(report,f,ensure_ascii=False,indent=2,allow_nan=False);f.write('\n')
 print(report['terminal'])
 if report['terminal']!='OFFLINE_V3_STATIC_COLLISION_V2_PASS_ONLY':raise SystemExit(2)
if __name__=='__main__':main()

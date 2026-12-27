#!/usr/bin/env python3
"""V3 installed-fixtures-only gaze static probe on frozen W5 direct, no render or source changes."""
import argparse,collections,hashlib,importlib.util,json,math,pathlib,sys
from fractions import Fraction
import bpy
W5='6d1ad9558e4e65a6e37d961ac97c493c8fa5d6fc9d616aa4c6980f1711cd5d87'
OLD_STATIC='5479bc91933dedf77ede9cdf733d05fd1969e3d7aeb252077b278309f5711107'
BASE_SCRIPT='bb4bc13b0c6a9a15b17af6deff921c43b092b49e64e9fce793c17c4097966704'
NATIVE='e95789f17a4b1c99762decba0dc460683cb89130fa88758569343e4a370fd2b7'
CANON='540e8848632bf3cd45e7df611b5dc7defd509e32ffb358ffab8bafac4586f098'
OLD_PLAN='5da23bda04620c8c09cd69def4f32be74ea65f95ecd66843d2ae18fa657f98a5'
NEW_PLAN='83992e1768da6ca3ffbfb8ca145bbc9fdd0b0ee8cd8d75d4f5f031014bde0595'
NEW_POSE='d9d937e5342ff32f17db77073dba7977eb5b025366cd7d758c7b0cc960999c62'
OLD_POSE='c5a476416dea7b7e18318b65b546c2c7ee976ff10abfa284a9075cae75c7a982'
MATH_SHA='276178e44df811f3e8e4c42ccee108d3e960d9ea4c5c728fa5351d6944585386'
PREFLIGHT_SHA='d32afe983880a79313fb9e4c327669595c0dd1528dfbdabd18408453720a2892'
LEDGER_SHA='32c3fd9daf0eff7a8b98fd445c8e380b083c8ac30766eee0e33a4797561c758a'
PATH_SHA='d073736898556920de0bf4877d3cac0a1b280c1f37124268574dbc7410fba41c'
FEATURES=[('fixture-fictional-cafe-morning-light-seat3-t','fixture',120,171),('fixture-fictional-cafe-morning-light-pickup-table-reference','fixture',236,264),('fixture-fictional-cafe-morning-light-display','fixture',298,312)]
V1_STATIC='a7c1f28817fd25a74f046863f7275c3ee52f1563e3425feec08e343576dfd1de'
V2_STATIC='d3f7172480b1a830dfa5ac8a0e98c2c7616a7053135824632ab0b338a271ac3a'
def H(b):return hashlib.sha256(b).hexdigest()
def need(v,msg):
 if not v:raise ValueError(msg)
def read(p,expected):
 b=p.read_bytes();need(H(b)==expected,'SHA mismatch '+p.name);return b
def module(name,path,expected):
 read(path,expected);spec=importlib.util.spec_from_file_location(name,path);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);return m
def main():
 p=argparse.ArgumentParser();p.add_argument('--lineage',type=pathlib.Path,required=True);p.add_argument('--math-dir',type=pathlib.Path,required=True);p.add_argument('--input-dir',type=pathlib.Path,required=True);p.add_argument('--w5-directory',type=pathlib.Path,required=True);p.add_argument('--candidate',type=pathlib.Path,required=True);p.add_argument('--out',type=pathlib.Path,required=True);a=p.parse_args(sys.argv[sys.argv.index('--')+1:]);need(not a.out.exists(),'fresh output')
 out={'terminal':'HOLD','scope':'gaze-only source-math and frozen historical W5 direct geometry static; not package/job admission, render, collision safety or optical appearance','rendererAdmission':False,'videoAdmission':False,'packageAdmission':False}
 try:
  base=module('reviewed_static_bvh',a.lineage/'static-bvh-probe.py',BASE_SCRIPT)
  old_report=json.loads(read(a.lineage/'W5-static-bvh.json',OLD_STATIC));need(old_report['terminal']=='STATIC_GEOMETRY_CAMERA_PROBES_PASS_ONLY','baseline HOLD')
  v1=json.loads(read(a.lineage/'cafe-gaze-reference-v1-static.json',V1_STATIC));need(v1['terminal']=='GAZE_STATIC_TARGET_GATES_PASS_ONLY' and v1['interiorUnclassifiedCount']==83,'V1 actual static lineage')
  v2=json.loads(read(a.lineage/'cafe-gaze-smooth-reference-v2-static.json',V2_STATIC));need(v2['terminal']=='GAZE_STATIC_HOLD' and v2['interiorUnclassifiedCount']==104 and not v2['gates']['interiorUnclassifiedAtMost96Of192'],'V2 actual HOLD retained')
  for name,h in [('walkthrough_camera_math_v1.py',MATH_SHA),('walkthrough_package_preflight_v1.py',PREFLIGHT_SHA),('walkthrough_frame_ledger_v1.py',LEDGER_SHA)]:read(a.math_dir/name,h)
  sys.path.insert(0,str(a.math_dir));import walkthrough_camera_math_v1 as cm
  oldpath=module('reviewed_old_path',a.math_dir/'old-cafe-path.py',PATH_SHA)
  nr=read(a.input_dir/'cafe.floorplan.json',NATIVE);cr=read(a.input_dir/'cafe-canonical-source.json',CANON);old=read(a.input_dir/'cafe-walkthrough-plan-v1.json',OLD_PLAN);new=read(a.candidate,NEW_PLAN)
  before=cm.audit(nr,cr,old,NATIVE,CANON,OLD_PLAN);after=cm.audit(nr,cr,new,NATIVE,CANON,NEW_PLAN)
  need(before['poseSetSha256']==OLD_POSE and after['poseSetSha256']==NEW_POSE,'pose set')
  f0,f1=before['frames'],after['frames'];fixed=['index','shotId','levelId','localFrame','timeSecondsExact','localTimeSecondsExact','firstFrameOfShot','transitionAtFirstFrame','planEyeMmFL','gltfEyeM','blenderEyeM','lens']
  need(len(f0)==len(f1)==312 and f0[:120]==f1[:120]and all(all(x[k]==y[k]for k in fixed)for x,y in zip(f0,f1)),'route/eye/lens/cut unchanged')
  plan=json.loads(new)
  class Adapter:
   H_FOV=oldpath.H_FOV;V_FOV=oldpath.V_FOV
   @staticmethod
   def obstruction_samples():
    for si,samples in enumerate(oldpath.obstruction_samples()):
     if si==0:yield samples;continue
     s=plan['shots'][1];out=[]
     for row in samples:
      t=Fraction(str(row['seconds']))-5
      aim=cm.sample_track(s['aim']['track'],t);g=cm.gltf_point(aim['xMm'],aim['yMm'],aim['flMm'],9,11.5,0)
      # Exactly old eye samples, changed gaze target only.
      out.append({**row,'blenderTargetXYZm':cm.blender_vec(g)})
     yield out
  glb=a.w5_directory/'direct-include-registered.glb';read(glb,W5)
  bvh,role,tri,mesh_count,imported=base.init_bvh(glb);initial=base.digest(imported)
  need(bpy.app.version_string==old_report['blenderVersion']and tri==old_report['meshTriangles']and initial==old_report['importedFingerprintBefore'],'exact baseline imported source')
  legacy=base.legacy_probe(Adapter,bvh,role);frames=base.frame_probe(f1,bvh,role);oldf=old_report['current24fps']['allFrameWitnesses'];newf=frames['allFrameWitnesses']
  need(len(oldf)==len(newf)==312,'frame witness count')
  eye_exact=all(x['eyeMarginM']==y['eyeMarginM']for x,y in zip(oldf,newf))
  exterior_exact=oldf[:120]==newf[:120]
  features=[]
  for ident,kind,first,end in FEATURES:
   rows=newf[first:end];need(len(rows)==end-first,'hold coverage')
   need(kind=='fixture','installed feature only')
   ok=[r for r in rows if r['firstForwardHit']is not None and r['firstForwardHit']['role']['sourceId']==ident]
   need(all(r['shotId']=='interior'for r in rows),'hold scope')
   counts=collections.Counter((r['firstForwardHit']['role']['sourceId']or r['firstForwardHit']['role']['object'])if r['firstForwardHit']else 'no-hit'for r in rows)
   features.append({'id':ident,'kind':kind,'range':[first,end],'count':len(rows),'qualified':len(ok),'qualifiedFraction':len(ok)/len(rows),'gate70Percent':10*len(ok)>=7*len(rows),'firstHitCounts':dict(counts)})
  unknown=sum(r['firstForwardHit']is not None and r['firstForwardHit']['role']['role']=='unclassified'for r in newf[120:])
  max_rate=0.
  for x,y in zip(f1[120:],f1[121:]):
   d=max(-1.,min(1.,cm.dot(x['blenderForward'],y['blenderForward'])));max_rate=max(max_rate,math.degrees(math.acos(d))*24)
  final=base.digest(imported);need(initial==final and H(glb.read_bytes())==W5,'source mutation')
  gates={'sourceExact':True,'routeEyeExact':eye_exact,'exterior120Exact':exterior_exact,'legacySegments520AndNoIssues':legacy['segments']==520 and legacy['nearFrustumProbes']==2610 and not legacy['issues'],'frames312AndNoIssues':frames['frames']==312 and frames['nearFrustumProbes']==1560 and not frames['issues'],'allThreeHoldGates':all(x['gate70Percent']for x in features),'interiorUnclassifiedAtMost96Of192':unknown<=96,'minimumEyeUnchanged':legacy['minEyeToMeshSurfaceM']==old_report['legacy40Hz']['minEyeToMeshSurfaceM']}
  out.update({'terminal':'GAZE_STATIC_TARGET_GATES_PASS_ONLY'if all(gates.values())else 'GAZE_STATIC_HOLD','gates':gates,'candidateSHA':NEW_PLAN,'candidatePoseSetSHA':NEW_POSE,'priorPoseSetSHA':OLD_POSE,'baselineStaticSHA':OLD_STATIC,'glbSHA':W5,'importedFingerprintBefore':initial,'importedFingerprintAfter':final,'legacy40Hz':legacy,'current24fps':frames,'featureAnchorHoldMetrics':features,'interiorUnclassifiedCount':unknown,'priorInteriorUnclassifiedCount':170,'priorV1InteriorUnclassifiedCount':v1['interiorUnclassifiedCount'],'priorV2InteriorUnclassifiedCount':v2['interiorUnclassifiedCount'],'priorV2Terminal':v2['terminal'],'priorV1MaxDirectionRateDegPerSecond':v1['maxObservedConsecutiveViewDirectionRateDegPerSecond'],'creativeMathGatesPredeclared':{'velocityDegPerSecondLimit':60,'accelerationDegPerSecond2Limit':180,'sampleFps':[24,120],'sourceMathReceiptPoseSHA':NEW_POSE,'scope':'independent prereg math proof, not static/render comfort'},'maxObservedConsecutiveViewDirectionRateDegPerSecond':max_rate,'rateScope':'diagnostic only; no visual comfort certification','note':'source role IDs only, unclassified not inferred from object names; no hiding or changing walls; original ZIP raw mismatch HOLD intact'})
 except Exception as e:out['failure']=str(e)
 a.out.write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
 print('GAZE_STATIC_TERMINAL',out['terminal'],a.out)
 return 0 if out['terminal']=='GAZE_STATIC_TARGET_GATES_PASS_ONLY'else 2
if __name__=='__main__':raise SystemExit(main())

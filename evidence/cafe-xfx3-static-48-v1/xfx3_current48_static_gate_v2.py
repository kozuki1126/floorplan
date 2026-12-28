#!/usr/bin/env python3
"""Current XFX3 48-frame static collision reference only. No rendering/producer/ledger writes."""
import argparse,collections,hashlib,importlib.util,inspect,json,math,struct,sys
from pathlib import Path
sys.dont_write_bytecode=True
import bpy
from mathutils import Vector
SCENE='88ba7c09f2f5820cac7f1ffb84ff758eb904099a9132c6bcd7a6124c9d8defc0';NATIVE='c6a7a620c9a3081c91dd5becc7720b82d54da035b1cfee9a50133730572029e8';CANON='34112629de16ea6b2b13cc4579c015299db88a5d322f2cb176e4c9645399cb61';SIDECAR='823e63af68eb8760a652f4aca3611d2f010bfa8cfbf7de16e73cf0ff532a48a0';POSESET='30acec480d7fc870b36c73cff44fb24d2161f8ebbe5dc142286c65b32f8bc99a';INITIAL_STATIC_HOLD='f411fa4f9ee7c7610112eb51ed3f49d287f8bf384f14bf072390d4fe7e1c8b0e';ORIGINAL_FRAME_PROBE_SOURCE_SHA='840e9b2d836534f3d88d9da580f516fa4ca716a65637c8fa685cef9c6c7c63c5';MATHRECEIPT='c8df418c2a9f4d47347392f17b4bb74a4c5d5b0e1966dc2a39a65de3e867bb65';LINEAGE='abb902e2e126b289c3b0d088e43f3df307774e004caead10436d2702e95f3bb8';FP='32673ce4b56e8580a563ae0eaafa89a3cf5cf7852b99612ca4ee64afd22b12e1';BINARY='0dfe9af0f3e67643ecf15327fa5e14e7315f61d1a81afdcafe76a71b1918e2b4';BASE='bb4bc13b0c6a9a15b17af6deff921c43b092b49e64e9fce793c17c4097966704';CONTINUOUS='f739fed2386b8047232cc97e0990d34eece63965dd828f629c8686f9b067bbf3'
PINS={'walkthrough_camera_math_v1.py':'276178e44df811f3e8e4c42ccee108d3e960d9ea4c5c728fa5351d6944585386','walkthrough_package_preflight_v1.py':'d32afe983880a79313fb9e4c327669595c0dd1528dfbdabd18408453720a2892','walkthrough_frame_ledger_v1.py':'32c3fd9daf0eff7a8b98fd445c8e380b083c8ac30766eee0e33a4797561c758a'}
REFERENCE_PINS={'sourceReceipt':'2b9d7a3a00de1483746939f054194b616a522dea805f3bc0a40776ce2da36c5b','initialPrereg':'02b444adf9c9e68a315d10e17354bb53dcd7ba2112499636ef058692319bec39','manifest':'6c00b634f5fd18d4615fc941ba103285d0785a631c4f163a1c134fe6dc86b61a','supervisor':'7e32cd8dec6d8879fdda58a70c46e95d37ff0de2753ebd1114944a6ee6f23bd7','worker':'167c66a2bf38c6f3beb5cdaacd6a4c92dc7ceba19e9429643035625a9bcb5133','rawCompare':'467999b698feca3f0c68215030fbd0fa7181e2929053f79cccbc2411332dc4e8','importReference':'0f0fc47df9a4f3a6f46b17958f86da8d458cc859ea51f9f2877779baab130de0','localLightReview':'0694306c3e2d3c60e251d8198cd898c3b8b630fe4191c7ff7345c85c822a7cfa','localLightReceipt':'6a3f00ea46a660163e7e4778aff0947cc43b7003fcdfbc2cdfa3191f34af8a3b'}
TARGET='fixture-fictional-cafe-service-redesign-bl005-reference';CEILING='ceiling-fictional-cafe-P0-service-reference-v1';XFX={f'fixture-cafe-P0-CEIL1-kitchen-XFX-off-reference-{i}'for i in (1,2,3)};ADJ=(23,24,25);FLAGS={'rendererAdmission':False,'packageAdmission':False,'videoAdmission':False,'qualityAdmission':False,'audio':'none','video':'none'};VISUAL_HOLD='HOLD_INVERSE_WINDING_AND_LINE_RENDER_SEMANTICS'
def sha(b):return hashlib.sha256(b).hexdigest()
def hashfile(p):
 h=hashlib.sha256()
 with p.open('rb')as f:
  for b in iter(lambda:f.read(1024*1024),b''):h.update(b)
 return h.hexdigest()
def need(ok,why):
 if not ok:raise ValueError(why)
def exact(p,h):
 b=p.read_bytes();need(sha(b)==h,'input-sha:'+p.name);return b
def canonical(x):return json.dumps(x,sort_keys=True,separators=(',',':'),ensure_ascii=False,allow_nan=False).encode()
def module(name,p,h):
 exact(p,h);s=importlib.util.spec_from_file_location(name,p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
def add_args(p):
 for k in ('scripts-root','geometry-helper','continuous-helper','native','canonical','sidecar','source-math','source-receipt','initial-prereg','producer-dir','scene','raw-compare','import-reference','local-light-review','local-light-receipt','lineage','initial-static-hold'):
  p.add_argument('--'+k,type=Path,required=True)
def inputs(a):
 need(bpy.app.version_string=='4.3.2'and hashfile(Path(bpy.app.binary_path))==BINARY,'blender-binary')
 for k,v in PINS.items():exact(a.scripts_root/k,v)
 sys.path.insert(0,str(a.scripts_root));import walkthrough_camera_math_v1 as c
 base=module('xfx3_exact_base',a.geometry_helper,BASE);continuous=module('xfx3_exact_continuous_method',a.continuous_helper,CONTINUOUS)
 initial_hold=json.loads(exact(a.initial_static_hold,INITIAL_STATIC_HOLD));need(initial_hold['terminal']=='HOLD_XFX3_CURRENT48_STATIC_INPUT_OR_GEOMETRY' and initial_hold['issue']=='list index out of range','initial-summary-hold')
 old_f=inspect.getsource(base.frame_probe);need(sha(old_f.encode())==ORIGINAL_FRAME_PROBE_SOURCE_SHA,'base-frame-probe-source')
 expected_f=old_f.replace('def frame_probe(poses,bvh,role):','def frame_probe48(base,poses,bvh,role):\n MARGIN=base.MARGIN;NEAR=base.NEAR;DIRECTIONS=base.DIRECTIONS;hit_summary=base.hit_summary').replace('[0,119,120,311]','[0,23,24,25,47]')
 need(inspect.getsource(frame_probe48)==expected_f,'frame-probe-only-selection-delta')
 need(base.MARGIN==continuous.MARGIN==.23 and base.NEAR==continuous.NEAR==.35 and continuous.STEP==.05,'prior-threshold-drift')
 native,canon,side=exact(a.native,NATIVE),exact(a.canonical,CANON),exact(a.sidecar,SIDECAR);raw=exact(a.scene,SCENE)
 refs={'sourceReceipt':a.source_receipt,'initialPrereg':a.initial_prereg,'manifest':a.producer_dir/'manifest.json','supervisor':a.producer_dir/'supervisor.json','worker':a.producer_dir/'worker/receipt.json','rawCompare':a.raw_compare,'importReference':a.import_reference,'localLightReview':a.local_light_review,'localLightReceipt':a.local_light_receipt}
 rr={k:json.loads(exact(p,REFERENCE_PINS[k]))for k,p in refs.items()}
 for k in ('sourceReceipt','manifest','supervisor','worker','rawCompare','importReference','localLightReview','localLightReceipt'):
  need(all(rr[k][f]is False for f in ('rendererAdmission','packageAdmission','videoAdmission')),'prior-admission:'+k)
 need(rr['sourceReceipt']['canonicalSha']==CANON and rr['sourceReceipt']['sidecarSha']==SIDECAR and rr['sourceReceipt']['newPlanState']=='current' and rr['sourceReceipt']['oldFrozen312PlanStateOnNew']=='stale','new-sidecar-source')
 need(rr['supervisor']['outputSha']==rr['worker']['output']['fileSha']==SCENE and rr['supervisor']['nativeSha']==rr['worker']['nativeSha']==NATIVE and rr['supervisor']['canonicalSha']==rr['worker']['canonicalSha']==CANON and rr['supervisor']['sourceInventory']==rr['supervisor']['sourceAfter'],'producer-reference')
 need(rr['rawCompare']['terminal']=='CEIL1_XFX3_OFF_RAW_REFERENCE_PASS_ONLY'and rr['rawCompare']['newRawSha']==SCENE and rr['importReference']['source']['glb']==SCENE and rr['localLightReview']['qualityAdmission']is False and rr['localLightReceipt']['qualityAdmission']is False,'source-reference-scope')
 pose=c.audit(native,canon,side,NATIVE,CANON,SIDECAR);prior=json.loads(exact(a.source_math,MATHRECEIPT));need(canonical(pose)==canonical(prior) and pose['poseSetSha256']==POSESET and pose['identity']['frameCount']==48 and pose['identity']['frameRate']==24,'fresh-camera-math')
 lineage=json.loads(exact(a.lineage,LINEAGE));need(lineage['terminal']=='XFX3_MODE_AWARE_UNORIENTED_SURFACE_AND_LINEAGE_PASS_ONLY'and lineage['sceneSha256']==SCENE and lineage['importedFingerprint']==FP and lineage['blenderBinarySha256']==BINARY and lineage['issues']==[] and lineage['visualFidelity']==VISUAL_HOLD,'mode-aware-lineage')
 rows=lineage['rows'];lines=lineage['lineRows'];dups=[z for z in rows if z['duplicateIndexPairs']];need(len(rows)==1083 and len(lines)==3 and len(dups)==16 and all(z['roleExact']and z['evaluatedWorldMatrixExact'] and z['expectedUnorientedSha256']==z['actualUnorientedSha256']==z['evaluatedUnorientedSha256'] for z in rows)and all(z['exact']and z['rawSegments']==z['importedEdges']==z['evaluatedEdges']==12 and z['actualFaces']==z['evaluatedFaces']==0 for z in lines),'lineage-per-node')
 need(sum(z['rawTriangles']for z in rows)==191286 and sum(z['importTriangles']for z in rows)==191222 and sum(z['orientedMissing']for z in rows)==64 and sum(z['orientedAdded']for z in rows)==0 and all(z['rawTriangles']-z['importTriangles']==4 and len(z['duplicateIndexPairs'])==4 for z in dups),'lineage-counts')
 n=struct.unpack_from('<I',raw,12)[0];g=json.loads(raw[20:20+n]);tri=line=0;mode_counts={4:0,1:0}
 for node in g['nodes']:
  if 'mesh'not in node:continue
  for p in g['meshes'][node['mesh']]['primitives']:
   m=p.get('mode',4);need(m in mode_counts,'raw-primitive-mode');mode_counts[m]+=1;count=g['accessors'][p.get('indices',p['attributes']['POSITION'])]['count'];need(count%(3 if m==4 else 2)==0,'primitive-count')
   if m==4:tri+=count//3
   else:line+=count//2
 need(tri==191286 and line==36 and mode_counts=={4:1083,1:3},'raw-mode-counts')
 return c,base,continuous,json.loads(native),json.loads(side),pose,lineage,rr

def frame_probe48(base,poses,bvh,role):
 MARGIN=base.MARGIN;NEAR=base.NEAR;DIRECTIONS=base.DIRECTIONS;hit_summary=base.hit_summary
 # Exact source-derived 24fps frames; additional independent finite ray/eye
 # diagnostics. Old continuous segment gate remains separate at 40Hz.
 near=0;counts=collections.Counter();samples=[];first_issues=[];shotstats={}
 for row in poses:
  pos=Vector(row['blenderEyeM']);f=Vector(row['blenderForward']).normalized();u=Vector(row['blenderUp']).normalized();r=f.cross(u).normalized();lens=row['lens'];hf=math.tan(math.radians(lens['horizontalFovDeg'])/2);vf=math.tan(math.radians(lens['verticalFovDeg'])/2)
  h=bvh.find_nearest(pos);eye=hit_summary(h,role)
  if eye is None or eye['distanceM']<MARGIN:
   counts['eye-margin']+=1
   if len(first_issues)<100:first_issues.append({'kind':'eye-margin','frame':row['index'],'hit':eye})
  bad=[]
  for x,y in DIRECTIONS:
   ray=(f+r*(x*hf)+u*(y*vf)).normalized();q=bvh.ray_cast(pos,ray,NEAR);near+=1
   if q[0]is not None:bad.append({'direction':[x,y],'hit':hit_summary(q,role)});counts['near-frustum-hit']+=1
  if bad and len(first_issues)<100:first_issues.append({'kind':'near-frustum-hit','frame':row['index'],'hits':bad})
  front=hit_summary(bvh.ray_cast(pos,f,100),role)
  shot=row['shotId'];st=shotstats.setdefault(shot,{'frames':0,'forwardRoleCounts':{},'minEyeM':None,'minForwardM':None,'maxForwardM':None,'targetBeforeAimCount':0,'noForwardHitCount':0})
  st['frames']+=1
  if eye is not None:st['minEyeM']=eye['distanceM']if st['minEyeM']is None else min(st['minEyeM'],eye['distanceM'])
  before_target=None
  if front:
   fm=front['distanceM'];st['minForwardM']=fm if st['minForwardM']is None else min(st['minForwardM'],fm);st['maxForwardM']=fm if st['maxForwardM']is None else max(st['maxForwardM'],fm)
   key=front['role']['role']+'|'+str(front['role']['sourceId']);st['forwardRoleCounts'][key]=st['forwardRoleCounts'].get(key,0)+1
   if row['aim']['kind']=='target':
    distance=(Vector(row['aim']['blenderTargetM'])-pos).length;before_target=fm<distance-1e-5
    if before_target:st['targetBeforeAimCount']+=1
  else:st['noForwardHitCount']+=1
  samples.append({'index':row['index'],'shotId':shot,'eyeMarginM':eye['distanceM']if eye else None,'firstForwardHit':front,'nearFrustumHitCount':len(bad),'firstSurfaceBeforeTarget':before_target})
 return {'frames':len(poses),'nearFrustumProbes':near,'issues':dict(counts),'firstIssues':first_issues,'shotSummary':shotstats,'selectedFrames':[samples[i]for i in [0,23,24,25,47]],'allFrameWitnesses':samples}

def projected_bbox(vertices,pose):
 eye=Vector(pose['blenderEyeM']);forward=Vector(pose['blenderForward']).normalized();up=Vector(pose['blenderUp']).normalized();right=forward.cross(up).normalized();hf=math.tan(math.radians(pose['lens']['horizontalFovDeg'])/2);vf=math.tan(math.radians(pose['lens']['verticalFovDeg'])/2);points=[]
 for v in vertices:
  d=v-eye;z=d.dot(forward);need(z>pose['lens']['nearClipM'],'checkout-vertex-behind-camera');points.append((.5+.5*d.dot(right)/(z*hf),.5-.5*d.dot(up)/(z*vf)))
 return [[min(p[0]for p in points),min(p[1]for p in points)],[max(p[0]for p in points),max(p[1]for p in points)]]
def static_gate(a):
 c,base,continuous,doc,plan,pose,lineage,refs=inputs(a);bvh,role,triangles,mesh_objects,imported=base.init_bvh(a.scene);fp=base.digest(imported);need(fp==FP and triangles==191222 and mesh_objects==1086,'fresh-import-collision-lineage')
 mesh=[o for o in imported if o.type=='MESH'];tri_objs=[];line_objs=[];target=[];seen=set();ceiling=[];xfx=[]
 for o in mesh:
  o.data.calc_loop_triangles();n=len(o.data.loop_triangles);r=base.object_role(o)
  if n:tri_objs.append(o)
  else:line_objs.append({'object':o.name,'edges':len(o.data.edges),'sourceRole':r})
  if r['sourceProps'].get('importedAssetVerifiedSha256'):seen.add(r['sourceId'])
  if r['sourceId']==TARGET:target.extend(o.matrix_world@v.co for v in o.data.vertices)
  if r['sourceId']==CEILING:ceiling.append(n)
  if r['sourceId']in XFX:xfx.append((r['sourceId'],n))
 need(len(tri_objs)==1083 and len(line_objs)==3 and sorted(z['edges']for z in line_objs)==[12,12,12],'fresh-mode-split')
 need(seen=={f['id']for f in doc['fixtures']} and len(seen)==34 and ceiling==[12] and len(xfx)==9 and {i for i,n in xfx}==XFX and all(sorted(n for i,n in xfx if i==id)==[12,212,1168]for id in XFX) and target,'source-role-roster')
 frames=frame_probe48(base,pose['frames'],bvh,role);coords,elev=c.native_context(doc,plan);samples=continuous.sampled_40hz(c,doc,plan,coords,elev,bvh,role,base)
 witness=frames['allFrameWitnesses'];need(len(witness)==48 and all(w['index']==i and w['firstForwardHit'] and w['firstForwardHit']['role']['sourceId']==TARGET for i,w in enumerate(witness)),'checkout-first-hit')
 adj=[]
 for i in ADJ:
  p=pose['frames'][i];w=witness[i];box=projected_bbox(target,p);need(all(0<=z<=1 for pair in box for z in pair),'checkout-projected-bounds-offscreen');adj.append({'index':i,'pose':p,'actualCenterFirstHit':w['firstForwardHit'],'checkoutProjectedNormalizedBounds':box,'checkoutProjectedPixelBounds640x360':[[box[0][0]*640,box[0][1]*360],[box[1][0]*640,box[1][1]*360]]})
 need(base.digest(imported)==fp and hashfile(a.scene)==SCENE,'fresh-import-mutated');inputs(a)
 ok=frames['frames']==48 and frames['nearFrustumProbes']==240 and not frames['issues'] and samples['samples']==81 and samples['segments']==80 and samples['nearFrustumProbes']==405 and samples['issueCount']==0
 out={'terminal':'XFX3_CURRENT48_STATIC_COLLISION_V2_PASS_ONLY'if ok else 'HOLD_XFX3_CURRENT48_STATIC_COLLISION_V2','initialStaticSummaryHoldSha256':INITIAL_STATIC_HOLD,'frameProbeScopeCorrection':'historical summary selected 0/119/120/311; current 0/23/24/25/47; all frame probes unchanged','scope':'current exact 48-frame source geometry BVH; lines separately proved not triangle surfaces; no visual fidelity, body/door, electrical, operation or production admission','source':{'sceneSha256':SCENE,'nativeSha256':NATIVE,'canonicalSha256':CANON,'sidecarSha256':SIDECAR,'poseSetSha256':POSESET,'mathReceiptSha256':MATHRECEIPT,'lineageReceiptSha256':LINEAGE,'referencePins':REFERENCE_PINS,'sourcePythonPins':PINS,'geometryHelperSha256':BASE,'continuousMethodSha256':CONTINUOUS},'driverSha256':hashfile(Path(__file__)),'blenderVersion':bpy.app.version_string,'blenderBinarySha256':BINARY,'importedFingerprint':fp,'visualFidelity':VISUAL_HOLD,'rawTriangleCount':191286,'actualTriangleCount':triangles,'inverseWindingDuplicatesRemoved':64,'triangleMeshCount':len(tri_objs),'lineMeshCount':len(line_objs),'lineEdges':line_objs,'fixtureCount':len(seen),'thresholds':{'sampleMarginM':.23,'nearFrustumM':.35,'maxSegmentM':.05},'frame24':frames,'continuous40':samples,'adjacentFrames':adj,**FLAGS};return out,base,imported,pose

def main():
 p=argparse.ArgumentParser();add_args(p);p.add_argument('--out',type=Path,required=True);a=p.parse_args(sys.argv[sys.argv.index('--')+1:]);need(not a.out.exists()and not a.out.is_symlink(),'fresh-output')
 try:out,*_=static_gate(a)
 except Exception as e:out={'terminal':'HOLD_XFX3_CURRENT48_STATIC_V2_INPUT_OR_GEOMETRY','issue':str(e),'visualFidelity':VISUAL_HOLD,**FLAGS}
 with a.out.open('x',encoding='utf8')as f:json.dump(out,f,indent=2,ensure_ascii=False,allow_nan=False);f.write('\n')
 print(out['terminal']);return 0 if out['terminal']=='XFX3_CURRENT48_STATIC_COLLISION_V2_PASS_ONLY'else 2
if __name__=='__main__':raise SystemExit(main())

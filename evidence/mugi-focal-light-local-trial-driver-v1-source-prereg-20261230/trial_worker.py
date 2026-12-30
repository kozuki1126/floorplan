"""Candidate Blender child for one separately externally permitted stage.
Nothing is launched here by import. Current source-only, not integrated.
"""
import argparse,ast,copy,hashlib,importlib.util,json,math,sys,time,traceback
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
import trial_contract as tc

def module(name,path):
 spec=importlib.util.spec_from_file_location(name,path);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);return m
def exclusive_json(path,x):
 with path.open("x",encoding="utf8")as f:json.dump(x,f,ensure_ascii=False,sort_keys=True,indent=2,allow_nan=False);f.write("\n")
def exclusive_bytes(path,b):
 with path.open("xb")as f:f.write(b)
def extract_old_driver(path,ns):
 s=path.read_text();t=ast.parse(s)
 names={"source_graph","owner_rays","config","setup_slot"}
 for n in t.body:
  if isinstance(n,ast.FunctionDef)and n.name in names:
   code=ast.get_source_segment(s,n);tc.need(code is not None,"historic function source")
   exec(compile(code,str(path),"exec"),ns)
   if n.name=="source_graph":
    a="return l.hashed(canon({'meshes':mesh,'materials':mats,'images':images}))"
    tc.need(code.count(a)==1,"historic graph split anchor")
    split=code.replace("def source_graph(scene):","def source_graph_record(scene):",1).replace(a,"return {'meshes':mesh,'materials':mats,'images':images}",1)
    tc.need(split.replace("def source_graph_record(scene):","def source_graph(scene):",1).replace("return {'meshes':mesh,'materials':mats,'images':images}",a,1)==code,"graph split inverse")
    exec(compile(split,str(path),"exec"),ns)
 tc.need(names<=ns.keys()and "source_graph_record"in ns,"historic functions missing")
def source_authority(paths,j,l,out):
 inp={k:l.safe_read(paths["workerEvidence"if k=="worker" else "supervisorEvidence"if k=="supervisor" else k],j.INPUTS[k])for k in j.INPUTS}
 pins={k:tc.PINS["workerEvidence"if k=="worker"else"supervisorEvidence"if k=="supervisor"else k]for k in j.INPUTS}
 q=j.preflight(inp,pins,{"profile":j.PROFILE,"width":1280,"height":720,"samples":96,"seed":17})
 frame=q["frames"][48];tc.need(q["jobFingerprintSha256"]==tc.JOB and q["frameManifestSha256"]==tc.FRAME_MANIFEST and frame["frameIdentitySha256"]==tc.SLOT_ID and frame["slot"]["shotId"]=="sales" and frame["slot"]["localFrame"]==0 and q["job"]["resources"]["logicalImages"]==365,"frozen-source-slot")
 members=j.exact_zip(inp["archive"]);raw=members["scene.cg.glb"]
 tc.need(tc.H(raw)==tc.RAW_SCENE and tc.H(members["source.canonical.floorplan.json"])==tc.CANONICAL,"separate-raw-canonical")
 a=json.loads(inp["native"]);b=json.loads(members["source.canonical.floorplan.json"])
 tc.need(set(a)==set(b)and {k for k in a if a[k]!=b[k]}=={"updatedAt","viewSettings"},"source-normalization")
 record={"sourcePins":pins,"canonicalSha256":tc.CANONICAL,"rawSceneSha256":tc.RAW_SCENE,"jobFingerprintSha256":tc.JOB,"frameManifestSha256":tc.FRAME_MANIFEST,"frameIdentitySha256":tc.SLOT_ID,"jobCanonicalSHA256":tc.H(tc.canonical(q))}
 rawRecord=tc.canonical(record);exclusive_bytes(out/"source-authority.json",rawRecord)
 exclusive_bytes(out/"source-from-package.glb",raw)
 return frame,tc.H(rawRecord),out/"source-from-package.glb"
def exact_loader(paths,raw):
 p=paths["loader"];s=p.read_text()
 marker="args=sys.argv[sys.argv.index('--')+1:];assert len(args)in (3,7)"
 tc.need(s.count(marker)==1,"historical-loader-cli-boundary")
 prefix=s.split(marker)[0]
 replacements={
 "A=P('/tmp/offline-cg-result-mugi-current1255-bl039-cg-link-v1/worker/offline-diagnostic.glb')":"A=paths['raw']",
 "B=P('/tmp/mugi-render-image-alias-actual-v1/private-render-image-alias.glb')":"B=paths['aliasB']",
 "C=P('/tmp/mugi-current1255-sales-composition-actual/receipt.json')":"C=paths['C']",
 "R=P('/tmp/mugi-current1255-sales-render-actual/receipt.json')":"R=paths['R']",
 "I=P('/tmp/mugi-render-image-alias-actual-v3/compare.json')":"I=paths['I']",
 "X=P('/tmp/mugi-render-image-alias-actual-v3/external-compare.json')":"X=paths['X']"}
 q=prefix
 for a,b in replacements.items():tc.need(q.count(a)==1,"loader path exact");q=q.replace(a,b)
 inv=q
 for a,b in reversed(list(replacements.items())):tc.need(inv.count(b)==1,"loader inverse");inv=inv.replace(b,a)
 tc.need(inv==prefix,"loader inverse exact")
 ns={"__name__":"private_focal_exact_loader","__file__":str(p),"paths":{**paths,"raw":raw}}
 exec(compile(q,str(p),"exec"),ns)
 scene,meta=ns["load"]("A0") # never import old aliasB; checked historical prerequisite only
 tc.need(meta==json.loads(paths["JOIN"].read_bytes())["meta"],"old640 proof replay")
 return ns,scene,meta
def set_guard_camera(scene,guard,Vector,bpy):
 co=scene.camera;data=co.data
 eye=Vector(guard["blenderEyeM"]);aim=Vector(guard["blenderAimM"]);co.location=eye;co.rotation_mode="QUATERNION";co.rotation_quaternion=(aim-eye).to_track_quat("-Z","Y")
 data.lens=13;data.sensor_width=36;data.sensor_height=20.25;data.sensor_fit="HORIZONTAL";data.clip_start=.05;data.clip_end=1000
 bpy.context.view_layer.update()
 tc.need((co.matrix_world.translation-eye).length<2e-6 and (co.matrix_world.to_quaternion()@Vector((0,0,-1))-(aim-eye).normalized()).length<2e-6,"guard exact camera")
 return {"pose":{"profile":"fixed-nonqueue-production-guard-v1","eye":guard["blenderEyeM"],"aim":guard["blenderAimM"],"lensMm":13,"guardSource":tc.PINS["guardCamera"]}}
def guard_rays(scene,owner,guard,Vector,BVHTree,np):
 """Actual future collector. Full mesh primary hits, and conservative continuous
 vertical centerline lower-bound by 1-Lipschitz nearest distance samples.
 Exclude ONLY verified 12-triangle reference floor slab from body BVH.
 """
 verts=[];tris=[];owners=[];obstacles=[];floor_objects=[];floor_count=0
 def floor(o):
  q=o
  while q is not None:
   if q.get("footprintSlab") is True or q.get("footprintSlab")==1:return True
   q=q.parent
  return False
 for o in sorted(scene.objects,key=lambda x:x.name):
  if o.type!="MESH":continue
  tc.need(not o.hide_render,"hidden-source")
  m=o.data;m.calc_loop_triangles()
  if not m.loop_triangles:continue
  off=len(verts);verts.extend(tuple(o.matrix_world@v.co)for v in m.vertices);isfloor=floor(o)
  if isfloor:floor_objects.append(o.name);floor_count+=len(m.loop_triangles)
  for t in m.loop_triangles:
   tri=tuple(off+k for k in t.vertices);tris.append(tri);owners.append(owner(o))
   if not isfloor:obstacles.append(tri)
 tc.need(len(tris)==102162 and len(floor_objects)==1 and floor_count==12 and floor_objects[0].startswith("Shell_Floor"),"exact reference slab or geometry")
 b=BVHTree.FromPolygons(verts,tris,all_triangles=True);body=BVHTree.FromPolygons(verts,obstacles,all_triangles=True)
 cam=scene.camera;eye=cam.matrix_world.translation;rot=cam.matrix_world.to_quaternion();f=rot@Vector((0,0,-1));rt=rot@Vector((1,0,0));up=rot@Vector((0,1,0));t=36/(2*13);u=t*720/1280
 # Prespecified 90 samples FL .02..1.8; nearest-distance function is
 # 1-Lipschitz; subtract half the interval length for continuous bound.
 zs=np.linspace(.02,1.8,90);dist=[]
 for z in zs:
  nearest=body.find_nearest(Vector((eye.x,eye.y,float(z))))
  tc.need(nearest[0] is not None,"body-distance-unconfirmed");dist.append(float(nearest[3]))
 lower=min(dist)-float(np.max(np.diff(zs)))/2
 near=b.find_nearest(eye);near5=[b.ray_cast(eye,(f+rt*(x*t)+up*(y*u)).normalized(),.35)[0]is None for x,y in ((0,0),(-1,-1),(-1,1),(1,-1),(1,1))]
 tc.need(lower>=.35 and near[0]is not None and near[3]>=.35 and all(near5),"guard-actual-body-or-near-HOLD")
 names=sorted(set(owners)|{"world"});ids={k:i for i,k in enumerate(names)};mask=np.empty((720,1280),dtype="<i2");xyz=np.zeros((720,1280,3),dtype="<f4");valid=np.zeros((720,1280),dtype=bool)
 for y in range(720):
  for x in range(1280):
   ray=(f+rt*((2*(x+.5)/1280-1)*t)+up*((1-2*(y+.5)/720)*u)).normalized();hit=b.ray_cast(eye,ray,100)
   k=hit[2];mask[y,x]=ids["world"if k is None else owners[k]]
   if k is not None:xyz[y,x]=tuple(hit[0]);valid[y,x]=True
 donor=np.zeros(mask.shape,dtype=np.uint8)
 validz=valid&(xyz[:,:,2]>=-.02)&(xyz[:,:,2]<=2.8)
 for i,(x,y)in enumerate(guard["donorCentersBlenderXYM"],1):
  v=validz&(((xyz[:,:,0]-x)**2+(xyz[:,:,1]-y)**2)<=1.5**2);tc.need(not (v&(donor!=0)).any(),"donor overlap");donor[v]=i
 counts=[int((donor==i).sum())for i in (1,2,3)]
 tc.need(min(counts)>=1000,"guard-actual-donor-pixels-HOLD")
 return {"ownerNames":names,"triangles":len(tris),"minimumCameraBodyClearanceM":lower,"nearEyeM":float(near[3]),"near5":near5,"bodySampleHeightsM":zs.tolist(),"bodySampleDistancesM":dist,"bodyExcludedReferenceSlab":floor_objects,"donorPixels":counts,"scope":"actual center primary hits non-optical; continuous non-floor BVH centerline lower bound; not physical route/lux"},mask,donor,xyz,valid
def owner_categories(owner,mask,np):
 names=owner["ownerNames"];mapping=[]
 for name in names:
  if name=="__anonymous_architecture__":k=1
  elif name=="ceiling-fictional-bakery-mugi-reference-v1":k=2
  elif name=="wall-fictional-bakery-mugi-20261227-partition":k=3
  elif name.startswith("opening-"):k=4
  elif name.endswith("-bread-b"):k=5
  elif name.endswith("-bread-c"):k=6
  elif name.endswith("-cash"):k=7
  elif name.startswith("fixture-"):k=8
  else:k=0
  mapping.append(k)
 v=np.asarray(mapping,dtype=np.uint8)[mask];tc.need(tc.H(v.tobytes())=="b4bfa064b60a947703e9e76544a3c46f3bde47adc1b5412284d80d95cc227b90","historic category pose parity")
 return v
def owner_graph(scene,owner):
 rows=[]
 for o in sorted(scene.objects,key=lambda x:x.name):
  if o.type=="MESH":
   o.data.calc_loop_triangles();rows.append([o.name,owner(o),len(o.data.loop_triangles)])
 return tc.H(tc.canonical(rows))
def expected_config(probe,arm,expected):
 c=copy.deepcopy(probe["configuration"])
 if arm=="B":
  c["rig"]=expected["B"]["rig"];c["lightingScope"]=expected["B"]["lightingScope"]
 return c
def decoded_rgb_sha(png,l):
 import struct,zlib
 b=png.read_bytes();info=l.png_structure(b,1280,720);tc.need(info["bitDepth"]==8 and info["colorType"]==2,"strict RGB8")
 parts=[];i=8
 while i<len(b):
  n=struct.unpack_from(">I",b,i)[0];typ=b[i+4:i+8]
  if typ==b"IDAT":parts.append(b[i+8:i+8+n])
  i+=12+n
 raw=zlib.decompress(b"".join(parts));stride=1280*3;tc.need(len(raw)==720*(stride+1),"scanline size")
 prev=bytearray(stride);dig=hashlib.sha256()
 def paeth(a,b,c):
  p=a+b-c;pa,pb,pc=abs(p-a),abs(p-b),abs(p-c)
  return a if pa<=pb and pa<=pc else b if pb<=pc else c
 for y in range(720):
  i=y*(stride+1);f=raw[i];row=bytearray(raw[i+1:i+1+stride]);tc.need(f<=4,"png filter")
  for x in range(stride):
   a=row[x-3]if x>=3 else 0;b=prev[x];c=prev[x-3]if x>=3 else 0
   v=0 if f==0 else a if f==1 else b if f==2 else (a+b)//2 if f==3 else paeth(a,b,c)
   row[x]=(row[x]+v)&255
  dig.update(row);prev=row
 return dig.hexdigest(),info
def main():
 ap=argparse.ArgumentParser();ap.add_argument("--plan",required=True,type=Path);ap.add_argument("--plan-sha",required=True);ap.add_argument("--permit",required=True,type=Path);ap.add_argument("--permit-sha",required=True);ap.add_argument("--mode",required=True);ap.add_argument("--view",required=True);ap.add_argument("--arm",required=True);ap.add_argument("--monitor-preflight-sha",required=True)
 a=ap.parse_args(sys.argv[sys.argv.index("--")+1:]);step=(a.mode,a.view,a.arm);tc.need(step in tc.ORDER,"step")
 plan=tc.json_pinned(a.plan,a.plan_sha);root,workspace,paths=tc.validate_plan(plan)
 tc.need(paths["worker"]==Path(__file__).resolve() and tc.file_sha(paths["contract"])==plan["newCodeSha256"]["contract"],"worker-code")
 permit=tc.json_pinned(a.permit,a.permit_sha);envSha=tc.environment_fingerprint();prior=tc.prior_complete(root,step,a.plan_sha,envSha);out=tc.stage_dir(root,step);mon=tc.mon_dir(root,step)
 tc.need(not out.exists()and not out.is_symlink() and out.parent.is_dir()and out.parent.resolve()==out.parent,"fresh stage folder")
 monPre=tc.json_pinned(mon/"preflight.json",a.monitor_preflight_sha);tc.need(monPre["step"]==list(step) and monPre["permitSha256"]==a.permit_sha and monPre["planSha256"]==a.plan_sha and monPre["environmentFingerprintSha256"]==envSha,"independent monitor preflight bind")
 tc.resource_start(monPre["memAvailableKiB"],monPre["workspaceFreeBytes"],monPre["tmpFreeBytes"])
 expected=tc.json_pinned(paths["expectedRigs"],tc.PINS["expectedRigs"]);guard=tc.json_pinned(paths["guardCamera"],tc.PINS["guardCamera"])
 probe=None;ph=auth=cfgHash=None
 if a.mode=="render":
  pp=root/"preflight"/a.view/"capture.json";ph=tc.file_sha(pp);probe=json.loads(pp.read_bytes())
  tc.need(probe["terminal"]=="PASS_FOCAL_PREFLIGHT_ONLY" and probe["guardStopped"] is False and probe["view"]==a.view and probe["environmentFingerprintSha256"]==envSha,"fresh preflight exact")
  auth=probe["sourceAuthorityReceiptSha256"];cfgHash=tc.H(tc.canonical(expected_config(probe,a.arm,expected)))
 tc.validate_permit(permit,a.plan_sha,plan,step,envSha,prior,ph,auth,cfgHash)
 # External SHA and root human authorization were verified by caller; do not
 # manufacture or elevate permission from a file. No historical permit reuse.
 tc.need(a.permit_sha!=tc.HIST_PERMIT,"old permit forbidden")
 out.mkdir()
 rec={"terminal":"HOLD_FOCAL_LOCAL_TRIAL","step":list(step),"view":a.view,"arm":a.arm,"scope":"private-light-only-diagnostic-not-ledger","freshLocalPermitSha256":a.permit_sha,"permitNonce":permit["nonce"],
 "planSha256":a.plan_sha,"environmentFingerprintSha256":envSha,"memoryGatePreKiB":monPre["memAvailableKiB"],"workspaceFreePreBytes":monPre["workspaceFreeBytes"],"guardStopped":None,"renderLaunched":False,**tc.FLAGS}
 try:
  import bpy,numpy as np
  from mathutils import Vector,Quaternion
  from mathutils.bvhtree import BVHTree
  tc.need(bpy.app.version_string=="4.3.2" and tc.file_sha(Path(bpy.app.binary_path).resolve())==tc.PINS["blender"],"historical exact blender")
  sys.path.insert(0,str(paths["walkthrough_private_v4_job.py"].parent))
  import walkthrough_private_v4_job as j,walkthrough_frame_ledger_v1 as l
  for name in ("walkthrough_private_v4_job","walkthrough_frame_ledger_v1","walkthrough_camera_math_v1","walkthrough_package_preflight_v1","verify_handoff_v4_bytes"):
   tc.need(Path(sys.modules[name].__file__).resolve()==paths[name+".py"],"pure exact import path "+name)
  frame,sourceAuth,raw=source_authority(paths,j,l,out);tc.need(probe is None or sourceAuth==auth,"preflight source authority")
  ns={"bpy":bpy,"np":np,"Vector":Vector,"Quaternion":Quaternion,"BVHTree":BVHTree,"hashlib":hashlib,"l":l,"canon":l.canonical,"need":tc.need}
  extract_old_driver(paths["historicDriver"],ns)
  loader,scene,meta=exact_loader(paths,raw)
  graph=ns["source_graph"](scene);full=ns["source_graph_record"](scene);tc.need(graph==tc.HIST_GRAPH==l.hashed(l.canonical(full)),"actual historical source graph")
  meshSha=l.hashed(l.canonical(full["meshes"]));matSha=l.hashed(l.canonical({"materials":full["materials"],"images":full["images"]}));ownerSha=owner_graph(scene,loader["owner"])
  del full # no persistent duplicate graph objects
  loader["setup"](scene);ns["setup_slot"](scene,frame)
  if a.view=="production-guard":frame=set_guard_camera(scene,guard,Vector,bpy)
  bpy.context.view_layer.update()
  tc.need(ns["source_graph"](scene)==graph,"scene graph after camera/rig setup")
  cfgA=ns["config"](scene,frame)
  fixed=lambda q:{k:v for k,v in q.items()if k not in ("actualCamera","slotPose")}
  tc.need(cfgA==expected["A"] if a.view=="slot48" else fixed(cfgA)==fixed(expected["A"]),"exact baseline configuration")
  if a.view=="slot48":
   owner,mask=ns["owner_rays"](scene,loader["owner"],scene.camera)
   tc.need(tc.H(mask.tobytes())==tc.HIST_OWNER,"slot48 historic raw owner mask")
   evaluation=owner_categories(owner,mask,np)
  else:
   owner,mask,evaluation,xyz,valid=guard_rays(scene,loader["owner"],guard,Vector,BVHTree,np)
   np.savez(out/"first-hit-world-position.npz",xyzM=xyz,hit=valid)
   rec["guardHitArraySha256"]=tc.file_sha(out/"first-hit-world-position.npz")
   del xyz,valid
  exclusive_bytes(out/"owner-mask-i16le.bin",mask.tobytes());exclusive_bytes(out/"evaluation-mask-u8.bin",evaluation.tobytes())
  common={"sourceRawArchiveSha256":tc.PINS["archive"],"nativeRawSha256":tc.PINS["native"],"sourceCanonicalSha256":tc.CANONICAL,"rawSceneSha256":tc.RAW_SCENE,
   "sourceGraphSha256":graph,"sourceGeometryGraphSha256":meshSha,"sourceMaterialGraphSha256":matSha,"actualOwnerGraphSha256":ownerSha,"sourceAuthorityReceiptSha256":sourceAuth,"ownerMaskSha256":tc.file_sha(out/"owner-mask-i16le.bin"),"evaluationMaskSha256":tc.file_sha(out/"evaluation-mask-u8.bin"),
   "workerDriverSha256":tc.file_sha(paths["worker"]),"blenderBinarySha256":tc.PINS["blender"],"owner":owner,"cameraGeometryCollisionVerified":True,"configuration":cfgA,"configurationSha256":tc.H(tc.canonical(cfgA))}
  if a.view=="production-guard":common["minimumCameraBodyClearanceM"]=owner["minimumCameraBodyClearanceM"];common["donorPixels"]=owner["donorPixels"]
  rec.update(common)
  if probe is None:rec["terminal"]="PASS_FOCAL_PREFLIGHT_ONLY"
  else:
   for k in common:tc.need(tc.canonical(common[k])==tc.canonical(probe[k]),"fresh probe replay:"+k)
   v=module("light_variant",paths["lightVariant"]);delta=v.apply_after_independent_preflight(scene,expected,a.arm)
   cfg=ns["config"](scene,frame)
   if a.arm=="B":cfg["lightingScope"]=expected["B"]["lightingScope"]
   tc.need(cfg==expected_config(probe,a.arm,expected) and tc.H(tc.canonical(cfg))==cfgHash and ns["source_graph"](scene)==graph,"only authorized light energy delta")
   rec.update({"configuration":cfg,"configurationSha256":cfgHash,"lightDelta":delta,"probeSha256":ph})
   png=out/"candidate.png";tc.need(not png.exists(),"fresh still");scene.render.filepath=str(png)
   rec["renderLaunched"]=True;start=time.monotonic();bpy.ops.render.render(write_still=True);rec["elapsedSec"]=time.monotonic()-start
   cfg2=ns["config"](scene,frame)
   if a.arm=="B":cfg2["lightingScope"]=expected["B"]["lightingScope"]
   tc.need(cfg2==cfg and ns["source_graph"](scene)==graph and owner_graph(scene,loader["owner"])==ownerSha and tc.file_sha(raw)==tc.RAW_SCENE,"post-render exact source/rig")
   tc.validate_plan(plan) # source files rehashed; no overwrite
   rec["decodedRGBSha256"],rec["pngStructure"]=decoded_rgb_sha(png,l)
   rec["pngSha256"]=tc.file_sha(png);rec["terminal"]="CAPTURED_FOCAL_STILL_PENDING_INDEPENDENT_REVIEW"
 except BaseException as e:
  rec["issue"]=repr(e);rec["terminal"]="HOLD_FOCAL_LOCAL_TRIAL"
  with (out/"traceback.log").open("x")as f:f.write(traceback.format_exc())
 exclusive_json(out/"worker-capture.raw.json",rec)
 return 0 if rec["terminal"].startswith(("PASS","CAPTURED"))else 2
if __name__=="__main__":raise SystemExit(main())

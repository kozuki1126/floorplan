#!/usr/bin/env python3
"""Two fixed studio renders of exact actual SLB15081W drop1000 near OFF raw. No source modification."""
import argparse,pathlib,hashlib,json,os,runpy,sys,time,math,collections
import bpy
from mathutils import Vector
from mathutils.kdtree import KDTree
from mathutils.bvhtree import BVHTree
from bpy_extras.object_utils import world_to_camera_view
GEN="666544a38fa51d108415c3ca7189e42582331a4ae17504d02ec67b3ed141dd5f"
RAW="9616e0fced87b22155bd00ff8f1e954c41219028ab2d82d3645b39e61aae1aeb"
GLB="211cac4dc0e847a874dd09e4b41d21709ef18e5cf3509818bc873312fa8ae808"
LEDGER="32c3fd9daf0eff7a8b98fd445c8e380b083c8ac30766eee0e33a4797561c758a"
PRIOR_HOLD_RECEIPT="fc71bcb0c2359f38e6ec787976a2a590211f2f7a792594175bc6715cadf7c4f6"
PRIOR_HOLD_LOG="88580dd96ab6310a0545411651709346873d00520ab9f226d438c39b705d243b"
V2_HOLD_RECEIPT="339b920532c9aeab94ade1c7f574b564801116929cd2e1089dd253aae80e621f"
V2_HOLD_LOG="04ff7f6d04d3bd0d85f199ff6049bc6be8901676608af1382a004dca06542222"
def H(b):return hashlib.sha256(b).hexdigest()
def need(x,m):
 if not x:raise ValueError(m)
def read(p,h):
 b=p.read_bytes();need(H(b)==h,"SHA "+str(p));return b
def cyc(f):
 a,b,c=map(int,f);return min((a,b,c),(b,c,a),(c,a,b))
def vec(x):return list(map(float,x))
def write(p,o):
 t=p.with_suffix(".tmp")
 with t.open("xb")as f:f.write((json.dumps(o,indent=2,ensure_ascii=False,allow_nan=False)+"\n").encode());f.flush();os.fsync(f.fileno())
 os.replace(t,p)
def light(scene,n,loc,power,size,target):
 d=bpy.data.lights.new(n,"AREA");d.shape="DISK";d.energy=power;d.size=size;d.color=(1,1,1);o=bpy.data.objects.new(n,d);scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(target)-o.location).to_track_quat("-Z","Y").to_euler();return o
def main():
 p=argparse.ArgumentParser()
 for k in ("generator","raw-audit","glb","png-ledger","prior-hold-receipt","prior-hold-log","prior-v2-hold-receipt","prior-v2-hold-log","out"):p.add_argument("--"+k,type=pathlib.Path,required=True)
 a=p.parse_args(sys.argv[sys.argv.index("--")+1:]);need(not a.out.exists(),"fresh output");read(a.generator,GEN);raw=json.loads(read(a.raw_audit,RAW));read(a.glb,GLB);read(a.png_ledger,LEDGER)
 old=json.loads(read(a.prior_hold_receipt,PRIOR_HOLD_RECEIPT));oldlog=read(a.prior_hold_log,PRIOR_HOLD_LOG);need(old["terminal"]=="HOLD" and old["frames"]==[] and old["settings"]["denoise"] is True and "Failed to denoise, build has no OpenImageDenoise support" in old["failure"] and b"Failed to denoise, build has no OpenImageDenoise support" in oldlog and old["pendingPreregisteredProjection"]["tag"]=="full","exact first environment HOLD retained")
 old2=json.loads(read(a.prior_v2_hold_receipt,V2_HOLD_RECEIPT));v2log=read(a.prior_v2_hold_log,V2_HOLD_LOG);need(old2["terminal"]=="HOLD" and old2["frames"]==[] and old2["failure"]=="full actual projection/role ray witness unchanged vs first HOLD" and b"full actual projection/role ray witness unchanged vs first HOLD" in v2log and old2["importProof"]==old["importProof"] and old2["lighting"]==old["lighting"] and old2["settings"]=={**old["settings"],"denoise":False},"exact V2 serialization witness HOLD retained")
 need(raw["terminal"]=="PENDANT_OFF_RAW_GEOMETRY_REFERENCE_PASS_ONLY" and len(raw["rows"])==9 and raw["generatorSha256"]==GEN,"raw nine-model proof")
 row=next(r for r in raw["rows"]if r["dropMm"]==1000 and r["lod"]=="near");need(row["glbSha256"]==GLB and row["actualTriangleCount"]==2624 and row["drawCount"]==4 and row["OFF_noEmissionNoOpticalLights"],"exact selected actual")
 gen=runpy.run_path(str(a.generator));pngmod=runpy.run_path(str(a.png_ledger));source=gen["build"](1000,"near")
 need(bpy.app.version_string=="4.3.2","Blender")
 bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(a.glb));scene=bpy.context.scene;bpy.context.view_layer.update();objects=list(scene.objects);meshes=[o for o in objects if o.type=="MESH"];need(len(meshes)==3 and set(o.name for o in meshes)==set(source) and not any(o.type in ("LIGHT","CAMERA")for o in objects),"exact three role source import")
 def verify_import():
  result={}
  for o in meshes:
   src=source[o.name];vs=src["verticesMm"];tree=KDTree(len(vs))
   for i,v in enumerate(vs):tree.insert(Vector(v)/1000,i)
   tree.balance();idx=[];maxerr=0.;pts=[]
   for v in o.data.vertices:
    q=o.matrix_world@v.co;z,j,e=tree.find(q);need(e<=1e-6,"actual imported vertex source error");idx.append(j);maxerr=max(maxerr,e);pts.append(vec(q*1000))
   o.data.calc_loop_triangles();exp=collections.Counter((m,cyc(f))for f,m in zip(src["triangles"],src["triangleMaterials"]));got=collections.Counter()
   for t in o.data.loop_triangles:
    mat=o.data.materials[t.material_index];need(mat is not None,"source material");got[(mat.name,cyc([idx[j]for j in t.vertices]))]+=1
   need(got==exp,"actual per-role oriented triangles/materials")
   for mat in o.data.materials:
    need(mat and mat.use_nodes,"OFF material nodes");bs=next(n for n in mat.node_tree.nodes if n.type=="BSDF_PRINCIPLED");need((float(bs.inputs["Emission Strength"].default_value)==0 or all(float(v)==0 for v in bs.inputs["Emission Color"].default_value[:3])) and float(bs.inputs["Transmission Weight"].default_value)==0,"OFF no effective emission/transmission")
   result[o.name]={"triangles":len(o.data.loop_triangles),"maxVertexErrorMm":maxerr*1000,"bboxMm":{"min":[min(v[k]for v in pts)for k in range(3)],"max":[max(v[k]for v in pts)for k in range(3)]},"orientedTrianglesMaterialsExact":True,"materialNames":[m.name for m in o.data.materials]}
  return result
 proof=verify_import();need(sum(x["triangles"]for x in proof.values())==2624,"all exact triangles")
 vs=[];ts=[];roles=[]
 for o in meshes:
  offset=len(vs);vs.extend(tuple(o.matrix_world@v.co)for v in o.data.vertices)
  for t in o.data.loop_triangles:ts.append(tuple(offset+j for j in t.vertices));roles.append(o.name)
 bvh=BVHTree.FromPolygons(vs,ts,all_triangles=True)
 scene.world=bpy.data.worlds.new("Neutral studio world reference");scene.world.use_nodes=True;bg=scene.world.node_tree.nodes["Background"];bg.inputs[0].default_value=(.18,.18,.18,1);bg.inputs[1].default_value=.5
 lights=[light(scene,"Studio white key",(1.2,-1.4,1.8),70,1.2,(0,0,.45)),light(scene,"Studio white fill",(-1,-.6,.7),30,1.0,(0,0,.45)),light(scene,"Studio white rim",(0,.9,1.1),50,.8,(0,0,.45))]
 lightstate=[{"name":o.name,"location":vec(o.location),"powerW_referenceOnly":float(o.data.energy),"size":float(o.data.size),"rotation":vec(o.rotation_euler)}for o in lights]
 cd=bpy.data.cameras.new("Fixed studio camera");cam=bpy.data.objects.new(cd.name,cd);scene.collection.objects.link(cam);scene.camera=cam;cd.type="ORTHO";cd.sensor_fit="VERTICAL";cd.clip_start=.01;cd.clip_end=100;cam.rotation_mode="QUATERNION"
 scene.render.engine="CYCLES";scene.cycles.device="CPU";scene.cycles.samples=32;scene.cycles.seed=19;scene.cycles.use_denoising=False;scene.cycles.use_adaptive_sampling=False;scene.cycles.max_bounces=6;scene.cycles.diffuse_bounces=3;scene.cycles.glossy_bounces=3;scene.render.threads_mode="FIXED";scene.render.threads=1;scene.render.resolution_percentage=100;scene.render.pixel_aspect_x=1;scene.render.pixel_aspect_y=1;scene.render.image_settings.file_format="PNG";scene.render.image_settings.color_mode="RGB";scene.render.image_settings.color_depth="8";scene.render.film_transparent=False;scene.render.use_file_extension=True;scene.render.use_compositing=False;scene.render.use_sequencer=False;scene.view_settings.view_transform="AgX";scene.view_settings.exposure=0;scene.view_settings.gamma=1
 out={"terminal":"HOLD","scope":"two exact actual OFF studio reference captures; no ceiling/installation/emission, appearance not certified","sourceGlbSha":GLB,"sourceRawProofSha":RAW,"sourceGeneratorSha":GEN,"importProof":proof,"lighting":lightstate,"worldStrength":.5,"worldColor":[.18,.18,.18],"settings":{"engine":"Cycles","samples":32,"denoise":False,"seed":19,"threads":1,"view":"AgX","clipStart":.01,"exposure":0,"gamma":1},"frames":[],"registration":False,"materialAppearanceAdmission":False,"installed":False,"opticalElectricalApproval":False}
 need(out["importProof"]==old["importProof"] and out["lighting"]==old["lighting"] and out["worldStrength"]==old["worldStrength"] and out["worldColor"]==old["worldColor"] and {**out["settings"],"denoise":True}==old["settings"],"V2 same actual importer/light/settings except denoise")
 out["priorEnvironmentHold"]={"receiptSha":PRIOR_HOLD_RECEIPT,"logSha":PRIOR_HOLD_LOG,"failure":"native OpenImageDenoise unavailable, zero images; separate OFF denoise reference"}
 out["priorV2WitnessHold"]={"receiptSha":V2_HOLD_RECEIPT,"logSha":V2_HOLD_LOG,"failure":"strict full projection comparison failed before capture; prior aim tuple vs JSON list known representation mismatch, other actual fields not persisted in V2"}
 a.out.mkdir();write(a.out/"receipt.json",out)
 def prepare(tag,loc,aim,size,W,Ht):
  cam.location=loc;cam.rotation_quaternion=(Vector(aim)-cam.location).to_track_quat("-Z","Y");cd.ortho_scale=size;scene.render.resolution_x=W;scene.render.resolution_y=Ht;bpy.context.view_layer.update()
  def proj(p):
   v=world_to_camera_view(scene,cam,Vector(p));return [float(v.x),float(v.y),float(v.z)]
  boxes={}
  for o in meshes:
   pts=[proj(o.matrix_world@v.co)for v in o.data.vertices];lo=[min(p[k]for p in pts)for k in range(2)];hi=[max(p[k]for p in pts)for k in range(2)];boxes[o.name]={"normalized":[lo,hi],"pixelRect":[math.floor(lo[0]*W),math.floor((1-hi[1])*Ht),math.ceil(hi[0]*W),math.ceil((1-lo[1])*Ht)]}
  globe=boxes["Globe_Opal_Closed_OFF"];need(min(globe["normalized"][0])>=.06 and max(globe["normalized"][1])<=.94,"full globe within image margin")
  if tag=="full":
   need(all(min(v["normalized"][0])>=.06 and max(v["normalized"][1])<=.94 for v in boxes.values()),"full three roles margin")
   need(boxes["Cord_White_OD6_Reference"]["pixelRect"][2]-boxes["Cord_White_OD6_Reference"]["pixelRect"][0]>=3,"cord minimum3px")
   need(globe["pixelRect"][2]-globe["pixelRect"][0]>=170 and boxes["Flange_White_95mm_Reference"]["pixelRect"][2]-boxes["Flange_White_95mm_Reference"]["pixelRect"][0]>=45,"globe/flange visible size")
   probes=[("Globe_Opal_Closed_OFF",[0,0,.125]),("Flange_White_95mm_Reference",[0,0,.95])]+[("Cord_White_OD6_Reference",[0,0,z])for z in (.32,.45,.58,.71,.84)]
  else:
   need(globe["pixelRect"][2]-globe["pixelRect"][0]>=390,"close body size");probes=[("Globe_Opal_Closed_OFF",[0,0,.125]),("Globe_Opal_Closed_OFF",[0,0,.235]),("Cord_White_OD6_Reference",[0,0,.30])]
  fwd=cam.matrix_world.to_quaternion()@Vector((0,0,-1));observed=[]
  for role,q in probes:
   pt=Vector(q);hit=bvh.ray_cast(pt-fwd*5,fwd,6);need(hit[0]is not None and roles[hit[2]]==role,"source role first hit "+role);v=proj(q);need(0<=v[0]<=1 and 0<=v[1]<=1,"probe within viewport");observed.append({"role":role,"targetM":q,"actualHitM":vec(hit[0]),"pixelCenter":[int(v[0]*W),int((1-v[1])*Ht)]})
  return {"tag":tag,"resolution":[W,Ht],"location":vec(cam.location),"aim":list(aim),"rotationQuat":vec(cam.rotation_quaternion),"orthoScale":size,"roleBoxes":boxes,"roleRayProbes":observed,"backgroundControlRect":[12,12,60,60]}
 try:
  for tag,loc,aim,size,W,Ht in [("full",(1.0,-3.2,.55),(0,0,.5),1.18,640,896),("globe-close",(.8,-1.4,.7),(0,0,.14),.36,640,640)]:
   prep=prepare(tag,loc,aim,size,W,Ht);out["pendingPreregisteredProjection"]=prep
   if tag=="full":
    prior=old["pendingPreregisteredProjection"];need(prep["aim"]==list(aim)==[0,0,.5],"exact aim JSON list only")
    out["priorFullProjectionExact"]=prep==prior
    out["priorFullProjectionDifferentTopKeys"]=[k for k in sorted(set(prep)|set(prior))if k not in prep or k not in prior or prep[k]!=prior[k]]
    write(a.out/"receipt.json",out) # preserve actual full witness before strict equality, including genuine mismatches
    need(prep==prior,"full actual projection/role ray witness unchanged vs first HOLD")
   need(verify_import()==proof,"source before render exact");write(a.out/"receipt.json",out)
   f=a.out/(tag+".png");need(not f.exists(),"fresh image");scene.render.filepath=str(f);t=time.monotonic();bpy.ops.render.render(write_still=True)
   png=pngmod["png_structure"](f.read_bytes(),W,Ht);need(verify_import()==proof and H(a.glb.read_bytes())==GLB,"source after render")
   out["frames"].append({**prep,"file":f.name,"png":png,"elapsedSeconds":time.monotonic()-t});out.pop("pendingPreregisteredProjection",None);write(a.out/"receipt.json",out)
  out["terminal"]="PENDANT_OFF_STUDIO_TWO_FIXED_ACTUAL_CAPTURES_REVIEW_PENDING"
 except Exception as e:out["failure"]=str(e);write(a.out/"receipt.json",out);raise
 write(a.out/"receipt.json",out)
if __name__=="__main__":main()

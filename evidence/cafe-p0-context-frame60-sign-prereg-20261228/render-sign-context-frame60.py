#!/usr/bin/env python3
"""Separate authored CG-only plaque, single frame60 A0/B/A1. No source design outputs."""
import argparse,hashlib,importlib.util,json,math,os,pathlib,sys,time
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from bpy_extras.object_utils import world_to_camera_view
H=lambda b:hashlib.sha256(b).hexdigest()
GLB="e77fedb4f4006d9e1fbc4d0bef5c45f73d8b9591c65eb5cfd9bb57f6ebc2aa9d"
NATIVE="6d79768dc06785927d97f591312f07176808b032731319db66b648f87de9b244"
RAW="64999ffd7802966f5d3a69895be406c5424655f4b99f2b0eae72e8fddcf6e8a9"
BIJ="5d2fc61470de5070459816ff57131965a540212354f1b905405e381432bae328"
PRIOR="bcd03af54ed47d1675869b4947c115ff4d72d6b8e04e7f64ea7f46d08cbe64fb"
FP="61846c945ec95bac3c77aa51f75034092d9007472aedec9801c9b172b6c8a4a5"
BASE="bb4bc13b0c6a9a15b17af6deff921c43b092b49e64e9fce793c17c4097966704"
LEDGER="32c3fd9daf0eff7a8b98fd445c8e380b083c8ac30766eee0e33a4797561c758a"
SIDE="9d775656a25b65410d164044a81f6982d710c5d146dd523989f05bb93db8dff7"
HOSTREC="976514d0d88a1984d74bf14577e0a1de22aa7ff8a703056ada6184562c5e75d2"
CAM="e6d579db8f6f8466b6d8e01e74d4770d284aecf94236d677395f4753e930e257"
FONT="89c3c497f618fdaa0b2d1e98fef93582f28c71debd2c4a8cdf41f190ced2909d"
LICENSE="075f91382875da1c4b491f1facf2586f55448705133264d98ce15cab6211b125"
HOST="wall-fictional-cafe-service-redesign-kitchen-front";W=1280;Ht=720
def need(x,m):
 if not x:raise ValueError(m)
def read(p,h):
 b=p.read_bytes();need(H(b)==h,"SHA mismatch "+str(p));return b
def mod(n,p,h):
 read(p,h);sp=importlib.util.spec_from_file_location(n,p);m=importlib.util.module_from_spec(sp);sp.loader.exec_module(m);return m
def V(p):return Vector((p[0]/1000-4.5,5.75-p[1]/1000,p[2]/1000))
def vec(v):return list(map(float,v))
def receipt(p,o):
 raw=(json.dumps(o,indent=2,ensure_ascii=False,allow_nan=False)+"\n").encode();tmp=p.with_suffix(".tmp")
 with tmp.open("xb")as f:f.write(raw);f.flush();os.fsync(f.fileno())
 os.replace(tmp,p)
def light(s,n,loc,power,size,target):
 d=bpy.data.lights.new(n,"AREA");d.energy=power;d.shape="DISK";d.size=size;d.color=(1,1,1);o=bpy.data.objects.new(n,d);s.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(target)-o.location).to_track_quat("-Z","Y").to_euler();return o
def lightrecord(o):return {"name":o.name,"location":vec(o.location),"rotation":vec(o.rotation_euler),"power":float(o.data.energy),"size":float(o.data.size)}
def material(n,h):
 def linear(x):return x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4
 c=[linear(int(h[i:i+2],16)/255) for i in (1,3,5)];m=bpy.data.materials.new(n);m.use_nodes=True;bs=m.node_tree.nodes.get("Principled BSDF");bs.inputs["Base Color"].default_value=(*c,1);bs.inputs["Roughness"].default_value=.65;bs.inputs["Metallic"].default_value=0;return m
def mesh_box(scene,n,lo,hi,mat):
 l=V(lo);h=V(hi);x0,x1=sorted([l.x,h.x]);y0,y1=sorted([l.y,h.y]);z0,z1=sorted([l.z,h.z]);vs=[(x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0),(x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)];faces=[(3,2,1,0),(4,5,6,7),(0,1,5,4),(2,3,7,6),(1,2,6,5),(3,0,4,7)];m=bpy.data.meshes.new(n);m.from_pydata(vs,[],faces);m.update();o=bpy.data.objects.new(n,m);scene.collection.objects.link(o);o.data.materials.append(mat);o["presentationOnly"]=True;o["authoredReferenceRole"]="cg-authored-reference-sign";return o
def text_mesh(scene,n,body,heightMm,centerFL,font,mat):
 d=bpy.data.curves.new(n,"FONT");d.body=body;d.font=font;d.size=1.;d.extrude=0;d.bevel_depth=0;d.fill_mode="BOTH";o=bpy.data.objects.new(n,d);scene.collection.objects.link(o)
 bpy.ops.object.select_all(action="DESELECT");o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.context.view_layer.update();bpy.ops.object.convert(target="MESH");o=bpy.context.view_layer.objects.active
 vs=o.data.vertices;need(len(vs)>0,"font conversion");lo=[min(v.co[k]for v in vs)for k in (0,1)];hi=[max(v.co[k]for v in vs)for k in (0,1)];scale=heightMm/1000/(hi[1]-lo[1]);need(0<scale<1,"font actual scale");width=(hi[0]-lo[0])*scale;need(width<=1.74,"font fits within plaque margin")
 for v in vs:v.co.x=(v.co.x-(lo[0]+hi[0])*.5)*scale;v.co.y=(v.co.y-(lo[1]+hi[1])*.5)*scale;v.co.z=v.co.z*scale
 o.data.update();o.rotation_euler=(math.pi/2,0,0);o.location=V([3800,3307.5,centerFL]);o.data.materials.append(mat);o["presentationOnly"]=True;o["authoredReferenceRole"]="cg-authored-reference-sign";o["authoredText"]=body;return o,{"body":body,"actualWidthMm":width*1000,"actualInkEnvelopeHeightMm":heightMm}
def main():
 ap=argparse.ArgumentParser()
 for k in ("glb","native","raw-receipt","bijection","previous-probe","base","ledger","sidecar","host-receipt","camera-samples","font","font-license","out"):ap.add_argument("--"+k,type=pathlib.Path,required=True)
 a=ap.parse_args(sys.argv[sys.argv.index("--")+1:]);need(not a.out.exists(),"fresh output")
 rr=json.loads(read(a.raw_receipt,RAW));doc=json.loads(read(a.native,NATIVE));read(a.glb,GLB);bij=json.loads(read(a.bijection,BIJ));old=json.loads(read(a.previous_probe,PRIOR));side=json.loads(read(a.sidecar,SIDE));host=json.loads(read(a.host_receipt,HOSTREC));cs=json.loads(read(a.camera_samples,CAM));read(a.font,FONT);lic=read(a.font_license,LICENSE);need(b"SIL Open Font License" in lic and b"OFL-1.1" in lic,"font license evidence")
 need(rr["terminal"]=="OFFLINE_NODE_SKIA_SOURCE_EXPORT_DIAGNOSTIC_ONLY" and rr["output"]["fileSha"]==GLB and len(rr["fixtureRows"])==31 and len(doc["fixtures"])==31 and len(doc["assets"])==13 and not doc["ceilings"] and len(doc["project"]["planningReference"]["gaps"])==4,"exact source")
 need(bij["terminal"]=="BLENDER_IMPORT_BIJECTIVE_SURFACE_REFERENCE_PASS_ONLY" and len(bij["gates"])==7 and all(bij["gates"].values()) and bij["sourceImportedFingerprint"]==FP and bij["actualTriangles"]==bij["totalMatched"]==187034 and bij["maxVertexErrorM"]<=1e-6 and bij["unexpectedReversedOrientationCount"]==0 and bij["knownOppositeDuplicateRepresentativeReversedCount"]==32 and old["terminal"]=="HOLD_IMPORT_GEOMETRY_PROBE_MEASURED","immutable import admission")
 need(host["terminal"]=="SOURCE_ONLY_CG_IDENTITY_HOST_AND_PROJECTION_REFERENCE_PASS" and host["sidecarSha256"]==SIDE and host["headerNode"]==850 and cs["samples"][60]["positionPlanMmFL"]==[5050,8350,1620] and side["cameraContextAlternative"]["aimKeys"][1]["flMm"]==1450,"exact source proposal")
 need(bpy.app.version_string=="4.3.2","Blender version")
 base=mod("raw_bvh",a.base,BASE);ledger=mod("frame_ledger",a.ledger,LEDGER)
 bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(a.glb));scene=bpy.context.scene;bpy.context.view_layer.update();imported=list(scene.objects);meshes=[o for o in imported if o.type=="MESH"]
 need(not any(o.type in ("LIGHT","CAMERA") for o in imported) and all(not o.hide_render for o in meshes),"source objects no hidden")
 roles={};lines=[]
 for o in meshes:
  o.data.calc_loop_triangles();r=base.object_role(o);n=len(o.data.loop_triangles)
  if n:roles[r["role"]+"|"+str(r["sourceId"])]=roles.get(r["role"]+"|"+str(r["sourceId"]),0)+n
  else:lines.append(len(o.data.edges))
 need(len(roles)==62 and roles=={x["role"]:x["matched"]for x in bij["comparison"]} and sum(roles.values())==187034 and len(lines)==3 and sum(lines)==36 and base.digest(imported)==FP,"actual source repeated fingerprint/role proof")
 ids={base.object_role(o)["sourceId"]for o in meshes if base.object_role(o)["sourceProps"].get("importedAssetVerifiedSha256")};need(ids=={f["id"]for f in doc["fixtures"]},"exact fixture ids")
 def tree(objects):
  vs=[];ts=[];role=[]
  for o in objects:
   o.data.calc_loop_triangles();n=len(vs);vs.extend(tuple(o.matrix_world@v.co)for v in o.data.vertices)
   for tr in o.data.loop_triangles:ts.append(tuple(n+j for j in tr.vertices));role.append(o.name if o.get("presentationOnly") else base.object_role(o)["sourceId"])
  return BVHTree.FromPolygons(vs,ts,all_triangles=True),role
 src,rs=tree(meshes)
 scene.unit_settings.system="METRIC";scene.unit_settings.scale_length=1;scene.world=bpy.data.worlds.new("REFERENCE W1 neutral world");scene.world.use_nodes=True;bg=scene.world.node_tree.nodes["Background"];bg.inputs[0].default_value=(.65,.65,.65,1);bg.inputs[1].default_value=.45
 lights=[light(scene,"REFERENCE W1 exterior key",(4.5,-9.775,5.88),2600,8,(0,0,1)),light(scene,"REFERENCE W1 overhead fill",(-3.15,2.3,8.4),1800,9,(0,0,0)),light(scene,"REFERENCE W1 rear fill",(3.6,8.05,5.6),1100,7,(0,0,1))];fixed=[lightrecord(o)for o in lights]
 cd=bpy.data.cameras.new("CONTEXT frame60 reference");cam=bpy.data.objects.new(cd.name,cd);scene.collection.objects.link(cam);scene.camera=cam;cd.type="PERSP";cd.sensor_fit="HORIZONTAL";cd.lens=24;cd.sensor_width=36;cd.sensor_height=20.25;cd.clip_start=.05;cd.clip_end=1000
 cam.location=V([5050,8350,1620]);cam.rotation_mode="QUATERNION";cam.rotation_quaternion=(V([3550,4050,1450])-cam.location).to_track_quat("-Z","Y")
 scene.render.engine="CYCLES";scene.cycles.device="CPU";scene.cycles.samples=32;scene.cycles.seed=17;scene.cycles.use_denoising=False;scene.cycles.use_adaptive_sampling=False;scene.cycles.max_bounces=6;scene.cycles.diffuse_bounces=3;scene.cycles.glossy_bounces=3;scene.cycles.transmission_bounces=4;scene.render.threads_mode="FIXED";scene.render.threads=1;scene.render.resolution_x=W;scene.render.resolution_y=Ht;scene.render.resolution_percentage=100;scene.render.pixel_aspect_x=1;scene.render.pixel_aspect_y=1;scene.render.image_settings.file_format="PNG";scene.render.image_settings.color_mode="RGB";scene.render.image_settings.color_depth="8";scene.render.film_transparent=False;scene.render.use_file_extension=True;scene.render.use_compositing=False;scene.render.use_sequencer=False;scene.view_settings.view_transform="AgX";scene.view_settings.exposure=0;scene.view_settings.gamma=1;bpy.context.view_layer.update()
 eye=cam.matrix_world.translation;forward=cam.matrix_world.to_quaternion()@Vector((0,0,-1));up=cam.matrix_world.to_quaternion()@Vector((0,1,0));right=forward.cross(up).normalized();need((forward-(V([3550,4050,1450])-eye).normalized()).length<=2e-6,"pose")
 need(src.find_nearest(eye)[3]>=.23 and all(src.ray_cast(eye,(forward+right*(x*.75)+up*(y*.75*9/16)).normalized(),.35)[0]is None for x,y in [(0,0),(-1,-1),(-1,1),(1,-1),(1,1)]),"actual near probes")
 pts=[[3000,3307,2200],[4600,3307,2200],[3000,3307,2440],[4600,3307,2440],[3800,3307,2320]]
 def cast(bvh,roles,p):
  q=V(p);hit=bvh.ray_cast(eye,(q-eye).normalized(),(q-eye).length+.1);need(hit[0]is not None,"source/board ray miss");return {"probePlanMmFL":p,"role":roles[hit[2]],"hit":vec(hit[0]),"distanceM":float(hit[3])}
 pre=[cast(src,rs,p)for p in pts];need(all(x["role"]==HOST and abs(x["hit"][1]-(5.75-3.295))<=.00002 for x in pre),"actual source header probes")
 def projected_points(ps):
  v=[world_to_camera_view(scene,cam,p)for p in ps];need(min(x.z for x in v)>.05,"near clipping");return [[min(x[k]for x in v)for k in (0,1)],[max(x[k]for x in v)for k in (0,1)]]
 def bbox_obj(o):return projected_points([o.matrix_world@v.co for v in o.data.vertices])
 def pixel(bb):return [max(0,math.floor(bb[0][0]*W)),max(0,math.floor((1-bb[1][1])*Ht)),min(W,math.ceil(bb[1][0]*W)),min(Ht,math.ceil((1-bb[0][1])*Ht))]
 plaque=projected_points([V([x,3307,z])for x in (2900,4700)for z in (2140,2500)]);expected=side["cameraContextAlternative"]["projectionOnly"][1]["menu"];need(max(abs(x-y)for x,y in zip(plaque[0]+plaque[1],[(v+1)/2 for v in expected["mn"]+expected["mx"]]))<=2e-5,"raw proposal projection parity")
 out={"terminal":"HOLD","scope":"A0/B/A1 one keyframe presentation-only plaque; original source and stock geometry unchanged, actual image quality pending","source":{"nativeSha":NATIVE,"glbSha":GLB,"importFingerprint":FP,"sidecarSha":SIDE,"hostReceiptSha":HOSTREC,"cameraSamplesSha":CAM,"fontSha":FONT,"fontLicenseSha":LICENSE,"all62Roles":roles},"settings":{"resolution":[W,Ht],"cyclesSamples":32,"denoise":False,"seed":17,"frame":1,"cameraEyePlanMmFL":[5050,8350,1620],"aimPlanMmFL":[3550,4050,1450],"cameraQuatWXYZ":vec(cam.rotation_quaternion),"lens":24,"lights":fixed,"worldColor":[.65,.65,.65],"worldStrength":.45,"view":"AgX"},"sourceHeaderProbe":pre,"plaqueFrontProjectedNormalized":plaque,"plaquePixelRect":pixel(plaque),"controlRects":[[40,100,160,200],[1100,100,1220,200],[520,560,740,660]],"frames":[],"qualityAdmission":False,"videoAdmission":False,"nativeAdmission":False}
 a.out.mkdir();receipt(a.out/"receipt.json",out)
 def render(tag):
  need(base.digest(imported)==FP and [lightrecord(o)for o in lights]==fixed and scene.frame_current==1 and scene.cycles.seed==17,"same source and reference settings");path=a.out/(tag+".png");need(not path.exists(),"new path");scene.render.filepath=str(path);t=time.monotonic();bpy.ops.render.render(write_still=True);pn=ledger.png_structure(path.read_bytes(),W,Ht);out["frames"].append({"tag":tag,"file":path.name,"png":pn,"elapsedSeconds":time.monotonic()-t,"sourceFingerprint":base.digest(imported)});receipt(a.out/"receipt.json",out)
 try:
  render("A0")
  boardmat=material("CG fictional forest green","#35423a");ink=material("CG fictional ivory","#e2d8c5");accent=material("CG fictional warm rule","#b18455");font=bpy.data.fonts.load(str(a.font))
  board=mesh_box(scene,"CG_REFERENCE_PLAQUE",[2900,3295,2140],[4700,3307,2500],boardmat);rule=mesh_box(scene,"CG_REFERENCE_ACCENT_RULE",[3620,3307,2287],[3980,3307.5,2293],accent)
  tx1,info1=text_mesh(scene,"CG_REFERENCE_BRAND","MORNING LIGHT",125,2390,font,ink);tx2,info2=text_mesh(scene,"CG_REFERENCE_ORDER","ORDER • COFFEE",70,2220,font,ink);add=[board,rule,tx1,tx2];bpy.context.view_layer.update()
  need(base.digest(imported)==FP and len([o for o in scene.objects if o.type=="MESH"])==len(meshes)+4,"only four CG sign objects")
  bvh,rb=tree(meshes+add);post=[cast(bvh,rb,p)for p in pts];need(all(x["role"].startswith("CG_REFERENCE_") for x in post),"actual unobstructed presentation plaque")
  textrows=[]
  for o,inf,minH in [(tx1,info1,20),(tx2,info2,11)]:
   bb=bbox_obj(o);rect=pixel(bb);need(rect[3]-rect[1]>=minH and all(plaque[0][k]<bb[0][k]<bb[1][k]<plaque[1][k]for k in (0,1)),"actual projected ink and plaque margins");textrows.append({**inf,"projectedNormalized":bb,"pixelRect":rect,"minPixelHeight":minH})
  bgpatch=pixel(projected_points([V([x,3307,z])for x in (2950,3020)for z in (2200,2440)]))
  out.update({"addedPresentationRoleCount":4,"addedObjects":[o.name for o in add],"fontText":textrows,"boardBackgroundPatch":bgpatch,"presentationProbe":post,"sourceNoWriteVerified":True});receipt(a.out/"receipt.json",out)
  render("B")
  for o in add:bpy.data.objects.remove(o,do_unlink=True)
  bpy.context.view_layer.update();need(len([o for o in scene.objects if o.type=="MESH"])==len(meshes) and base.digest(imported)==FP,"exact restoration before A1")
  render("A1")
  need(H(a.glb.read_bytes())==GLB and H(a.native.read_bytes())==NATIVE and base.digest(imported)==FP,"inputs unchanged")
  out["terminal"]="A0_B_A1_PRESENTATION_PLAQUE_TECHNICAL_CAPTURE_COMPLETE_VISUAL_REVIEW_PENDING"
 except Exception as e:out["failure"]=str(e);receipt(a.out/"receipt.json",out);raise
 receipt(a.out/"receipt.json",out)
if __name__=="__main__":main()

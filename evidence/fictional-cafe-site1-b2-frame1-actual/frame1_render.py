"""FRAME1 camera-only diagnostic on actual fixed SITE1-B2. Fresh processes, explicit slot only.
Blender -b -t 1 --python-exit-code 23 --python frame1_render.py -- MODE W1 PROJECT GLB RAW B1 B2 VALIDATOR W1_HIST B2_HIST B2_PNG OUT
All arms use B2 context. B changes frame0 camera only. No normal GLB output.
"""
import bpy,sys,json,hashlib,struct,math,pathlib,os,importlib.util,itertools
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from pathlib import Path
def H(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def gitsha(p):
 b=Path(p).read_bytes();return hashlib.sha1(b"blob "+str(len(b)).encode()+b"\0"+b).hexdigest()
def req(ok,why):
 if not ok:raise ValueError(why)
argv=sys.argv[sys.argv.index("--")+1:];req(len(argv)==12,"exact CLI")
mode=argv[0];w1,project,glb,raw,b1,b2,validator,hist,b2hist,b2png,out=map(lambda x:Path(x).resolve(),argv[1:])
req(mode in ("A0","B","A1"),"mode")
req(not out.exists(),"new output directory required")
PINS={w1:"361402d613ca6e3c3acb582a0ca05facde8c77a29c45b5f5ef92439f65d7e9d8",w1.parent/"path.py":"d073736898556920de0bf4877d3cac0a1b280c1f37124268574dbc7410fba41c",project:"e95789f17a4b1c99762decba0dc460683cb89130fa88758569343e4a370fd2b7",glb:"b24f5a736fa99691cc914ab06ec4eec784a7ad4e293b0f47da8daf4ab42e260a",raw:"ee4bc13ae9d6b50a60a7fb0672c6869b7431007a33883d04d02ada3246f6d975",hist:"5bde3dc109c93fc9a8823b5801eea56e33a2c1ddac0e140e39001d4c1bbcabee"}
req(all(H(p)==h for p,h in PINS.items()),"exact W1 input pin")
req(gitsha(b1)=="519463a4ec8c9e9416a8151aa8c50991348e28fd" and gitsha(b2)=="d4c05f11601774256ea9bcdc90c938a21db92c47" and gitsha(validator)=="d3deae2d8abc43a86926d4063e6d9a1fb2eabeed","exact sidecar/validator git pin")
req(bpy.app.version_string=="4.3.2","W1 Blender exact version")
prev=json.loads(hist.read_text())
prevhead=prev["header"]
req(H(b2hist)=="307d31b86701a81942b4866ac26ecf3119a5f279552b7f6bc47d9468b00f2af9","exact prior B2 receipt")
req(H(b2png)=="11b0aea16b8c96f7425ffbde01269aacb19a6ad6f2720ee64b0cd7d715744410","exact prior B2 image")
b2prev=json.loads(b2hist.read_text());req(b2prev["terminal"]=="PASS_ACTUAL_TECHNICAL_NOT_VISUAL_REVIEW" and b2prev["mode"]=="B" and b2prev["actualImageSHA"]==H(b2png),"historical B2 technical disposition")
req(prev["terminal"]=="ALL_EXPECTED_FRAMES_RENDERED" and prevhead["denoise"] is False and prevhead["sourceFingerprint"]=="7f3f6f41155dacc87205b3d2144b10ec2a368542527ac14ffac1bcf50d074b46","historical W1 control")
spec=importlib.util.spec_from_file_location("site1_b2_descriptor",validator);module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
descriptor=json.loads(b2.read_text());static=module.validate(project.read_bytes(),glb.read_bytes(),b1.read_bytes(),descriptor)
req(static["sourceAabbVolumePenetrationCount"]==0,"static source admission")
runstate={}
def canon(x):return json.dumps(x,sort_keys=True,ensure_ascii=False,allow_nan=False,separators=(",",":")).encode()
def stable(v):
 if isinstance(v,(str,bool,int,float)) or v is None:return v
 try:return tuple(v)
 except TypeError:return str(v)
def supplementary(objects):
 """Independent imported source fingerprint, including UVs/colors/packed images and visibility."""
 h=hashlib.sha256()
 def add(x):h.update(canon(x));h.update(b"\n")
 mats=set();images=set()
 for o in sorted(objects,key=lambda x:x.name):
  add([o.name,o.type,o.parent.name if o.parent else None,o.hide_render,o.hide_viewport,o.hide_get(),list(o.users_collection[i].name for i in range(len(o.users_collection))),[[float(v) for v in r] for r in o.matrix_world]])
  if o.type!="MESH":continue
  m=o.data
  add([m.name,len(m.vertices),len(m.polygons),len(m.edges),len(m.loops),m.uv_layers.active.name if m.uv_layers.active else None])
  for v in m.vertices:h.update(struct.pack("<3d",*v.co))
  for p in m.polygons:add([list(p.vertices),p.material_index,p.use_smooth])
  for uv in m.uv_layers:
   add([uv.name,uv.active_render,len(uv.data)])
   for q in uv.data:h.update(struct.pack("<2d",*q.uv))
  for a in m.color_attributes:
   add([a.name,a.domain,a.data_type,len(a.data)])
   for q in a.data:h.update(struct.pack("<4d",*q.color))
  for s in o.material_slots:
   add([s.link,s.material.name if s.material else None])
   if s.material:mats.add(s.material)
 for mat in sorted(mats,key=lambda x:x.name):
  add([mat.name,mat.use_nodes,list(mat.diffuse_color),mat.metallic,mat.roughness])
  if mat.node_tree:
   for node in sorted(mat.node_tree.nodes,key=lambda x:x.name):
    add([node.name,node.bl_idname,[(q.name,stable(q.default_value)) for q in node.inputs if hasattr(q,"default_value")]])
    im=getattr(node,"image",None)
    if im:images.add(im);add([node.name,im.name])
   add(sorted([(q.from_node.name,q.from_socket.name,q.to_node.name,q.to_socket.name) for q in mat.node_tree.links]))
 for im in sorted(images,key=lambda x:x.name):
  add([im.name,im.source,list(im.size),im.colorspace_settings.name,im.alpha_mode,len(im.packed_files)])
  # GLB's embedded textures must remain packed: no external lookup or replacement.
  req(len(im.packed_files)>0,"unpacked source texture HOLD "+im.name)
  for p in im.packed_files:
   h.update(hashlib.sha256(p.packed_file.data).digest())
 return h.hexdigest()
def lin(c):return c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4
def pos(p):return (p[0]/1000,-p[2]/1000,p[1]/1000)
def make_mesh(role,parts,shape):
 verts=[];faces=[]
 for lo,hi in parts:
  i=len(verts);x,y,z=lo;X,Y,Z=hi
  if shape=="plane":
   verts += [pos(p) for p in [(x,y,z),(x,y,Z),(X,y,Z),(X,y,z)]]
   faces += [[i+j for j in (0,1,2,3)]]
  else:
   verts += [pos(p) for p in [(x,y,z),(X,y,z),(X,Y,z),(x,Y,z),(x,y,Z),(X,y,Z),(X,Y,Z),(x,Y,Z)]]
   faces += [[i+j for j in f] for f in [(0,1,5,4),(3,7,6,2),(0,3,2,1),(4,5,6,7),(0,4,7,3),(1,2,6,5)]]
 mesh=bpy.data.meshes.new("SITE1_B2_"+role+"__mesh")
 mesh.from_pydata(verts,[],faces);mesh.update();mesh.calc_loop_triangles()
 return mesh
def mmbounds(vertices):
 # Reverse actual Blender world realization to source glTF mm.
 q=[(v[0]*1000,v[2]*1000,-v[1]*1000) for v in vertices]
 return [[min(v[i] for v in q) for i in range(3)],[max(v[i] for v in q) for i in range(3)]]
def overlap(a,b):return [min(a[1][i],b[1][i])-max(a[0][i],b[0][i]) for i in range(3)]
def frame_sample():
 from path import camera
 if mode!="B":return camera(0)
 return {"seconds":0,"shot":"exterior-frame1","planXYZm":(4.5,24.75,1.62),"planTargetXYZm":(4.5,11.5,1.62),"blenderXYZm":(0,-19,1.62),"blenderTargetXYZm":(0,-5.75,1.62)}
def frame_lens():
 from path import LENS
 return 40 if mode=="B" else LENS
def frame_fov():
 return (math.degrees(2*math.atan(36/(2*frame_lens()))),math.degrees(2*math.atan((36*9/16)/(2*frame_lens()))))
def frame_header(header):
 header["lensMm"]=frame_lens()
 header["horizontalFovDeg"],header["verticalFovDeg"]=frame_fov()
def scene_ray_diagnostic(imported,objs):
 # Fixed 96x54 cell-center perspective rays: primary visibility only, not shadow or render proof.
 H_FOV,V_FOV=frame_fov()
 sample=frame_sample();eye=Vector(sample["blenderXYZm"]);look=Vector(sample["blenderTargetXYZm"])
 forward=(look-eye).normalized();right=forward.cross(Vector((0,0,1))).normalized();up=right.cross(forward).normalized()
 def build(objects):
  vv=[];tt=[];owners=[]
  for o in objects:
   if o.type!="MESH":continue
   start=len(vv);o.data.calc_loop_triangles();vv.extend([o.matrix_world@v.co for v in o.data.vertices])
   for t in o.data.loop_triangles:tt.append(tuple(start+i for i in t.vertices));owners.append(o.name)
  return (BVHTree.FromPolygons(vv,tt,all_triangles=True),owners) if tt else (None,[])
 src,own=build(imported);site,siteown=build(objs)
 counts={"sourceFront":0,"newContextInBackground":0,"allowedSubFloorOnlyOcclusion":0,"background":0,"forbiddenSourceOcclusion":0}
 for j in range(54):
  for i in range(96):
   x=2*(i+.5)/96-1;y=2*(j+.5)/54-1
   v=(forward+right*(x*math.tan(math.radians(H_FOV)/2))+up*(y*math.tan(math.radians(V_FOV)/2))).normalized()
   a=src.ray_cast(eye,v,1000)
   b=site.ray_cast(eye,v,1000) if site else (None,None,None,None)
   if b[0] is not None and (a[0] is None or b[3]<a[3]):
    if a[0] is None:counts["newContextInBackground"]+=1
    elif own[a[2]]=="Shell_Floor" and a[0].z<0:counts["allowedSubFloorOnlyOcclusion"]+=1
    else:counts["forbiddenSourceOcclusion"]+=1
   elif a[0] is not None:counts["sourceFront"]+=1
   else:counts["background"]+=1
 req(counts["forbiddenSourceOcclusion"]==0,("new context primary ray occludes authored source",counts))
 req(sum(counts.values())==5184 and (not objs or counts["newContextInBackground"]>0),"fixed exterior rays")
 # Independent actual static still clearance and five near-frustum probes for the candidate.
 full,owners=build(imported+objs);nearest=full.find_nearest(eye)
 req(nearest[0] is not None and nearest[3]>=.23,"FRAME1 camera eye clearance")
 for x,y in [(0,0),(-1,-1),(-1,1),(1,-1),(1,1)]:
  v=(forward+right*(x*math.tan(math.radians(H_FOV)/2))+up*(y*math.tan(math.radians(V_FOV)/2))).normalized()
  req(full.ray_cast(eye,v,.35)[0] is None,"FRAME1 near-frustum")
 projected=[]
 for o in imported:
  if o.type!="MESH":continue
  vv=[o.matrix_world@v.co for v in o.data.vertices]
  lo=[min(v[i] for v in vv) for i in range(3)];hi=[max(v[i] for v in vv) for i in range(3)]
  for p in itertools.product(*zip(lo,hi)):
   delta=Vector(p)-eye;depth=delta.dot(forward)
   req(depth>.05,"source behind near plane")
   projected.append((.5+delta.dot(right)/(2*depth*math.tan(math.radians(H_FOV)/2)),.5+delta.dot(up)/(2*depth*math.tan(math.radians(V_FOV)/2))))
 lo=[min(p[i] for p in projected) for i in range(2)];hi=[max(p[i] for p in projected) for i in range(2)]
 margin=min(lo[0],lo[1],1-hi[0],1-hi[1])
 if mode=="B":req(margin>=.09,"actual complete source projected margin HOLD")
 runstate["actualFrameCamera"]={"minimumEyeToMeshSurfaceM":nearest[3],"nearFrustumProbes":5,"projectedCornerCount":len(projected),"boundsNormalizedBottomOrigin":[lo,hi],"minimumMarginFraction":margin,"sourceWorldAabbProjection":"all actual source mesh vertices, then conservative world AABB corners","frameSample":sample,"lensMm":frame_lens(),"fieldOfViewDeg":[H_FOV,V_FOV]}
 return counts
def hook(imported,digest,initial):
 req(initial==prevhead["sourceFingerprint"],"historical imported fingerprint differs")
 source0=supplementary(imported);runstate["sourceSupplementaryInitial"]=source0
 objs=[]
 if mode in ("A0","B","A1"):
  col=bpy.data.collections.new("SITE1_B2_FICTIONAL_CG_ONLY");bpy.context.scene.collection.children.link(col)
  for row in descriptor["roles"]:
   role=row["role"];name="SITE1_B2_"+role
   req(bpy.data.objects.get(name) is None and bpy.data.materials.get(name+"__mat") is None,"name collision")
   mesh=make_mesh(role,row["boundsMm"],row["shape"])
   o=bpy.data.objects.new(name,mesh);col.objects.link(o)
   o["presentationContextOnly"]=True;o["sourceRole"]=role
   mat=bpy.data.materials.new(name+"__mat");mat.use_nodes=True
   p=mat.node_tree.nodes.get("Principled BSDF");m=row["materialInheritedFromB1"]
   rgb=tuple(lin(int(m["baseColorSRGB"][i:i+2],16)/255) for i in (1,3,5))
   p.inputs["Base Color"].default_value=(*rgb,1);p.inputs["Metallic"].default_value=m["metalness"];p.inputs["Roughness"].default_value=m["roughness"]
   mat.diffuse_color=(*rgb,1);mat["sourceEnvMapIntensityReference"]=m["sourceEnvMapIntensity"];mesh.materials.append(mat);objs.append(o)
  req(len(objs)==6 and len(col.objects)==6,"context 6")
 bpy.context.view_layer.update()
 req(digest()==initial and supplementary(imported)==source0,"source mutation during context creation")
 sourceBounds=[]
 for o in imported:
  if o.type=="MESH":
   q=mmbounds([o.matrix_world@v.co for v in o.data.vertices]);sourceBounds.append((o.name,q))
 floors=[b for n,b in sourceBounds if n=="Shell_Floor"]
 req(len(floors)==1,"actual exact Shell_Floor")
 floor=floors[0]
 req(all(abs(a-b)<.01 for a,b in zip(floor[0]+floor[1],[-4500,-160,-5750,4500,0,5750])),"actual slab within numerical .01mm")
 boxparts=[];contextRows=[]
 for o,row in zip(objs,descriptor["roles"]):
  mesh=o.data;num=4 if row["shape"]=="plane" else 8
  req(len(mesh.vertices)==num*len(row["boundsMm"]),"actual context vertex count")
  parts=[]
  for j,b in enumerate(row["boundsMm"]):
   q=mmbounds([o.matrix_world@mesh.vertices[k].co for k in range(j*num,(j+1)*num)])
   req(all(abs(a-b)<.01 for a,b in zip(q[0]+q[1],b[0]+b[1])),"actual context position within numeric .01mm")
   parts.append(q)
   if num==8:boxparts.append((row["role"],q))
  req(len(mesh.materials)==1 and mesh.materials[0].name==o.name+"__mat","context material identity")
  mesh.calc_loop_triangles()
  p=mesh.materials[0].node_tree.nodes.get("Principled BSDF");m=row["materialInheritedFromB1"];rgb=tuple(lin(int(m["baseColorSRGB"][i:i+2],16)/255) for i in (1,3,5))
  req(all(abs(a-b)<1e-6 for a,b in zip(p.inputs["Base Color"].default_value,(*rgb,1))) and abs(p.inputs["Roughness"].default_value-m["roughness"])<1e-6 and abs(p.inputs["Metallic"].default_value-m["metalness"])<1e-6,"context PBR source readback")
  req(not o.hide_render and not o.hide_viewport and (not hasattr(o,"visible_shadow") or o.visible_shadow),"context render/shadow visible")
  if row["shape"]=="plane":req(all(t.normal.z>.9999 for t in mesh.loop_triangles),"ground plane normals")
  else:req(all(abs(p.normal.x)+abs(p.normal.y)+abs(p.normal.z)>.9999 for p in mesh.polygons),"box orthogonal normals")
  contextRows.append(dict(role=row["role"],actualPartsMm=parts,triangles=len(mesh.loop_triangles),material=mesh.materials[0].name,actualLinearBaseColor=list(p.inputs["Base Color"].default_value),actualRoughness=p.inputs["Roughness"].default_value,actualMetallic=p.inputs["Metallic"].default_value,shadowVisibility=True))
 contacts=[]
 for n,s in sourceBounds:
  for role,q in boxparts:
   o=overlap(s,q)
   if all(x>0 for x in o):
    # Only two analytically touching slab faces can have tiny float32 signed overlap.
    allowed=n=="Shell_Floor" and ((role=="site-apron" and o[1]<.01) or (role in ("sidewalk","entrance-approach") and o[2]<.01))
    req(allowed,("source penetrating context",n,role,o));contacts.append([n,role,o])
 req(all(not all(x>0 for x in overlap(a[1],b[1])) for a,b in itertools.combinations(boxparts,2)),"actual site solids overlap")
 if mode in ("A0","B","A1"):
  req(sum(r["triangles"] for r in contextRows)==74 and len({o.data.materials[0].name for o in objs})==6,"actual context triangles/material count")
  apron=next(q for r,q in boxparts if r=="site-apron")
  approach=next(q for r,q in boxparts if r=="entrance-approach")
  contact=[floor[0][1]-apron[1][1],approach[0][2]-floor[1][2]]
  req(all(abs(v)<.01 for v in contact),"actual slab support/approach seam")
 else:contact=None
 runstate["contextFingerprintInitial"]=supplementary(objs)
 req(source0==b2prev["sourceSupplementaryInitial"],"source supplemental historical B2")
 runstate.update({"fixedExteriorPrimaryRayVisibility":scene_ray_diagnostic(imported,objs),"actualContext":contextRows,"actualSourceMeshObjects":len(sourceBounds),"sourceAabbPairChecks":len(sourceBounds)*len(boxparts),"numericDeclaredSeamOverlapsOnly":contacts,"signedSlabSupportAndApproachGapMm":contact})
 runstate["contextObjectNames"]=[o.name for o in objs]
 for key in ["actualContext","actualSourceMeshObjects","sourceAabbPairChecks","numericDeclaredSeamOverlapsOnly","signedSlabSupportAndApproachGapMm"]:req(runstate[key]==b2prev[key],"actual context historical B2 "+key)
 if mode!="B":req(runstate["fixedExteriorPrimaryRayVisibility"]==b2prev["fixedExteriorPrimaryRayVisibility"],"actual historical B2 primary ray visibility")
 return objs
def check_source(imported,digest,initial):
 req(initial==prevhead["sourceFingerprint"] and digest()==initial and supplementary(imported)==runstate["sourceSupplementaryInitial"],"source digest changed")
 ctx=[bpy.data.objects[n] for n in runstate["contextObjectNames"]]
 req(supplementary(ctx)==runstate["contextFingerprintInitial"],"context digest changed")
# Guard exact splice boundaries. Reuse W1 source byte-for-byte aside from these independent hooks.
src=w1.read_text()
patches=[
 ("initial=digest()\n","initial=digest()\nsite_objects=SITE_HOOK(imported,digest,initial)\n"),
 ("camdata.lens=LENS;","camdata.lens=SITE_FRAME_LENS();"),
 ("for obj in imported:\n if obj.type!='MESH':continue\n","for obj in imported+site_objects:\n if obj.type!='MESH':continue\n"),
 ("assert len(indices)>0 and min(indices)>=0 and max(indices)<len(timeline)\n","assert len(indices)>0 and min(indices)>=0 and max(indices)<len(timeline)\nSITE_BVH(static_bvh)\n"),
 ("if receiptPath.exists():\n","SITE_FRAME_HEADER(header)\nif receiptPath.exists():\n"),
 ("t=timeline[i];sample=camera(t);f=out/","t=timeline[i];sample=SITE_FRAME_SAMPLE();f=out/"),
 ("bpy.context.view_layer.update();assert digest()==initial\n","bpy.context.view_layer.update();assert digest()==initial\n SITE_CHECK(imported,digest,initial)\n"),
 ("assert f.stat().st_size>1000 and digest()==initial\n","assert f.stat().st_size>1000 and digest()==initial\n SITE_CHECK(imported,digest,initial)\n")
]
for old,new in patches:
 req(src.count(old)==1,"W1 splice exact count "+old);src=src.replace(old,new)
def checked_bvh(b):
 req(b["meshTriangles"]==187050,"actual full scene triangle count")
 req(b["segments"]==520 and b["nearFrustumProbes"]==2610 and b["minEyeToMeshSurfaceM"]>=.23,"actual full scene path/near-frustum")
 req(b==b2prev["fullSceneBvh"],"historical B2 control full path BVH")
 runstate["fullSceneBvh"]=b
out.mkdir(parents=True,exist_ok=False)
# preserve source identity __file__; independent driver and spliced source digest recorded in separate receipt.
runstate.update({"mode":mode,"originalW1ScriptSHA":H(w1),"driverSHA":H(Path(__file__)),"splicedScriptSHA":hashlib.sha256(src.encode()).hexdigest(),"staticB2":static,"sourceGLBSHA":H(glb),"sourceProjectSHA":H(project),"historicalReceiptSHA":H(hist),"historicalB2ReceiptSHA":H(b2hist),"historicalB2ImageSHA":H(b2png)})
(out/"site1-b2-preflight.json").write_text(json.dumps(runstate,indent=2)+"\n")
orig_argv=sys.argv[:];sys.argv=["blender","--",str(project),str(glb),str(raw),str(out),"stills","0","0"]
env={"__file__":str(w1),"__name__":"__main__","SITE_HOOK":hook,"SITE_CHECK":check_source,"SITE_BVH":checked_bvh,"SITE_FRAME_SAMPLE":frame_sample,"SITE_FRAME_LENS":frame_lens,"SITE_FRAME_HEADER":frame_header}
try:
 exec(compile(src,str(w1),"exec"),env)
except BaseException as e:
 runstate["terminal"]="HOLD";runstate["error"]=repr(e);(out/"site1-b2-receipt.json").write_text(json.dumps(runstate,indent=2)+"\n");raise
finally:sys.argv=orig_argv
r=json.loads((out/"walkthrough-receipt.json").read_text());h=r["header"]
req(r["terminal"]=="PARTIAL_CHECKPOINT" and len(r["frames"])==1 and r["frames"][0]["frame"]==0,"only exterior frame")
for key,value in prevhead.items():
 if key not in ("cameraBvh","lensMm","horizontalFovDeg","verticalFovDeg"):req(h[key]==value,"W1 setting changed "+key)
req(h["lensMm"]==frame_lens() and [h["horizontalFovDeg"],h["verticalFovDeg"]]==list(frame_fov()),"camera header exact")
req(r["frames"][0]["camera"]==json.loads(json.dumps(frame_sample())),"exact selected exterior camera")
runstate.update({"terminal":"PASS_ACTUAL_TECHNICAL_NOT_VISUAL_REVIEW","actualW1ReceiptSHA":H(out/"walkthrough-receipt.json"),"actualImageSHA":H(out/"frame-000000.png"),"historicalImageSHA":H(b2png),"historicalImageByteExact":H(out/"frame-000000.png")==H(b2png),"sourceSupplementaryFinal":supplementary(env["imported"]),"contextFingerprintFinal":supplementary(env["site_objects"]),"visualReview":"PENDING; no quality claim"})
(out/"site1-b2-receipt.json").write_text(json.dumps(runstate,indent=2)+"\n")
print("SITE1_B2_FRAME1_TECHNICAL_TERMINAL",mode,runstate["terminal"],flush=True)

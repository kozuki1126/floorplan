#!/usr/bin/env python3
"""Original SLB15081W static OFF geometry candidate; source-backed envelope, illustrative sub-dimensions.
No electrical/installation/photometric/registration/native placement authority. Pure spec test can run without Blender.
"""
import argparse,math,json,hashlib,os,pathlib,sys
PRODUCT="SLB15081W";DROPS=(480,1000,1880)
LODS={"near":{"sphereSegments":48,"sphereRings":24,"flangeSegments":32,"cordSegments":16,"triangleCap":12000},"mid":{"sphereSegments":32,"sphereRings":16,"flangeSegments":24,"cordSegments":12,"triangleCap":3000},"far":{"sphereSegments":16,"sphereRings":8,"flangeSegments":8,"cordSegments":8,"triangleCap":500}}
MATERIALS={"opal_acrylic_gloss_off":{"srgb":"#eeeee8","roughness":.24,"ior":1.46},"white_flange_lid_off":{"srgb":"#f3f2ee","roughness":.42,"ior":1.46},"white_vinyl_cord_off":{"srgb":"#eeede7","roughness":.55,"ior":1.46}}
def need(x,m):
 if not x:raise ValueError(m)
def sha(b):return hashlib.sha256(b).hexdigest()
def encoded(x):return(json.dumps(x,sort_keys=True,ensure_ascii=False,indent=2)+"\n").encode()
def lathe(profile,N,select_material):
 """profile [(radiusMm,zMm)] bottom to top. Endpoints poles. Outward triangles."""
 vs=[];rings=[];faces=[];mats=[]
 need(N%4==0 and profile[0][0]==0 and profile[-1][0]==0,"lathe poles/cardinals")
 for r,z in profile:
  if r==0:rings.append([len(vs)]);vs.append((0.,0.,float(z)))
  else:
   curr=[]
   for i in range(N):
    t=2*math.pi*i/N;x=0. if i in (N//4,3*N//4)else r*math.cos(t);y=0. if i in (0,N//2)else r*math.sin(t);curr.append(len(vs));vs.append((x,y,float(z)))
   rings.append(curr)
 def add(f,mat):faces.append(f);mats.append(mat)
 for j,(a,b)in enumerate(zip(rings,rings[1:])):
  mat=select_material(j,profile[j],profile[j+1])
  if len(a)==1:
   for i in range(N):add((a[0],b[(i+1)%N],b[i]),mat)
  elif len(b)==1:
   for i in range(N):add((a[i],a[(i+1)%N],b[0]),mat)
  else:
   for i in range(N):
    k=(i+1)%N;add((a[i],a[k],b[k]),mat);add((a[i],b[k],b[i]),mat)
 return {"verticesMm":vs,"triangles":faces,"triangleMaterials":mats}
def build(drop,lod):
 need(drop in DROPS,"only preregistered total-height reference presets");p=LODS[lod]
 # Source globe nominal diameter and height 250; upper 3mm lid/cap contour is an original visual approximation.
 R=125.;profile=[(0.,0.)]
 for i in range(1,p["sphereRings"]):
  t=math.pi*i/p["sphereRings"];z=R*(1-math.cos(t))
  if z<247:profile.append((R*math.sin(t),z))
 profile.extend([(math.sqrt(R*R-(247-R)**2),247.),(18.,250.),(0.,250.)])
 body=lathe(profile,p["sphereSegments"],lambda j,a,b:"white_flange_lid_off" if a[1]>=247 else "opal_acrylic_gloss_off")
 # Source drawing flange height95; approximate visual diameters76 top /70 bottom, rounded 1.5 edge; no inference from hook phi74.
 z0=drop-95;z1=drop;flange=lathe([(0.,z0),(33.5,z0),(35.,z0+1.5),(38.,z1-1.5),(36.5,z1),(0.,z1)],p["flangeSegments"],lambda *_:"white_flange_lid_off")
 # Source white cable OD6, direct vertical unoffset routing; no optional hanger, hidden cord winding or wiring.
 cord=lathe([(0.,250.),(3.,250.),(3.,z0),(0.,z0)],p["cordSegments"],lambda *_:"white_vinyl_cord_off")
 return {"Globe_Opal_Closed_OFF":body,"Flange_White_95mm_Reference":flange,"Cord_White_OD6_Reference":cord}
def bounds(vs):
 return {"min":[min(v[k]for v in vs)for k in range(3)],"max":[max(v[k]for v in vs)for k in range(3)]}
def sub(a,b):return tuple(x-y for x,y in zip(a,b))
def cross(a,b):return(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def audit(mesh):
 vs=mesh["verticesMm"];faces=mesh["triangles"];need(len(mesh["triangleMaterials"])==len(faces),"materials")
 need(all(math.isfinite(x)for v in vs for x in v),"finite vertices")
 edges={};volume=0.;minarea=1e99
 for f in faces:
  need(len(set(f))==3 and min(f)>=0 and max(f)<len(vs),"index")
  a,b,c=[vs[i]for i in f];area=math.sqrt(dot(cross(sub(b,a),sub(c,a)),cross(sub(b,a),sub(c,a))))/2;minarea=min(minarea,area);need(area>1e-9,"zero area triangle");volume+=dot(a,cross(b,c))/6
  for i,j in zip(f,(f[1],f[2],f[0])):
   k=tuple(sorted((i,j)));edges.setdefault(k,[]).append((i,j))
 need(all(len(z)==2 and z[0]==(z[1][1],z[1][0])for z in edges.values()),"closed oriented manifold")
 need(volume>0,"outward winding")
 need(all(x in MATERIALS for x in mesh["triangleMaterials"]),"allowed materials")
 return {"bboxMm":bounds(vs),"triangles":len(faces),"vertices":len(vs),"minTriangleAreaMm2":minarea,"signedVolumeMm3":volume,"closedManifold":True,"materials":sorted(set(mesh["triangleMaterials"]))}
def pure():
 rows=[]
 for lod in LODS:
  shapes={}
  for D in DROPS:
   scene=build(D,lod);a={n:audit(m)for n,m in scene.items()};total=sum(x["triangles"]for x in a.values());need(total<=LODS[lod]["triangleCap"],"triangle budget "+lod)
   allv=[v for m in scene.values()for v in m["verticesMm"]];bb=bounds(allv);need(max(abs(x-y)for x,y in zip(bb["min"]+bb["max"],[-125,-125,0,125,125,D]))<1e-8,"overall envelope")
   need(a["Globe_Opal_Closed_OFF"]["bboxMm"]=={"min":[-125.,-125.,0.],"max":[125.,125.,250.]},"body envelope")
   need(a["Cord_White_OD6_Reference"]["bboxMm"]["min"]==[-3.,-3.,250.] and a["Cord_White_OD6_Reference"]["bboxMm"]["max"]==[3.,3.,float(D-95)],"cord envelope")
   need(a["Flange_White_95mm_Reference"]["bboxMm"]["max"][2]==D and a["Flange_White_95mm_Reference"]["bboxMm"]["min"][2]==D-95,"flange height")
   body=scene["Globe_Opal_Closed_OFF"];fl=scene["Flange_White_95mm_Reference"];normalFl={**fl,"verticesMm":[(x,y,z-D)for x,y,z in fl["verticesMm"]]}
   if "body"in shapes:need(body==shapes["body"] and normalFl==shapes["flange"],"fixed body and normalized flange across drop")
   else:shapes={"body":body,"flange":normalFl}
   rows.append({"lod":lod,"totalDropMm":D,"bodyHeightMm":250,"flangeHeightMm":95,"straightCableLengthMm":D-345,"envelopeMm":bb,"triangleCount":total,"drawUpperBound":sum(len(m["materials"])for m in a.values()),"roles":a,"fixedBodyAndNormalizedFlange":True})
 need([r["straightCableLengthMm"] for r in rows if r["lod"]=="near"]==[135,655,1535],"cord range")
 return {"terminal":"SOURCE_ONLY_PENDANT_GEOMETRY_MATH_REFERENCE_PASS_NO_BLENDER","model":PRODUCT,"rows":rows,"geometryAdmission":False,"materialAppearanceAdmission":False,"registration":False,"opticalElectricalInstallApproval":False}
def make_blender(out,only):
 import bpy
 def write(p,b):
  with p.open("xb")as f:f.write(b);f.flush();os.fsync(f.fileno())
 def lin(x):return x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4
 need(bpy.app.version_string=="4.3.2","exact Blender profile")
 need(not out.exists(),"fresh output");out.mkdir()
 static=pure();write(out/"source-math-receipt.json",encoded(static));result=[]
 for row in static["rows"]:
  lod=row["lod"];D=row["totalDropMm"]
  if only and (str(D)+"-"+lod) not in only:continue
  bpy.ops.wm.read_factory_settings(use_empty=True);scene=bpy.context.scene;scene.unit_settings.system="METRIC";scene.unit_settings.scale_length=1;materials={}
  for n,s in MATERIALS.items():
   m=bpy.data.materials.new(n);m.use_nodes=True;b=m.node_tree.nodes.get("Principled BSDF");h=s["srgb"];b.inputs["Base Color"].default_value=(*[lin(int(h[i:i+2],16)/255)for i in (1,3,5)],1);b.inputs["Roughness"].default_value=s["roughness"];b.inputs["IOR"].default_value=s["ior"];b.inputs["Metallic"].default_value=0;b.inputs["Transmission Weight"].default_value=0;b.inputs["Emission Color"].default_value=(0,0,0,1);b.inputs["Emission Strength"].default_value=0;materials[n]=m
  created=[]
  for name,geo in build(D,lod).items():
   me=bpy.data.meshes.new(name);me.from_pydata([tuple(x/1000 for x in v)for v in geo["verticesMm"]],[],geo["triangles"]);me.update();o=bpy.data.objects.new(name,me);scene.collection.objects.link(o);created.append(o)
   mnames=sorted(set(geo["triangleMaterials"]));[me.materials.append(materials[n])for n in mnames]
   for p,mat in zip(me.polygons,geo["triangleMaterials"]):p.material_index=mnames.index(mat);zs=[me.vertices[j].co.z for j in p.vertices];p.use_smooth=max(zs)-min(zs)>1e-10
   o["referenceProduct"]=PRODUCT;o["state"]="OFF_static";o["totalDropMm"]=D;o["geometryRole"]=name;o["registered"]=False;o["sourceDimensionScope"]="manufacturer globe OD250/H250, whole drop, cord OD6, flange H95; flange OD/profile and globe upper lid inferred";o["photometryCertified"]=False;o["installationCertified"]=False
   me.calc_loop_triangles();need(len(me.loop_triangles)==len(geo["triangles"]),"Blender exact triangles")
  bpy.ops.object.select_all(action="DESELECT")
  for o in created:o.select_set(True)
  bpy.context.view_layer.objects.active=created[0];bpy.context.view_layer.update()
  prefix=f"slb15081w-drop-{D:04d}-off-{lod}";blend=out/(prefix+".blend");glb=out/(prefix+".glb");need(not blend.exists()and not glb.exists(),"fresh model")
  bpy.ops.wm.save_as_mainfile(filepath=str(blend));bpy.ops.export_scene.gltf(filepath=str(glb),export_format="GLB",use_selection=True,export_apply=True,export_yup=True,export_extras=True)
  need(blend.is_file()and glb.is_file(),"written models");result.append({"lod":lod,"dropMm":D,"plannedTriangles":row["triangleCount"],"blend":blend.name,"blendSha256":sha(blend.read_bytes()),"glb":glb.name,"glbSha256":sha(glb.read_bytes()),"glbBytes":glb.stat().st_size})
  write(out/(prefix+".receipt.json"),encoded({"terminal":"BLENDER_SOURCE_EXPORT_WRITTEN_RAW_QA_PENDING","row":result[-1],"noEmissionNativeOFF":True,"registration":False}))
 write(out/"generator-receipt.json",encoded({"terminal":"BLENDER_SOURCE_EXPORT_WRITTEN_RAW_QA_PENDING","rows":result,"rendererAdmission":False,"assetRegistration":False,"installationApproved":False}))
def main():
 args=sys.argv[sys.argv.index("--")+1:]if "--"in sys.argv else sys.argv[1:];ap=argparse.ArgumentParser();ap.add_argument("--spec-only",action="store_true");ap.add_argument("--out",type=pathlib.Path);ap.add_argument("--only",nargs="*");a=ap.parse_args(args)
 if a.spec_only:print(json.dumps(pure(),indent=2,ensure_ascii=False));return
 need(a.out is not None,"explicit fresh output directory");make_blender(a.out,a.only)
if __name__=="__main__":main()

#!/usr/bin/env python3
"""Actual raw GLB audit for source-only pendant model trial. Never registers asset or edits files."""
import argparse,collections,hashlib,json,struct,runpy,pathlib,math
import numpy as np
GEN="666544a38fa51d108415c3ca7189e42582331a4ae17504d02ec67b3ed141dd5f"
def H(b):return hashlib.sha256(b).hexdigest()
def need(x,m):
 if not x:raise ValueError(m)
def read(p,h=None):
 b=p.read_bytes();need(h is None or H(b)==h,"SHA "+str(p));return b
def decode(p):
 b=read(p);need(b[:4]==b"glTF" and struct.unpack_from("<II",b,4)==(2,len(b)),"GLB header")
 jl,jt=struct.unpack_from("<II",b,12);need(jt==0x4e4f534a,"GLB JSON");g=json.loads(b[20:20+jl]);off=20+jl;bl,bt=struct.unpack_from("<II",b,off);need(bt==0x004e4942 and off+8+bl==len(b),"GLB binary")
 return g,b[off+8:],b
def cyc(f):
 a,b,c=map(int,f);return min((a,b,c),(b,c,a),(c,a,b))
def transform(z):
 if "matrix"in z:
  need(not any(k in z for k in ("translation","rotation","scale")),"ambiguous transform");return np.array(z["matrix"],dtype=float).reshape(4,4,order="F")
 q=np.array(z.get("rotation",[0,0,0,1]),dtype=float);need(abs(np.linalg.norm(q)-1)<1e-5,"rotation unit");x,y,z1,w=q
 R=np.array([[1-2*(y*y+z1*z1),2*(x*y-z1*w),2*(x*z1+y*w)],[2*(x*y+z1*w),1-2*(x*x+z1*z1),2*(y*z1-x*w)],[2*(x*z1-y*w),2*(y*z1+x*w),1-2*(x*x+y*y)]])
 m=np.eye(4);m[:3,:3]=R@np.diag(z.get("scale",[1,1,1]));m[:3,3]=z.get("translation",[0,0,0]);return m
def audit(path,source,row):
 g,b,raw=decode(path);need(len(raw)<=1024*1024,"GLB size budget")
 need(not any("uri"in x for x in g.get("buffers",[])+g.get("images",[])) and not g.get("images") and not g.get("textures") and not g.get("cameras") and "KHR_lights_punctual"not in g.get("extensionsUsed",[]),"no external/media/light/camera")
 mats=g["materials"];need(set(x["name"]for x in mats)<={"opal_acrylic_gloss_off","white_flange_lid_off","white_vinyl_cord_off"} and all(not any(abs(v)>0 for v in x.get("emissiveFactor",[0,0,0])) and "emissiveTexture"not in x and not x.get("extensions",{}).get("KHR_materials_emissive_strength",{}).get("emissiveStrength",0) and not x.get("extensions",{}).get("KHR_materials_transmission",{}).get("transmissionFactor",0)for x in mats),"static OFF no glow/transmission")
 nodes=g["nodes"];parents={};
 for i,n in enumerate(nodes):
  for j in n.get("children",[]):need(j not in parents,"multiple parents");parents[j]=i
 def world(i):
  M=np.eye(4);seen=set()
  while i is not None:
   need(i not in seen,"cycle");seen.add(i);M=transform(nodes[i])@M;i=parents.get(i)
  need(np.isfinite(M).all() and abs(np.linalg.det(M[:3,:3])-1)<1e-6 and np.max(abs(M[:3,:3].T@M[:3,:3]-np.eye(3)))<1e-6,"no reflection/scale/shear");return M
 def acc(i):
  a=g["accessors"][i];need("sparse"not in a and not a.get("normalized",False),"plain accessor")
  v=g["bufferViews"][a["bufferView"]];need(v.get("buffer",0)==0,"single BIN")
  fmt={5126:"<f4",5125:"<u4",5123:"<u2",5121:"u1"}[a["componentType"]];c={"SCALAR":1,"VEC3":3}[a["type"]];d=np.dtype(fmt);off=v.get("byteOffset",0)+a.get("byteOffset",0);st=v.get("byteStride",d.itemsize*c);need(off+(a["count"]-1)*st+d.itemsize*c<=len(b),"accessor bounds");return np.ndarray((a["count"],c),dtype=d,buffer=b,offset=off,strides=(st,d.itemsize)).copy()
 actual={};allp=[];total=0;draws=0
 for i,n in enumerate(nodes):
  if "mesh"not in n:continue
  name=n.get("name");need(name in source and name not in actual,"exact one mesh per role")
  ex=n.get("extras",{});need(ex.get("referenceProduct")=="SLB15081W" and ex.get("state")=="OFF_static" and int(ex.get("totalDropMm",-1))==row["totalDropMm"] and ex.get("geometryRole")==name and not ex.get("registered") and not ex.get("photometryCertified") and not ex.get("installationCertified"),"explicit source-only role metadata")
  src=source[name];expectV=np.array(src["verticesMm"],dtype=float);expectTriangles=collections.Counter((mat,cyc(t))for t,mat in zip(src["triangles"],src["triangleMaterials"]));got=collections.Counter();pts=[];err=0;md=world(i)
  for prim in g["meshes"][n["mesh"]]["primitives"]:
   need(prim.get("mode",4)==4 and "indices"in prim and "POSITION"in prim["attributes"],"indexed TRIANGLES")
   v=acc(prim["attributes"]["POSITION"]).astype(float);need(v.shape[1]==3 and np.isfinite(v).all(),"finite xyz")
   v=(md@np.column_stack([v,np.ones(len(v))]).T).T[:,:3];v=np.column_stack([v[:,0],-v[:,2],v[:,1]])*1000
   mapping=[]
   for off in range(0,len(v),128):
    q=v[off:off+128];dist=np.sum((q[:,None,:]-expectV[None,:,:])**2,axis=2);j=np.argmin(dist,axis=1);mins=np.sqrt(dist[np.arange(len(q)),j]);err=max(err,float(mins.max(initial=0)));need(float(mins.max(initial=0))<=.001,"source vertex >0.001mm");need(np.all((dist<=1e-6).sum(axis=1)==1),"unique exact source vertex mapping")
    mapping.extend(j.tolist())
   inds=acc(prim["indices"]).reshape(-1).astype(int);need(len(inds)%3==0 and len(inds)>0 and inds.min()>=0 and inds.max()<len(v),"valid triangles")
   mat=mats[prim["material"]]["name"]
   for t in inds.reshape(-1,3):got[(mat,cyc([mapping[a]for a in t]))]+=1
   total+=len(inds)//3;draws+=1;pts.extend(v.tolist())
  need(got==expectTriangles,"oriented source triangle and material exact per role "+name)
  p=np.asarray(pts);bb=[p.min(0).tolist(),p.max(0).tolist()];qbb=row["roles"][name]["bboxMm"];need(np.max(abs(np.array(bb)-np.array([qbb["min"],qbb["max"]])))<=.001,"actual role bounds")
  actual[name]={"meshNode":i,"triangleCount":sum(got.values()),"bboxMm":{"min":bb[0],"max":bb[1]},"maxSourceVertexErrorMm":err,"orientedTriangleMaterialBijection":True};allp.extend(pts)
 need(set(actual)==set(source) and total==row["triangleCount"] and draws==row["drawUpperBound"] and draws<=5,"complete roles/triangle/draw budget")
 a=np.array(allp);bb=[a.min(0).tolist(),a.max(0).tolist()];need(np.max(abs(np.array(bb)-np.array([row["envelopeMm"]["min"],row["envelopeMm"]["max"]])))<=.001,"exact nominal overall dimensions")
 return{"name":path.name,"glbSha256":H(raw),"bytes":len(raw),"lod":row["lod"],"dropMm":row["totalDropMm"],"actualTriangleCount":total,"drawCount":draws,"roles":actual,"envelopeMm":{"min":bb[0],"max":bb[1]},"OFF_noEmissionNoOpticalLights":True}
def main():
 a=argparse.ArgumentParser();a.add_argument("--generator",type=pathlib.Path,required=True);a.add_argument("--actual",type=pathlib.Path,required=True);a.add_argument("--out",type=pathlib.Path,required=True);q=a.parse_args();need(not q.out.exists(),"fresh audit");read(q.generator,GEN);mod=runpy.run_path(str(q.generator));spec=mod["pure"]();r=json.loads(read(q.actual/"generator-receipt.json"));need(r["terminal"]=="BLENDER_SOURCE_EXPORT_WRITTEN_RAW_QA_PENDING","actual generator terminal")
 rows=[];keys=set()
 for x in r["rows"]:
  k=(x["dropMm"],x["lod"]);need(k not in keys,"unique actual model");keys.add(k);row=next(z for z in spec["rows"]if(z["totalDropMm"],z["lod"])==k)
  read(q.actual/x["blend"],x["blendSha256"]);read(q.actual/x["glb"],x["glbSha256"]);rows.append(audit(q.actual/x["glb"],mod["build"](*k),row))
 need(keys=={(d,l)for d in mod["DROPS"]for l in mod["LODS"]},"all nine source reference models required")
 out={"terminal":"PENDANT_OFF_RAW_GEOMETRY_REFERENCE_PASS_ONLY","generatorSha256":GEN,"rows":rows,"sourceProduct":"SLB15081W","knownSourceDimensionsOnly":"globe250, total drop480-1880, cordOD6, flangeH95; approximate visible flangeOD/closure contour","registration":False,"materialAppearanceAdmission":False,"installationOpticalElectricalCertified":False}
 with q.out.open("xb")as f:f.write((json.dumps(out,indent=2)+"\n").encode())
 print(out["terminal"])
if __name__=="__main__":main()

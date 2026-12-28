#!/usr/bin/env python3
"""Source-only host and authored identity projection audit: never writes design or renders."""
import json,struct,hashlib,argparse,math
from pathlib import Path
import numpy as np
def sha(b):return hashlib.sha256(b).hexdigest()
def need(v,msg):
 if not v:raise ValueError(msg)
def main():
 p=argparse.ArgumentParser();p.add_argument("--native",type=Path,required=True);p.add_argument("--glb",type=Path,required=True);p.add_argument("--sidecar",type=Path,required=True);p.add_argument("--camera-samples",type=Path,required=True);a=p.parse_args()
 nraw=a.native.read_bytes();graw=a.glb.read_bytes();sraw=a.sidecar.read_bytes();craw=a.camera_samples.read_bytes();n=json.loads(nraw);s=json.loads(sraw);c=json.loads(craw)
 need(sha(nraw)==s["source"]["nativeSha256"] and sha(graw)==s["source"]["rawGlbSha256"] and c["planSha256"]==s["source"]["contextPlanSha256"],"exact source identities")
 need(sha(nraw)=="6d79768dc06785927d97f591312f07176808b032731319db66b648f87de9b244" and sha(graw)=="e77fedb4f4006d9e1fbc4d0bef5c45f73d8b9591c65eb5cfd9bb57f6ebc2aa9d" and sha(craw)=="e6d579db8f6f8466b6d8e01e74d4770d284aecf94236d677395f4753e930e257","hard raw/context pins")
 need(len(n["fixtures"])==31 and len(n["openings"])==4 and n["project"]["floorFinish"]=="oak","native scope")
 obj=s["presentationObjects"][0];w=next(z for z in n["walls"]if z["id"]==obj["sourceHost"]["nativeWallId"]);op=next(z for z in n["openings"]if z["hostWallId"]==w["id"])
 need(w["start"]=={"x":0,"y":3.25} and w["end"]=={"x":9,"y":3.25} and w["thickness"]==.09 and w["height"]==2.8 and op["width"]==3.265 and op["offset"]==4.4325 and op["height"]==2.065 and op["sillHeight"]==0,"native host/passage exact")
 need(n["project"]["facade"]["signText"]==obj["authoredContent"]["brand"] and n["project"]["facade"]["frameColor"]==obj["authoredContent"]["background"] and n["project"]["facade"]["panelColor"]==obj["authoredContent"]["foreground"] and n["project"]["facade"]["accentColor"]==obj["authoredContent"]["accent"],"authored identity palette exact")
 jlen,jtype=struct.unpack_from("<II",graw,12);need(graw[:4]==b"glTF" and jtype==0x4e4f534a,"GLB header");g=json.loads(graw[20:20+jlen]);off=20+jlen;blen,btype=struct.unpack_from("<II",graw,off);need(btype==0x004e4942,"GLB binary");blob=graw[off+8:off+8+blen]
 nodes=g["nodes"];parents={j:i for i,x in enumerate(nodes)for j in x.get("children",[])}
 def tf(i):
  mat=np.eye(4)
  while i is not None:
   z=nodes[i];need("translation"not in z and "rotation"not in z and "scale"not in z,"unexpected transform representation")
   m=np.array(z.get("matrix",np.eye(4).flatten(order="F"))).reshape(4,4,order="F");mat=m@mat;i=parents.get(i)
  return mat
 def vertices(i):
  mesh=g["meshes"][nodes[i]["mesh"]];out=[]
  for prim in mesh["primitives"]:
   ac=g["accessors"][prim["attributes"]["POSITION"]];bv=g["bufferViews"][ac["bufferView"]];need(ac["componentType"]==5126 and ac["type"]=="VEC3" and bv.get("buffer",0)==0 and "sparse"not in ac,"vertex accessor")
   offset=bv.get("byteOffset",0)+ac.get("byteOffset",0);stride=bv.get("byteStride",12);arr=np.ndarray(shape=(ac["count"],3),dtype="<f4",buffer=blob,offset=offset,strides=(stride,4)).astype(float)
   z=(tf(i)@np.column_stack([arr,np.ones(len(arr))]).T).T[:,:3];out.extend(np.column_stack([(z[:,0]+4.5)*1000,(z[:,2]+5.75)*1000,z[:,1]*1000]))
  return np.asarray(out)
 i=obj["sourceHost"]["rawHeaderNode"];need(nodes[i]["mesh"]==832 and nodes[i]["extras"]["selectableId"]==w["id"] and parents[i]==847,"exact header role")
 verts=vertices(i);mn=verts.min(0);mx=verts.max(0);nom=obj["sourceHost"]["hostNominalPlanMmFL"];nommin=np.array([nom[x][0]for x in ("x","y","fl")]);nommax=np.array([nom[x][1]for x in ("x","y","fl")]);need(max(np.max(abs(mn-nommin)),np.max(abs(mx-nommax)))<=.01,"raw vs native header bounds")
 b=obj["boundsMmFL"];lo=np.array([b[x][0]for x in ("x","y","fl")]);hi=np.array([b[x][1]for x in ("x","y","fl")]);need(lo[0]>=nommin[0] and hi[0]<=nommax[0] and lo[2]>=nommin[2] and hi[2]<=nommax[2] and lo[1]==nommax[1] and hi[1]-lo[1]==12,"nominal contact / header containment")
 stock=s["stockCounter"];k=nodes[stock["rawGroup"]];need(k["extras"]["selectableId"]==stock["nativeFixtureId"] and k["extras"]["importedAssetRenderedTriangleCount"]==1832 and k["extras"]["importedAssetUniformScaleMicrounits"]==1000000,"stock counter exact")
 need([nodes[i]["name"]for i in stock["rawSubmeshNodes"]]==["White_coated_wood","White_melamine","Dark_static_markers","Satin_hardware","White_adjuster"],"stock raw role names")
 floor=s["nativeGlobalFloor"];need(nodes[2]["name"]=="Shell_Floor" and nodes[2]["mesh"]==0 and g["meshes"][0]["primitives"][0]["material"]==0 and g["materials"][0]["extras"]["architecturalMacroResponseProfile"]=="floor-mineral","raw floor metadata exact")
 def pos_world(v):return np.array([v[0],-v[1],v[2]],dtype=float)
 def unit(v):return v/np.linalg.norm(v)
 corners=np.array([pos_world([x,hi[1],z])for x in (lo[0],hi[0])for z in (lo[2],hi[2])])
 projections=[]
 for row in s["cameraContextAlternative"]["projectionOnly"]:
  i=row["i"];p=c["samples"][i];o=pos_world(p["positionPlanMmFL"]);aim=pos_world([3550,4050,row["aimFl"]]);f=unit(aim-o);r=unit(np.cross(f,[0,0,1]));u=np.cross(r,f);q=corners-o;dep=q@f;ndc=np.column_stack([(q@r)/(dep*.75),(q@u)/(dep*.75*9/16)]);mi=ndc.min(0);ma=ndc.max(0);margin=min(*(1+mi),*(1-ma))
  need(abs(margin-row["menu"]["margin"])<1e-12,"projection exact");projections.append({"frame":i,"aimFL":row["aimFl"],"ndcMin":mi.tolist(),"ndcMax":ma.tolist(),"margin":float(margin),"visibleByProjectionOnly":bool(margin>=0)})
 need(all(z["margin"]>=.08 for z in projections if z["frame"]in (0,60,119,120)),"context plaque projection margin")
 print(json.dumps({"terminal":"SOURCE_ONLY_CG_IDENTITY_HOST_AND_PROJECTION_REFERENCE_PASS","nativeSha256":sha(nraw),"rawGlbSha256":sha(graw),"sidecarSha256":sha(sraw),"cameraSamplesSha256":sha(craw),"headerNode":850,"actualRawHeaderVertexCount":len(verts),"rawHeaderBoundsMmFL":{"min":mn.tolist(),"max":mx.tolist()},"nativeHeaderNominalBoundsMmFL":{"min":nommin.tolist(),"max":nommax.tolist()},"signNominalBoundsMmFL":{"min":lo.tolist(),"max":hi.tolist()},"projections":projections,"floorMacroProfileObserved":"floor-mineral","stockWhiteMaterialsRetained":True,"allNativeAndRawInputsReadOnly":True,"scope":"nominal board attachment and projection only; no scene creation, mounting, visibility/occlusion, text readability, material accuracy, design/stock/cost/operation/video approval"},indent=2))
if __name__=="__main__":main()

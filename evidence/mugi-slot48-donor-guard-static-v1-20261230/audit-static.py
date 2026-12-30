"""Read-only source-camera feasibility: native plan rectangles and exact GLB
declared accessor AABBs. Analytic segment-box tests are not BVH/mesh first-hit,
real visibility, actual 350mm camera clearance, renderer or lighting proof."""
import argparse,collections,hashlib,itertools,json,math,struct,zipfile
from pathlib import Path
import numpy as np
H=lambda b:hashlib.sha256(b).hexdigest()
PINS={"archive":"4731388b5216fdbea6ecd4a4b6afc2e5ccc48efc6c9e7953c5bd1e3b94ee83d7","canonical":"2bb505687985b92e123b47481fb919fc1ac0b2ba77073f4950d8b53451a515a7","walkthrough":"dec53941d29fecce3dbf50e8ce3a50b45a1ed842e1ed02fc86106cfca44e3c45","scene":"c8c44ef824794604fc908ff4bee1be57892c54fe4307a571ff729ff746cc9b09","nativeRaw":"fbc1456089b1e93a2f6d0e686b2786abb4cb2ca394bd461a0540d9433307845b"}
def rnd(x):return round(float(x),6)
def arr(x):return [rnd(v)for v in x]
def corners(lo,hi):return np.array(list(itertools.product(*zip(lo,hi))))
def transform(m,xyz):
 q=np.c_[xyz,np.ones(len(xyz))]@m.T
 return q[:,[0,2,1]]*np.array([1,-1,1]) # glTF -> Blender
def center_dist(p,lo,hi):return float(np.linalg.norm(np.maximum(np.maximum(lo-p,p-hi),0)))
def src_rect(f):
 cx=f["x"]+f["width"]/2;cy=f["y"]+f["depth"]/2;r=math.radians(f["rotation"]); c,s=math.cos(r),math.sin(r)
 al=np.array([[cx+c*x-s*y,cy+s*x+c*y]for x,y in itertools.product((-f["width"]/2,f["width"]/2),(-f["depth"]/2,f["depth"]/2))])
 return al.min(axis=0),al.max(axis=0)
def horizon(p,lo,hi):return center_dist(p[:2],lo[:2],hi[:2])
def cam_basis(eye,aim):
 f=aim-eye;f=f/np.linalg.norm(f);r=np.cross(f,np.array([0,0,1.]));r=r/np.linalg.norm(r);u=np.cross(r,f);return f,r,u
def projection(p,eye,f,r,u,tanx,tany):
 d=p-eye;z=d@f;x=d@r;y=d@u
 if not .05<=z<=1000 or abs(x)>tanx*z or abs(y)>tany*z:return None
 return [1280*(.5+x/(2*tanx*z)),720*(.5-y/(2*tany*z))]
def seg_blockers(eye,p,lo,hi):
 d=p-eye;mn=np.full(lo.shape,-np.inf);mx=np.full(lo.shape,np.inf);valid=np.full(len(lo),True)
 for j in range(3):
  if abs(d[j])<1e-12:valid&=(eye[j]>=lo[:,j])&(eye[j]<=hi[:,j])
  else:
   a=(lo[:,j]-eye[j])/d[j];b=(hi[:,j]-eye[j])/d[j];mn[:,j]=np.minimum(a,b);mx[:,j]=np.maximum(a,b)
 t0=np.max(mn,axis=1);t1=np.min(mx,axis=1)
 hit=valid&(t1>=np.maximum(t0,0))&(t1>=1e-6)&(t0<1-1e-6)
 return np.flatnonzero(hit),t0
def main():
 pa=argparse.ArgumentParser()
 for k in ("archive","native","guard"):pa.add_argument("--"+k,required=True)
 a=pa.parse_args();assert H(Path(a.archive).read_bytes())==PINS["archive"]
 raw_native=Path(a.native).read_bytes();assert H(raw_native)==PINS["nativeRaw"]
 with zipfile.ZipFile(a.archive) as z:raw=z.read("scene.cg.glb");native=z.read("source.canonical.floorplan.json");walk=z.read("walkthrough.floorplan-walkthrough.json")
 assert H(raw)==PINS["scene"] and H(native)==PINS["canonical"] and H(walk)==PINS["walkthrough"]
 authored=json.loads(walk);assert authored["source"]["sha256"]==PINS["canonical"]
 d=json.loads(native);n=json.loads(raw_native);assert set(d)==set(n) and {k for k in d if d[k]!=n[k]}=={"updatedAt","viewSettings"}
 guardRaw=Path(a.guard).read_bytes();gcam=json.loads(guardRaw);assert gcam["sourceCanonicalSha256"]==PINS["canonical"]
 eye=np.array(gcam["blenderEyeM"]);aim=np.array(gcam["blenderAimM"]);f,r,u=cam_basis(eye,aim);tanx=gcam["sensorWidthMm"]/(2*gcam["lensMm"]);tany=gcam["sensorHeightMm"]/(2*gcam["lensMm"])
 plan=np.array(gcam["planEyeMmFL"][:2])/1000;assert np.allclose(eye[:2],[plan[0]-4.8,6.4-plan[1]],atol=1e-12)
 assert all([k["xMm"],k["yMm"]]!=gcam["planEyeMmFL"][:2]for q in authored["shots"]for k in q["position"]["keys"])
 g=json.loads(raw[20:20+struct.unpack_from("<I",raw,12)[0]])
 assert len(g["nodes"])==1211 and g["scenes"][g["scene"]]["nodes"]==[0]
 boxes=[];seen=set();tri=0;owned=set()
 def visit(i,parent,owner=None,root=None):
  nonlocal tri
  assert i not in seen;seen.add(i);node=g["nodes"][i];assert not any(k in node for k in ("translation","rotation","scale"))
  m=parent@np.array(node.get("matrix",np.eye(4).reshape(16,order="F")),dtype=float).reshape(4,4,order="F")
  ex=node.get("extras",{});owner=ex.get("selectableId",owner)
  if "importedAssetId"in ex:assert owner and owner not in owned;owned.add(owner);root=owner
  for k,p in enumerate(g["meshes"][node["mesh"]]["primitives"] if "mesh"in node else []):
   if p.get("mode",4)!=4:continue
   ac=g["accessors"][p["attributes"]["POSITION"]];count=g["accessors"][p["indices"]]["count"] if "indices"in p else ac["count"];assert count%3==0
   pts=transform(m,corners(ac["min"],ac["max"]));lo=pts.min(axis=0);hi=pts.max(axis=0);tri+=count//3
   boxes.append({"node":i,"primitive":k,"name":node.get("name",""),"owner":owner,"importedRoot":root,"floorSlab":bool(ex.get("footprintSlab")),"lo":lo,"hi":hi,"tri":count//3})
  for ch in node.get("children",[]):visit(ch,m,owner,root)
 visit(0,np.eye(4));assert len(seen)==1211 and len(boxes)==1055 and tri==102162 and owned=={x["id"]for x in d["fixtures"]}
 lo=np.array([q["lo"]for q in boxes]);hi=np.array([q["hi"]for q in boxes]);floors=[i for i,q in enumerate(boxes)if q["floorSlab"]];assert len(floors)==1
 body=([i for i,q in enumerate(boxes)if i not in floors and q["hi"][2]>.02 and q["lo"][2]<1.8])
 ranked=sorted([(horizon(eye,q["lo"],q["hi"]),i)for i,q in enumerate(boxes)if i in body])[:12]
 pointRank=sorted([(center_dist(eye,q["lo"],q["hi"]),i)for i,q in enumerate(boxes) if i not in floors])[:8]
 nearCorners=np.array([eye+f*.05+r*x+u*y for x,y in itertools.product((-tanx*.05,tanx*.05),(-tany*.05,tany*.05))]);nlo=nearCorners.min(axis=0);nhi=nearCorners.max(axis=0)
 nearHits=[i for i in range(len(boxes))if np.all(lo[i]<=nhi)&np.all(hi[i]>=nlo)]
 def desc(i,dist=None):
  q=boxes[i];return {"node":q["node"],"primitive":q["primitive"],"name":q["name"],"owner":q["owner"],"loBlenderM":arr(q["lo"]),"hiBlenderM":arr(q["hi"]),**({"distanceM":rnd(dist)}if dist is not None else {})}
 native_r=[]
 for z in d["fixtures"]:
  if z.get("placementMode")=="ceiling":continue
  l,h=src_rect(z);native_r.append({"id":z["id"],"mode":z["placementMode"],"rectPlanM":[*arr(l),*arr(h)],"distanceM":rnd(center_dist(plan,l,h))})
 for w in d["walls"]:
  l=np.minimum([w["start"]["x"],w["start"]["y"]],[w["end"]["x"],w["end"]["y"]])-w["thickness"]/2
  h=np.maximum([w["start"]["x"],w["start"]["y"]],[w["end"]["x"],w["end"]["y"]])+w["thickness"]/2
  native_r.append({"id":w["id"],"mode":"wallInflatedAABB","rectPlanM":[*arr(l),*arr(h)],"distanceM":rnd(center_dist(plan,l,h))})
 native_r.sort(key=lambda q:q["distanceM"])
 # Deterministic analytic reference points 0.15 m grid in donor disk, z=.02.
 # Points are ABOVE nominal floor, not actual surface hits; conservative box
 # intersection is a possible blocker, not true segment/mesh occlusion.
 occ=[i for i in range(len(boxes))if i not in floors]
 donorRows=[]
 for i,(x,y)in enumerate(gcam["donorCentersBlenderXYM"],1):
  rows=[];blockedCtr=collections.Counter()
  for dx,dy in itertools.product(range(-10,11),repeat=2):
   px,py=x+.15*dx,y+.15*dy
   if (.15*dx)**2+(.15*dy)**2>1.5**2+1e-12 or not (-4.72<px<4.72 and -6.32<py<6.32):continue
   p=np.array([px,py,.02]);xy=projection(p,eye,f,r,u,tanx,tany)
   row={"worldRefM":arr(p),"screenPx":arr(xy)if xy is not None else None,"possibleBoxBlocker":None}
   if xy is not None:
    hits,ts=seg_blockers(eye,p,lo[occ],hi[occ])
    if len(hits):
     h=min(hits,key=lambda h:max(0,ts[h]));hit=boxes[occ[h]];label=hit["owner"]or hit["name"]or "node:"+str(hit["node"]);row["possibleBoxBlocker"]=label;blockedCtr[label]+=1
   rows.append(row)
  inside=[q for q in rows if q["screenPx"]];clear=[q for q in inside if not q["possibleBoxBlocker"]]
  bbox=[*arr(np.min([q["screenPx"]for q in clear],axis=0)),*arr(np.max([q["screenPx"]for q in clear],axis=0))]if clear else None
  donorRows.append({"donor":i,"centerBlenderXYM":[x,y],"sampleCount":len(rows),"frustumSampleCount":len(inside),"segmentBoxClearSampleCount":len(clear),"clearSampleProjectedBoundingBoxNotArea":bbox,"possibleBlockerCounts":dict(blockedCtr),"samples":rows})
 zone=next(z for z in d["zones"]if z["id"].endswith("-production"))
 out={"terminal":"READ_ONLY_STATIC_CAMERA_FEASIBILITY_ONLY","pins":{**PINS,"guard":H(guardRaw)},"scope":"declared transformed accessor boxes and native authored rects, 0.15m reference point lattice. Not actual mesh collision, owner/first-hit/pixel mask or real clearance proof.",
 "geometry":{"nodes":len(seen),"triangles":tri,"triPrimitiveCount":len(boxes),"nativeFixtures":len(owned),"nativeObstacleCount":len(d["obstacles"]),"nativeVerticalConnectionCount":len(d["verticalConnections"]),"floorSlabNode":boxes[floors[0]]["node"]},
 "camera":{"eyeBlenderM":arr(eye),"aimBlenderM":arr(aim),"planEyeM":arr(plan),"forward":arr(f),"right":arr(r),"up":arr(u),"horizontalFovDeg":rnd(math.degrees(2*math.atan(tanx))),"verticalFovDeg":rnd(math.degrees(2*math.atan(tany))),"productionZoneId":zone["id"],"productionZoneContainsEye":bool(zone["x"]<plan[0]<zone["x"]+zone["width"]and zone["y"]<plan[1]<zone["y"]+zone["depth"]),
 "nearRectangleCornersBlenderM":[arr(q)for q in nearCorners],"nearConservativeAabbBlenderM":[*arr(nlo),*arr(nhi)],"nearBoxOverlap":[desc(i)for i in nearHits]},
 "authoredWalkthrough":{"planId":authored["id"],"shots":[{"id":q["id"],"domain":q["domain"],"positions":q["position"]["keys"],"aim":q["aim"]}for q in authored["shots"]],"guardNotAuthoredShot":True,"newRouteVerified":False},"nativePlanNearestRectangles":native_r[:10],"rawBodyNearestBoxes":[desc(i,v)for v,i in ranked],"rawEyeNearestBoxes":[desc(i,v)for v,i in pointRank],
 "bodyScreen":{"conceptVerticalBandM":[.02,1.8],"conceptPlanRadiusM":.35,"minimumDeclaredXYCenterToBoxM":rnd(ranked[0][0]),"declaredBoxResidualAfterRadiusM":rnd(ranked[0][0]-.35),"candidateStaticOnly":bool(ranked[0][0]>=.35 and not nearHits),"actualBodyClearanceVerified":False},
 "donorFloorReferenceSamples":donorRows,"actualDonorPixelCoverageVerified":False,"actualOwnerMaskProduced":False,"newRayProbe":False,"newRenderer":False,"nativeMutation":False}
 print(json.dumps(out,ensure_ascii=False,indent=2))
if __name__=="__main__":main()

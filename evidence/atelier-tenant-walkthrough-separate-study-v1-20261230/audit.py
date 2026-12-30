"""Read-only exact native/previous alternate private GLB declared boxes and static editorial pose checks.
No ray casting, Blender, renderer, accepted plan, W5 witness or source mutation."""
import argparse,hashlib,itertools,json,math,struct
from pathlib import Path
import numpy as np
H=lambda b:hashlib.sha256(b).hexdigest()
PINS={"current":"e6ef6fea421e53931b98c337ebdab44b599c2ebeaacd1074ecf62f44a02e6bbc","alternate":"241bb112e42ccf440687757b1dafd6045be5e379084f38249e341ad8c1df4465","raw":"0da8929e82eaef8971205caad746eea4c17113836ab229694f3e69e6c78c85b0","shiori":"19af52d43eafdd823fb705c86f57bf4bd0a8bde8314811933e0cb625a7f526bc"}
PINS.update(priorRoute="bb4207927c9d44cd432676b37df9e16833cce956cb6fdbc118c7f4978ea2576b",priorPreview="cad11356c8083845be514b0c8f0fcfecbbf3829181a839bebe17538249ef72fb",priorSignPrereg="390e323172107dc4be74c48198f53a54686aa340c72deb5f940f852547425155")
FXL="fixture-fictional-atelier-facility-xfx6-"
FL=4.2;RAD=.35
def read(path,pin):
 b=Path(path).read_bytes();assert H(b)==pin,path;return b
def rnd(x):return round(float(x),6)
def arr(x):return [rnd(v)for v in x]
def to_world(xyz):return np.array([xyz[0]-4.2,5.4-xyz[1],xyz[2]+FL])
def to_plan(xyz):return [xyz[0]+4.2,5.4-xyz[1],xyz[2]-FL]
def basis(eye,aim,lens):
 f=aim-eye;f/=np.linalg.norm(f);r=np.cross(f,[0,0,1]);r/=np.linalg.norm(r);u=np.cross(r,f);return f,r,u,36/(2*lens),20.25/(2*lens)
def project(points,eye,aim,lens):
 f,r,u,tx,ty=basis(eye,aim,lens);d=points-eye;z=d@f;x=d@r;y=d@u;inside=(z>=.05)&(z<=1000)&(abs(x)<=tx*z)&(abs(y)<=ty*z)
 q=np.c_[1280*(.5+x/(2*tx*z)),720*(.5-y/(2*ty*z))]
 return {"cornersInside":int(inside.sum()),"corners":len(z),"allPositiveDepth":bool(np.all(z>=.05)),"depthRangeM":[rnd(z.min()),rnd(z.max())],"bboxPx":None if np.any(z<=0)else [*arr(q.min(axis=0)),*arr(q.max(axis=0))],"allCorners5PercentMargin":bool(np.all(inside)and np.all(q[:,0]>=64)and np.all(q[:,0]<=1216)and np.all(q[:,1]>=36)and np.all(q[:,1]<=684))}
def d2(p,lo,hi):return float(np.linalg.norm(np.maximum(np.maximum(lo[:2]-p[:2],p[:2]-hi[:2]),0)))
def boxcorners(l,h):return np.array(list(itertools.product(*zip(l,h))))
def intersects(a,b,l,h):return bool(np.all(a<=h)&np.all(b>=l))
def main():
 p=argparse.ArgumentParser()
 for k in ("current","alternate","raw","shiori","route","prior-preview","sign-prereg"):p.add_argument("--"+k,required=True)
 a=p.parse_args();n=json.loads(read(a.current,PINS["current"]));v=json.loads(read(a.alternate,PINS["alternate"]));b=read(a.raw,PINS["raw"]);s=json.loads(read(a.shiori,PINS["shiori"]));routeB=read(a.route,PINS["priorRoute"]);route=json.loads(routeB);previewB=read(a.prior_preview,PINS["priorPreview"]);preview=json.loads(previewB);signB=read(a.sign_prereg,PINS["priorSignPrereg"])
 assert set(n)==set(v) and {k for k in n if n[k]!=v[k]}=={"fixtures","fixtureTypes","assets"}
 extras={}
 for k in ("fixtures","fixtureTypes","assets"):
  aa={x["id"]:x for x in n[k]};bb={x["id"]:x for x in v[k]};assert set(aa)<=set(bb)and all(aa[i]==bb[i]for i in aa)
  extras[k]=sorted(set(bb)-set(aa))
 assert len(n["fixtures"])==13 and len(v["fixtures"])==19 and len(extras["fixtures"])==6 and all(i.startswith(FXL)for i in extras["fixtures"])
 assert n["project"]["tenantContext"]["mode"]=="commercial-tenant" and s["project"].get("tenantContext") is None and not s["project"].get("tenantFrontageLayouts")
 ctx=n["project"]["tenantContext"];layout=n["project"]["tenantFrontageLayouts"][0];assert ctx["primaryFrontEdgeId"]==layout["edgeId"]=="atelier-e2"
 owner=next(e for e in ctx["edges"]if e["id"]=="atelier-e2");assert owner["owner"]=="shared" and owner["evidence"]["state"]=="reference"
 level=n["levels"][0];assert level["elevation"]==4.2 and level["height"]==2.8
 g=json.loads(b[20:20+struct.unpack_from("<I",b,12)[0]]);assert len(g["nodes"])==202
 ref=g["nodes"][0]["extras"]["cgExport"]["tenantAuthoredReference"];assert ref["frontOwner"]=="shared" and ref["corridor"]=="unverified" and ref["walkthrough"]=="not-admitted"
 tri=lines=0;boxes=[];seen=set();links={}
 def visit(i,parent,own=None):
  nonlocal tri,lines
  assert i not in seen;seen.add(i);q=g["nodes"][i];assert not any(k in q for k in ("translation","rotation","scale"))
  M=parent@np.array(q.get("matrix",np.eye(4).reshape(16,order="F")),float).reshape(4,4,order="F")
  e=q.get("extras",{});own=e.get("selectableId",own)
  if "importedAssetId"in e:assert own not in links;links[own]={"assetId":e["importedAssetId"],"preset":e["importedAssetVerifiedPresetId"],"rawAssetSha":e["importedAssetVerifiedSha256"]}
  for pi,pr in enumerate(g["meshes"][q["mesh"]]["primitives"]if "mesh"in q else []):
   ac=g["accessors"][pr["attributes"]["POSITION"]];count=g["accessors"][pr["indices"]]["count"] if "indices"in pr else ac["count"]
   if pr.get("mode",4)==1:lines+=count//2;continue
   assert pr.get("mode",4)==4 and count%3==0;tri+=count//3
   pts=(np.c_[boxcorners(ac["min"],ac["max"]),np.ones(8)]@M.T)[:,:3];pts=pts[:,[0,2,1]]*np.array([1,-1,1]);lo=pts.min(axis=0);hi=pts.max(axis=0)
   boxes.append({"i":i,"index":pi,"name":q.get("name",""),"owner":own,"lo":lo,"hi":hi,"tri":count//3})
  for c in q.get("children",[]):visit(c,M,own)
 visit(0,np.eye(4));assert (len(seen),tri,lines,len(links))==(202,55976,192,19)
 types={i["id"]:i for i in v["fixtureTypes"]};assets={i["id"]:i for i in v["assets"]}
 for f in v["fixtures"]:
  q=links[f["id"]];assert q["assetId"]==types[f["fixtureTypeId"]]["assetModelId"] in assets and q["preset"]==f["assetPresetId"]
 current_ids={x["id"]for x in n["fixtures"]};assert all(x in links for x in current_ids)
 # Exact older prior interior route source is separate; use pose only.
 rp=route["plan"];assert route["pins"]["atelier-xfx6-native-1317-v1-b-raw/offline-diagnostic.glb"]==PINS["raw"] and rp["noExterior"] and rp["duration"]==6 and rp["lensMm"]==24
 start=np.array(rp["start"]);end=np.array(rp["end"]);aim0=np.array(rp["aim0"]);aim1=np.array(rp["aim1"])
 body=[q for q in boxes if q["hi"][2]>FL+.03 and q["lo"][2]<FL+1.82];assert not any(q["owner"]in extras["fixtures"]for q in body),"alternate ceiling-only check"
 native_boxes=[]
 for f in n["fixtures"]:
  assert f["placementMode"]=="floor" and f["rotation"] in (0,180)
  l=to_world([f["x"],f["y"]+f["depth"],0]);h=l+np.array([f["width"],f["depth"],f["height"]]);native_boxes.append((f["id"],l,h))
 for w in n["walls"]:
  a0=w["start"];a1=w["end"];t=w["thickness"]/2
  l=to_world([min(a0["x"],a1["x"])-t,max(a0["y"],a1["y"])+t,0]);h=to_world([max(a0["x"],a1["x"])+t,min(a0["y"],a1["y"])-t,w["height"]]);native_boxes.append((w["id"],l,h))
 column=ctx["fixedReferences"][0];poly=np.array([[q["x"],q["y"]]for q in column["polygon"]]);mn=poly.min(0);mx=poly.max(0)
 native_boxes.append((column["id"]+" (landlord reference only)",to_world([mn[0],mx[1],column["bottomFlM"]]),to_world([mx[0],mn[1],column["topFlM"]])))
 sl=np.minimum(start,end)[:2]-RAD;sh=np.maximum(start,end)[:2]+RAD
 nsweep=[r for r,l,h in native_boxes if intersects(sl,sh,l[:2],h[:2])]
 rsweep=[q["owner"]or q["name"] for q in body if intersects(sl,sh,q["lo"][:2],q["hi"][:2])]
 seq=[];nearPossible=[]
 for i in range(65):
  t=i/64;z=3*t*t-2*t*t*t;xyz=start+(end-start)*z;aim=aim0+(aim1-aim0)*z
  nearest=min((d2(xyz,l,h),r)for r,l,h in native_boxes);rawnear=min((d2(xyz,q["lo"],q["hi"]),q["owner"]or q["name"])for q in body)
  ff,rr,uu,tx,ty=basis(xyz,aim,24);near=np.array([xyz+ff*.05+rr*x*tx*.05+uu*y*ty*.05 for x,y in itertools.product((-1,1),repeat=2)])
  hits=[q["owner"]or q["name"]for q in boxes if intersects(near.min(0),near.max(0),q["lo"],q["hi"])]
  nearPossible.extend(hits)
  seq.append({"pathTimeFraction":t,"arcSmoothstep":z,"planM":arr(to_plan(xyz)),"aimPlanM":arr(to_plan(aim)),"nearestNativeOrReferenceRectM":[rnd(nearest[0]),nearest[1]],"nearestPriorRawDeclaredBoxM":[rnd(rawnear[0]),rawnear[1]],"nearBoxPossibleOverlaps":hits})
 extEye=to_world([1.6,13.6,1.62]);extAim=to_world([3.65,10.8,1.35]);target=[]
 for f in layout["elements"]:
  r=f["rect"];X0=(8400-r["endStationMm"])/1000;X1=(8400-r["startStationMm"])/1000;z0=r["bottomFlMm"]/1000;z1=r["topFlMm"]/1000
  for datum in (10.8,10.86):
   pts=np.array([to_world([x,datum,z])for x,z in itertools.product([X0,X1],[z0,z1])]);target.append({"id":f["id"],"kind":f["kind"],"facePlanY":datum,"planRect":[X0,X1,z0,z1],**project(pts,extEye,extAim,19)})
 field=ctx["commonAreas"][0];common=np.array([[q["x"],q["y"]]for q in field["polygon"]]);eyePlan=np.array([1.6,13.6]);margin=min(eyePlan-common.min(0));margin=min(margin,min(common.max(0)-eyePlan))
 # Project the compatible old raw rack declared primitive boxes at exact
 # three planned interior diagnostic sample poses. Never infer first-hit.
 rack=[]
 for t in (0,.5,143/144):
  z=3*t*t-2*t*t*t;eye=start+(end-start)*z;aim=aim0+(aim1-aim0)*z
  rows=[]
  for id in ("fx-atelier-left1","fx-atelier-left2","fx-atelier-right1","fx-atelier-right2","fx-atelier-checkout"):
   aabb=[q for q in boxes if q["owner"]==id];assert aabb
   l=np.min([q["lo"]for q in aabb],axis=0);h=np.max([q["hi"]for q in aabb],axis=0)
   rows.append({"owner":id,**project(boxcorners(l,h),eye,aim,24)})
  rack.append({"timeFraction":t,"planM":arr(to_plan(eye)),"ownersAabbCorners":rows})
 # Historical actual masks on the other source only: independent byte and count readback, not a new ray.
 assert preview["nativeSHA"]==PINS["alternate"] and preview["rawSHA"]==PINS["raw"] and preview["routeBlob"]==hashlib.sha1(b"blob "+str(len(routeB)).encode()+b"\0"+routeB).hexdigest()
 assert preview["sharedCorridorUnknown"] and not any(preview[k]for k in ("nativeMutation","videoAdmission","wholeVisualAdmission","qualityAdmission","packageAdmission","physicalInstallationAdmission","luxAdmission"))
 historical=[]
 for shot,frame in zip(preview["shots"],preview["frames"],strict=True):
  assert shot["name"]==frame["name"]
  d=Path(a.prior_preview).parent;png=read(d/frame["path"],frame["sha256"]);assert png[:8]==b"\x89PNG\r\n\x1a\n" and struct.unpack_from(">II",png,16)==(640,360)
  mask=d/(shot["name"]+"-owner.npz");read(mask,shot["maskSHA"])
  with np.load(mask,allow_pickle=False)as data:
   ar=data["owner"];roles=data["roles"];assert ar.shape==(360,640) and ar.min()>=0 and ar.max()<=len(roles)
   counts=np.bincount(ar.ravel(),minlength=len(roles)+1);per={str(r):int(counts[i+1])for i,r in enumerate(roles)}
  assert per==shot["perRole"] and sum(counts)==230400
  historical.append({"name":shot["name"],"pngSha":frame["sha256"],"ownerNpzSha":shot["maskSHA"],"countsVerified":True,"ownerZero":int(counts[0]),"perRole":per,"groupsAsRecorded":shot["groups"]})
 out={"terminal":"ACTUAL_READ_ONLY_SOURCE_STATIC_STUDY_ONLY","pins":{**PINS,"priorRoute":H(routeB),"priorPreview":H(previewB),"priorSignPrereg":H(signB)},"currentProjectId":n["project"]["id"],"alternate":{"differenceTopLevel":sorted(k for k in n if n[k]!=v[k]),"extraOnly":extras,"sameOriginal13":True,"rawImportedOwners":len(links),"triangles":tri,"nodes":len(seen),"linesNotCollision":lines,"allCurrent13Linked":True,"currentCompatibleRawLinks":{k:links[k]for k in sorted(current_ids)},"tenantAuthoredReference":ref,"rawSourceIsCurrent":False},
 "source":{"sharedFront":owner,"commonArea":field,"columnReference":column,"heightLimits":ctx["heightLimits"],"utilityHandoffs":ctx["utilityHandoffs"],"level":level,"nativeEntry":next(x for x in n["openings"]if x["id"]=="opening-atelier-entry"),"commonFloorModeled":False,"realAccessPermission":False},
 "corridor":{"posePlanEyeMMFL":[1600,13600,1620],"posePlanAimMMFL":[3650,10800,1350],"lensMm":19,"sourceReferencePolygonMarginM":rnd(margin),"referenceRadiusResidualM":rnd(margin-RAD),"actualBodyClearanceVerified":False,"actualFloorVerified":False,"projectionReference":target,"fullFrontageClaim":False},
 "interior":{"priorPlanExact":rp,"nativeOrLandlordRefSweptAABBConflicts":nsweep,"olderRawBodySweptAABBConflicts":rsweep,"olderRawNearAABBOverlap":nearPossible,"sampleCount":65,"minimumNativeOrLandlordRefCenterAabbM":min(q["nearestNativeOrReferenceRectM"][0]for q in seq),"minimumOlderRawCenterAabbM":min(q["nearestPriorRawDeclaredBoxM"][0]for q in seq),"samples":seq,"potentialRackProjection":rack,"actualRouteVerifiedCurrent":False},
 "previousPreview":{"terminal":preview.get("terminal"),"actualSourceDifferent":True,"frames":"prior V4b separate native19+garment props, no current rendered proof","historicalActualMasks":historical},
 "shiori":{"projectId":s["project"]["id"],"standalone":True,"fixtures":len(s["fixtures"]),"sameTenantContext":False},
 "acceptedPlan":False,"runtimeW5Witness":False,"automaticCrossing":False,"newRaycast":False,"newRenderer":False,"nativeMutation":False}
 print(json.dumps(out,ensure_ascii=False,indent=2))
if __name__=="__main__":main()

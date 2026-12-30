#!/usr/bin/env python3
"""Existing sample read-only RTS-90STD front 500mm static reference band.
This is the source of the standalone Python -c actual calculation; no mutation."""
import json,hashlib,pathlib,argparse
p=argparse.ArgumentParser();p.add_argument('--native',required=True);x=p.parse_args()
D=pathlib.Path(x.native);r=D.read_bytes()
assert hashlib.sha256(r).hexdigest()=="a856a80286ba934b400e27ede5b79500e3bd47138ad254de30087543d8f7e11c"
d=json.loads(r)
assert len(d["fixtures"])==34 and not d["obstacles"] and not d["verticalConnections"]
box=(6900,709,900,500);closed=(6900,250,900,459);assert 709==250+459
ov=lambda a,b:max(0,min(a[0]+a[2],b[0]+b[2])-max(a[0],b[0]))*max(0,min(a[1]+a[3],b[1]+b[3])-max(a[1],b[1]))
floor=[];walls=[]
assert d["project"]["footprint"]["base"]["regions"][0]["outer"]["points"]==[{"x":0,"y":0},{"x":9,"y":0},{"x":9,"y":11.5},{"x":0,"y":11.5}]
for f in d["fixtures"]:
 if f.get("placementMode","floor")=="floor" and f["rotation"] in [0,180]:
  floor.append((f["id"],tuple(round(f[k]*1000,6) for k in ("x","y","width","depth"))))
assert len(floor)==29
for w in d["walls"]:
 walls.append((w["id"],(min(w["start"]["x"],w["end"]["x"])*1000-w["thickness"]*500,min(w["start"]["y"],w["end"]["y"])*1000-w["thickness"]*500,abs(w["end"]["x"]-w["start"]["x"])*1000+w["thickness"]*1000,abs(w["end"]["y"]-w["start"]["y"])*1000+w["thickness"]*1000)))
k=next(x for x in d["zones"] if x["kind"]=="kitchen")
kb=tuple(x*1000 for x in (k["x"],k["y"],k["width"],k["depth"]));check=[]
for name,rect in [("closed",closed),("manufacturerFrontBand",box)]:
 outside=rect[2]*rect[3]-ov(rect,(0,0,9000,11500));o2=rect[2]*rect[3]-ov(rect,kb)
 hits=[(i,ov(rect,b)) for i,b in floor+walls if ov(rect,b)>0]
 assert outside==o2==0 and not hits
 check.append(dict(name=name,rectMm=rect,outsideFootprintMm2=outside,outsideKitchenMm2=o2,intersection=hits))
print(json.dumps(dict(status="PASS_RTS90_PROVISIONAL_NATIVE_STATIC_AIRFLOW_BAND_ONLY",nativeSHA256=hashlib.sha256(r).hexdigest(),candidatePreset="hoshizaki-rts90std-front459",existingNearSHA256="e1e1e298b2189ca1edc0df56f2ef1a33ba174ea2bd3c51304c6aabeb847bcbfb",rotationDeg=180,frontApp="+Y",nominalDrawingDepthMm=450,closedReferenceDepthMm=459,sourceManufacturerManual="https://pro-chubo.com/cps/manual/m/55201.pdf#page=33",sourceManualId="L1S105-03 / 2212",sourceFrontMinimumMm=500,floorFixtureCount=len(floor),authoredWallCount=len(walls),checks=check,actualNativePlacement=False,airflowApproved=False,routeApproved=False,milkRequirementFulfilled=False,physicalApproved=False,noNewModel=True),indent=2))

#!/usr/bin/env python3
"""Source-only fixture reservation/host audit; no placement, lighting, or installation admission."""
import argparse,json,hashlib,math
from pathlib import Path
def sha(b):return hashlib.sha256(b).hexdigest()
def need(x,m):
 if not x:raise ValueError(m)
def read(p,h):
 b=Path(p).read_bytes();need(sha(b)==h,"exact source "+str(p));return b
def segdist(p,a,b):
 dx=b[0]-a[0];dy=b[1]-a[1];t=max(0,min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy)));return math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy)
def main():
 a=argparse.ArgumentParser()
 for k in ("native","catalog","near","camera-samples","proposal"):a.add_argument("--"+k,type=Path,required=True)
 q=a.parse_args();r=q.proposal.read_bytes();p=json.loads(r);n=json.loads(read(q.native,"6d79768dc06785927d97f591312f07176808b032731319db66b648f87de9b244"));cat=json.loads(read(q.catalog,"c1b609c8e55d537eacb3bd22801ef45ad92dcdf0908967fe928293d056032305"));read(q.near,"319c2fe0d1ebf6a4c6948d4c68686574d453a00af76851fa527bd85914b2919e");cams=json.loads(read(q.camera_samples,"e6d579db8f6f8466b6d8e01e74d4770d284aecf94236d677395f4753e930e257"))
 need(len(n["fixtures"])==31 and len(n["assets"])==13 and n["ceilings"]==[] and n["project"]["floorFinish"]=="oak" and not any(f.get("assetPresetId")=="panasonic-xfx450denle9" for f in n["fixtures"]),"prior native unchanged/no host")
 need(cat["dimensionsMm"]=={"width":1250,"depth":230,"height":50} and cat["model"]=="XFX450DEN LE9" and cat["catalogContract"]["placementMode"]=="ceiling" and cat["runtimeEvidence"]["glbExport"]["lightState"]=="off" and cat["runtimeEvidence"]["glbExport"]["areaLights"]==0,"existing registered off contract")
 need(cat["strictValidation"][0]["sha256"]=="319c2fe0d1ebf6a4c6948d4c68686574d453a00af76851fa527bd85914b2919e" and cat["strictValidation"][0]["triangles"]==1392,"asset near source")
 kz=next(z for z in n["zones"]if z["id"]=="zone-fictional-cafe-morning-light-kitchen");need([kz[x]for x in ("x","y","width","depth")]==[0,0,9,3.25],"kitchen native zone")
 lights=p["kitchen"]["fixedReferenceCenters"];need(len(lights)==3 and [z["centerPlanMm"]for z in lights]==[[1500,1625],[4500,1625],[7500,1625]],"locked proposals")
 for z in lights:
  b=z["bounds"];need(b["x"][0]>=0 and b["x"][1]<=9000 and b["y"][0]>=0 and b["y"][1]<=3250 and b["x"][1]-b["x"][0]==1250 and b["y"][1]-b["y"][0]==230,"within kitchen plan bounds")
 for i,z in enumerate(lights):
  for w in lights[i+1:]:need(max(z["bounds"]["x"][0],w["bounds"]["x"][0])>=min(z["bounds"]["x"][1],w["bounds"]["x"][1]),"light envelope overlap")
 rows=[];fmap={f["id"]:f for f in n["fixtures"]};keys=[cams["samples"][i]["positionPlanMmFL"][:2]for i in (0,120,192)]
 for z in p["dining"]["reservations"]:
  f=fmap[z["tableId"]];xy=[round((f["x"]+f["width"]/2)*1000),round((f["y"]+f["depth"]/2)*1000)];need(xy==z["centerPlanMm"] and [f["width"],f["depth"],f["height"]]==[1.1,.67,.75] and z["envelopeDiameterMm"]==250 and z["totalDropMm"]==1000,"table and pendant reference")
  m=[(f["width"]*1000-250)/2,(f["depth"]*1000-250)/2];need(min(m)>0,"projection onto tabletop")
  dist=min(segdist(xy,keys[i],keys[i+1])-125 for i in (0,1));need(dist>0,"closed camera path intersects projected pendant")
  rows.append({"tableId":f["id"],"centerPlanMm":xy,"tableProjectionMarginsMm":m,"routeProjectedCircleEdgeMinContinuousMm":dist,"assumedOverallDropMm":1000,"manufacturerDropRangeMm":[480,1880],"hostElevation":"C unknown until authored ceiling approved","bottomFL":"C - 1000","gapFromTableFL750":"C - 1750"})
 o={"terminal":"SOURCE_ONLY_LIGHTING_RESERVATION_PLAN_GEOMETRY_REFERENCE_PASS","proposalSha256":sha(r),"nativeFixturesUnchanged":31,"nativeCeilingsCount":0,"existingRegisteredXfxPlanReferences":3,"unregisteredPendantPlanReferences":4,"kitchenPlanMinEnvelopeGapMm":1750,"kitchenWithinZone":True,"diningRows":rows,"actualHostStatus":"HOLD_NO_AUTHORED_CEILING_IN_THIS_SOURCE","lightGeometryOrNativePlacementExecuted":False,"CGEmissionExecuted":False,"manufacturerPhotometryElectricalInstallLuxBudgetsVerified":False}
 print(json.dumps(o,indent=2,ensure_ascii=False))
if __name__=="__main__":main()

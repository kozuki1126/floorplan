#!/usr/bin/env python3
"""Fixed OFF studio pixel visibility checks, not manufacturer/quality/optical approval."""
import argparse,json,io,hashlib
from pathlib import Path
import numpy as np
from PIL import Image
def need(x,m):
 if not x:raise ValueError(m)
def H(b):return hashlib.sha256(b).hexdigest()
def image(p,h,size):
 b=p.read_bytes();need(H(b)==h,"image SHA")
 with Image.open(io.BytesIO(b)) as im:need(im.mode=="RGB" and list(im.size)==size,"RGB dimension");return np.array(im,dtype=np.uint8)
def luma(a):return a.astype(float)@np.array([.2126,.7152,.0722])
def box(a,p):
 x,y,X,Y=p;need(0<=x<X<=a.shape[1] and 0<=y<Y<=a.shape[0],"box");return a[y:Y,x:X]
def main():
 p=argparse.ArgumentParser();p.add_argument("--actual",type=Path,required=True);p.add_argument("--out",type=Path,required=True);a=p.parse_args();need(not a.out.exists(),"fresh receipt")
 d=json.loads((a.actual/"receipt.json").read_text());need(d["terminal"]=="PENDANT_OFF_STUDIO_TWO_FIXED_ACTUAL_CAPTURES_REVIEW_PENDING" and [x["tag"]for x in d["frames"]]==["full","globe-close"] and not d["registration"],"exact capture")
 results=[]
 for f in d["frames"]:
  im=image(a.actual/f["file"],f["png"]["fileSha256"],f["resolution"]);lum=luma(im);bg=float(np.median(box(lum,f["backgroundControlRect"])))
  r=f["roleBoxes"]["Globe_Opal_Closed_OFF"]["pixelRect"];x,y,X,Y=r;yy,xx=np.indices((Y-y,X-x));mask=((xx-(X-x-1)/2)/((X-x)*.38))**2+((yy-(Y-y-1)/2)/((Y-y)*.38))**2<=1
  g=box(lum,r)[mask];gpix=box(im,r)[mask];med=float(np.median(g));span=float(np.percentile(g,95)-np.percentile(g,5));clip=float(np.all(gpix>=253,axis=1).mean());globe={"rect":r,"backgroundMedianLumaCode":bg,"globeInnerMedianLumaCode":med,"innerP95MinusP5":span,"nearWhiteClipFraction":clip,"pass":bool(abs(med-bg)>=20 and span>=15 and clip<=.05)}
  cord=[];flange=[]
  for probe in f["roleRayProbes"]:
   role=probe["role"];x,y=probe["pixelCenter"]
   if role=="Cord_White_OD6_Reference":
    center=float(np.median(box(lum,[x-1,y-1,x+2,y+2])));side=float(np.median(np.concatenate([box(lum,[x-12,y-1,x-8,y+2]).reshape(-1),box(lum,[x+8,y-1,x+12,y+2]).reshape(-1)])));delta=abs(center-side);cord.append({"targetM":probe["targetM"],"pixelCenter":[x,y],"medianCenterLuma":center,"medianSideBackground":side,"absoluteContrastCode":delta,"pass":delta>=16})
   if role=="Flange_White_95mm_Reference":
    center=float(np.median(box(lum,[x-2,y-2,x+3,y+3])));flange.append({"pixelCenter":[x,y],"medianCenterLuma":center,"backgroundMedian":bg,"absoluteContrastCode":abs(center-bg),"pass":abs(center-bg)>=20})
  need(len(cord)==(5 if f["tag"]=="full" else 1),"fixed cord probes")
  if f["tag"]=="full":need(len(flange)==1,"fixed flange probe")
  results.append({"tag":f["tag"],"globe":globe,"cordProbes":cord,"flangeProbes":flange,"pass":bool(globe["pass"] and all(x["pass"]for x in cord+flange))})
 passed=all(x["pass"]for x in results);res={"terminal":"PENDANT_OFF_LOCAL_STUDIO_READABILITY_REFERENCE_PASS_ONLY"if passed else "PENDANT_OFF_LOCAL_STUDIO_READABILITY_REFERENCE_HOLD","results":results,"thresholds":{"globeMedianVsBackdropAbsCodeMin":20,"globeInnerP95MinusP5Min":15,"globeNearWhiteClipFractionMax":.05,"cordVsAdjacentBackdropAbsCodeMin":16,"flangeVsBackdropAbsCodeMin":20},"manualReviewRequired":"Inspect actual full-length silhouette, white flange/cable, globe shape and seams/opacity, OFF no fake glow, edge alias, source appearance limits. No manufacturer's exact appearance, illumination, installation or asset registration claim.","registration":False,"appearanceAdmission":False,"opticalElectricalInstallCertified":False}
 with a.out.open("x")as q:q.write(json.dumps(res,indent=2)+"\n")
 print(res["terminal"]);return 0 if passed else 2
if __name__=="__main__":raise SystemExit(main())

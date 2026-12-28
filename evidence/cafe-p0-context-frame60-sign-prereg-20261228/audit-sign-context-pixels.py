#!/usr/bin/env python3
"""Preregistered single frame plaque local pixel witness; not visual/quality approval."""
import argparse,hashlib,io,json,os
from pathlib import Path
import numpy as np
from PIL import Image
def need(x,m):
 if not x:raise ValueError(m)
def sha(b):return hashlib.sha256(b).hexdigest()
def load(p,h):
 b=p.read_bytes();need(sha(b)==h,"image SHA "+p.name)
 with Image.open(io.BytesIO(b))as im:
  need(im.mode=="RGB" and im.size==(1280,720),"exact RGB image");return np.array(im,dtype=np.uint8)
def box(a,p):
 x,y,X,Y=p;need(0<=x<X<=1280 and 0<=y<Y<=720,"pixel box");return a[y:Y,x:X].astype(np.float64)
def lum(a):return a@np.array([.2126,.7152,.0722])
def metrics(src,test,p):
 v=np.abs(box(src,p)-box(test,p));return {"rect":p,"meanAbsRgb":float(v.mean()),"p95AbsRgb":float(np.percentile(v,95)),"fractionPixelsAnyChannelDeltaGt8":float((v.max(2)>8).mean())}
def main():
 ap=argparse.ArgumentParser();ap.add_argument("--actual",type=Path,required=True);ap.add_argument("--out",type=Path,required=True);a=ap.parse_args();need(not a.out.exists(),"fresh report")
 r=json.loads((a.actual/"receipt.json").read_text());need(r["terminal"]=="A0_B_A1_PRESENTATION_PLAQUE_TECHNICAL_CAPTURE_COMPLETE_VISUAL_REVIEW_PENDING" and [x["tag"]for x in r["frames"]]==["A0","B","A1"] and r["addedPresentationRoleCount"]==4 and all(x["sourceFingerprint"]==r["source"]["importFingerprint"]for x in r["frames"]),"complete capture and source parity")
 ims={x["tag"]:load(a.actual/x["file"],x["png"]["fileSha256"])for x in r["frames"]};A,B,A1=ims["A0"],ims["B"],ims["A1"]
 restored=bool(np.array_equal(A,A1));board=metrics(A,B,r["plaquePixelRect"]);board["pass"]=board["fractionPixelsAnyChannelDeltaGt8"]>=.55
 controls=[]
 for p in r["controlRects"]:
  m=metrics(A,B,p);m["pass"]=m["meanAbsRgb"]<=3 and m["p95AbsRgb"]<=8;controls.append(m)
 bg=r["boardBackgroundPatch"];oldbg=float(np.median(lum(box(A,bg))));bgv=float(np.median(lum(box(B,bg))));dark={"rect":bg,"A0MedianLumaCode":oldbg,"BMedianLumaCode":bgv,"lumaDrop":oldbg-bgv,"pass":oldbg-bgv>=20}
 lines=[]
 for t in r["fontText"]:
  p=t["pixelRect"];v=lum(box(B,p));m={"body":t["body"],"rect":p,"lineInkPixelHeight":p[3]-p[1],"lineP90LumaCode":float(np.percentile(v,90)),"boardMedianLumaCode":bgv,"fractionPixelsLumaAboveBg40":float((v>=bgv+40).mean())};m["pass"]=bool(m["lineInkPixelHeight"]>=t["minPixelHeight"] and m["lineP90LumaCode"]-bgv>=40 and m["fractionPixelsLumaAboveBg40"]>=.08);lines.append(m)
 passed=restored and board["pass"] and dark["pass"] and all(x["pass"]for x in controls+lines)
 q={"terminal":"PRESENTATION_PLAQUE_LOCAL_PIXEL_REFERENCE_PASS_ONLY"if passed else "PRESENTATION_PLAQUE_LOCAL_PIXEL_REFERENCE_HOLD","A0A1DecodedRgbByteExact":restored,"boardRegion":board,"boardDarkReference":dark,"fixedControls":controls,"lineVisibilityReferences":lines,"pixelThresholds":{"boardFractionChangedGt8Min":.55,"controlMeanAbsRgbMax":3,"controlP95AbsRgbMax":8,"boardLumaDropMin":20,"inkP90AboveBoardMin":40,"inkFractionAboveBoard40Min":.08},"manualReviewRequired":"Read actual MORNING LIGHT and ORDER • COFFEE at native 1280 frame, inspect clipping, physical-looking attachment, composition and whole CG. Automated contrast is not OCR/display calibration, construction or quality certification.","qualityAdmission":False,"videoAdmission":False,"nativeAdmission":False}
 raw=(json.dumps(q,indent=2,ensure_ascii=False)+"\n").encode()
 with a.out.open("xb")as f:f.write(raw);f.flush();os.fsync(f.fileno())
 print(q["terminal"]);return 0 if passed else 2
if __name__=="__main__":raise SystemExit(main())

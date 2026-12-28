#!/usr/bin/env python3
"""Independent exact original RGB rollback and visible context marker audit; not whole CG quality."""
import argparse,hashlib,json,pathlib
import numpy as np
from PIL import Image
def req(ok,why):
    if not ok: raise ValueError(why)
def main():
 p=argparse.ArgumentParser();p.add_argument("--out",required=True);p.add_argument("--historical-storefront",required=True);a=p.parse_args();d=pathlib.Path(a.out);R=json.loads((d/"receipt.json").read_bytes())
 req(R["terminal"]=="HIBIKI_FICTIONAL_SITE_STILLS_CAPTURED_PIXEL_AUDIT_PENDING" and R["siteProof"]==R["preRenderSiteProof"] and R["sourceGeometryUnchanged"],"actual strict geometry and pre-B proof")
 ims={}
 for row in R["frames"]:
    f=d/row["file"];b=f.read_bytes();req(hashlib.sha256(b).hexdigest()==row["sha256"] and len(b)==row["bytes"],"immutable original PNG")
    with Image.open(f) as im:req(im.mode=="RGB" and im.size==(640,360),"exact profile");ims[row["id"]]=np.asarray(im).astype(np.int16)
 req(set(ims)=={"A0","B","A1"},"exact three actual arms")
 A,B,C=[ims[k]for k in ("A0","B","A1")];rollback=np.abs(A-C);delta=np.abs(A-B)
 h=pathlib.Path(a.historical_storefront);req(hashlib.sha256(h.read_bytes()).hexdigest()=="89e10f46f598dcb53278b6493f79b079cd0a09ff15133e53ab7dfa23a5a5a66f","prior immutable PNG")
 with Image.open(h) as im:hist=np.asarray(im).astype(np.int16)
 req(hist.shape==A.shape,"historical profile")
 rows=[]
 for v in R["siteProof"]["contextMarkerWitness"]:
    x,y=v["ndc"];i=int(round((x+1)*320-.5));j=int(round((1-y)*180-.5));req(2<=i<638 and 2<=j<358,"predeclared marker patch")
    patch=delta[j-2:j+3,i-2:i+3];rows.append({"role":v["role"],"centerPixelXY":[i,j],"medianAbsoluteRGBDN":float(np.median(patch)),"changedPixels":int(np.count_nonzero(patch.max(axis=2)))})
 result={"terminal":"HOLD","scope":"local site visibility/rollback only; source pixels may change due indirect transport; human visual review required; no physical/site/quality admission","rollbackChangedPixels":int(np.count_nonzero(rollback.max(axis=2))),"rollbackMaxRGBDN":int(rollback.max()),"BChangedPixels":int(np.count_nonzero(delta.max(axis=2))),"historicalA0ChangedPixelsDiagnostic":int(np.count_nonzero(np.abs(A-hist).max(axis=2))),"markers":rows,"qualityAdmission":False}
 if result["rollbackChangedPixels"]==0 and result["BChangedPixels"]>=1000 and len(rows)==3 and all(x["medianAbsoluteRGBDN"]>=5 for x in rows):result["terminal"]="HIBIKI_SITE_VISIBILITY_AND_ROLLBACK_LOCAL_PASS_VISUAL_REVIEW_PENDING"
 print(json.dumps(result,indent=2));return 0 if result["terminal"]!="HOLD" else 2
if __name__=="__main__":raise SystemExit(main())

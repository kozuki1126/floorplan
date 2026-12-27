"""Run outside Blender after each fresh SITE1 B2 arm: exact decoded RGB controls.
python site1_b2_compare.py HISTORIC_PNG [A0 [B [A1]]]
No image changes. Reports HOLD/PASS evidence on stdout; exit2 on first HOLD.
"""
import json,sys,hashlib
from pathlib import Path
from PIL import Image,ImageChops
def H(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def load(p):
 r=json.loads((p/"site1-b2-receipt.json").read_text())
 if r["terminal"]!="PASS_ACTUAL_TECHNICAL_NOT_VISUAL_REVIEW" or H(p/"frame-000000.png")!=r["actualImageSHA"]:
  raise ValueError("actual technical or PNG SHA HOLD "+str(p))
 return r,Image.open(p/"frame-000000.png").convert("RGB")
def diff(a,b):
 if a.size!=b.size or a.size!=(960,540):raise ValueError("resolution mismatch")
 d=ImageChops.difference(a,b);h=d.histogram()
 return {"changedPixels":sum(p!=(0,0,0) for p in d.getdata()),"maxRGBChannelDelta":max(x[1] for x in d.getextrema()),"meanAbsChannelDelta":sum((i%256)*v for i,v in enumerate(h))/(960*540*3)}
def main():
 a=list(map(Path,sys.argv[1:]));assert 2<=len(a)<=4
 if H(a[0])!="11b0aea16b8c96f7425ffbde01269aacb19a6ad6f2720ee64b0cd7d715744410":raise ValueError("historical PNG pin")
 orig=Image.open(a[0]).convert("RGB");r0,i0=load(a[1]);assert r0["mode"]=="A0"
 assert r0["contextFingerprintInitial"]==r0["contextFingerprintFinal"]
 d0=diff(orig,i0)
 result={"historicalA0":d0,"historicalA0ByteExact":H(a[0])==r0["actualImageSHA"],"visualReview":"PENDING"}
 if d0["changedPixels"]:result["terminal"]="HOLD_HISTORICAL_A0_PIXELS";print(json.dumps(result));sys.exit(2)
 if len(a)>=3:
  rb,ib=load(a[2]);assert rb["mode"]=="B"
  if rb["sourceSupplementaryInitial"]!=r0["sourceSupplementaryInitial"] or rb["sourceSupplementaryFinal"]!=r0["sourceSupplementaryInitial"]:raise ValueError("B source supplemental digest")
  if rb["contextFingerprintInitial"]!=r0["contextFingerprintInitial"] or rb["contextFingerprintFinal"]!=r0["contextFingerprintInitial"]:raise ValueError("B context digest")
  if rb["actualFrameCamera"]["minimumMarginFraction"]<.09:raise ValueError("B projection margin")
  db=diff(i0,ib);result["A0B"]=db
  if not db["changedPixels"]:raise ValueError("FRAME1 has no visible change")
 if len(a)==4:
  r1,i1=load(a[3]);assert r1["mode"]=="A1"
  if r1["sourceSupplementaryInitial"]!=r0["sourceSupplementaryInitial"] or r1["sourceSupplementaryFinal"]!=r0["sourceSupplementaryInitial"]:raise ValueError("A1 source supplemental digest")
  if r1["contextFingerprintInitial"]!=r0["contextFingerprintInitial"] or r1["contextFingerprintFinal"]!=r0["contextFingerprintInitial"]:raise ValueError("A1 context digest")
  d1=diff(i0,i1);result["A0A1"]=d1
  if d1["changedPixels"]:result["terminal"]="HOLD_A0_A1_PIXELS";print(json.dumps(result));sys.exit(2)
 result["terminal"]="PASS_TECHNICAL_VISUAL_REVIEW_REQUIRED" if len(a)==4 else "PASS_INTERMEDIATE"
 print(json.dumps(result,indent=2))
if __name__=="__main__":
 try:main()
 except Exception as e:print(json.dumps({"terminal":"HOLD","reason":repr(e)}));sys.exit(2)

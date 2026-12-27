"""Independent exact RGB and same E24 ROI/edge audit, no image editing/denoise.
python E_oidn_audit.py capture CAPTURE HIST_PIN
python E_oidn_audit.py roundtrip CAPTURE ROUNDTRIP HIST_PIN
python E_oidn_audit.py compare CAPTURE ROUNDTRIP DENOISED HIST_PIN
"""
import json,sys,hashlib,numpy as np
from pathlib import Path
from PIL import Image
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
FLAT={"ceiling":[330,40,430,100],"greenWall":[100,180,220,290],"floor":[400,420,540,500]}
EDGE={"leftGreenInner":[288,150,318,270],"rightGreenInner":[580,145,610,300],"leftWindowFrame":[10,235,45,330],"checkoutRightSilhouette":[365,310,397,390]}
THRESH={"madRatioMax":.8,"meanDeltaAbsMax":3,"highlightsGt250Max":.01,"edgeLocationDeltaPxMax":1,"edgeSignedGradientMagnitudeRatioMin":.8}
def pixels(p):
 x=np.asarray(Image.open(p).convert('RGB'));assert x.shape==(540,960,3);return x

def stats(im):
 l=im.astype(np.float64)@np.array([.2126,.7152,.0722]);flat={};edge={}
 for k,(x0,y0,x1,y1) in FLAT.items():
  q=l[y0:y1,x0:x1];hp=q[1:-1,1:-1]-(q[:-2,1:-1]+q[2:,1:-1]+q[1:-1,:-2]+q[1:-1,2:])/4
  median=np.median(hp);flat[k]={'mean':float(q.mean()),'highPassRobustMAD':float(1.4826*np.median(abs(hp-median))),'highlightsGt250Fraction':float((q>250).mean())}
 for k,(x0,y0,x1,y1) in EDGE.items():
  q=np.median(l[y0:y1,x0:x1],axis=0);d=np.diff(q);i=int(np.argmax(abs(d)))
  edge[k]={'locationPx':x0+i,'signedGradientDN':float(d[i]),'profile':q.tolist()}
 return {'flat':flat,'edge':edge}


mode=sys.argv[1];root=Path(sys.argv[2]);cap=root/"CAPTURE";rounddir=root/"ROUNDTRIP";rangefile=root/"guide-range.json"
r=json.loads((cap/"guide-receipt.json").read_bytes());g=json.loads(rangefile.read_bytes());rt=json.loads((rounddir/"roundtrip-receipt.json").read_bytes())
assert r["terminal"]=="PASS_PASSIVE_TRUE_GUIDE_CAPTURE_TECHNICAL_RANGE_PENDING" and r["sourceGLBSHA"]=="1593ccd952fce728b85a55b1a26e87dd313da276b97ef4587b5687a7375e6ffc"
assert g["status"]=="PASS_PASSIVE_TRUE_GUIDE_RANGE_ONLY" and g["captureReceiptSHA"]==H(cap/"guide-receipt.json")
assert rt["terminal"]=="PASS_TRUE_FLOAT_GUIDE_PFM_TECHNICAL_RGB_CHECK_PENDING" and rt["captureReceiptSHA"]==H(cap/"guide-receipt.json") and rt["rangeReceiptSHA"]==H(rangefile)
for k in ("beauty","albedo","normal"):assert rt[k]["independentFFmpegTopDownRGBExact"] is True and H(rounddir/(k+".pfm"))==rt[k]["PFMSHA"]
a=pixels(rounddir/"A0-PFM.png");direct=pixels(rounddir/"A0-direct-exr.png");capture=pixels(cap/"frame-000001.png")
assert rt["A0DirectImageSHA"]==H(rounddir/"A0-direct-exr.png") and rt["A0PFMRoundtripImageSHA"]==H(rounddir/"A0-PFM.png")
def diff(x,y):
 r=np.abs(x.astype(np.int16)-y.astype(np.int16));return {"changedPixels":int(np.count_nonzero(np.any(r!=0,axis=2))),"maxChannelDelta":int(r.max()),"meanAbsChannelDelta":float(r.mean())}
route=diff(a,direct);capture_route=diff(a,capture);base={"terminal":"HOLD_PASSIVE_AGX_ROUTE","directEXRVsPFM":route,"captureVsNewRoute":capture_route,"captureReceiptSHA":H(cap/"guide-receipt.json"),"roundtripReceiptSHA":H(rounddir/"roundtrip-receipt.json"),"rangeReceiptSHA":H(rangefile),"A0NewRouteStats":stats(a),"flatROIs":FLAT,"edgeROIs":EDGE,"thresholds":THRESH,"sourceGLBSHA":r["sourceGLBSHA"],"oldGuidedAndBeautyHOLD":"retained; this is new physical source and same-save-render route"}
if route["changedPixels"]!=0 or capture_route["maxChannelDelta"]>2:print(json.dumps(base,indent=2));sys.exit(2)
base["terminal"]="PASS_PASSIVE_DIRECT_EXR_PFM_ROUTE_EXACT_RGB"
if mode=="roundtrip":
 p=rounddir/"roundtrip-exact-gate.json";assert not p.exists();p.write_text(json.dumps(base,indent=2)+"\n");print(json.dumps(base,indent=2));sys.exit(0)
assert mode=="compare"
gate=rounddir/"roundtrip-exact-gate.json";assert json.loads(gate.read_text())==base
q=root/"DENOISED";br=json.loads((q/"roundtrip-receipt.json").read_bytes())
assert br["terminal"]=="PASS_OIDN_LINEAR_DISPLAY_TECHNICAL_RGB_AUDIT_PENDING" and br["A0GateSHA"]==H(gate) and br["BImageSHA"]==H(q/"B-OIDN.png") and br["A1ImageSHA"]==H(q/"A1-raw-replay.png")
b=pixels(q/"B-OIDN.png");a1=pixels(q/"A1-raw-replay.png");rawreplay=diff(a,a1)
if rawreplay["changedPixels"]!=0:base["terminal"]="HOLD_PASSIVE_A1_RAW_REPLAY";base["A1RawReplay"]=rawreplay;print(json.dumps(base,indent=2));sys.exit(2)
before=base["A0NewRouteStats"];after=stats(b);flat={};edge={}
for k,v in before["flat"].items():
 z=after["flat"][k];ratio=None if v["highPassRobustMAD"]<=0 else z["highPassRobustMAD"]/v["highPassRobustMAD"];md=z["mean"]-v["mean"];flat[k]={"A0":v,"B":z,"MADRatio":ratio,"meanDelta":md,"pass":ratio is not None and ratio<=THRESH["madRatioMax"] and abs(md)<=THRESH["meanDeltaAbsMax"] and z["highlightsGt250Fraction"]<THRESH["highlightsGt250Max"]}
for k,v in before["edge"].items():
 z=after["edge"][k];ratio=None if v["signedGradientDN"]==0 else abs(z["signedGradientDN"]/v["signedGradientDN"]);delta=z["locationPx"]-v["locationPx"];edge[k]={"A0":v,"B":z,"gradientRatio":ratio,"locationDelta":delta,"pass":ratio is not None and ratio>=THRESH["edgeSignedGradientMagnitudeRatioMin"] and abs(delta)<=THRESH["edgeLocationDeltaPxMax"] and z["signedGradientDN"]*v["signedGradientDN"]>0}
passed=all(v["pass"]for v in list(flat.values())+list(edge.values()))
base.update({"terminal":"PASS_PASSIVE_GUIDED_OIDN_GRAIN_DIAGNOSTIC_ONLY"if passed else"HOLD_PASSIVE_GUIDED_OIDN_NOISE_OR_EDGE","A1RawReplay":rawreplay,"flat":flat,"edge":edge,"visualReview":"PENDING; no photoreal/AAA claim; old guided/beauty/E64 HOLD remain"})
print(json.dumps(base,indent=2));sys.exit(0 if passed else 2)

"""Future source-and-camera locked A0/B/A1 diagnostic comparator. No renderer,
driver, authorization, actual proof or external transport. Inputs must come
from independently authorized/verified fresh local worker. No old permit/PNG.
"""
import argparse,copy,hashlib,importlib.util,json,math,re
from pathlib import Path
import numpy as np
from PIL import Image
P=Path(__file__).parent
spec=importlib.util.spec_from_file_location("baseline_audit",P/"audit-baseline.py")
audit=importlib.util.module_from_spec(spec);spec.loader.exec_module(audit)
H=audit.H
canon=lambda x:json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(",",":"),allow_nan=False).encode()
shape=(720,1280)
ARMS=["A0","B","A1"]
COMMON_PROOFS=("sourceRawArchiveSha256","nativeRawSha256","sourceCanonicalSha256","rawSceneSha256","sourceGraphSha256","sourceGeometryGraphSha256","sourceMaterialGraphSha256","actualOwnerGraphSha256","environmentFingerprintSha256","workerDriverSha256","blenderBinarySha256","sourceAuthorityReceiptSha256")
def hash64(x):return isinstance(x,str) and bool(re.fullmatch(r"[0-9a-f]{64}",x))
def require(v,name,results):results.append({"check":name,"pass":bool(v)});return bool(v)
def load_arm(root,view,arm):
 p=root/view/arm;b=(p/"capture.json").read_bytes();r=json.loads(b)
 config=r["configuration"];assert H(canon(config))==r["configurationSha256"]
 assert r["arm"]==arm and r["view"]==view and r["scope"]=="private-light-only-diagnostic-not-ledger"
 assert all(hash64(r[k]) for k in (*COMMON_PROOFS,"pngSha256","decodedRGBSha256","ownerMaskSha256","evaluationMaskSha256","configurationSha256","freshLocalPermitSha256"))
 # Required from independent future worker; comparator checks equality and raw
 # digests but is not source of authority or verifier of the actual permits.
 assert r["rendererAdmission"] is False and r["qualityAdmission"] is False and r["videoAdmission"] is False and r["queueMutation"] is False
 assert r["frameAcceptedCount"] is None and r["renderedFrameCredit"] is None
 raw=(p/"candidate.png").read_bytes();assert H(raw)==r["pngSha256"]
 im=np.array(Image.open(p/"candidate.png").convert("RGB"));assert im.shape==(*shape,3) and H(im.tobytes())==r["decodedRGBSha256"]
 owner=(p/"owner-mask-i16le.bin").read_bytes();assert len(owner)==shape[0]*shape[1]*2 and H(owner)==r["ownerMaskSha256"]
 mask=(p/"evaluation-mask-u8.bin").read_bytes();assert len(mask)==shape[0]*shape[1] and H(mask)==r["evaluationMaskSha256"]
 m=np.frombuffer(mask,np.uint8).reshape(shape)
 if view=="slot48":assert int(m.min())>=1 and int(m.max())<=8
 else:assert int(m.min())>=0 and int(m.max())<=3
 return {"r":r,"im":im,"owner":owner,"m":m,"maskBytes":mask}
def config_checks(runs,view,expected,guard,baseline,results):
 a,b,c=[runs[x]["r"] for x in ARMS]
 for key in COMMON_PROOFS:require(a[key]==b[key]==c[key],view+" same "+key,results)
 for key,value in {"sourceRawArchiveSha256":audit.PINS["archive"],"nativeRawSha256":audit.PINS["nativeRaw"],"sourceCanonicalSha256":audit.PINS["canonicalSource"],"rawSceneSha256":audit.PINS["scene"],"sourceGraphSha256":baseline["historicalSourceGraphSha256"]}.items():
  require(a[key]==value,view+" pinned "+key,results)
 require(len({r["freshLocalPermitSha256"] for r in (a,b,c)})==3,view+" distinct fresh permit references",results)
 # The historic capture permit is never reused.
 require(all(r["freshLocalPermitSha256"]!=baseline["historicalPermitSha256"] for r in (a,b,c)),view+" not historical permit",results)
 ca,cb,cc=[r["configuration"] for r in (a,b,c)]
 require(ca==cc,view+" full config A0/A1 exact",results)
 if view=="slot48":
  require(ca==expected["A"] and cb==expected["B"],view+" exact historic-pinned source camera and rig; B energy description only",results)
 else:
  # The auxiliary diagnostic is explicitly not a W5 slot. Source renderer
  # settings and exact rig remain identical, only the prereg guard camera.
  fixed=lambda d:{k:v for k,v in d.items() if k not in ("actualCamera","slotPose")}
  require(fixed(ca)==fixed(expected["A"]) and fixed(cb)==fixed(expected["B"]),view+" old render settings exact, B changed energy only",results)
  require(ca["actualCamera"]==cb["actualCamera"] and ca["slotPose"]==cb["slotPose"],view+" guard pose exact across arms",results)
  cam=ca["actualCamera"]
  wanted=guard["blenderEyeM"]
  require(len(cam["location"])==3 and max(abs(x-y) for x,y in zip(cam["location"],wanted))<1e-6 and cam["lens"]==13 and cam["sensorWidth"]==36 and cam["sensorHeight"]==20.25 and abs(cam["near"]-.05)<1e-6 and cam["far"]==1000,view+" prescribed camera exact",results)
  # Verify camera forward direction independently from Blender quaternion
  # camera local -Z in world coords; no post hoc aim reselection.
  w,x,y,z=cam["quaternion"]
  forward=np.array([-2*(x*z+y*w),-2*(y*z-x*w),-(1-2*(x*x+y*y))])
  goal=np.array(guard["blenderAimM"])-np.array(guard["blenderEyeM"]);goal/=np.linalg.norm(goal)
  require(abs(np.linalg.norm([w,x,y,z])-1)<1e-5 and np.max(np.abs(forward-goal))<1e-5,view+" guard camera aiming exact",results)
 for arm in ARMS:
  r=runs[arm]["r"]
  require(r["configuration"]["samples"]==96 and r["configuration"]["seed"]==17 and r["configuration"]["threads"]==1 and r["configuration"]["adaptive"] is False and r["configuration"]["denoise"] is False,view+" "+arm+" sample/seed/CPU1/no noise treatment",results)
  require(r["memoryGatePreKiB"]>=4500000 and r["workspaceFreePreBytes"]>=419430400 and r["guardStopped"] is False,view+" "+arm+" unchanged heavy gates before execution",results)
  require(r["cameraGeometryCollisionVerified"] is True,view+" "+arm+" independent camera geometry preflight recorded",results)
 if view=="production-guard":
  require(all(r["minimumCameraBodyClearanceM"]>=guard["cameraBodyClearanceMinM"] for r in (a,b,c)),view+" guard clearance threshold",results)
 require(runs["A0"]["owner"]==runs["B"]["owner"]==runs["A1"]["owner"],view+" raw per-owner primary pixel mask exact",results)
 require(runs["A0"]["maskBytes"]==runs["B"]["maskBytes"]==runs["A1"]["maskBytes"],view+" fixed region mask exact",results)
 require(np.array_equal(runs["A0"]["im"],runs["A1"]["im"]),view+" A0/A1 decoded RGB exact",results)
def stable_color(ma,mb):
 return max(abs(mb[key]-ma[key]) for key in ("medianRedMinusGreenNormalized","medianGreenMinusBlueNormalized"))<=.025
def stable_highpass(ma,mb):
 return ma["medianAbsHighpassDN"] is not None and mb["medianAbsHighpassDN"] is not None and ma["interiorNeighborCount"]>=100 and mb["interiorNeighborCount"]==ma["interiorNeighborCount"] and mb["medianAbsHighpassDN"]/max(1,mb["medianLumaDN"])<=1.15*(ma["medianAbsHighpassDN"]/max(1,ma["medianLumaDN"]))+.002
def stable_clipping(ma,mb):
 return mb["nearWhiteAnyRGBFraction"]<=ma["nearWhiteAnyRGBFraction"]+.003 and mb["nearBlackAllRGBFraction"]<=ma["nearBlackAllRGBFraction"]+.002
def paired_metrics(runs,v):
 return {a:audit.measure(runs[a]["im"],v) for a in ARMS}
def analyze(root,expected,baseline,guard):
 results=[];metrics={}; slot={a:load_arm(root,"slot48",a) for a in ARMS};donor={a:load_arm(root,"production-guard",a) for a in ARMS}
 config_checks(slot,"slot48",expected,guard,baseline,results);config_checks(donor,"production-guard",expected,guard,baseline,results)
 # Same exact raw source/rig/context even in distinct prereg guard camera;
 # environment and graph pins must agree across both independent camera scopes.
 for key in COMMON_PROOFS:require(slot["A0"]["r"][key]==donor["A0"]["r"][key],"both views same "+key,results)
 require(H(slot["A0"]["maskBytes"])==baseline["categoryMapSha256"],"slot48 exact archived category projection",results)
 labels={n:i+1 for i,n in enumerate(audit.COLORS.values())};m=slot["A0"]["m"]
 vals={k:paired_metrics(slot,audit.rectmask(m,labels,r)) for k,r in audit.ROIS.items()};metrics["slot48"]=vals
 for name,v in vals.items():
  ma,mb=v["A0"],v["B"]
  require(ma["pixels"]==baseline["fixedROIs"][name]["pixels"]==mb["pixels"],name+" fixed historical ROI count",results)
  require(stable_color(ma,mb),name+" chroma retained",results);require(stable_highpass(ma,mb),name+" normalized local high-pass not worsened",results);require(stable_clipping(ma,mb),name+" clipping not worsened",results)
  delta=mb["medianLumaDN"]-ma["medianLumaDN"]
  if name.startswith("bread"):
   floorA=vals["floor-near"]["A0"]["medianLumaDN"];floorB=vals["floor-near"]["B"]["medianLumaDN"]
   require(6<=delta<=22,name+" median lift [6,22] DN",results)
   require(mb["medianLumaDN"]/floorB-ma["medianLumaDN"]/floorA>=.035,name+" shelf/floor ratio improves >=.035",results)
  else:require(abs(delta)<=(8 if name=="floor-near" else 6),name+" non-target median retained",results)
 allpix=np.ones(shape,dtype=bool);whole=paired_metrics(slot,allpix);metrics["wholeSlot48"]=whole
 require(abs(whole["B"]["meanLumaDN"]-whole["A0"]["meanLumaDN"])<=3,"whole slot48 mean <=3 DN shift",results)
 require(stable_clipping(whole["A0"],whole["B"]),"whole slot48 clipping not worsened",results)
 dm=donor["A0"]["m"];metrics["productionDonors"]={}
 for i in (1,2,3):
  v=dm==i;count=int(v.sum());require(count>=1000,f"donor {i} source-fixed first-hit coverage >=1000",results)
  if count==0:continue
  m=paired_metrics(donor,v);metrics["productionDonors"][str(i)]=m;ma,mb=m["A0"],m["B"]
  require(.9*ma["medianLumaDN"]<=mb["medianLumaDN"]<=1.15*ma["medianLumaDN"],f"donor {i} median retained 90–115%",results)
  require(mb["p10LumaDN"]>=ma["p10LumaDN"]-10,f"donor {i} dark tail retained",results)
  require(stable_color(ma,mb),f"donor {i} chroma retained",results);require(stable_clipping(ma,mb),f"donor {i} clipping retained",results);require(stable_highpass(ma,mb),f"donor {i} high-pass not worsened",results)
 failures=[r["check"] for r in results if not r["pass"]]
 return {"terminal":"PASS_LOCAL_FOCAL_LIGHT_DIAGNOSTIC_NOT_QUALITY_ADMISSION" if not failures else "HOLD_LOCAL_FOCAL_LIGHT_DIAGNOSTIC","checks":results,"failures":failures,"metrics":metrics,"visualAdmission":False,"rendererAdmission":False,"queueMutation":False,"physicalLuxClaim":False}
if __name__=="__main__":
 p=argparse.ArgumentParser();p.add_argument("root");p.add_argument("--expected",required=True);p.add_argument("--baseline",required=True);p.add_argument("--guard",required=True);a=p.parse_args()
 result=analyze(Path(a.root),json.loads(Path(a.expected).read_text()),json.loads(Path(a.baseline).read_text()),json.loads(Path(a.guard).read_text()))
 print(json.dumps(result,ensure_ascii=False,indent=2))
 raise SystemExit(0 if not result["failures"] else 1)

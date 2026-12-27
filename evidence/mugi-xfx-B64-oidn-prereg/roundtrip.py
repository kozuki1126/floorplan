"""E24 guide EXR/PFM conversion and same Blender AgX display output, no rendering.
Blender -b -t 1 --python-exit-code 23 --python E_guide_roundtrip.py -- capture CAPTURE_DIR NEW_OUTPUT
Blender ... -- denoised CAPTURE_DIR ROUNDTRIP_DIR B_PFM NEW_OUTPUT
"""
import bpy,sys,pathlib,json,hashlib,math,os
import numpy as np
from pathlib import Path
def H(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def req(ok,why):
 if not ok:raise ValueError(why)
args=sys.argv[sys.argv.index("--")+1:];mode=args[0];req(mode in ("capture","denoised"),"mode")
cap=Path(args[1]).resolve();pin=Path(args[2]).resolve();pr=json.loads(pin.read_text());r=json.loads((cap/"guide-receipt.json").read_text());rangefile=cap/"guide-range.json";rg=json.loads(rangefile.read_text())
req(pr["terminal"]=="PREREG_MUGI_B64_BEAUTY_ONLY_NO_OUTPUT_YET" and pr["sourceGLBSHA"]=="b3ff51d1d05c8f04f1559daf1c99e697373e34ef67d6ab5007385090fbcf72b6" and pr["captureReceiptSHA"]==H(cap/"guide-receipt.json") and pr["rangeReceiptSHA"]==H(rangefile) and pr["rawImageSHA"]==H(cap/"B64.png"),"exact MUGI raw prereg")
req(r["terminal"]=="MUGI_XFX12_B64_TRUE_GUIDE_TECHNICAL_CAPTURE_RANGE_PENDING" and r["sourceGLBSHA"]==pr["sourceGLBSHA"] and r["sourceSupplementaryInitial"]==r["sourceSupplementaryFinal"] and r["sourceFingerprintUnchanged"] and r["sourceFingerprint"]=="334eef9d01141e7f80a90db5386f2df4ecff6656d9126fa4290a80fb486bb7e5" and r["resolution"]==[960,540] and r["samples"]==64 and r["denoise"] is False and r["camera"]["seconds"]==6.5,"MUGI native source capture exact")
req(rg["terminal"]=="HOLD_MUGI_XFX12_B64_TRUE_GUIDE_RANGE" and rg["captureReceiptSHA"]==H(cap/"guide-receipt.json") and rg["sourceGLBSHA"]==r["sourceGLBSHA"] and rg["imageSHA"]==H(cap/"B64.png") and rg["noClamping"] is True and rg["guide"]["beauty"]["pass"] is True and rg["guide"]["albedo"]["pass"] is False and rg["guide"]["albedo"]["outOfRangeComponents"]==696 and rg["guide"]["albedo"]["outOfRangePixels"]==233,"valid true HDR beauty only; invalid albedo explicitly excluded")
req(r["actualImageSHA"]==H(cap/"B64.png") and r["captureSettings"]["sockets"]=={"beauty":"Image","albedo":"Denoising Albedo","normal":"Denoising Normal"} and r["captureSettings"]["depth"]==32,"capture linkage and true guides")
req(bpy.app.version_string=="4.3.2","same renderer display transform")
if mode=="capture":req(len(args)==4,"capture CLI");out=Path(args[3]).resolve()
else:req(len(args)==6,"denoised CLI");rounddir=Path(args[3]).resolve();bpfm=Path(args[4]).resolve();out=Path(args[5]).resolve()
req(not out.exists(),"fresh output")
out.mkdir(parents=True,exist_ok=False)
bpy.ops.wm.read_factory_settings(use_empty=True);scene=bpy.context.scene
config=r["captureSettings"]
scene.display_settings.display_device=config["displayDevice"];scene.view_settings.view_transform=config["viewTransform"];scene.view_settings.look=config["look"];scene.view_settings.exposure=config["exposure"];scene.view_settings.gamma=config["gamma"];scene.view_settings.use_curve_mapping=config["useCurveMapping"]
scene.render.image_settings.file_format="PNG";scene.render.image_settings.color_mode=config["pngColorMode"];scene.render.image_settings.color_depth=config["pngColorDepth"]
scene.render.resolution_x=960;scene.render.resolution_y=540;scene.render.resolution_percentage=100;scene.render.film_transparent=False
req(config["viewTransform"]=="AgX" and config["exposure"]==0 and config["gamma"]==1 and config["pngColorMode"]=="RGB","exact historical view config")
W,Ht=960,540
def read_image(p,kind):
 req(kind=="beauty","beauty-only read guard")
 im=bpy.data.images.load(str(p),check_existing=False)
 req(im.is_float and tuple(im.size)==(W,Ht) and im.channels in (3,4),"float EXR shape "+kind)
 oldspace=im.colorspace_settings.name
 if kind!="beauty":im.colorspace_settings.name="Non-Color"
 else:req(oldspace in ("Linear Rec.709","Linear","scene_linear"),"beauty linear colorspace "+oldspace)
 a=np.empty(W*Ht*4,dtype=np.float32);im.pixels.foreach_get(a);rgba=a.reshape(Ht,W,4).copy()
 req(np.isfinite(rgba).all(),"finite "+kind)
 q=rgba[:,:,:3].copy()
 if kind=="beauty":req(float(q.min())>=0 and np.allclose(rgba[:,:,3],1,atol=0,rtol=0),"nonnegative beauty + exact opaque alpha")
 elif kind=="albedo":req(float(q.min())>=0 and float(q.max())<=1 and float(q.std())>.01,"albedo range/nonempty")
 else:req(float(q.min())>=-1 and float(q.max())<=1 and float(q.std())>.01,"signed normal range/nonempty")
 return im,q,{"loadColorSpace":oldspace,"readColorSpace":im.colorspace_settings.name,"min":float(q.min()),"max":float(q.max()),"std":float(q.std()),"origin":"Blender bottom-up pixel array"}
def write_pfm(p,q):
 req(q.shape==(Ht,W,3) and np.isfinite(q).all(),"PFM shape finite")
 with p.open("xb") as f:f.write(f"PF\n{W} {Ht}\n-1.0\n".encode());f.write(q.astype("<f4",copy=False).tobytes(order="C"))
 read=read_pfm(p);req(np.array_equal(read,q),"PFM byte exact float roundtrip")
def read_pfm(p):
 with p.open("rb") as f:
  req(f.readline().strip()==b"PF","PFM RGB")
  req(f.readline().split()==[b"960",b"540"],"PFM size")
  req(float(f.readline())==-1.0,"PFM scale/little endian")
  raw=f.read()
 req(len(raw)==W*Ht*3*4,"PFM byte length")
 q=np.frombuffer(raw,dtype="<f4").reshape(Ht,W,3).copy();req(np.isfinite(q).all(),"PFM finite");return q
def display(q,name):
 req(q.shape==(Ht,W,3) and np.isfinite(q).all() and float(q.min())>=0,"linear RGB display input")
 im=bpy.data.images.new("EXACT_FLOAT_"+name,width=W,height=Ht,alpha=True,float_buffer=True);im.colorspace_settings.name="Linear Rec.709";im.alpha_mode="STRAIGHT"
 a=np.ones((Ht,W,4),dtype=np.float32);a[:,:,:3]=q;im.pixels.foreach_set(a.ravel());im.update()
 back=np.empty(a.size,dtype=np.float32);im.pixels.foreach_get(back);req(np.array_equal(back,a.ravel()),"linear image set/readback exact")
 p=out/(name+".png");im.save_render(str(p),scene=scene);req(p.is_file() and p.stat().st_size>1000,"display PNG");return p
state={"mode":mode,"rangeReceiptSHA":H(rangefile),"captureReceiptSHA":H(cap/"guide-receipt.json"),"rawImageSHA":r["actualImageSHA"],"preregSHA":H(pin),"colorConfig":config,"sourceGLBSHA":r["sourceGLBSHA"],"beautyOnly":True,"albedoAndNormalAccessed":False}
if mode=="capture":
 for kind in ("beauty",):
  rr=r["guideEXR"][kind];f=cap/rr["file"];req(H(f)==rr["sha256"],"guide EXR SHA")
  im,q,info=read_image(f,kind);pfm=out/(kind+".pfm");write_pfm(pfm,q)
  req(hashlib.sha256(q[::-1].astype("<f4",copy=False).tobytes()).hexdigest()==rg["guide"][kind]["topDownRGBSHA"],"independent FFmpeg EXR raw exact "+kind)
  info.update({"EXRSHA":H(f),"PFMSHA":H(pfm),"PFMBytes":pfm.stat().st_size,"independentFFmpegTopDownRGBExact":True});state[kind]=info
  if kind=="beauty":
   direct=out/"A0-direct-exr.png";im.save_render(str(direct),scene=scene);state["A0DirectImageSHA"]=H(direct)
   p=display(read_pfm(pfm),"A0-PFM");state["A0PFMRoundtripImageSHA"]=H(p)
 state["terminal"]="PASS_MUGI_B64_BEAUTY_PFM_TECHNICAL_RGB_CHECK_PENDING"
else:
 rr=json.loads((rounddir/"roundtrip-receipt.json").read_text());req(rr["terminal"]=="PASS_MUGI_B64_BEAUTY_PFM_TECHNICAL_RGB_CHECK_PENDING","exact roundtrip receipt")
 for k in ("beauty",):req(H(rounddir/(k+".pfm"))==rr[k]["PFMSHA"],"immutable raw PFM")
 # Independent external gate must bind all source PNGs and roundtrip receipts before this branch.
 gate=json.loads((rounddir/"roundtrip-exact-gate.json").read_text());req(gate["terminal"]=="PASS_MUGI_B64_BEAUTY_DIRECT_EXR_PFM_ROUTE_EXACT_RGB" and gate["roundtripReceiptSHA"]==H(rounddir/"roundtrip-receipt.json") and gate["rangeReceiptSHA"]==H(rangefile) and gate["preregSHA"]==H(pin),"passive A0 RGB exact gate")
 q=read_pfm(bpfm);req(float(q.min())>=0,"OIDN HDR output nonnegative")
 state.update({"denoisedPFMSHA":H(bpfm),"denoisedRange":[float(q.min()),float(q.max())],"roundtripReceiptSHA":H(rounddir/"roundtrip-receipt.json"),"A0GateSHA":H(rounddir/"roundtrip-exact-gate.json")})
 b=display(q,"B-OIDN");a=display(read_pfm(rounddir/"beauty.pfm"),"A1-raw-replay")
 state.update({"BImageSHA":H(b),"A1ImageSHA":H(a),"terminal":"PASS_MUGI_B64_BEAUTY_OIDN_DISPLAY_TECHNICAL_RGB_AUDIT_PENDING"})
(out/"roundtrip-receipt.json").write_text(json.dumps(state,indent=2)+"\n");print(state["terminal"],flush=True)

#!/usr/bin/env python3
"""Independent post-encode display witness. No source/render/encoder admission edits."""
import argparse, hashlib, io, json, os, subprocess
from fractions import Fraction
from pathlib import Path
import numpy as np
from PIL import Image, __version__ as pillow_version
M_SHA="9aa24958bcd54186c7284b4be253c77b51d598ec17dd49a18e6a3d0c14974cd6"
SRC={0:"aa3a20241a62e04bc032e7bc83d8953a3289f24e3e77d9f1305f08e06fc803fd",24:"5e3ab993021047c8adaab4cc4e178eef956e48f250864fd2c43b4b1d696478ba",47:"79b3f4544fca7fb944de2c7bccbe01499d40c2ca11839cc8426db58f3a7c537e"}
DARK={0:(608,98,630,102),24:(608,84,630,88),47:(608,66,630,70)}
STATIC={"neutral-wall-appearance":(20,80,100,170),"oak-floor-appearance":(525,155,610,220),"counter-front-appearance":(250,170,390,250)}
EDGE=(260,305,380,334)
LIMIT={"meanAbsRgb":8.0,"p95AbsRgb":20.0,"absSignedChannelMean":4.0,"clipChannelDeltaPercentagePoints":1.0,"edgeMaxDisplacementPx":1.0,"edgeStrengthRatioMin":0.70,"edgeStrengthRatioMax":1.30}
def need(ok,msg):
 if not ok: raise ValueError(msg)
def sha(b):return hashlib.sha256(b).hexdigest()
def read(p,h=None):
 p=Path(p);need(p.is_file() and not p.is_symlink(),"regular input "+str(p)); b=p.read_bytes();need(h is None or sha(b)==h,"input hash "+str(p));return b
def rgb(b):
 with Image.open(io.BytesIO(b)) as im:
  need(im.mode=="RGB" and im.size==(640,360),"exact RGB PNG")
  return np.asarray(im,dtype=np.uint8).copy()
def box(a,p):
 x,y,X,Y=p;return a[y:Y,x:X].astype(np.float64)
def roi(a,b,p):
 x,y=box(a,p),box(b,p);d=y-x;v=np.abs(d);lo=(y<=2).mean((0,1))-(x<=2).mean((0,1));hi=(y>=253).mean((0,1))-(x>=253).mean((0,1));t={"rectXYXYexclusive":p,"meanAbsRgb":float(v.mean()),"p95AbsRgb":float(np.percentile(v,95)),"signedChannelMean":d.mean((0,1)).tolist(),"clipLowChannelDeltaPercentagePoints":(100*lo).tolist(),"clipHighChannelDeltaPercentagePoints":(100*hi).tolist()};t["pass"]=bool(t["meanAbsRgb"]<=LIMIT["meanAbsRgb"] and t["p95AbsRgb"]<=LIMIT["p95AbsRgb"] and max(abs(z)for z in t["signedChannelMean"])<=LIMIT["absSignedChannelMean"] and max(abs(z)for z in t["clipLowChannelDeltaPercentagePoints"]+t["clipHighChannelDeltaPercentagePoints"])<=LIMIT["clipChannelDeltaPercentagePoints"]);return t
def edge(a,b):
 def profile(z):
  lum=box(z,EDGE).mean(axis=1)@np.array([.2126,.7152,.0722]);g=np.diff(lum);i=int(np.argmin(g));return EDGE[1]+i+.5,float(-g[i])
 p,v=profile(a);q,w=profile(b);need(v>25,"source edge absent");r=w/v
 return {"rectXYXYexclusive":EDGE,"sourceEdgeY":p,"decodedEdgeY":q,"sourceNegativeGradient":v,"decodedNegativeGradient":w,"strengthRatio":r,"displacementPx":abs(p-q),"pass":bool(abs(p-q)<=LIMIT["edgeMaxDisplacementPx"] and LIMIT["edgeStrengthRatioMin"]<=r<=LIMIT["edgeStrengthRatioMax"])}
def metrics(i,a,b):
 rs={k:roi(a,b,p)for k,p in {**STATIC,"dark-backwall-floor-boundary-appearance":DARK[i]}.items()}
 e=edge(a,b);return {"frame":i,"sourceSha256":SRC[i],"decodedRgbSha256":sha(b.tobytes()),"rois":rs,"counterBaseEdge":e,"pass":bool(all(t["pass"]for t in rs.values()) and e["pass"])}
def main():
 p=argparse.ArgumentParser();p.add_argument("--manifest",required=True,type=Path);p.add_argument("--encode-dir",required=True,type=Path);p.add_argument("--out",required=True,type=Path);a=p.parse_args()
 need(not a.out.exists() and not a.out.is_symlink(),"fresh receipt path");need(np.__version__=="2.3.5" and pillow_version=="13.0.0","analysis environment pin")
 m=json.loads(read(a.manifest,M_SHA));d=a.encode_dir;enc=json.loads(read(d/"encode-receipt.json"));l=json.loads(read(d/"verified-frame-ledger.json"));e=m["encoder"]
 need(enc["terminal"]=="DIAGNOSTIC_SILENT_2S_VIDEO_TECHNICAL_ONLY_VISUAL_HOLD" and enc["source"]==m["source"] and l["source"]==m["source"] and l["all48FrameCoverageExact"] is True and l["fullGitBackupWitness"] is True and enc["twoEncodesByteExact"] is True and enc["ptsAll48Exact"] is True,"exact prior admission")
 need([r["frame"]for r in l["frameRoster"]]==list(range(48)),"exact ledger indices")
 for path,h in [(e["ffmpeg"],e["ffmpegSha256"]),(e["ffprobe"],e["ffprobeSha256"]),*e["libraries"].items()]:need(sha(Path(path).read_bytes())==h,"encoder binary/lib pin "+path)
 for pth in (e["ffmpeg"],e["ffprobe"]):need(e["version"] in subprocess.check_output([pth,"-version"],text=True).splitlines()[0],"encoder version")
 src={}
 for r in l["frameRoster"]:
  i=r["frame"];b=read(d/"exact-input-frames"/("frame-%06d.png"%i),r["sha256"])
  if i in SRC:need(sha(b)==SRC[i],"fixed source sample pin");src[i]=rgb(b)
 mp4=d/"diagnostic-A.mp4";b=read(mp4,enc["videoSha256"]);need(b==read(d/"diagnostic-B.mp4",enc["videoSha256"]),"two exact MP4 bytes")
 probe=subprocess.check_output([e["ffprobe"],"-v","error","-count_frames","-show_streams","-show_format","-of","json",str(mp4)])
 q=json.loads(probe);ss=q["streams"];need(len(ss)==1 and ss[0]["codec_type"]=="video","no audio/other streams");v=ss[0]
 need(v["codec_name"]=="h264" and v["pix_fmt"]=="yuv420p" and v["width"]==640 and v["height"]==360 and Fraction(v["avg_frame_rate"])==24 and Fraction(v["r_frame_rate"])==24 and int(v["nb_read_frames"])==48 and Fraction(v["duration"])==2 and Fraction(q["format"]["duration"])==2,"actual video structure")
 tp=subprocess.check_output([e["ffprobe"],"-v","error","-select_streams","v:0","-show_frames","-show_entries","frame=best_effort_timestamp","-of","json",str(mp4)])
 frames=json.loads(tp)["frames"];tb=Fraction(v["time_base"]);need(len(frames)==48 and all(Fraction(int(x["best_effort_timestamp"]))*tb==Fraction(i,24)for i,x in enumerate(frames)),"exact display PTS")
 # Use actual default matrix/range conversion; do not override tags, no new encode or correction.
 cmd=[e["ffmpeg"],"-v","error","-nostdin","-threads","1","-filter_threads","1","-i",str(mp4),"-map","0:v:0","-an","-sn","-dn","-fps_mode","passthrough","-pix_fmt","rgb24","-f","rawvideo","-"]
 data=subprocess.check_output(cmd);need(len(data)==48*640*360*3,"decoded all48 RGB byte count")
 display=np.frombuffer(data,dtype=np.uint8).reshape(48,360,640,3)
 review=[metrics(i,src[i],display[i])for i in SRC];passed=all(t["pass"]for t in review)
 keys=("color_range","color_space","color_transfer","color_primaries","chroma_location")
 tags={k:v.get(k,"unspecified")for k in keys}
 need(read(mp4,enc["videoSha256"])==b,"source mp4 unchanged")
 result={"terminal":"POST_ENCODE_DISPLAY_RGB_REFERENCE_PASS_ONLY" if passed else "POST_ENCODE_DISPLAY_RGB_REFERENCE_HOLD","scope":"sampled decoded display RGB fidelity only; non-lossless yuv420p; not monitor/player/color-managed equivalence; no model/material/lighting edit or video admission","visualQuality":"HOLD","sourceVideoSha256":enc["videoSha256"],"sourceManifestSha256":M_SHA,"audioStreams":0,"displayPtsAll48Exact":True,"decodedFrames":48,"decodedRgbAll48Sha256":sha(data),"sourceRoiMetrics":review,"thresholdsPreregistered":LIMIT,"streamColorTags":tags,"colorTagInterpretation":"Actual stream tags recorded; unspecified tags remain unspecified. Observed default pinned FFmpeg RGB conversion, not a forced matrix, actual display calibration, or proof of source colorimetry.","decodeCommand":cmd,"qualityAdmission":False,"videoAdmission":False,"rendererAdmission":False,"packageAdmission":False}
 raw=(json.dumps(result,indent=2,ensure_ascii=False,sort_keys=True)+"\n").encode()
 with a.out.open("xb") as f:f.write(raw);f.flush();os.fsync(f.fileno())
 print(result["terminal"]);return 0 if passed else 2
if __name__=="__main__":raise SystemExit(main())

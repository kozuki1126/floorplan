#!/usr/bin/env python3
"""One preregistered matrix/range-only candidate, no render or admission edit."""
import argparse,hashlib,io,json,os,struct,subprocess,runpy
from pathlib import Path
from fractions import Fraction
OLD="76b16fda2def20ab832e549a9f143f2542e6c222010d22eb3d1e904b36632a10"; OLD_REVIEW="f5a060f8e92d100bbef24af730131e6b3b16163512921dd9726dfda1b5f48480"; LEDGER="8a75936c67577fc474dd7969fb3e1d6d6e5a3a41c746c304712ef206d9dc5649"; MANIFEST="9aa24958bcd54186c7284b4be253c77b51d598ec17dd49a18e6a3d0c14974cd6"; QA="671496c5e999089fdd77ffe34635af2522d0425e034ff1fef5d5352a9474df9f"; INDEX="9a7a135c74de50a4463c3728519e77e5d4c0c9daccc6de3fef4fb477162f972c"; OLD_ENC="f5953ce34948cbc50ff6c044f97205116a74997803c4b24f4c51d375593c5c6b"
def need(ok,msg):
 if not ok:raise ValueError(msg)
def sha(b):return hashlib.sha256(b).hexdigest()
def read(p,h=None):
 p=Path(p);need(p.is_file()and not p.is_symlink(),"regular input "+str(p));b=p.read_bytes();need(h is None or sha(b)==h,"exact input "+str(p));return b
def write(p,b):
 with p.open("xb")as f:f.write(b);f.flush();os.fsync(f.fileno())
def js(o):return(json.dumps(o,sort_keys=True,ensure_ascii=False,indent=2)+"\n").encode()
def tags(b):
 need(b[:8]==b"\x89PNG\r\n\x1a\n","PNG");i=8;seen=[]
 while i<len(b):
  n=struct.unpack(">I",b[i:i+4])[0];t=b[i+4:i+8];need(i+12+n<=len(b),"PNG bounds");i+=12+n
  if t in (b"sRGB",b"gAMA",b"cHRM",b"iCCP",b"cICP"):seen.append(t.decode())
 return seen
def main():
 ap=argparse.ArgumentParser();ap.add_argument("--manifest",type=Path,required=True);ap.add_argument("--prior-encode-dir",type=Path,required=True);ap.add_argument("--prior-review",type=Path,required=True);ap.add_argument("--backup-index",type=Path,required=True);ap.add_argument("--reviewer",type=Path,required=True);ap.add_argument("--out",type=Path,required=True);a=ap.parse_args();d=a.prior_encode_dir;out=a.out
 need(not out.exists() and not out.is_symlink(),"fresh output")
 m=json.loads(read(a.manifest,MANIFEST));e=m["encoder"];l=json.loads(read(d/"verified-frame-ledger.json",LEDGER));idx=json.loads(read(a.backup_index,INDEX));orig=json.loads(read(d/"encode-receipt.json",OLD_ENC));hold=json.loads(read(a.prior_review,OLD_REVIEW));read(a.reviewer,QA);qa=runpy.run_path(str(a.reviewer))
 need(qa["np"].__version__=="2.3.5" and qa["pillow_version"]=="13.0.0","review dependency versions");need(hold["terminal"]=="POST_ENCODE_DISPLAY_RGB_REFERENCE_HOLD" and hold["sourceVideoSha256"]==OLD and hold["thresholdsPreregistered"]==qa["LIMIT"],"original HOLD and exact thresholds")
 need(orig["videoSha256"]==OLD and orig["source"]==m["source"] and l["source"]==m["source"] and l["all48FrameCoverageExact"] and l["fullGitBackupWitness"] and l["remoteBackedBatches"]==sorted(m["batches"]) and sorted(idx["batches"])==sorted(m["batches"]),"prior exact source/frame/backup")
 need(read(d/"diagnostic-A.mp4",OLD)==read(d/"diagnostic-B.mp4",OLD),"prior A/B exact")
 for p,h in [(e["ffmpeg"],e["ffmpegSha256"]),(e["ffprobe"],e["ffprobeSha256"]),*e["libraries"].items()]:need(sha(Path(p).read_bytes())==h,"FFmpeg binary/lib pin")
 for exe in (e["ffmpeg"],e["ffprobe"]):need(e["version"] in subprocess.check_output([exe,"-version"],text=True).splitlines()[0],"encoder version")
 need([r["frame"]for r in l["frameRoster"]]==list(range(48)),"exact 48 roster")
 src={}
 for r in l["frameRoster"]:
  i=r["frame"];b=read(d/"exact-input-frames"/("frame-%06d.png"%i),r["sha256"]);need(tags(b)==[],"unexpected source color metadata")
  if i in qa["SRC"]:need(sha(b)==qa["SRC"][i],"fixed ROI source");src[i]=qa["rgb"](b)
 out.mkdir()
 cmd=list(orig["encoderCommand"]);need(cmd[0]==e["ffmpeg"] and cmd[cmd.index("-i")+1]==str(d/"exact-input-frames/frame-%06d.png") and cmd[cmd.index("-pix_fmt")+1]=="yuv420p","encoder exact old path/format")
 j=cmd.index("-c:v");cmd[j:j]=["-vf","scale=in_range=full:out_range=limited:out_color_matrix=bt709,format=yuv420p"]
 j=cmd.index("-threads:v");cmd[j:j]=["-colorspace","bt709","-color_range","tv"]
 record={"candidate":"BT709_EXPLICIT_MATRIX_LIMITED_RANGE_ONLY_V1","scope":"one separate encoding diagnostic; source display RGB bytes unchanged; no sRGB transfer/primaries assertion; no calibrated display equivalence","sourceUntaggedPngCount":48,"sourceColorEvidence":"AgX/exposure0/gamma1 known; no PNG sRGB/gAMA/cHRM/iCCP/cICP, display device not explicitly captured.","priorHoldReviewSha256":OLD_REVIEW,"priorVideoSha256":OLD,"command":cmd,"thresholds":qa["LIMIT"],"rendererAdmission":False,"videoAdmission":False,"packageAdmission":False,"qualityAdmission":False,"visualQuality":"HOLD"}
 write(out/"prereg-execution.json",js(record));outs=[]
 for mark in ("A","B"):
  p=out/f"diagnostic-{mark}.mp4";r=subprocess.run(cmd+[str(p)],stdout=subprocess.PIPE,stderr=subprocess.STDOUT,check=False);write(out/f"encode-{mark}.log",r.stdout);need(r.returncode==0 and p.is_file(),"encode "+mark);outs.append(p)
 b=read(outs[0]);need(b==read(outs[1]),"two exact encodes");need(sha(b)!=OLD,"separate candidate bytes")
 probe=[e["ffprobe"],"-v","error","-count_frames","-show_streams","-show_format","-of","json",str(outs[0])]
 qraw=subprocess.check_output(probe);write(out/"ffprobe.json",qraw);q=json.loads(qraw);need(len(q["streams"])==1 and q["streams"][0]["codec_type"]=="video","no audio/other");v=q["streams"][0]
 need(v["codec_name"]=="h264" and v["pix_fmt"]=="yuv420p" and v["width"]==640 and v["height"]==360 and Fraction(v["avg_frame_rate"])==24 and Fraction(v["r_frame_rate"])==24 and int(v["nb_read_frames"])==48 and Fraction(v["duration"])==2 and Fraction(q["format"]["duration"])==2,"video shape/count/FPS/duration")
 tag={k:v.get(k,"unspecified")for k in ("color_range","color_space","color_transfer","color_primaries","chroma_location")}
 need(tag["color_range"]=="tv" and tag["color_space"]=="bt709" and tag["color_transfer"] in ("unspecified","unknown") and tag["color_primaries"] in ("unspecified","unknown"),"exact specified matrix and range, no invented transfer/primaries")
 pts=subprocess.check_output([e["ffprobe"],"-v","error","-select_streams","v:0","-show_frames","-show_entries","frame=best_effort_timestamp","-of","json",str(outs[0])]);write(out/"ffprobe-frame-pts.json",pts);f=json.loads(pts)["frames"];tb=Fraction(v["time_base"]);need(len(f)==48 and all(Fraction(int(x["best_effort_timestamp"]))*tb==Fraction(i,24)for i,x in enumerate(f)),"display PTS")
 decode=[e["ffmpeg"],"-v","error","-nostdin","-threads","1","-filter_threads","1","-i",str(outs[0]),"-map","0:v:0","-an","-sn","-dn","-fps_mode","passthrough","-pix_fmt","rgb24","-f","rawvideo","-"]
 data=subprocess.check_output(decode);need(len(data)==48*640*360*3,"decoded RGB count");np=qa["np"];display=np.frombuffer(data,dtype=np.uint8).reshape(48,360,640,3);review=[qa["metrics"](i,src[i],display[i])for i in qa["SRC"]];passed=all(x["pass"]for x in review)
 for r in l["frameRoster"]:read(d/"exact-input-frames"/("frame-%06d.png"%r["frame"]),r["sha256"])
 read(d/"diagnostic-A.mp4",OLD);read(d/"diagnostic-B.mp4",OLD);read(a.prior_review,OLD_REVIEW)
 record.update({"terminal":"BT709_MATRIX_RANGE_DISPLAY_RGB_REFERENCE_PASS_ONLY"if passed else "BT709_MATRIX_RANGE_DISPLAY_RGB_REFERENCE_HOLD","videoSha256":sha(b),"videoBytes":len(b),"twoEncodesByteExact":True,"frameCount":48,"frameRate":"24/1","duration":"2/1","audioStreams":0,"displayPtsAll48Exact":True,"streamColorTags":tag,"decodeCommand":decode,"sourceRoiMetrics":review,"sourcePngsUnchanged":True,"priorHoldUnchanged":True})
 write(out/"receipt.json",js(record));print(record["terminal"]);return 0 if passed else 2
if __name__=="__main__":raise SystemExit(main())

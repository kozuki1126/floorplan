#!/usr/bin/env python3
"""Independent actual studio display check, not manufacturer appearance certification."""
import json,hashlib,statistics,argparse
from pathlib import Path
from PIL import Image
D='6ad474d37ebaef77338884356fbeea7f1b9572574894fb4fb33ed91357be1038';C='1cfc2666c501cc579e2ef4431f2266a0f8ee399604d79391471b2eddc89fc77b'
def sha(x):return hashlib.sha256(x).hexdigest()
def need(x,m):
 if not x:raise ValueError(m)
def main():
 a=argparse.ArgumentParser();a.add_argument('--out',type=Path,required=True);p=a.parse_args();rp=p.out/'receipt.json';rr=rp.read_bytes();r=json.loads(rr);need(r['terminal']=='FYY56024K_OFF_STUDIO_CAPTURE_PASS_REVIEW_PENDING' and r['driverSha256']==D and r['cameraReceiptSha256']==C and len(r['frames'])==2 and len(r['actualRaw73RoleRays'])==73 and not r['appearanceAdmission'] and not r['installationVerified'],'actual capture source proof')
 out=[]
 for f,q in zip(r['frames'],r['actualCameraProof']):
  need(f['id']==q['id'],'exact view mapping');b=(p.out/f['file']).read_bytes();need(sha(b)==f['sha256'],'actual PNG bytes');im=Image.open(p.out/f['file']);need(im.mode=='RGB' and im.size==(800,480),'exact RGB8 image size')
  bg=[im.getpixel(tuple(x['xy']))for x in q['backgroundSamples']];bgmed=[statistics.median(v[i]for v in bg)for i in range(3)];flat=max(max(abs(x-y)for x,y in zip(v,bgmed))for v in bg)<=2
  gs={}
  for k,rows in q['samples'].items():
   rgb=[im.getpixel(tuple(x['xy']))for x in rows];d=[max(abs(x-y)for x,y in zip(v,bgmed))for v in rgb];med=statistics.median(d)
   g={'medianContrastAtLeast8DN':med>=8,'notAllBlackOrWhite':any(min(v)>0 and max(v)<250 for v in rgb)};gs[k]={'actualRGB':rgb,'medianMaxChannelContrastFromBackground':med,'gates':g}
  out.append({'id':f['id'],'actualPngSha256':f['sha256'],'decodedRgbSha256':sha(im.tobytes()),'backgroundRGB':bg,'backgroundControlsFlat2DN':flat,'roleSamples':gs,'localPass':flat and all(all(x['gates'].values())for x in gs.values())})
 q={'terminal':'FYY56024K_OFF_STUDIO_LOCAL_VISUAL_REFERENCE_PASS_ONLY'if all(x['localPass']for x in out)else 'HOLD_FYY56024K_OFF_STUDIO_LOCAL_VISUAL','captureReceiptSha256':sha(rr),'views':out,'wholeAppearance':'HOLD_EXACT_APPROVED_DRAWING_MISSING','registration':False,'qualityAdmission':False,'photometry':'UNKNOWN','installationVerified':False}
 print(json.dumps(q,indent=2,ensure_ascii=False));return 0 if all(x['localPass']for x in out)else 2
if __name__=='__main__':raise SystemExit(main())

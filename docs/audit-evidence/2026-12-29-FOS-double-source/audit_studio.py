#!/usr/bin/env python3
import sys,json,hashlib
from pathlib import Path
from PIL import Image
rawdir,studio=map(Path,sys.argv[1:3])
raw=json.loads((rawdir/'raw-independent-receipt.json').read_text());s=json.loads((studio/'studio-receipt.json').read_text())
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert raw['terminal']=='FOS_DOUBLE_9999_8181rk1512_RAW_REFERENCE_PASS_ONLY'
assert s['terminal']=='FOS_DOUBLE_RAW_EXACT_STUDIO_RENDERED_HUMAN_REVIEW_PENDING'
assert s['sourceSKU']==raw['sourceSKU']=='9999-8181rk1512'
assert s['rawSha256']==raw['lods']['near']['sha256']==sha(rawdir/'fos-double-near.glb')
assert s['rawReceiptSha256']==sha(rawdir/'raw-independent-receipt.json')
assert s['triangles']==raw['lods']['near']['triangles']
assert s['roles']==['bracket','deck','frame','panel','rail']
assert all(abs(x-y)<.000025 for x,y in zip(s['boundsM'],[-.6,-.44,0,.6,.44,1.5]))
assert s['profile']=='640x640,48spp,CPU1,seed17,AgX,no denoise,no adaptive'
expected=[('front-three-quarter',[2.4,-4.1,2.15]),('double-face-side-oblique',[4.2,2.65,2.35])]
assert len(s['shots'])==2
rows=[]
for x,(label,eye) in zip(s['shots'],expected):
 assert x['id']==label and x['cameraEyeM']==eye and x['cameraAimM']==[0,0,.76] and x['orthographicScaleM']==2.35
 a,b,c,d=x['projectedBounds01'];assert .075<=a<c<=.925 and .075<=b<d<=.925
 p=studio/(label+'.png');assert p.name==x['png'] and sha(p)==x['pngSha256'] and p.stat().st_size==x['bytes']
 with Image.open(p) as im:
  im.load();assert im.size==(640,640) and im.mode=='RGB' and len(im.getextrema())==3 and all(lo<hi for lo,hi in im.getextrema())
  rows.append({'id':label,'pngSha256':sha(p),'decodedSha256':hashlib.sha256(im.tobytes()).hexdigest(),'projectedBounds01':[a,b,c,d]})
assert rows[0]['decodedSha256']!=rows[1]['decodedSha256']
dest=studio/'studio-independent-receipt.json';assert not dest.exists()
dest.write_text(json.dumps({'terminal':'FOS_DOUBLE_STUDIO_TECHNICAL_PASS_ONLY_HUMAN_REVIEW_PENDING','rows':rows,'sourceAuthority':'nominal catalogue reference; illustrative shelf heights, joints and finish; source photo human review required','humanChecklist':['complete two-sided silhouette, both opposing stage/upper tier sets readable','clean white steel hierarchy, no glaring floating surfaces','4 upper levels total, 2 bases and 6 rails correspond source set','exact source diagram comparison, detail/finish/attachment uncertainty preserved','no claim installed, product visual verification or physical support']},indent=2)+'\n')
print('STUDIO_TECHNICAL_PASS_ONLY_HUMAN_REVIEW_PENDING')

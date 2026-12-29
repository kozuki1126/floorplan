#!/usr/bin/env python3
"""Independent actual RGB/mask audit; prefreeze before any B exists, no threshold relaxation."""
import json,sys,hashlib
from pathlib import Path
import numpy as np
from PIL import Image
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
root=Path(sys.argv[2]);phase=sys.argv[1];assert phase in ('prefreeze','final')
views={'front-top':Path('/tmp/fs315-studio-front-v1/studio.png'),'oblique':Path('/tmp/fs315-studio-oblique-v1/studio.png')}
def get(arm,v):
 p=root/(arm+'-'+v);r=json.loads((p/'receipt.json').read_text())
 assert r['arm']==arm and r['view']==v and r['terminal']=='FUJI_FS315_CREST_NORMALS_CAPTURE_ONLY_VISUAL_AUDIT_PENDING'
 assert r['png']['sha256']==H(p/'studio.png') and r['sourceMaskSha256']==H(p/'source-mask.json')
 img=Image.open(p/'studio.png');assert img.mode=='RGB' and img.size==(640,640)
 a=np.asarray(img).reshape(-1,3)
 s=json.loads((p/'source-mask.json').read_text());mask=np.zeros(640*640,dtype=bool);mask[s['maskPixels']]=True
 assert 300<int(mask.sum())<100000
 assert r['editedNormalLoopCount']>0 if arm=='B' else r['editedNormalLoopCount']==0
 return r,a,s,mask
def med(arr,pairs):
 lum=arr.astype(np.float64)@np.array([.2126,.7152,.0722]);p=np.array(pairs,dtype=int)
 return float(np.median(np.abs(lum[p[:,0]]-lum[p[:,1]])))
def initial():
 rows={}
 for v,historical in views.items():
  a0,A,s,mask=get('A0',v)
  past=np.asarray(Image.open(historical)).reshape(-1,3)
  assert np.array_equal(A,past)
  seams={}
  for k,p in s['seamPairs'].items():
   if len(p)>=8:
    value=med(A,p)
    if value>=2:seams[k]={'pairs':len(p),'A0MedianDN':value}
  rows[v]={'historicalRgbExact':True,'maskSha256':a0['sourceMaskSha256'],'geometrySignature':a0['geometrySignature'],'A0PngSha256':a0['png']['sha256'],'eligibleSeams':seams,'eligible':len(seams)>=2,'maskPixels':int(mask.sum())}
 return rows
f=root/'prefreeze.json'
if phase=='prefreeze':
 assert not f.exists() and all(not(root/(arm+'-'+v)).exists()for arm in ('B','A1')for v in views)
 rows=initial();ok=all(r['eligible']for r in rows.values());o={'terminal':'FS315_CREST_PREFREEZE_PASS_ONLY'if ok else 'HOLD_FS315_CREST_PREFREEZE','views':rows,'rules':{'seamsMinPerView':2,'pairsMin':8,'A0MedianMinDN':2,'seamsReductionMinFraction':.20,'maxOtherEligibleSeamIncreaseDN':2,'outsideChangedPixels':0,'A0A1Exact':True,'A0HistoricalExact':True}}
 f.write_text(json.dumps(o,indent=2));print(json.dumps(o));sys.exit(0 if ok else 2)
p=json.loads(f.read_text());assert p['terminal']=='FS315_CREST_PREFREEZE_PASS_ONLY' and initial()==p['views']
rows={};oks=[]
for v in views:
 a,A,s,mask=get('A0',v);b,B,sb,mb=get('B',v);a1,C,sc,mc=get('A1',v)
 same=all(r['geometrySignature']==a['geometrySignature'] and r['inputs']==a['inputs'] and r['boundsM']==a['boundsM'] and r['camera']==a['camera'] and r['cycles']==a['cycles'] and r['sourceMaskSha256']==a['sourceMaskSha256'] for r in (b,a1))
 assert same and s==sb==sc and np.array_equal(mask,mb) and np.array_equal(mask,mc)
 changed=np.any(A!=B,axis=1);outside=int(np.count_nonzero(changed&~mask));inside=int(np.count_nonzero(changed&mask))
 seams={}
 for k,row in p['views'][v]['eligibleSeams'].items():
  x=row['A0MedianDN'];y=med(B,s['seamPairs'][k]);seams[k]={'A0':x,'B':y,'reduction':(x-y)/x,'pass':y<=x*.8,'increaseGuard':y<=x+2}
 ok=outside==0 and inside>0 and np.array_equal(A,C) and sum(r['pass']for r in seams.values())>=2 and all(r['increaseGuard']for r in seams.values())
 rows[v]={'sourceExact':same,'A0A1RgbExact':bool(np.array_equal(A,C)),'outsideChangedPixels':outside,'insideChangedPixels':inside,'seams':seams,'pass':ok};oks.append(ok)
o={'terminal':'FS315_CREST_NORMALS_LOCAL_SCREEN_PASS_ONLY' if all(oks)else 'HOLD_FS315_CREST_NORMALS_STRICT','prefreezeSha256':H(f),'views':rows,'scope':'Local shading only; exact geometry/source materials, whole likeness and registration not admitted.'}
(root/'audit.json').write_text(json.dumps(o,indent=2));print(json.dumps(o));sys.exit(0 if all(oks)else 2)

#!/usr/bin/env python3
"""Independent MUGI BREAD story V2 artifact audit, no source/render admission."""
import pathlib,json,hashlib,sys
import numpy as np
from PIL import Image
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
a=sys.argv[1:];assert len(a)==3;probe,render,out=map(P,a);assert not out.exists()
r={'terminal':'HOLD_MUGI_BREAD_STORY_V2_INDEPENDENT','scope':'three actual still references; two new fixed renders and one byte-identical prior actual alias; no video/continuity/quality/physical admission'}
try:
 p=(probe/'receipt.json').read_bytes();q=(render/'receipt.json').read_bytes();x=json.loads(p);y=json.loads(q)
 assert x['terminal']=='PASS_MUGI_BREAD_STORY_V2_ACTUAL_CAMERA_PROBE_ONLY' and y['terminal']=='CAPTURED_MUGI_BREAD_STORY_V2_THREE_ACTUAL_STILL_REFERENCES_VISUAL_REVIEW_PENDING'
 assert y['probeReceiptSHA']==H(p)and x['actualProof']==y['actualProof']
 proof=x['actualProof'];assert proof['rawSHA']=='c8c44ef824794604fc908ff4bee1be57892c54fe4307a571ff729ff746cc9b09'and proof['staticStorySHA']=='cd080ef3b2d231d24b6b185a6a6559e24a78ec166330a4adf4c9313d13a9b36b'
 assert proof['breadReceiptSHA']=='aac04d8129ca0afd26aad8bfae8ad1462aca9e553ad770ed33cad987645934cc' and proof['propRowsExact'] and proof['sourceSupport288'] and proof['bridgeMasksExact'] and proof['rig15SourceAnchor12Exact']
 assert len(proof['allStatic8GatesActual'])==8 and all(proof['allStatic8GatesActual'].values())
 assert [len(z)for z in proof['paths']]==[38,55]and all(o['passed'] and o['combinedNearestM']>=.23 and all(o['near5Clear'])for z in proof['paths']for o in z)
 assert len(proof['shots'])==len(y['frames'])==3
 bridge=P('/tmp/mugi-rimg-sales-bread1-V2-actual');orig=(bridge/'B.png').read_bytes();assert H(orig)=='a5890d058ed765c2b5491ebb08ebf75f4002737f76ddd97d57e97915695d6975'
 old=np.load(bridge/'source-owner-masks.npz',allow_pickle=False);rows=[]
 for i,(m,f) in enumerate(zip(proof['shots'],y['frames'])):
  path=probe/f'shot-{i}-masks.npz'
  with np.load(path,allow_pickle=False)as z:
   assert set(z.files)=={'propIndex','nativeOwner'};prop=z['propIndex'];native=z['nativeOwner'];assert prop.shape==native.shape==(360,640)and prop.dtype==native.dtype==np.int16
   assert H(prop.tobytes())==m['maskPropSHA']and H(native.tobytes())==m['maskNativeSHA'];assert int((prop>=0).sum())==m['propPixels']and np.bincount(prop[prop>=0],minlength=32).tolist()==m['propCounts']
   if i==1:assert np.array_equal(prop,old['propIndex'])and np.array_equal(native,old['nativeOwner'])
  pp=render/f'shot-{i}.png';b=pp.read_bytes();assert H(b)==f['pngSHA']and f['shot']==i
  with Image.open(pp)as im:
   assert im.format=='PNG'and im.size==(640,360);rgb=im.convert('RGB').tobytes()
  assert H(rgb)==f['decodedRGBSHA']
  if i==1:assert b==orig and f['kind']=='historical_actual_byte_exact_alias_not_rerender' and f['elapsedSec']is None
  else:assert f['kind']=='fresh_actual_still'and f['elapsedSec']>0
  rows.append(dict(shot=i,kind=f['kind'],pngSHA=H(b),decodedRGBSHA=H(rgb),maskFileSHA=H(path.read_bytes()),actualPropPixels=m['propPixels'],actualVisiblePropCount=m['visiblePropCount'],actualSourceRayCounts=m['ownerRayCounts']))
 r.update(terminal='PASS_MUGI_BREAD_STORY_V2_THREE_STILL_REFERENCES_ONLY_WHOLE_VISUAL_REVIEW_PENDING',probeReceiptSHA=H(p),renderReceiptSHA=H(q),actualFrames=rows,sourceGates=proof['allStatic8GatesActual'],videoAdmission=False,wholeQualityAdmission=False)
except Exception as e:r['error']=repr(e)
out.write_text(json.dumps(r,indent=2,sort_keys=True)+'\n');print(r['terminal']);sys.exit(0 if r['terminal'].startswith('PASS')else 2)

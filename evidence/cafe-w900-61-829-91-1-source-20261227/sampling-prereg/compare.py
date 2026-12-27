"""Predeclared relative grain diagnostic. No source-photo pixels or visual promotion."""
import sys,pathlib,json,hashlib
from PIL import Image
import numpy as np
p=pathlib.Path(sys.argv[1]);r=json.loads((p/'receipt.json').read_text());assert r['terminal']=='W900_SAMPLING_ONLY_RAW_TRIPLET_READY_FOR_VISUAL_REVIEW'
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(p/'A0.png')==sha(p/'A1.png')==r['previousImageSHA']=='9648edb2aceaef5bb874e7bd465b2c5066cd048f3f9eb9f46534c7d9cc7597bb'
assert [x['samples']for x in r['arms']]==[24,64,24] and r['stage']['denoise'] is False
def metrics(n):
 im=Image.open(p/(n+'.png'));assert im.size==(768,768) and im.mode=='RGB'
 rgb=np.asarray(im).astype(np.float64)
 v=rgb@np.array([.2126,.7152,.0722])
 c=v[340:450,180:280];t=v[180:210,310:440]
 d=np.concatenate([np.diff(c,axis=0).ravel(),np.diff(c,axis=1).ravel()])
 return {'cavityMean8bit':float(c.mean()),'cavityNeighborRms8bit':float(np.sqrt(np.mean(d*d))),'topMean8bit':float(t.mean())}
a,b,a1=(metrics(n)for n in ('A0','B','A1'))
assert a==a1
ratio=b['cavityNeighborRms8bit']/a['cavityNeighborRms8bit']
checks={'cavityNeighborRmsReductionAtLeast20percent':ratio<=.8,'cavityMeanDifferenceAtMost3levels':abs(a['cavityMean8bit']-b['cavityMean8bit'])<=3,'topMeanDifferenceAtMost2levels':abs(a['topMean8bit']-b['topMean8bit'])<=2}
v={'terminal':'W900_SAMPLING_GRAIN_PROXY_IMPROVED_NEEDS_COMPARATIVE_VISUAL_REVIEW'if all(checks.values())else 'W900_SAMPLING_GRAIN_PROXY_HOLD','A0':a,'B':b,'A1':a1,'ratio':ratio,'checks':checks,'scope':'fixed cavity ROI [180,340,280,450], top ROI [310,180,440,210], no physical luminance, no source photo comparison or visual approval; seams/lock/caps/grommet separate manual source review still required'}
(p/'grain-comparison.json').write_text(json.dumps(v,indent=2)+'\n');print(json.dumps(v,indent=2));assert all(checks.values())

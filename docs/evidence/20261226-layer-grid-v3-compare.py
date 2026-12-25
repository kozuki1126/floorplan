import json,sys,math
from pathlib import Path
import numpy as np
from PIL import Image
assert len(sys.argv)==5
a,b,c,out=map(Path,sys.argv[1:]);assert not out.exists()
r=[json.loads((p/'receipt.json').read_text())for p in (a,b,c)]
o={'outcome':'HOLD','scope':'independent visual layer grid repair; right content panel intentional reflow only','errors':[],'widths':{}}
try:
 assert [v['lane']for v in r]==['A0','B','A1'] and all(v['outcome']=='STRICT_LAYER_MATRIX_PASS'for v in r)
 assert all(r[0][k]==r[1][k]==r[2][k]for k in ('widths','inputSha','sample','clock'))
 for w in map(str,r[0]['widths']):
  v=[x['runs'][w] for x in r];assert all(not x['errors'] and all(x['checks'].values())for x in v)
  assert v[0]['exports']==v[1]['exports']==v[2]['exports'],(w,'all exports exact')
  q=[t['metrics']['initialNaturalView']for t in v];assert q[0]==q[1]==q[2],(w,'initial view order/scroll')
  if not q[0]['layerInView']:assert (a/w/'natural-view-before-scroll.png').read_bytes()==(b/w/'natural-view-before-scroll.png').read_bytes()==(c/w/'natural-view-before-scroll.png').read_bytes(),(w,'pre-layer default viewport exact')
  result={}
  for phase in ('matrix-initial','matrix-restored'):
   x,y,z=[t['metrics'][phase]for t in v]
   assert x==z,(w,phase,'control geometry')
   assert x['otherSections']==y['otherSections'],(w,phase,'other section DOM')
   assert x['panelClip']==y['panelClip']==z['panelClip'],(w,phase,'panel clip')
   assert abs(x['card']['y']-y['card']['y'])<=1,(w,phase,'card anchor')
   assert x['card']['width']==y['card']['width'],(w,phase,'card width')
   assert [t['label']for t in x['rows']]==[t['label']for t in y['rows']] and [t['checked']for t in x['rows']]==[t['checked']for t in y['rows']]
   reduction=x['card']['height']-y['card']['height'];min_reduction=140 if int(w)<=480 else 60
   assert reduction>=min_reduction,(w,phase,'card reduction',reduction)
   advance=(x['nextHeader']['y']-x['card']['y'])-(y['nextHeader']['y']-y['card']['y'])
   assert advance>=min_reduction-1 and abs(advance-reduction)<=1,(w,phase,'next 3D section advance',advance)
   imgs=[np.asarray(Image.open(p/w/(phase+'.png')).convert('RGB'))for p in (a,b,c)]
   assert imgs[0].shape==imgs[1].shape==imgs[2].shape
   assert np.array_equal(imgs[0],imgs[2]),(w,phase,'A0/A1 whole viewport not exact')
   # Intentional reflow region fixed from pre-existing right-tabpanel clip, not pixels.
   clip=x['panelClip'];mask=np.ones(imgs[0].shape[:2],dtype=bool)
   l=math.floor(clip['left']);t=math.floor(clip['top']);rr=math.ceil(clip['right']);bb=math.ceil(clip['bottom'])
   mask[t:bb,l:rr]=False
   diff=np.any(imgs[0]!=imgs[1],axis=2)
   assert not np.any(diff&mask),(w,phase,'outside right panel pixel mismatch',int(np.sum(diff&mask)))
   result[phase]={'baselineCardHeightPx':x['card']['height'],'candidateCardHeightPx':y['card']['height'],'reductionPx':reduction,'nextHeaderAdvancePx':advance,'baselineVisibleRows':sum(v['insidePanel']for v in x['rows']),'candidateVisibleRows':sum(v['insidePanel']for v in y['rows']),'outsidePanelChangedPixels':0,'A0A1WholeViewportExact':True,'intentionalPanelRect':[l,t,rr,bb]}
  o['widths'][w]=result
 o['outcome']='STRICT_LAYER_MATRIX_REDUCTION_PASS_NOT_ADOPTION'
except (AssertionError,KeyError,ValueError,TypeError) as e:o['errors'].append(str(e))
out.write_text(json.dumps(o,ensure_ascii=False,indent=2));print(o['outcome'],o['errors']);raise SystemExit(0 if o['outcome']!='HOLD'else 1)

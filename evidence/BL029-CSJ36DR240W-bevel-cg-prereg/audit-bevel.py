#!/usr/bin/env python3
"""Independent local edge-reflection screen; not true geometry or final visual admission."""
import hashlib,json,sys
from pathlib import Path
import numpy as np
from PIL import Image
P=Path(sys.argv[1]);old=Path(sys.argv[2]);H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
raw='4b6b8162c55b0422b5ffac1eec84d6e66e9fde37848c0ade7ac6eb009678eb36'
hist={'front-top':'95a30a570ca5694d22b1f30205071ce921983464567a66404f9a04081c2e0325','rear-top':'d8a3eff7c377ea1ed9a0a4a6413bfe342c2d9972fbfb9ceca0c00d7d8bc9095d'}
target='white_coated_shell_proxy';gates=[];result={}
def gate(name,ok):gates.append({'name':name,'pass':bool(ok)})
def pixels(p):
 im=Image.open(p);assert im.mode=='RGB' and im.size==(640,640);return np.asarray(im).astype(float)
def luma(x):return x@np.array([.2126,.7152,.0722])
def values(a,p):
 q=np.array(p,dtype=int);assert len(q) and q.min()>=0 and q.max()<640
 return a[q[:,1],q[:,0]]
def summary(x,y):
 d=y-x;return {'A0Mean':float(x.mean()),'BMean':float(y.mean()),'meanDelta':float(d.mean()),'absP95':float(np.percentile(np.abs(d),95)),'meanAbsDelta':float(np.abs(d).mean())}
def get(view,arm):
 f=P/f'{view}-{arm}.json';p=P/f'{view}-{arm}.png';r=json.loads(f.read_bytes())
 assert H(p)==r['imageSha256'] and r['rawSha']==raw and r['actualImportedTriangles']==1092 and r['arm']==arm and r['mode']==view
 return r,pixels(p)
if len(sys.argv)>3 and sys.argv[3]=='--a0-only':
 rows={}
 for v in hist:
  r,a=get(v,'A0');p=old/f'studio-{v}.png';assert H(p)==hist[v]and np.array_equal(a,pixels(p)) and r['graphBefore']==r['graphAfter']
  assert set(r['masks'])=={'top_front_rear','top_side','upright_corner'} and all(len(q)>=20 for m in r['masks'].values()for q in m['groups'].values())
  assert all(len(c['pixels'])>=(12 if k=='lock' else 500)for k,c in r['controls'].items())
  rows[v]={'imageSha':H(P/f'{v}-A0.png'),'receiptSha':H(P/f'{v}-A0.json'),'historicalSha':hist[v],'masks':{k:{g:len(p)for g,p in q['groups'].items()}for k,q in r['masks'].items()}}
 print(json.dumps({'terminal':'CSJ36_BEVEL_A0_PREFREEZE_PASS_ONLY','views':rows},indent=2));sys.exit(0)
freeze=json.loads((P/'prefreeze.json').read_bytes());assert freeze['terminal']=='CSJ36_BEVEL_A0_PREFREEZE_PASS_ONLY'
for v in hist:
 a,A=get(v,'A0');b,B=get(v,'B');c,C=get(v,'A1');p=old/f'studio-{v}.png'
 gate(v+' historical and rollback entire RGB exact',H(p)==hist[v]and np.array_equal(A,pixels(p)) and np.array_equal(A,C))
 gate(v+' prefreeze source exact',H(P/f'{v}-A0.png')==freeze['views'][v]['imageSha'] and H(P/f'{v}-A0.json')==freeze['views'][v]['receiptSha'])
 for k in ('actualImportedTriangles','actualImportedBoundsMm','materialReadback','profile','rawSha','graphBefore','masks','controls'):
  gate(v+' '+k+' exact',a[k]==b[k]==c[k])
 gate(v+' shader only cabinet normal branch',a['graphBefore']==a['graphAfter']==c['graphBefore']==c['graphAfter'] and all(b['graphBefore'][k]==b['graphAfter'][k]for k in b['graphBefore'] if k!=target) and b['graphAfter'][target]['inputs']==b['graphBefore'][target]['inputs'] and len(b['graphAfter'][target]['nodes'])==len(b['graphBefore'][target]['nodes'])+1 and len(b['graphAfter'][target]['links'])==len(b['graphBefore'][target]['links'])+1)
 la,lb=luma(A),luma(B);ed={};positive=0
 for name,m in a['masks'].items():
  g=m['groups'];aa={k:values(la,q)for k,q in g.items()};bb={k:values(lb,q)for k,q in g.items()}
  e0=float(aa['core'].mean()-max(aa['minus'].mean(),aa['plus'].mean()));e1=float(bb['core'].mean()-max(bb['minus'].mean(),bb['plus'].mean()))
  cs=summary(aa['core'],bb['core']);shoulders={k:summary(aa[k],bb[k])for k in ('minus','plus')};strength=e1-e0
  # A local visible highlight readout, not physical edge radius or BRDF.
  strong=strength>=1 and e1>=-.5 and cs['meanAbsDelta']>=1.5
  positive+=int(strong)
  gate(v+' '+name+' shoulders remain bounded',all(abs(t['meanDelta'])<=3 and t['absP95']<=12 for t in shoulders.values()))
  gate(v+' '+name+' no new blown core',np.mean(bb['core']>=245)<=np.mean(aa['core']>=245)+.02)
  ed[name]={'core':cs,'shoulders':shoulders,'highlightExcessA0':e0,'highlightExcessB':e1,'positive':strong}
 gate(v+' at least one of three edges candidate highlight signal',positive>=1)
 ctr={}
 for k,r in a['controls'].items():
  q=summary(values(la,r['pixels']),values(lb,r['pixels']));ctr[k]=q;gate(v+' '+k+' indirect control',abs(q['meanDelta'])<=3 and q['absP95']<=12)
 for k,arr,arr2 in [('background_top_left',la[30:70,30:70],lb[30:70,30:70]),('background_bottom_right',la[560:600,560:600],lb[560:600,560:600])]:
  q=summary(arr,arr2);ctr[k]=q;gate(v+' '+k+' bounded indirect',abs(q['meanDelta'])<=2 and q['absP95']<=8)
 result[v]={'edges':ed,'controls':ctr,'changedFullframePixelsDiagnostic':int(np.count_nonzero(np.any(A!=B,axis=2)))}
ok=all(x['pass']for x in gates);print(json.dumps({'terminal':'CSJ36_BEVEL_LOCAL_EDGE_SCREEN_PASS_ONLY_VISUAL_REVIEW_REQUIRED'if ok else 'HOLD_CSJ36_BEVEL_LOCAL_EDGE_SCREEN','scope':'source shell normal-only shader proxy, quantitative local highlight signal only, indirect transport allowed bounded, exact entire A0/A1. Original whole visual HOLD retained; no physical radius or final visual claim.','gates':gates,'results':result},indent=2));sys.exit(0 if ok else 2)

"""Independent postprocess only. Fixed strict gates, no PDF/render mutation."""
import sys,json,hashlib,math
from pathlib import Path
import fitz,numpy as np
out=Path(sys.argv[1]);old=Path('/tmp/main-plan-tenant-vector-current1206-actual/raw-tenant-candidate-v2')
TITLE='図名 平面図 · 図番 FP-01 · 尺度 1:100 · 単位 mm'
checks=[]
def check(key,ok,detail=None):
 checks.append({'check':key,'ok':bool(ok),'detail':detail})
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def px(pg): 
 q=pg.get_pixmap(matrix=fitz.Matrix(300/72,300/72),alpha=False)
 return np.frombuffer(q.samples,dtype=np.uint8).reshape(q.height,q.width,q.n)
def raw_image(doc,pg):
 p=fitz.Pixmap(doc,pg.get_images()[0][0]);return np.frombuffer(p.samples,dtype=np.uint8).reshape(p.height,p.width,p.n)
def spans(pg):
 return [s for b in pg.get_text('dict')['blocks'] if b['type']==0 for l in b['lines'] for s in l['spans']]
for key in ('cafe','atelier'):
 rec=json.loads((out/f'{key}.receipt.json').read_text());probe=json.loads((out/f'{key}.probe-proof.json').read_text());c=probe['crop'];b=probe['band']
 check(key+'/actual-transparent-probe',probe['inside']==0 and probe['outside']>0,{'inside':probe['inside'],'outside':probe['outside']})
 for ext in ('source.json','svg','dxf','ordinary.pdf'):check(key+'/old-'+ext,sha(out/f'{key}.{ext}')==sha(old/f'{key}.{ext}'))
 check(key+'/A0-old-vector',sha(out/f'{key}.A0.pdf')==sha(old/f'{key}.vector.pdf'))
 check(key+'/A0-A1-byte-exact',sha(out/f'{key}.A0.pdf')==sha(out/f'{key}.A1.pdf'))
 docs=[fitz.open(out/f'{key}.{r}.pdf') for r in ('A0','B','A1')];p0,pb,p1=[d[0]for d in docs]
 for role,p in zip(('A0','B','A1'),(p0,pb,p1)):
  check(key+'/'+role+'-A3',abs(p.rect.width*25.4/72-420)<.002 and abs(p.rect.height*25.4/72-297)<.002,[p.rect.width*25.4/72,p.rect.height*25.4/72])
  check(key+'/'+role+'-raster-image-count',len(p.get_images())==1)
 t0=p0.get_text().splitlines();tb=pb.get_text().splitlines();t1=p1.get_text().splitlines()
 check(key+'/old-nine-selectable-lines',len(t0)==9 and TITLE not in t0)
 check(key+'/exact-added-title-only',tb==t0+[TITLE] and t1==t0,{'old':t0,'new':tb})
 check(key+'/all-native-strokes-rects-exact',p0.get_drawings()==pb.get_drawings()==p1.get_drawings())
 expected=[rec['geometry']['frontage']*1000/int(rec['scale']),rec['geometry']['depth']*1000/int(rec['scale'])]
 lens=[]
 for draw in pb.get_drawings():
  for item in draw['items']:
   if item[0]=='l':
    _,p,q=item
    if abs(p.y-q.y)<1e-4 or abs(p.x-q.x)<1e-4:lens.append(math.hypot(q.x-p.x,q.y-p.y)*25.4/72)
 check(key+'/native-exterior-lengths-paper-mm',all(any(abs(x-y)<.001 for x in lens)for y in expected),{'expected':expected,'native':lens})
 s0,sb=spans(p0),spans(pb)
 check(key+'/old-native-text-spans-exact',s0==[x for x in sb if x['text']!=TITLE])
 title=[s for s in sb if s['text']==TITLE]
 check(key+'/title-embedded-font-exact',len(title)==1 and 'FloorplanDraftJPTitle' in title[0]['font'],[s['font']for s in title])
 check(key+'/title-baseline-mm',len(title)==1 and abs(title[0]['origin'][1]*25.4/72-267.6)<.002)
 # Fixed target mask comes from prereg conservative native bound; compare
 # on both original raster pixel grid and independently rendered 300dpi.
 sx=(c['x']+b['x']/c['scale']);sy=(c['y']+b['y']/c['scale']);ex=(c['x']+(b['x']+b['width'])/c['scale']);ey=(c['y']+(b['y']+b['height'])/c['scale'])
 check(key+'/title-bbox-inside-padded-target',len(title)==1 and title[0]['bbox'][0]>=sx*.3*72/25.4 and title[0]['bbox'][1]>=sy*.3*72/25.4 and title[0]['bbox'][2]<=ex*.3*72/25.4 and title[0]['bbox'][3]<=ey*.3*72/25.4)
 for name,a,z,scale in [('raster',raw_image(docs[0],p0),raw_image(docs[1],pb),2.4),('300dpi',px(p0),px(pb),.3*300/25.4)]:
  change=np.any(a!=z,axis=2);n=int(change.sum());x0=max(0,math.floor(sx*scale));y0=max(0,math.floor(sy*scale));x1=min(change.shape[1],math.ceil(ex*scale));y1=min(change.shape[0],math.ceil(ey*scale))
  inside=int(change[y0:y1,x0:x1].sum());check(key+'/'+name+'-target-only-pixels',n>0 and n==inside,{'changed':n,'outside':n-inside,'target':[x0,y0,x1,y1]})
 # Full sheet and title detail actual image deliverables, no new rendering logic.
 pb.get_pixmap(matrix=fitz.Matrix(1,1),alpha=False).save(out/f'{key}.B.png')
 clip=fitz.Rect(70*.3*72/25.4,858*.3*72/25.4,1330*.3*72/25.4,980*.3*72/25.4)
 pb.get_pixmap(matrix=fitz.Matrix(3,3),clip=clip,alpha=False).save(out/f'{key}.B-title.png')
 for d in docs:d.close()
res={'scope':'independent PyMuPDF native PDF and raster comparison, not printed/JIS/browser/installation certification','terminal':'PASS' if all(x['ok'] for x in checks)else'HOLD','checks':checks,'pass':sum(x['ok']for x in checks),'total':len(checks)}
(out/'independent-receipt.json').write_text(json.dumps(res,ensure_ascii=False,indent=2)+'\n')
print(res['terminal'],res['pass'],res['total'])
sys.exit(0 if res['terminal']=='PASS' else 2)

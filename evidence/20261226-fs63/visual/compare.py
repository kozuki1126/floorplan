"""Predeclared exact local OFF display comparison; no mask/posthoc crop. Scope only."""
import argparse,json,statistics,hashlib
from pathlib import Path
from PIL import Image
p=argparse.ArgumentParser();p.add_argument('--actual',type=Path,required=True);a=p.parse_args();O=a.actual
r=json.loads((O/'receipt.json').read_text());assert r['pass'] is True and not r['errors']
# Camera head-on (0,.955,5)->(0,.955,0), ortho2.2, 1200×1200, 1px MSAA.
# Cover original quad x[.055,.195] Y[1.640,1.663] then expand 2px.
# Projected x[630,706.364] y[213.818,226.364]. Pixel-center box conservative [628,709)×[211,229).
ROI=(628,211,709,229);INTERIOR=(634,217,703,223);DARK_CONTROL=(711,217,725,223)
out={'scope':'local existing OFF panel only; not whole visual, application native, optical or hardware certification','priorWholeVisualHOLD':True,'registered':False,'roiXYXY':ROI,'interiorXYXY':INTERIOR,'darkControlXYXY':DARK_CONTROL,'checks':{},'records':{}}
def img(tag):
 f=O/tag/'front-gl-readback.png';assert hashlib.sha256(f.read_bytes()).hexdigest()==r['actual'][tag]['front']['readbackPNG'];im=Image.open(f).convert('RGBA');assert im.size==(1200,1200);return im
def lum(v):return .2126*v[0]+.7152*v[1]+.0722*v[2]
def ck(k,v):out['checks'][k]=bool(v)
for lod in ('near','mid','far'):
 a0,b,a1=[img(k+'-'+lod) for k in ('A0','B','A1')]
 selfsame=a0.tobytes()==a1.tobytes()
 aa,bb=a0.load(),b.load();changed=0;outside=0;bbox=[1200,1200,0,0]
 for y in range(1200):
  for x in range(1200):
   if aa[x,y]!=bb[x,y]:
    changed+=1;bbox=[min(bbox[0],x),min(bbox[1],y),max(bbox[2],x+1),max(bbox[3],y+1)]
    outside+=not(ROI[0]<=x<ROI[2] and ROI[1]<=y<ROI[3])
 old=[lum(v) for v in a0.crop(INTERIOR).getdata()];new=[lum(v) for v in b.crop(INTERIOR).getdata()]
 control=[lum(v) for v in b.crop(DARK_CONTROL).getdata()]
 mo,mn,mc=map(statistics.median,(old,new,control));frac=sum((x-y)>=10 for x,y in zip(old,new))/len(old)
 out['records'][lod]={'A0_A1PixelExact':selfsame,'changeCount':changed,'outsideROIChangeCount':outside,'bbox':bbox if changed else None,'oldMedianEncodedRGBLuma':mo,'newMedianEncodedRGBLuma':mn,'samePanelControlMedian':mc,'darkenedBy10Fraction':frac}
 ck(lod+'-A0-A1-exact-RGBA',selfsame)
 ck(lod+'-same-A0-A1-framebuffer',r['actual']['A0-'+lod]['front']['framebufferSHA']==r['actual']['A1-'+lod]['front']['framebufferSHA'])
 ck(lod+'-outside-ROI-exact',outside==0)
 if lod=='far':
  ck(lod+'-fully-exact-unchanged-source',changed==0 and r['actual']['A0-'+lod]['front']['framebufferSHA']==r['actual']['B-'+lod]['front']['framebufferSHA'])
 else:
  ck(lod+'-local-dark-off-revealed',changed>0 and mo-mn>=25 and frac>=.90)
  ck(lod+'-same-existing-dark-panel-response',abs(mn-mc)<=8)
 # real readback crop for visual review; never used to remove non-target checks
 for tag,im in [('A0',a0),('B',b),('A1',a1)]: im.crop((600,190,760,250)).save(O/(tag+'-'+lod+'-panel-crop.png'))
out['pass']=all(out['checks'].values());out['status']='LOCAL_OFF_PANEL_VISUAL_PASS_ONLY' if out['pass'] else 'HOLD'
(O/'display-comparison.json').write_text(json.dumps(out,indent=2)+'\n');print(out['status'],out['records']);raise SystemExit(0 if out['pass'] else 1)

#!/usr/bin/env python3
"""Actual Inkscape 1680x1188 raster + glyph bbox scope only. Fresh output, no native writes."""
from pathlib import Path
import csv,hashlib,json,re,subprocess,sys,xml.etree.ElementTree as ET
from PIL import Image
import numpy as np
OLD=Path('/tmp/cafe-east-court-native-proof-v1/B.svg')
OLDPNG=Path('/tmp/cafe-east-court-v1-drawing.png')
NATIVE=Path('/tmp/cafe-east-court-dense-schedule-native-1242-actual-v2')
OUT=Path('/tmp/cafe-east-court-dense-schedule-raster-1242-actual-v3')
INK=Path('/usr/bin/inkscape')
def sha(b):return hashlib.sha256(b).hexdigest()
def pin(p,h):
 b=p.read_bytes();assert sha(b)==h,(p,sha(b));return b
def write_json(p,x):
 with p.open('x')as f:json.dump(x,f,ensure_ascii=False,indent=2);f.write('\n')
def split(s):
 start=s.index('<g id="zone-schedule"')
 assert s.count('<g id="zone-schedule"')==1
 depth=0
 for m in re.finditer(r'<g(?:\s|>)|</g>',s[start:]):
  depth+=-1 if m.group()=='</g>' else 1
  if depth==0:return s[:start],s[start:start+m.end()],s[start+m.end():]
 raise ValueError('unbalanced schedule')
def command(args,label):
 with (OUT/(label+'.log')).open('xb') as f:
  q=subprocess.run([str(INK),*map(str,args)],stdout=subprocess.PIPE,stderr=f,timeout=90,check=False)
 (OUT/(label+'.stdout')).write_bytes(q.stdout)
 assert q.returncode==0,(label,q.returncode)
 return q.stdout.decode('utf-8')
def render(src,dst,label):
 command([src,'--export-type=png','--export-filename='+str(dst),'--export-width=1680','--export-height=1188'],label)
 i=Image.open(dst).convert('RGB');assert i.size==(1680,1188);return np.array(i)
def instrumentation(src):
 pre,target,post=split(src)
 texts=[]
 def replace(m):
  n=ET.fromstring(m.group(0));attrs=dict(n.attrib)
  assert 'id' not in attrs
  id='qa-schedule-text-%03d'%len(texts)
  texts.append(dict(id=id,attrs=attrs,text=''.join(n.itertext())))
  return m.group().replace('<text','<text id="'+id+'"',1)
 new=re.sub(r'<text\b[^>]*>[\s\S]*?</text>',replace,target)
 oldcal='<rect width="1400" height="990" fill="#fcfbf7"/>'
 assert pre.count(oldcal)==1
 pre=pre.replace(oldcal,'<rect id="qa-page-calibration" width="1400" height="990" fill="#fcfbf7"/>')
 return pre+new+post,texts
def boxes(raw,texts):
 q={}
 for r in csv.reader(raw.splitlines()):
  if len(r)==5 and r[0].startswith('qa-'):
   assert r[0] not in q;q[r[0]]=list(map(float,r[1:]))
 cal=q['qa-page-calibration'];sx=cal[2]/1400;sy=cal[3]/990
 assert abs(sx-sy)<1e-4 and sx>0 and abs(cal[0])<.001 and abs(cal[1])<.001,(cal,sx,sy)
 for t in texts:
  x,y,w,h=q[t['id']]; t['bbox']=[x/sx,y/sy,(x+w)/sx,(y+h)/sy]
  assert w>0 and h>0,(t['id'],t['text'])
 return {'calibration':cal,'queryToSvgScale':[sx,sy],'texts':texts}
def intersection(a,b):
 return max(0,min(a[2],b[2])-max(a[0],b[0]))*max(0,min(a[3],b[3])-max(a[1],b[1]))
def main():
 pin(INK,'a1db427b1666d73e477a841b925f2bc44185623cd178cd007f6da3ca8ab4c873')
 old=pin(OLD,'8b10c2835c344f67a36072b2615e4584c4e3fcd35e0e0bb2395dec93d3dea75a').decode()
 pin(OLDPNG,'5bbcefa0d0e6a72a81f132e3ace93c9111f2dad824805c37a3c17e110676ee8e')
 receipt=json.loads(Path('/tmp/cafe-east-court-dense-schedule-native-final-readback-v3.json').read_text());assert receipt['terminal']=='DENSE_SCHEDULE_ACTUAL_NATIVE_SCOPED_PASS_ONLY'
 src=NATIVE/'B.svg';new=pin(src,receipt['details']['candidateB']).decode()
 a,b=split(old),split(new);assert a[0]==b[0] and a[2]==b[2] and a[1]!=b[1]
 OUT.mkdir()
 report={'terminal':'HOLD_DENSE_SCHEDULE_ACTUAL_RASTER_GLYPHS','checks':{},'sourceSha':sha(new.encode()),'scope':'A3 actual raster/whole target text conservative glyph bboxes only; no JIS certification','roiPixelsInclusiveExclusive':[1022,82,1598,946],'rendererAdmission':False}
 def record(k,v):report['checks'][k]=bool(v)
 try:
  a0=render(OLD,OUT/'A0-old-native.png','A0-old-native')
  historical=np.array(Image.open(OLDPNG).convert('RGB'))
  record('old actual decoded pixel reproducibility',np.array_equal(a0,historical))
  actual=render(src,OUT/'B-new-native.png','B-new-native')
  a1=render(OLD,OUT/'A1-old-native.png','A1-old-native')
  record('fresh repeated unchanged A0 A1 exact',np.array_equal(a0,a1))
  delta=np.any(a0!=actual,axis=2);x0,y0,x1,y1=report['roiPixelsInclusiveExclusive'];outside=delta.copy();outside[y0:y1,x0:x1]=False
  report['pixelCounts']={'changed':int(delta.sum()),'outsideTarget':int(outside.sum())}
  record('outside fixed source panel plus overflow scope exact',not outside.any() and delta.any())
  for label,s in [('A0',old),('B',new)]:
   instrumented,texts=instrumentation(s);p=OUT/(label+'-glyph-instrumented.svg');p.write_text(instrumented)
   im=render(p,OUT/(label+'-glyph-instrumented.png'),label+'-glyph-instrumented')
   record(label+' IDs only same raster',np.array_equal(im,a0 if label=='A0' else actual))
   q=command([p,'--query-all'],label+'-glyph-query')
   measured=boxes(q,texts)
   collisions=[]
   for i,t in enumerate(texts):
    for u in texts[i+1:]:
     overlap=intersection(t['bbox'],u['bbox'])
     if overlap>0:collisions.append({'a':t['id'],'b':u['id'],'aText':t['text'],'bText':u['text'],'overlapSvgUnits2':overlap})
   measured['collisions']=collisions
   measured['outsidePanel']=[t for t in texts if not(854<=t['bbox'][0] and t['bbox'][2]<=1330 and 70<=t['bbox'][1] and t['bbox'][3]<=776)]
   # Explicit mandatory details/ceiling/vertical status in the source detail area.
   details=[t for t in texts if any(k in t['attrs'] for k in ('data-opening-schedule-row','data-ceiling-schedule-row','data-vertical-schedule-row')) or t['attrs'].get('data-role')=='vertical-schedule-empty-status']
   measured['detailOutside']=[t for t in details if not(870<=t['bbox'][0] and t['bbox'][2]<=1314 and 310<=t['bbox'][1] and t['bbox'][3]<=700)]
   measured['expectedDetailYRange']=[310,700]
   write_json(OUT/(label+'-glyph-bboxes.json'),measured)
   if label=='B':
    record('all target actual text boxes pairwise do not overlap',not collisions)
    record('all target actual text within panel',not measured['outsidePanel'])
    record('all mandatory detail rows within source detail panel',len(details)==12 and not measured['detailOutside'])
  if all(report['checks'].values()):report['terminal']='DENSE_SCHEDULE_ACTUAL_RASTER_GLYPH_LOCAL_PASS_ONLY'
 except Exception as e:
  report['error']=str(e)
 finally:
  write_json(OUT/'receipt.json',report)
 print(json.dumps(report,ensure_ascii=False))
 return 0 if report['terminal'].endswith('PASS_ONLY')else 2
if __name__=='__main__':sys.exit(main())

"""Actual raw crop-only raster A0/B/A1, strict fixed ROI, glyph and collision proof. Never a full primary."""
from pathlib import Path as P
from lxml import etree as E
from PIL import Image
import numpy as np,hashlib,json,math,subprocess,csv,io
A=P('/tmp/hibiki-zone6-boundary-mark-v1-direct-1352-actual');O=P('/tmp/dense-primary-observer-v1-1350-actual')
H=lambda b:hashlib.sha256(b).hexdigest();read=lambda p:json.loads(p.read_bytes());N={'s':'http://www.w3.org/2000/svg'}
r=read(A/'receipt.json');assert r['terminal']=='HIBIKI_ZONE6_DIAGNOSTIC_FRAGMENT_RAW_PENDING_INDEPENDENT' and r['originalPrefixBytesExact']
for k,v in r['outputs'].items():b=(A/k).read_bytes();assert v=={'bytes':len(b),'sha256':H(b)}
a0=(A/'a0.fragment.txt').read_bytes();b=(A/'b.fragment.txt').read_bytes();a1=(A/'a1.fragment.txt').read_bytes();assert a0==a1==(O/'primary-common-prefix.fragment.txt').read_bytes() and b.startswith(a0+b'\n') and not b.endswith(b'</svg>')
assert (A/'source.canonical.json').read_bytes()==(O/'source.canonical.json').read_bytes() and (A/'observation.json').read_bytes()==(O/'observation.json').read_bytes()
src=E.fromstring(a0+b'\n</svg>');dst=E.fromstring(b+b'\n</svg>')
oldMarks=src.xpath('//s:g[@data-zone-label]',namespaces=N);newMarks=dst.xpath('//s:g[@data-zone-label]',namespaces=N)
assert [x.get('data-zone-label')for x in oldMarks]==['1','2','3','4','5','7','8','9'] and [x.get('data-zone-label')for x in newMarks]==['1','2','3','4','5','7','8','9','6']
for x,y in zip(oldMarks,newMarks[:8]):assert E.tostring(x)==E.tostring(y)
q=newMarks[-1];assert q.get('data-source-zone-id')=='zone-fictional-mini-super-hibiki-20261227-queue' and q.get('data-anchor-role')=='zone-top-boundary'
assert q.xpath('s:text',namespaces=N)[0].text=='6. レジ待ち'
card=(548,530,642,554);leader=(579.4,554,580.6,564);roi=(544,526,646,566);crop=(425,500,235,150);scale=4
# Geometric source obstruction audit: exact polygon bounds, labels/tags, old leaders.
def gap(a,b):
 return math.hypot(max(a[0]-b[2],b[0]-a[2],0),max(a[1]-b[3],b[1]-a[3],0))
def bounds(points):
 p=[tuple(map(float,z.split(',')))for z in points.split()];return (min(v[0]for v in p),min(v[1]for v in p),max(v[0]for v in p),max(v[1]for v in p))
obstacles=[]
for x in src.xpath('//s:polygon[@data-fixture-id or @data-wall-id or @data-print-zone-kind]',namespaces=N):
 role=x.get('data-fixture-id')or x.get('data-wall-id')or x.get('data-print-zone-kind')
 box=bounds(x.get('points'));pad=float(x.get('stroke-width')or 1.2)/2
 if role=='queue':assert box==(460.66666666666663,564,590.6666666666667,599);continue # explicit terminal boundary only
 obstacles.append((role,(box[0]-pad,box[1]-pad,box[2]+pad,box[3]+pad)))
for x in src.xpath('//s:g[@data-zone-label or @data-role="opening-tag"]',namespaces=N):
 prefix='data-label-screen-'if x.get('data-zone-label')else'data-tag-screen-';p=[float(x.get(prefix+k))for k in ['x','y','width','height']]
 obstacles.append((x.get('data-zone-label')or x.get('data-opening-tag'),(p[0]-.6,p[1]-.6,p[0]+p[2]+.6,p[1]+p[3]+.6)))
for x in src.xpath('//s:path[@data-role="zone-leader" or @data-role="opening-tag-leader"]',namespaces=N):
 vals=x.get('d').split();pts=[]
 for i in range(0,len(vals),3):assert vals[i]in ('M','L');pts.append((float(vals[i+1]),float(vals[i+2])))
 # Conservative per-segment AABB includes old knockout 3px radius.
 for j,(p0,p1) in enumerate(zip(pts,pts[1:])):
  obstacles.append(((x.get('data-zone-leader')or x.get('data-opening-tag-leader'))+'-leader-'+str(j),(min(p0[0],p1[0])-3,min(p0[1],p1[1])-3,max(p0[0],p1[0])+3,max(p0[1],p1[1])+3)))
cardInk=(card[0]-.6,card[1]-.6,card[2]+.6,card[3]+.6)
minCard=min((gap(cardInk,v),k)for k,v in obstacles);minLeader=min((gap(leader,v),k)for k,v in obstacles)
assert minCard[0]>=2 and minLeader[0]>=2,(minCard,minLeader)
# Boundary anchor exactly on top edge, not internal clearance claim, card/leader outside queue interior.
assert 460.66666666666663<580<590.6666666666667 and leader[3]==564 and cardInk[3]<564
# Render only crop, preserving interior source bytes; full SVG never written.
old=b'width="420mm" height="297mm" viewBox="0 0 1400 990"';new=b'width="940px" height="600px" viewBox="425 500 235 150"'
def cropped(raw):assert raw.count(old)==1;return raw.replace(old,new,1)+b'\n</svg>'
def render(name,xml):
 svg=A/(name+'.crop.svg');png=A/(name+'.crop.png');svg.write_bytes(xml)
 with (A/(name+'-inkscape.log')).open('xb')as log:
  cp=subprocess.run(['inkscape',str(svg),'--export-type=png','--export-filename='+str(png),'--export-width=940','--export-height=600'],stdout=log,stderr=subprocess.STDOUT)
 assert cp.returncode==0
 with Image.open(png)as im:assert im.size==(940,600);return np.array(im.convert('RGB'))
ims={k:render(k,cropped(v))for k,v in [('a0',a0),('b',b),('a1',a1)]}
assert np.array_equal(ims['a0'],ims['a1'])
diff=np.any(ims['a0']!=ims['b'],axis=2);x0=(roi[0]-crop[0])*scale;y0=(roi[1]-crop[1])*scale;x1=(roi[2]-crop[0])*scale;y1=(roi[3]-crop[1])*scale
mask=np.zeros(diff.shape,bool);mask[y0:y1,x0:x1]=True;outside=int(np.sum(diff&~mask));inside=int(np.sum(diff&mask));assert outside==0 and inside>100
# Query actual text bounding boxes in crop; add IDs only, require identical raster.
t=E.fromstring(cropped(b));glyphs={};targetId=None
for i,x in enumerate(t.xpath('//s:text',namespaces=N)):
 k='zone6-audit-text-'+str(i);assert x.get('id')is None;x.set('id',k);glyphs[k]=x.text or ''
 if x.get('data-role')=='narrow-zone-reference-text':targetId=k
assert targetId
queryXml=E.tostring(t,encoding='UTF-8');queryIm=render('b-query',queryXml);assert np.array_equal(queryIm,ims['b'])
log=subprocess.check_output(['inkscape',str(A/'b-query.crop.svg'),'--query-all']);(A/'b-query.csv').write_bytes(log)
rawQuery={v[0]:list(map(float,v[1:]))for v in csv.reader(io.StringIO(log.decode()))if len(v)==5}
def vb(q):
 x,y,w,h=q;return (crop[0]+x/scale,crop[1]+y/scale,crop[0]+(x+w)/scale,crop[1]+(y+h)/scale)
assert targetId in rawQuery;target=vb(rawQuery[targetId]);glyphMargin=min(target[0]-card[0],target[1]-card[1],card[2]-target[2],card[3]-target[3]);assert glyphMargin>=3,(target,glyphMargin)
oldGlyphs=[(k,vb(v))for k,v in rawQuery.items()if k in glyphs and k!=targetId and v[2]>0 and v[3]>0]
assert oldGlyphs
minOtherText=min((min(gap(cardInk,v),gap(leader,v)),k)for k,v in oldGlyphs);assert minOtherText[0]>=2,minOtherText
out={'terminal':'HIBIKI_ZONE6_BOUNDARY_MARK_DIAGNOSTIC_CROP_SCOPE_ONLY','originalPrefixSHA256':H(a0),'candidatePrefixSHA256':H(b),'originalEightMarksRawExact':True,'addedMark':6,'sourceQueueBoundaryAnchor':[580,564],'cardSvgUnits':card,'fixedROI':roi,'cropViewBox':crop,'cropSize':[940,600],'outsideChangedPixels':outside,'insideChangedPixels':inside,'a0a1DecodedExact':True,'minCardSourceGeometryMarginSvgUnits':minCard,'minLeaderSourceGeometryMarginSvgUnits':minLeader,'actualGlyphMarginSvgUnits':glyphMargin,'minOtherTextMarginSvgUnits':minOtherText,'queryDiagnosticDecodedExact':True,'ordinaryPrimaryHold':True,'primaryPlanRendered':False,'drawingSetComplete':False,'physicalAdmission':False,'jisCertification':False,'publicExport':False}
with (A/'independent-crop.json').open('x')as f:json.dump(out,f,ensure_ascii=False,indent=2);f.write('\n')
print(out['terminal'],inside,outside,glyphMargin,minOtherText)

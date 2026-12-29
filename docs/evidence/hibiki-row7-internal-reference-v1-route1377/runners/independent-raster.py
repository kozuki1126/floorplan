"""Actual full reference SVG local row7 correction, fixed union ROI, unoccluded façade glyph baseline. No package/public adoption."""
from pathlib import Path as P
from lxml import etree as E
from PIL import Image
import numpy as np,hashlib,json,math,subprocess,csv,io
A=P('/tmp/hibiki-row7-internal-reference-v1-route1377-actual');O=P('/tmp/hibiki-linked-primary-v3-1352-actual')
H=lambda b:hashlib.sha256(b).hexdigest();read=lambda p:json.loads(p.read_bytes());N={'s':'http://www.w3.org/2000/svg'}
r=read(A/'receipt.json');assert r['terminal']=='HIBIKI_ROW7_INTERNAL_REFERENCE_RAW_PENDING_INDEPENDENT'
for k,v in r['outputs'].items():b=(A/k).read_bytes();assert v=={'bytes':len(b),'sha256':H(b)}
raw={k:(A/n).read_bytes()for k,n in [('a0','a0.svg'),('b','b.svg'),('a1','a1.svg'),('u','u-unoccluded.svg')]}
assert raw['a0']==raw['a1']==(O/'sheets/FP-01.svg').read_bytes()
assert (A/'source.canonical.json').read_bytes()==(O/'source.canonical.json').read_bytes() and (A/'prior-linked-manifest.json').read_bytes()==(O/'manifest.json').read_bytes()
trees={k:E.fromstring(v,E.XMLParser(resolve_entities=False,no_network=True))for k,v in raw.items()}
old=trees['a0'];new=trees['b'];u=trees['u']
oldMarks=old.xpath('//s:g[@data-zone-label]',namespaces=N);newMarks=new.xpath('//s:g[@data-zone-label]',namespaces=N)
assert len(oldMarks)==len(newMarks)==9 and [x.get('data-zone-label')for x in oldMarks]==[x.get('data-zone-label')for x in newMarks]
for a,b in zip(oldMarks,newMarks):
 if a.get('data-zone-label')!='7':assert E.tostring(a)==E.tostring(b)
q=new.xpath('//s:g[@data-zone-label="7"]',namespaces=N)[0];assert q.get('data-label-mode')=='reference-internal' and q.get('data-source-zone-id')=='zone-fictional-mini-super-hibiki-20261227-bagging' and q.get('data-linked-sheet')=='FP-01-Z01'
assert q.xpath('s:text',namespaces=N)[0].text=='7' and not new.xpath('//*[@data-zone-leader="7"]',namespaces=N)
assert len(u.xpath('//s:g[@data-zone-label]',namespaces=N))==8
# Whole native source geometry retained exact XML nodes and primary index/title.
for selector in ['//s:polygon[@data-fixture-id]','//s:polygon[@data-wall-id]','//s:polygon[@data-print-zone-kind]','//s:g[@data-opening-id]','//s:g[@data-role="linked-continuation-sheet-index"]','//s:text[@data-role="title-block-drawing-contract"]','//s:text[@data-role="facade-material-signage-schedule"]']:
 assert [E.tostring(x)for x in old.xpath(selector,namespaces=N)]==[E.tostring(x)for x in new.xpath(selector,namespaces=N)]
# Conservative marker geometry bounds with stroke; within own zone, not over fixtures or other labels/tags/leaders.
card=(312.5,634,348.5,652);ink=(311.9,633.4,349.1,652.6);zone=(260.66666666666663,604,353.99999999999994,657.3333333333333)
assert min(ink[0]-zone[0],ink[1]-zone[1],zone[2]-ink[2],zone[3]-ink[3])>=2
def gap(a,b):return math.hypot(max(a[0]-b[2],b[0]-a[2],0),max(a[1]-b[3],b[1]-a[3],0))
def bounds(points):
 p=[tuple(map(float,z.split(',')))for z in points.split()];return (min(v[0]for v in p),min(v[1]for v in p),max(v[0]for v in p),max(v[1]for v in p))
blocks=[]
for x in u.xpath('//s:polygon[@data-fixture-id or @data-wall-id or @data-print-zone-kind]',namespaces=N):
 role=x.get('data-fixture-id')or x.get('data-wall-id')or x.get('data-print-zone-kind')
 if role=='service':continue
 b=bounds(x.get('points'));pad=float(x.get('stroke-width')or 1.2)/2;blocks.append((role,(b[0]-pad,b[1]-pad,b[2]+pad,b[3]+pad)))
for x in u.xpath('//s:g[@data-zone-label or @data-role="opening-tag"]',namespaces=N):
 prefix='data-label-screen-'if x.get('data-zone-label')else'data-tag-screen-';p=[float(x.get(prefix+k))for k in ['x','y','width','height']]
 blocks.append((x.get('data-zone-label')or x.get('data-opening-tag'),(p[0]-.6,p[1]-.6,p[0]+p[2]+.6,p[1]+p[3]+.6)))
for x in u.xpath('//s:path[@data-role="zone-leader" or @data-role="opening-tag-leader"]',namespaces=N):
 vals=x.get('d').split();pts=[]
 for i in range(0,len(vals),3):assert vals[i]in ('M','L');pts.append((float(vals[i+1]),float(vals[i+2])))
 for j,(p0,p1) in enumerate(zip(pts,pts[1:])):
  blocks.append(((x.get('data-zone-leader')or x.get('data-opening-tag-leader'))+'-leader-'+str(j),(min(p0[0],p1[0])-3,min(p0[1],p1[1])-3,max(p0[0],p1[0])+3,max(p0[1],p1[1])+3)))
mg=min((gap(ink,b),k)for k,b in blocks);assert mg[0]>=2,mg
def render(name,xml):
 svg=A/(name+'.qa.svg');png=A/(name+'.png');svg.write_bytes(xml)
 with (A/(name+'-inkscape.log')).open('xb')as f:cp=subprocess.run(['inkscape',str(svg),'--export-type=png','--export-filename='+str(png),'--export-width=1400','--export-height=990'],stdout=f,stderr=subprocess.STDOUT)
 assert cp.returncode==0
 with Image.open(png)as im:assert im.size==(1400,990);return np.array(im.convert('RGB'))
ims={k:render(k,v)for k,v in raw.items()}
assert np.array_equal(ims['a0'],ims['a1'])
mask=np.zeros((990,1400),bool)
for x0,y0,x1,y1 in [(187,740,415,773),(296,648,306,744),(310,632,351,654)]:mask[y0:y1,x0:x1]=True
diff=np.any(ims['a0']!=ims['b'],axis=2);outside=int(np.sum(diff&~mask));inside=int(np.sum(diff&mask));assert outside==0 and inside>0
udiff=np.any(ims['a0']!=ims['u'],axis=2);assert np.sum(udiff&~mask)==0
newMask=np.zeros_like(mask);newMask[632:654,310:351]=True
assert np.sum(np.any(ims['b']!=ims['u'],axis=2)&~newMask)==0
def query(tree,name):
 glyphs={};target=None;facade=None
 for i,x in enumerate(tree.xpath('//s:text',namespaces=N)):
  k='audit-text-'+str(i);assert x.get('id')is None;x.set('id',k);glyphs[k]=x
  if x.get('data-role')=='row7-internal-reference-mark':target=k
  if x.get('data-role')=='facade-material-signage-schedule':facade=k
 qim=render(name+'-query',E.tostring(tree,encoding='UTF-8'));assert np.array_equal(qim,ims[name])
 log=subprocess.check_output(['inkscape',str(A/(name+'-query.qa.svg')),'--query-all']);(A/(name+'-query.csv')).write_bytes(log)
 raw={v[0]:list(map(float,v[1:]))for v in csv.reader(io.StringIO(log.decode()))if len(v)==5}
 sx=(420/25.4*96)/1400;sy=(297/25.4*96)/990
 def vb(q):
  x,y,w,h=q;return (x/sx,y/sy,(x+w)/sx,(y+h)/sy)
 return {k:vb(v)for k,v in raw.items()if k in glyphs and v[2]>0 and v[3]>0},target,facade
qb,markId,facadeB=query(E.fromstring(raw['b']),'b');qu,_,facadeU=query(E.fromstring(raw['u']),'u')
assert markId and facadeB and facadeU and markId in qb and facadeB in qb and facadeU in qu
gbox=qb[markId];glyphMargin=min(gbox[0]-card[0],gbox[1]-card[1],card[2]-gbox[2],card[3]-gbox[3]);assert glyphMargin>=3,(gbox,glyphMargin)
otherText=min((gap(ink,v),k)for k,v in qb.items()if k!=markId);assert otherText[0]>=2,otherText
assert all(abs(x-y)<1e-6 for x,y in zip(qb[facadeB],qu[facadeU]))
fx0,fy0,fx1,fy1=qu[facadeU];fx0=max(0,math.floor(fx0)-2);fy0=max(0,math.floor(fy0)-2);fx1=min(1400,math.ceil(fx1)+2);fy1=min(990,math.ceil(fy1)+2)
restored=int(np.sum(np.any(ims['a0'][fy0:fy1,fx0:fx1]!=ims['u'][fy0:fy1,fx0:fx1],axis=2)))
assert restored>0 and np.array_equal(ims['b'][fy0:fy1,fx0:fx1],ims['u'][fy0:fy1,fx0:fx1])
out={'terminal':'HIBIKI_ROW7_INTERNAL_REFERENCE_ACTUAL_LOCAL_SCOPE_ONLY','sourcePrimarySHA256':H(raw['a0']),'candidatePrimarySHA256':H(raw['b']),'unoccludedSHA256':H(raw['u']),'outsideChangedPixels':outside,'insideChangedPixels':inside,'restoredFacadeTextROIPixels':restored,'facadeGlyphROI':[fx0,fy0,fx1,fy1],'facadeRestoredUnoccludedPixelsExact':True,'a0a1DecodedExact':True,'otherEightMarksRawExact':True,'nativeGeometryRawExact':True,'markerGeometryMarginSvg':mg,'actualGlyphMarginSvg':glyphMargin,'minOtherTextMarginSvg':otherText,'ordinaryPrimaryHold':True,'primaryReplacementAdmitted':False,'drawingSetComplete':False,'jisCertification':False,'physicalAdmission':False,'publicExport':False,'wholeVisualReviewRequired':True}
with (A/'independent-raster.json').open('x')as f:json.dump(out,f,ensure_ascii=False,indent=2);f.write('\n')
print(out['terminal'],inside,outside,restored,glyphMargin,mg)
